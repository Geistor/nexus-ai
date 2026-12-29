const { isVenueAllowed, isSymbolAllowed } = require('./stagePolicies');
function num(v, d = 0) { return Number.isFinite(Number(v)) ? Number(v) : d; }

function getGuardConfig(stage = 'paper') {
  if (stage === 'staging') {
    return {
      maxConcurrentPositions: 2,
      maxPositionUsd: 250,
      maxDailyLossPct: 0.015,
      maxSymbolExposurePct: 0.20,
      requireSandbox: true,
      allowLiveOrderSend: false,
      maxLeverage: 3
    };
  }
  if (stage === 'live') {
    return {
      maxConcurrentPositions: 4,
      maxPositionUsd: 1000,
      maxDailyLossPct: 0.03,
      maxSymbolExposurePct: 0.35,
      requireSandbox: false,
      allowLiveOrderSend: true,
      maxLeverage: 5
    };
  }
  return {
    maxConcurrentPositions: 6,
    maxPositionUsd: 999999,
    maxDailyLossPct: 0.10,
    maxSymbolExposurePct: 0.80,
    requireSandbox: false,
    allowLiveOrderSend: false,
    maxLeverage: 10
  };
}

function computeTodayPnl(state) {
  const today = new Date().toISOString().slice(0, 10);
  return (state.closedTrades || [])
    .filter(t => String(t.closedAt || t.time || '').slice(0, 10) === today)
    .reduce((s, t) => s + num(t.pnl), 0);
}

function computeSymbolExposureUsd(state, symbol) {
  return Object.values(state.openPositions || {})
    .filter(p => p.symbol === symbol)
    .reduce((s, p) => s + Math.abs(num(p.entry) * num(p.size)), 0);
}

function evaluateExecutionGuards(ctx, symbol, venue, decision, features, proposedSize) {
  const stage = ctx.state.workflow?.stage || 'paper';
  const cfg = getGuardConfig(stage);
  const openPositions = Object.values(ctx.state.openPositions || {});
  const equity = Math.max(1, num(ctx.state.equity, 1000));
  const proposedUsd = Math.abs(num(features?.price) * num(proposedSize));
  const symbolExposureUsd = computeSymbolExposureUsd(ctx.state, symbol);
  const symbolExposurePct = (symbolExposureUsd + proposedUsd) / equity;
  const todayPnl = computeTodayPnl(ctx.state);
  const dailyLossPct = todayPnl < 0 ? Math.abs(todayPnl) / equity : 0;
  const leverage = num(venue?.leverage || venue?.settings?.leverage || 1, 1);

  const failures = [];
  if (openPositions.length >= cfg.maxConcurrentPositions) failures.push(`Túl sok nyitott pozíció (${openPositions.length}/${cfg.maxConcurrentPositions})`);
  if (proposedUsd > cfg.maxPositionUsd) failures.push(`Túl nagy pozícióméret USD-ben (${proposedUsd.toFixed(2)}/${cfg.maxPositionUsd})`);
  if (symbolExposurePct > cfg.maxSymbolExposurePct) failures.push(`Túl nagy szimbólum kitettség (${(symbolExposurePct*100).toFixed(2)}%/${(cfg.maxSymbolExposurePct*100).toFixed(2)}%)`);
  if (dailyLossPct > cfg.maxDailyLossPct) failures.push(`Napi veszteség limit sérül (${(dailyLossPct*100).toFixed(2)}%/${(cfg.maxDailyLossPct*100).toFixed(2)}%)`);
  if (!isVenueAllowed(stage, venue?.exchangeName, ctx.state.stagePolicies)) failures.push(`A venue nincs whitelistelve ebben a stage-ben (${venue?.exchangeName || 'unknown'})`);
  if (!isSymbolAllowed(stage, symbol, ctx.state.stagePolicies)) failures.push(`A symbol nincs whitelistelve ebben a stage-ben (${symbol})`);
  if (cfg.requireSandbox && !venue?.sandbox) failures.push('Staging módban csak tesztkörnyezet engedélyezett');
  if (leverage > cfg.maxLeverage) failures.push(`Tőkeáttét túl magas (${leverage}/${cfg.maxLeverage})`);
  if (stage !== 'live' && decision?.action && decision.action !== 'HOLD' && ctx.CONFIG.dryRun !== true && cfg.allowLiveOrderSend === false) {
    failures.push('Ebben a stage-ben az élő order küldés tiltva van');
  }

  return {
    stage,
    config: cfg,
    passed: failures.length === 0,
    failures,
    diagnostics: {
      openPositions: openPositions.length,
      proposedUsd: Number(proposedUsd.toFixed(2)),
      symbolExposurePct: Number(symbolExposurePct.toFixed(4)),
      dailyLossPct: Number(dailyLossPct.toFixed(4)),
      leverage
    }
  };
}

