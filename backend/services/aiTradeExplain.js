async function aiTradeExplain(ctx, payload) {
  const tradeId = payload.tradeId;
  if (!tradeId) throw new Error('Hiányzó trade azonosító.');

  const trade = (ctx.state.closedTrades || []).find(t => t.tradeId === tradeId)
    || (ctx.state.openPositions ? Object.values(ctx.state.openPositions).find(t => t.tradeId === tradeId) : null);

  if (!trade) throw new Error('A megadott trade nem található.');

  const nyitott = !trade.closedAt;
  const pnlSzoveg = nyitott
    ? 'Ez a pozíció még nyitott, ezért a végleges eredmény még nem ismert.'
    : `A kötés eredménye ${Number(trade.pnl || 0).toFixed(2)} volt.`;

  const szoveg =
    `A ${trade.symbol} szimbólumhoz tartozó ${trade.side === 'BUY' ? 'vételi' : 'eladási / short'} ügylet elemzése. `
    + `Belépő ár: ${Number(trade.entry || 0).toFixed(2)}. `
    + (trade.exit ? `Kilépő ár: ${Number(trade.exit || 0).toFixed(2)}. ` : '')
    + `Méret: ${Number(trade.size || 0).toFixed(6)}. `
    + `Tőzsde: ${trade.venue || 'ismeretlen'}. `
    + (trade.stopLoss ? `Stop loss: ${Number(trade.stopLoss || 0).toFixed(2)}. ` : '')
    + (trade.takeProfit ? `Take profit: ${Number(trade.takeProfit || 0).toFixed(2)}. ` : '')
    + (trade.allocationMultiplier ? `Tőkeallokációs szorzó: ${Number(trade.allocationMultiplier).toFixed(2)}x. ` : '')
    + (trade.estimatedSlippagePct ? `Becsült slippage: ${(Number(trade.estimatedSlippagePct)*100).toFixed(4)}%. ` : '')
    + pnlSzoveg + ' '
    + (trade.reason ? `A lezárás oka: ${trade.reason}. ` : '')
    + `A rendszer ezt a kötést risk-alapú méretezéssel és automatikus védelemmel kezelte.`;

  return { tradeId, szoveg };
}

module.exports = { aiTradeExplain };

function canonicalExplanationJSON(value) {
  if(Array.isArray(value))return value.map(canonicalExplanationJSON);
  if(value && typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonicalExplanationJSON(value[key])]));
  return value;
}

// #62: immutable audit projection, not an execution or promotion permission.
function buildDecisionExplanation(decision = {}, context = {}) {
  const crypto=require('node:crypto'),r=decision.routing || {},f=decision.features || {};
  const finite=x=>x!==null && x!==undefined && x!=='' && Number.isFinite(Number(x))?Number(x):null;
  const safe=(x,n=120)=>typeof x==='string'?x.slice(0,n):null;
  const blockers=[...new Set([...(context.phase==='risk'?[]:(Array.isArray(r.entryGateBlockers)?r.entryGateBlockers:[])),...(Array.isArray(context.blockers)?context.blockers:[])].filter(x=>typeof x==='string').map(x=>x.slice(0,180)))].slice(0,20);
  const gates=[];
  const add=(code,value,threshold,unit)=>{value=finite(value);threshold=finite(threshold);gates.push({code,value,threshold,unit,status:value===null || threshold===null?'unknown':value>=threshold?'threshold-met':'threshold-not-met'});};
  add('signal-edge',r.combinedEdge,r.requiredEdge,'score');
  add('cost-coverage',r.costCoverageRatio,r.requiredCostCoverage,'ratio');
  add('direction-persistence',r.directionalPersistencePct,r.requiredPersistencePct,'%');
  add('trend-alignment',r.trendAlignmentPct,r.requiredAlignmentPct,'%');
  const phase=['signal','risk','exit'].includes(context.phase)?context.phase:'signal';
  const side=safe(decision.side,10) || 'HOLD';
  const outcome=phase==='exit'?'closed':phase==='risk'?(context.approved===true && blockers.length===0?'risk-approved':'risk-blocked'):side==='HOLD'?'hold':'signal-only';
  const memory=f.regimeMemory || {};
  const body={schemaVersion:1,decisionId:safe(decision.id,100),orderId:safe(context.orderId,100),phase,outcome,
    at:safe(context.at || decision.time,40),mode:safe(context.mode || decision.mode,20),venue:safe(decision.marketSnapshot?.venueKey || decision.marketSnapshot?.venue || decision.venue,30),
    symbol:safe(decision.symbol,40),side,regime:safe(f.regime || decision.regime,40),strategy:safe(decision.strategy || f.venueAgent?.selectedStrategy || decision.strategyKey,80),
    confidencePct:finite(decision.confidence),blockers,gates,signalBlockers:(Array.isArray(r.entryGateBlockers)?r.entryGateBlockers:[]).filter(x=>typeof x==='string').slice(0,20).map(x=>x.slice(0,180)),
    market:{snapshotId:safe(decision.marketSnapshot?.id,100),source:safe(decision.marketSnapshot?.source,40),bindingVerified:decision.marketBinding?.ok===true},
    experience:{samples:finite(memory.samples),scope:Array.isArray(memory.scope)?memory.scope.slice(0,4).map(x=>safe(x,60)):null,replayIds:Array.isArray(memory.replayIds)?memory.replayIds.filter(x=>typeof x==='string').slice(0,20).map(x=>x.slice(0,100)):[]},
    experimentId:safe(decision.appliedExperimentId,100),exitReason:safe(context.exitReason,180),realizedNetPnl:phase==='exit'?finite(context.netPnl):null,
    tradingAuthority:false,riskIncreaseEligible:false};
  const checksum=crypto.createHash('sha256').update(JSON.stringify(canonicalExplanationJSON(body))).digest('hex');
  return {...body,id:'explain_'+checksum.slice(0,24),checksum};
}
function verifyDecisionExplanation(explanation) {
  try {
    if(!explanation || explanation.schemaVersion!==1 || !Array.isArray(explanation.gates) || !Array.isArray(explanation.blockers))return false;
    if(JSON.stringify(explanation).length>16000)return false;
    const {id,checksum,...body}=explanation;
    const expected=require('node:crypto').createHash('sha256').update(JSON.stringify(canonicalExplanationJSON(body))).digest('hex');
    return checksum===expected && id==='explain_'+expected.slice(0,24) && body.tradingAuthority===false && body.riskIncreaseEligible===false;
  }catch{return false;}
}

Object.assign(module.exports,{buildDecisionExplanation,verifyDecisionExplanation});
