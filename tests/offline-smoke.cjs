'use strict';
if (process.env.NEXUS_SMOKE_CHILD === '1') {
  // This preload is only used by the isolated smoke child. No external I/O is allowed.
  const blocked = () => { throw new Error('offline smoke: outbound network disabled'); };
  require('node:https').request = blocked;
  require('node:https').get = blocked;
  require('node:http').request = blocked;
  require('node:http').get = blocked;
  global.fetch = async () => { throw new Error('offline smoke: outbound fetch disabled'); };
} else {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const net = require('node:net');
  const { spawn } = require('node:child_process');
  const assert = require('node:assert/strict');
  (async () => {
    const root = path.resolve(__dirname, '..');
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-smoke-'));
    for (const file of ['server.js', 'version.json', 'package.json', 'frontend', 'backend', 'infra']) {
      fs.cpSync(path.join(root, file), path.join(temp, file), { recursive: true });
    }
    const port = await new Promise(resolve => {
      const socket = net.createServer();
      socket.listen(0, '127.0.0.1', () => { const p = socket.address().port; socket.close(() => resolve(p)); });
    });
    const startChild=()=>spawn(process.execPath, ['--require', __filename, path.join(temp, 'server.js')], {
      cwd: temp, windowsHide: true,
      env: { SystemRoot: process.env.SystemRoot, TEMP: os.tmpdir(), TMP: os.tmpdir(),
        PORT: String(port), NEXUS_SMOKE_CHILD: '1', NEXUS_DEFAULT_MODE: 'paper',
        NEXUS_ALLOW_LIVE: 'false', NEXUS_LIVE_REAL_SUBMIT: 'false', NEXUS_TESTNET_REAL_SUBMIT: 'false',
        NEXUS_MARKET_WS_ENABLED: 'false', NEXUS_PUBLIC_EDGE_FEEDS:'false', NEXUS_MARKET_CONTINUITY_HARD_DISABLE: 'true',
        NEXUS_HISTORICAL_WALKFORWARD_SEED_ENABLED: 'false', NEXUS_AUTONOMOUS_ALWAYS_ON: 'false',
        NEXUS_CONTINUOUS_AUTONOMY: 'false', NEXUS_RECOVERY_AUTOSTART_AFTER_RESTART: 'false',
        NEXUS_SAFE_STAGING_AUTO_RESUME: 'false' }
    });
    let child=startChild();
    let log = ''; child.stdout.on('data', b => { log += b; }); child.stderr.on('data', b => { log += b; });
    try {
      const headlessMs=Number(process.env.NEXUS_SMOKE_HEADLESS_MS || 0);
      const started=Date.now();if(headlessMs>0)await new Promise(r=>setTimeout(r,headlessMs));
      assert.equal(child.exitCode,null,log);
      let ready = false;
      for (let i = 0; i < 60; i++) {
        try { const r = await fetch(`http://127.0.0.1:${port}/healthz`, { signal: AbortSignal.timeout(1000) }); if (r.ok) { ready = true; break; } } catch {}
        if (child.exitCode !== null) throw new Error(log);
        await new Promise(r => setTimeout(r, 200));
      }
      assert.ok(ready, log);
      for (const route of ['/healthz', '/api/diagnostics/download', '/api/operations/metrics', '/api/database/setup', '/api/portfolio/financial-summary', '/api/strategy/scorecard', '/api/incidents', '/metrics', '/api/version', '/api/deployment', '/api/health', '/api/dashboard/bootstrap', '/api/dashboard/read-state', '/api/ai/explanations', '/api/dashboard/state', '/api/portfolio/venue-capital', '/api/portfolio/supervisor-ai',
    '/api/portfolio/venue-agents', '/api/portfolio/agent-performance', '/api/strategy/shadow-lab', '/api/strategy/champion-challenger', '/api/models/registry', '/api/models/durability', '/api/learning/regime-memory', '/api/execution/authority', '/api/portfolio/risk-2', '/api/strategy/evolution', '/api/strategy/graph', '/api/market/edge-feeds', '/api/strategy/counterfactual', '/api/strategy/paper-experiments', '/api/market/patterns', '/api/strategy/benchmark', '/']) {
        const r = await fetch(`http://127.0.0.1:${port}${route}`, { signal: AbortSignal.timeout(10000) });
        assert.equal(r.status, 200, route);
        const body = await r.text(); assert.ok(body.length > 0, route);
        if(route==="/api/market/patterns"){assert.equal(JSON.parse(body).result.audit.tradingEvidence,false);}
        if(route==="/api/diagnostics/download"){assert.ok("blockedBy" in JSON.parse(body).outbox);assert.ok(Number.isInteger(JSON.parse(body).outbox.total));assert.ok(Number.isInteger(JSON.parse(body).verifiedClosedSinceStartInCache));assert.match(r.headers.get("content-disposition"),/attachment/);assert.equal(JSON.parse(body).tables.length,3);assert.doesNotMatch(body,/password|apiKey|secret|certificate|postgres:\/\//i);}
        console.log(`OK ${route} (${body.length} characters)`);
      }
      const baseline=await (await fetch(`http://127.0.0.1:${port}/api/dashboard/bootstrap`)).json();
      assert.equal(baseline.stateEnvelope.kind,'bootstrap');assert.ok(baseline.deployment);assert.ok(baseline.modules);assert.ok(baseline.exchanges);assert.ok(baseline.financialSummary);assert.equal(baseline.secrets,undefined);assert.equal(baseline.paperSimulation.readModelVersion,1);assert.equal(baseline.paperSimulation.totalClosedTrades,baseline.metrics.closedTrades);assert.equal(baseline.liveReadiness.safety.orderSubmitGuard,true);
      const safeState=await (await fetch(`http://127.0.0.1:${port}/api/dashboard/read-state`)).json();assert.equal(safeState.stateEnvelope.kind,'full');assert.equal(safeState.paperSimulation.totalClosedTrades,safeState.metrics.closedTrades);
      const explanationList=await (await fetch(`http://127.0.0.1:${port}/api/ai/explanations`)).json();assert.equal(explanationList.tradingAuthority,false);assert.ok(Array.isArray(explanationList.explanations));
      const incidentList=await (await fetch(`http://127.0.0.1:${port}/api/incidents`)).json();assert.equal(incidentList.detailProjection,'bounded-no-raw-context-v24');
      const venueJob=await fetch(`http://127.0.0.1:${port}/api/operations/diagnostics`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"kind":"exchange-test","venue":"binance"}'});assert.equal(venueJob.status,202);
      const venueId=(await venueJob.json()).job.id;let venueResult;
      for(let i=0;i<60;i++){venueResult=await (await fetch(`http://127.0.0.1:${port}/api/operations/diagnostics/${venueId}`)).json();if(venueResult.job.status==='completed')break;await new Promise(r=>setTimeout(r,50));}
      assert.equal(venueResult.job.status,'completed');assert.equal(venueResult.result.ok,false);assert.equal(venueResult.result.error,'venue_not_configured');
      const malformedVenue=await fetch(`http://127.0.0.1:${port}/api/operations/diagnostics`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"kind":"exchange-test","venue":"not-a-venue"}'});assert.equal(malformedVenue.status,400);
      const regimeReplay=await (await fetch(`http://127.0.0.1:${port}/api/learning/regime-memory?venue=binance&symbol=BTC%2FUSDT&regime=RANGE&mode=paper`)).json();
      assert.equal(regimeReplay.ok,true);assert.equal(regimeReplay.replay.tradingAuthority,false);assert.equal(regimeReplay.replay.samples,0);
      assert.equal((await fetch(`http://127.0.0.1:${port}/api/learning/regime-memory?asOfMs=999999999999999`)).status,400);
      const setup=await (await fetch(`http://127.0.0.1:${port}/api/database/setup`)).json();
      assert.equal(setup.setup.connectionVerified,false);assert.equal(setup.setup.migrationVerified,false);
      assert.ok(Array.isArray(setup.setup.checks));
      const financial=await (await fetch(`http://127.0.0.1:${port}/api/portfolio/financial-summary`)).json();
      assert.equal(financial.summary.realWithdrawalAllowed,false);assert.equal(financial.summary.rows.length,4);
      const scorecardRequests = Array.from({length:6},()=>fetch(`http://127.0.0.1:${port}/api/strategy/scorecard`));
      const responsive=await fetch(`http://127.0.0.1:${port}/healthz`,{signal:AbortSignal.timeout(2000)});assert.equal(responsive.status,200);
      for(const response of await Promise.all(scorecardRequests)){assert.equal(response.status,200);assert.equal((await response.json()).strategyScorecard.authority,'observe-only');}
      const jobPost = await fetch(`http://127.0.0.1:${port}/api/operations/diagnostics`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({kind:'readonly'}) });
      assert.equal(jobPost.status,202);
      const accepted = await jobPost.json(); assert.ok(accepted.job.id);
      let diagnostic;
      for(let i=0;i<80;i++) {
        diagnostic = await (await fetch(`http://127.0.0.1:${port}/api/operations/diagnostics/${accepted.job.id}`, {signal:AbortSignal.timeout(2000)})).json();
        if(diagnostic.job.status==='completed')break;
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      assert.equal(diagnostic.job.status,'completed'); assert.notEqual(diagnostic.result.livePrivateAuthSummary?.ok,true);
      const badJob=await fetch(`http://127.0.0.1:${port}/api/operations/diagnostics`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"kind":"submit-live-order"}'});assert.equal(badJob.status,400);
      const badAck=await fetch(`http://127.0.0.1:${port}/api/incidents/acknowledge`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"id":"missing"}'});assert.equal(badAck.status,404);
      const malformed=await fetch(`http://127.0.0.1:${port}/api/operations/diagnostics`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{'});assert.ok(malformed.status>=400);assert.equal(child.exitCode,null);
      const stream = await fetch(`http://127.0.0.1:${port}/events`, {signal:AbortSignal.timeout(5000)});
      const reader=stream.body.getReader();let first='';const decoder=new TextDecoder();while(!first.includes('\n\n')){const part=await reader.read();if(part.done)break;first+=decoder.decode(part.value,{stream:true});assert.ok(first.length<2000000);}
      const hello=first.split('\n').find(x=>x.startsWith('data: '));assert.ok(hello,first);assert.equal(JSON.parse(hello.slice(6)).payload.stateEnvelope.kind,'bootstrap');await reader.cancel();
      const metadata=await (await fetch(`http://127.0.0.1:${port}/api/deployment`)).json();
      const expected=require('../backend/services/supabasePersistence').releaseIdentity(root,{});
      assert.equal(metadata.version,expected.version);assert.equal(metadata.sourceFingerprint,expected.sourceFingerprint);
      assert.equal(metadata.commit,null);assert.equal(metadata.databaseConnectionVerified,null);
      const info=await (await fetch(`http://127.0.0.1:${port}/api/version`)).json();assert.equal(info.deployment.version,expected.version);
      const dashboard=await (await fetch(`http://127.0.0.1:${port}/api/dashboard/state`)).json();assert.equal(dashboard.deployment.version,expected.version);assert.equal(dashboard.stateEnvelope.kind,'full');assert.ok(dashboard.stateEnvelope.revision>=1);
      const replay=await (await fetch(`http://127.0.0.1:${port}/api/strategy/counterfactual`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json();
      assert.equal(replay.skipped,true);assert.equal(replay.liveAuthority,false);assert.equal(replay.reason,'insufficient-own-public-quotes');
      const noTrial=await fetch(`http://127.0.0.1:${port}/api/models/revalidation`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"id":"missing"}'});
      assert.equal(noTrial.status,409);assert.equal((await noTrial.json()).reason,'retired-model-required');
      const authority=await (await fetch(`http://127.0.0.1:${port}/api/execution/authority`)).json();
      assert.equal(authority.liveRealSubmit,false);
      const risk=await (await fetch(`http://127.0.0.1:${port}/api/portfolio/risk-2`)).json();
      assert.equal(risk.equityPolicy.stress.robust,false);assert.equal(risk.equityPolicy.qualified,false);assert.ok(risk.equityPolicy.riskMultiplier<=1);
      const retrain=await (await fetch(`http://127.0.0.1:${port}/api/learning/retrain`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json();
      assert.ok(retrain.result?.skipped,retrain.result?.reason);
      if(headlessMs>=35000){const paper=await (await fetch(`http://127.0.0.1:${port}/api/strategy/paper-experiments`)).json();assert.equal(paper.lastTick?.ok,true);assert.equal(paper.liveAuthority,false);assert.ok(Array.isArray(paper.entries));}
      child.kill();await new Promise(resolve=>child.once('exit',resolve));
      child=startChild();child.stdout.on('data',b=>{log+=b;});child.stderr.on('data',b=>{log+=b;});
      let restarted=false;for(let i=0;i<60;i++){try{const r=await fetch(`http://127.0.0.1:${port}/healthz`,{signal:AbortSignal.timeout(1000)});if(r.ok){restarted=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}assert.ok(restarted,log);
      const afterRestart=await (await fetch(`http://127.0.0.1:${port}/api/strategy/paper-experiments`)).json();assert.equal(afterRestart.liveAuthority,false);assert.deepEqual(afterRestart.entries,[]);
      console.log(`Isolated offline startup/restart passed; headless before first request ${headlessMs}ms, actual duration ${Date.now()-started}ms; no exchange or database connectivity tested.`);
    } finally {
      child.kill();
      await new Promise(resolve => { if (child.exitCode !== null) resolve(); else child.once('exit', resolve); });
      // Delete only the exact temporary directory created above, after the child has stopped.
      if (path.dirname(temp) !== path.resolve(os.tmpdir()) || !path.basename(temp).startsWith('nexus-smoke-')) throw new Error('unexpected temp path');
      fs.rmSync(temp, { recursive: true, force: true });
    }
  })().catch(error => { console.error(error); process.exitCode = 1; });
}
