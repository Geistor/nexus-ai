const { loadMarketHistoryForSymbol } = require('./dataRetention');
function statAvg(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + Number(b || 0), 0) / arr.length;
}

function getHistoricalTradeContext(ctx, symbol) {
  const closed = (ctx.state.closedTrades || []).filter(t => t.symbol === symbol);
  const wins = closed.filter(t => Number(t.pnl || 0) > 0);
  const losses = closed.filter(t => Number(t.pnl || 0) <= 0);

  return {
    total: closed.length,
    wins: wins.length,
    losses: losses.length,
    avgPnl: statAvg(closed.map(t => t.pnl || 0)),
    avgWin: statAvg(wins.map(t => t.pnl || 0)),
    avgLoss: statAvg(losses.map(t => t.pnl || 0)),
    recentReasons: closed.slice(0, 5).map(t => t.reason).filter(Boolean),
    venues: [...new Set(closed.map(t => t.venue).filter(Boolean))]
  };
}

function shouldUseHistoricalAssist(decision, features, history) {
  const lowConfidence = Number(decision?.confidence || 0) < 0.60;
  const weakTrend = Math.abs(Number(features?.ema20 || 0) - Number(features?.ema50 || 0)) / Math.max(1, Number(features?.price || 1)) < 0.0015;
  const enoughHistory = Number(history?.total || 0) >= 5;
  return enoughHistory && (lowConfidence || decision?.action === 'HOLD' || weakTrend);
}

function buildHistoricalAssistText(symbol, history) {
  if (!history || !history.total) {
    return `Ehhez a szimbólumhoz még nincs elég korábbi adat a történeti segítséghez.`;
  }

  return `A ${symbol} szimbólumhoz ${history.total} korábbi lezárt ügylet tartozik. `
    + `Nyertes kötések: ${history.wins}, vesztes kötések: ${history.losses}. `
    + `Átlagos eredmény kötésenként: ${Number(history.avgPnl || 0).toFixed(2)}. `
    + `Átlagos nyereség: ${Number(history.avgWin || 0).toFixed(2)}, átlagos veszteség: ${Number(history.avgLoss || 0).toFixed(2)}. `
    + (history.venues?.length ? `A rendszer korábban ezeken a tőzsdéken kereskedett ezzel a szimbólummal: ${history.venues.join(', ')}. ` : '')
    + (history.recentReasons?.length ? `Legutóbbi lezárási okok: ${history.recentReasons.join(', ')}.` : '');
}

function enrichDecisionWithHistory(ctx, symbol, decision, features) {
  const history = getHistoricalTradeContext(ctx, symbol);
  const marketRows = loadMarketHistoryForSymbol(ctx, symbol, 1000);
  const useAssist = shouldUseHistoricalAssist(decision, features, history);

  return {
    ...decision,
    historicalAssistUsed: useAssist,
    historicalContext: history,
    historicalMarketRows: marketRows.length,
    historicalAssistText: useAssist ? buildHistoricalAssistText(symbol, history) + ` A rendszer ${marketRows.length} piaci előzmény sort is el tud érni ehhez a szimbólumhoz.` : null
  };
}

module.exports = {
  getHistoricalTradeContext,
  shouldUseHistoricalAssist,
  buildHistoricalAssistText,
  enrichDecisionWithHistory
};