module.exports = { getGuardConfig, evaluateExecutionGuards, computeTodayPnl };

// Operations are observation/acknowledgement only: no order or risk authority.
function incidentFingerprint(input) {
  const key = [input.source || 'runtime', input.code || String(input.text || '').replace(/\d+(?:\.\d+)?/g, '#'), input.venue || input.data?.venue || '', input.symbol || input.data?.symbol || ''];
  return require('node:crypto').createHash('sha256').update(JSON.stringify(key)).digest('hex').slice(0, 24);
}
function recordOperationalIncident(rows, input, time = Date.now()) {
  const stamp = new Date(time).toISOString(), fingerprint = incidentFingerprint(input);
  let row = rows.find(x => x.fingerprint === fingerprint), fresh = !row;
  if (!row) {
    row = { ...input, fingerprint, status: 'open', occurrences: 0, firstSeenAt: stamp, transitions: [] };
    rows.unshift(row);
  }
  const reopened = row.status === 'resolved';
  const escalated = !fresh && input.level === 'critical' && row.level !== 'critical';
  if (reopened || escalated) { row.status = 'open'; row.acknowledgedAt = null; row.resolvedAt = null; }
  row.occurrences = Number(row.occurrences || 0) + 1;
  row.lastSeenAt = stamp;
  if (input.level === 'critical' || (input.level === 'error' && row.level !== 'critical')) row.level = input.level;
  if (fresh || reopened || escalated) row.transitions.push({ status: 'open', at: stamp, reason: escalated ? 'severity-escalation' : reopened ? 'recurrence' : 'detected' });
  row.transitions = row.transitions.slice(-20);
  rows.sort((a,b) => Number(b.level==='critical' && b.status!=='resolved') - Number(a.level==='critical' && a.status!=='resolved') || Date.parse(b.lastSeenAt || b.time) - Date.parse(a.lastSeenAt || a.time));
  rows.splice(120);
  return { row, fresh, reopened, escalated };
}
function transitionOperationalIncident(row, action, evidence = {}, time = Date.now()) {
  if (!row) return { ok: false, reason: 'incident-not-found' };
  if (!['acknowledge', 'repair', 'repair-failed', 'resolve'].includes(action)) return { ok: false, reason: 'unsupported-transition' };
  if (action === 'resolve' && (evidence.verified !== true || !evidence.check || !Number.isFinite(Date.parse(evidence.checkedAt)) || Date.parse(evidence.checkedAt) < Date.parse(row.lastSeenAt || row.time) || Date.parse(evidence.checkedAt) > time)) return { ok: false, reason: 'fresh-verified-check-required' };
  if (row.status === 'resolved') return { ok: true, unchanged: true, row };
  const next = action === 'acknowledge' ? (row.status === 'repairing' ? 'repairing' : 'acknowledged') : action === 'repair' ? 'repairing' : action === 'repair-failed' ? 'open' : 'resolved';
  const at = new Date(time).toISOString();
  if (next === 'acknowledged') row.acknowledgedAt = at;
  if (next === 'resolved') { row.resolvedAt = at; row.lastRepairOk = true; }
  if (action === 'repair-failed') row.lastRepairOk = false;
  if (row.status === next) return { ok: true, unchanged: true, row };
  row.status = next;
  row.transitions = [...(row.transitions || []), { status: next, at, reason: evidence.check || action, verified: evidence.verified === true }].slice(-20);
  return { ok: true, row };
}
class OperationsMonitor {
  constructor({ clock = Date.now, capacity = 360 } = {}) {
    this.clock = clock; this.capacity = capacity; this.series = []; this.latencies = {}; this.total = {};
  }
  observe(kind, milliseconds, ok = true) {
    if (!['api', 'database', 'order'].includes(kind) || !Number.isFinite(milliseconds) || milliseconds < 0) return;
    const rows = this.latencies[kind] ||= [];
    rows.push({ at: this.clock(), ms: milliseconds, ok: ok === true });
    if (rows.length > 256) rows.shift();
    const total = this.total[kind] ||= { count: 0, errors: 0 };
    total.count++; if (!ok) total.errors++;
  }
  sample(values) {
    const row = { at: new Date(this.clock()).toISOString() };
    for (const key of ['cpuPct', 'rssBytes', 'heapBytes', 'eventLoopLagMs']) row[key] = Number.isFinite(values[key]) ? Math.max(0, values[key]) : null;
    for (const kind of ['api', 'database', 'order']) {
      const window = (this.latencies[kind] || []).filter(x => this.clock() - x.at <= 60000);
      const sorted = window.map(x => x.ms).sort((a,b) => a-b);
      row[kind] = { samples: sorted.length, p95Ms: sorted.length ? sorted[Math.ceil(sorted.length * .95)-1] : null, errors: window.filter(x=>!x.ok).length };
    }
    this.series.push(row); if (this.series.length > this.capacity) this.series.shift();
    return row;
  }
  snapshot() { return { version: 1, intervalMs: 10000, scope: 'current-process', measured: true, current: this.series.at(-1) || null, history: this.series.map(x=>({...x})), totals: JSON.parse(JSON.stringify(this.total)) }; }
  prometheus() {
    const current = this.series.at(-1) || {};
    const pairs = [['cpuPct','process_cpu_percent'], ['rssBytes','process_resident_memory_bytes'], ['heapBytes','process_heap_bytes'], ['eventLoopLagMs','event_loop_lag_milliseconds']];
    let out = '# NEXUS measured metrics; missing observations are omitted, never zero-filled\n';
    for (const [field,name] of pairs) if (Number.isFinite(current[field])) out += `# TYPE nexus_${name} gauge\nnexus_${name} ${current[field]}\n`;
    for (const kind of ['api','database','order']) {
      const total = this.total[kind];
      if (total) out += `# TYPE nexus_${kind}_requests_total counter\nnexus_${kind}_requests_total ${total.count}\n# TYPE nexus_${kind}_errors_total counter\nnexus_${kind}_errors_total ${total.errors}\n`;
      if (Number.isFinite(current[kind]?.p95Ms)) out += `# TYPE nexus_${kind}_latency_p95_milliseconds gauge\nnexus_${kind}_latency_p95_milliseconds ${current[kind].p95Ms}\n`;
    }
    return out;
  }
}
Object.assign(module.exports, { incidentFingerprint, recordOperationalIncident, transitionOperationalIncident, OperationsMonitor });
function bindDatabaseProofScope(state, scope) {
  const persistence = state.persistence ||= {};
  if (persistence.databaseProofScope === scope) return false;
  // Only database evidence is invalidated. Trades, capital, credentials, models and pending writes remain intact.
  Object.assign(persistence, { databaseProofScope: scope, tableHealth: {}, criticalTableProofs: {}, lastProofOk: false, lastFullCriticalProofOk: false, lastWriteOk: null, lastSuccessfulWriteAt: null, lastCriticalWriteAt: null, lastProofAt: null, lastProofCleanupOk: null });
  state.supabaseHealth = { status: 'DATABASE_TARGET_UNVERIFIED', ok: false, restOk: null, safeMode: true, safeModeReason: 'DATABASE_TARGET_UNVERIFIED', proof: {} };
  state.liveReadonlyProofPersistence = {};
  state.liveProofRehydrateVerification = {};
  state.finalLivePreflightLock = {};
  return true;
}
module.exports.bindDatabaseProofScope = bindDatabaseProofScope;
class KeyedSingleFlight {
  constructor() { this.pending = new Map(); }
  run(key, work) {
    if (this.pending.has(key)) return this.pending.get(key);
    const promise = Promise.resolve().then(work).finally(() => { if (this.pending.get(key) === promise) this.pending.delete(key); });
    this.pending.set(key, promise);
    return promise;
  }
}
module.exports.KeyedSingleFlight = KeyedSingleFlight;