// #42: point-in-time experience index. Derived from the durable journal, never
// a second financial ledger or a permission to submit/increase capital.
function memoryScope(row = {}) {
  return [row.requestedVenue || row.venue || '',row.symbol || '',row.executionMode || row.mode || 'paper',row.regime || row.marketRegime || '']
    .map(x=>String(x).trim().toUpperCase());
}
function buildRegimeMemory(rows = [], options = {}) {
  const {verifiedTrade,netPnlOf}=require('./strategyScorecard');
  const asOfMs=Number(options.asOfMs), limit=Math.max(1,Math.min(4000,Math.floor(Number(options.maxRows) || 4000)));
  if(!Number.isFinite(asOfMs) || asOfMs<=0)return {version:1,asOfMs:null,rows:0,buckets:[],invalidAsOf:true,truncated:false,tradingAuthority:false};
  const seen=new Map();let excluded=0;
  for(const row of Array.isArray(rows)?rows:[]){
    if(!row || typeof row!=='object'){excluded++;continue;}
    const closed=Date.parse(row.closedAt || ''),updated=Date.parse(row.updatedAt || row.updated_at || row.closedAt || '');
    const scope=memoryScope(row),id=String(row.id || row.orderId || ''),rawPnl=row.netPnl ?? row.pnl ?? row.realizedPnl;
    if(!['number','string'].includes(typeof rawPnl) || !String(rawPnl).trim() || !Number.isFinite(Number(rawPnl)) || !id || scope.some(x=>!x || x==='UNKNOWN') || row.verified!==true || /simulated|synthetic|fixture/i.test(String(row.priceSource || row.marketSource || row.source || '')) || row.reconciled===false || !verifiedTrade(row) || !Number.isFinite(closed) || closed>=asOfMs || !Number.isFinite(updated) || updated>=asOfMs){excluded++;continue;}
    const key=JSON.stringify([...scope.slice(0,3),id]),old=seen.get(key);
    // Equal-timestamp divergent corrections are ambiguous and cannot be evidence.
    const item={id,scope,closedAt:new Date(closed).toISOString(),closedMs:closed,updatedMs:updated,netPnl:netPnlOf(row),side:String(row.side || '').toUpperCase(),strategy:String(row.strategyKey || row.strategy || row.agentStrategy || row.strategyFamily || '')};
    if(!old || updated>old.updatedMs)seen.set(key,item);
    else if(updated===old.updatedMs && (old.netPnl!==item.netPnl || JSON.stringify(old.scope)!==JSON.stringify(item.scope) || old.closedMs!==item.closedMs || old.side!==item.side || old.strategy!==item.strategy))seen.set(key,{...old,ambiguous:true});
  }
  const eligible=[...seen.values()].filter(x=>!x.ambiguous).sort((a,b)=>a.closedMs-b.closedMs || JSON.stringify(a).localeCompare(JSON.stringify(b)));
  // Retain a deterministic, bounded stratified sample so a rare regime survives
  // a busy recent regime. Returned buckets always remain chronological.
  const grouped=new Map();for(const item of eligible){const k=JSON.stringify(item.scope);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(item);}
  const groups=[...grouped].sort((a,b)=>a[0].localeCompare(b[0]));let kept=0,depth=0;const selected=new Map();
  while(kept<limit){let found=false;for(const [key,items] of groups){const item=items[items.length-1-depth];if(!item)continue;found=true;if(kept>=limit)break;if(!selected.has(key))selected.set(key,[]);selected.get(key).push(item);kept++;}if(!found)break;depth++;}
  const buckets=[...selected].map(([key,sample])=>({key,scope:sample[0].scope,availableRows:grouped.get(key).length,samples:sample.sort((a,b)=>a.closedMs-b.closedMs || a.id.localeCompare(b.id))}));
  return {version:1,asOfMs,rows:kept,eligibleRows:eligible.length,excluded,buckets,truncated:eligible.length>limit,tradingAuthority:false};
}
function retrieveRegimeReplay(memory, query = {}) {
  const scope=memoryScope(query),asOfMs=Number(query.asOfMs),limit=Math.max(1,Math.min(100,Math.floor(Number(query.limit) || 20)));
  const valid=scope.every(x=>x && x!=='UNKNOWN') && Number.isFinite(asOfMs) && asOfMs>0 && Number.isFinite(memory?.asOfMs) && asOfMs<=memory.asOfMs;
  const bucket=valid?memory.buckets.find(x=>x.key===JSON.stringify(scope)):null;
  const rows=(bucket?.samples || []).filter(x=>x.closedMs<asOfMs && x.updatedMs<asOfMs && (!query.side || x.side===String(query.side).toUpperCase()) && (!query.strategy || x.strategy===query.strategy)).slice(-limit);
  const netPnl=rows.reduce((s,x)=>s+x.netPnl,0),wins=rows.filter(x=>x.netPnl>0).length;
  // Compare only successive, disjoint observations from the selected replay.
  const n=Math.min(10,Math.floor(rows.length/2));
  const drift={windowSize:n,status:'insufficient-data',minPerWindow:5};
  if(n>=5){
    const mean=xs=>xs.reduce((sum,r)=>sum+r.netPnl,0)/xs.length;
    const prior=mean(rows.slice(-2*n,-n)),recent=mean(rows.slice(-n));
    Object.assign(drift,{priorUsd:prior,recentUsd:recent,deltaUsd:recent-prior,
      status:recent<0 && recent<prior?'negative-deterioration':recent<prior?'declining':recent>prior?'improving':'flat'});
  }
  return {version:1,scope,drift,stress:replayStress(rows),asOfMs:Number.isFinite(asOfMs)?asOfMs:null,status:!valid?'invalid-scope-or-asof':rows.length?'matched':'no-matching-experience',rows:rows.map(x=>({...x})),samples:rows.length,netPnl,winRate:rows.length?wins/rows.length*100:null,expectancyUsd:rows.length?netPnl/rows.length:null,availableRows:bucket?.availableRows || 0,truncated:memory?.truncated===true,usage:'diagnostic-replay-only',tradingAuthority:false,riskIncreaseEligible:false};
}
function regimeMemorySummary(memory = {}) {
  return {version:1,asOfMs:memory.asOfMs,rows:memory.rows,eligibleRows:memory.eligibleRows,excluded:memory.excluded,truncated:memory.truncated,tradingAuthority:false,buckets:(memory.buckets || []).map(x=>({scope:x.scope,rows:x.samples.length,availableRows:x.availableRows}))};
}
Object.assign(module.exports,{buildRegimeMemory,retrieveRegimeReplay,regimeMemorySummary});

// Fixed-length moving block bootstrap. Diagnostic only, never grants trading authority.
function replayStress(rows) {
  const values=rows.map(r=>r.netPnl), n=values.length;
  let peak=0,equity=0,drawdown=0,gain=0,loss=0;
  for(const x of values){
    equity+=x; peak=Math.max(peak,equity);drawdown=Math.max(drawdown,peak-equity);
    if(x>0)gain+=x;else loss-=x;
  }
  const out={samples:n,maxDrawdownUsd:drawdown,profitFactor:loss>0?gain/loss:null,
    status:'insufficient-data',minSamples:20,riskIncreaseEligible:false};
  if(n<20)return out;
  let seed=2601;
  const block=Math.round(Math.cbrt(n)), means=[],drawdowns=[];
  for(let trial=0;trial<256;trial++){
    let total=0,high=0,dd=0;
    for(let i=0;i<n;i+=block){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const start=Math.floor(seed/4294967296*(n-block+1));
      for(let j=0;j<block && i+j<n;j++){
        total+=values[start+j];high=Math.max(high,total);dd=Math.max(dd,high-total);
      }
    }
    means.push(total/n);drawdowns.push(dd);
  }
  means.sort((a,b)=>a-b);drawdowns.sort((a,b)=>a-b);
  return {...out,status:means[243]<0?'persistent-loss':means[12]<=0?'uncertain':'positive-sample',
    block,iterations:256,meanP05Usd:means[12],meanP95Usd:means[243],drawdownP95Usd:drawdowns[243]};
}
