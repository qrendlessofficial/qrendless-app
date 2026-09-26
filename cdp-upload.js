const WebSocket = require('ws');
const fs = require('fs');

const cdpUrl = process.argv[2];
const filePath = process.argv[3];
const sessionId = process.argv[4] || null;
let msgId = 0;

function send(ws, method, params = {}, sid = null) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    const msg = { id, method, params };
    if (sid) msg.params.sessionId = undefined; // sessionId goes at top level for some commands
    if (sid) msg.sessionId = sid;
    ws.send(JSON.stringify(msg));
    const handler = (data) => {
      try {
        const resp = JSON.parse(data.toString());
        if (resp.id === id) {
          ws.off('message', handler);
          if (resp.error) reject(new Error(JSON.stringify(resp.error)));
          else resolve(resp.result);
        }
      } catch(e) {}
    };
    ws.on('message', handler);
  });
}

(async () => {
  const ws = new WebSocket(cdpUrl);
  await new Promise(r => ws.once('open', r));
  
  // Get all targets
  const tgts = await send(ws, 'Target.getTargets');
  const pageTargets = tgts.targetInfos.filter(t => t.type === 'page');
  console.error('Page targets:', pageTargets.map(t=>({id:t.targetId,url:t.url})));
  
  // Attach to first localhost:3000 target
  const target = pageTargets.find(t => t.url.includes('localhost:3000')) || pageTargets[0];
  if (!target) { console.error('No page target!'); process.exit(1); }
  
  const attached = await send(ws, 'Target.attachToTarget', {targetId: target.targetId, flatten: true});
  const sid = attached.sessionId;
  console.error('Attached session:', sid);
  
  // Get document
  const doc = await send(ws, 'DOM.getDocument', {depth: 0}, sid);
  const docNode = doc.root;
  
  // Find the file input
  const searchResult = await send(ws, 'DOM.performSearch', {query: 'input[type=file]', includeUserAgentShadowDOM: false}, sid);
  const nodeIds = await send(ws, 'DOM.getSearchResults', {searchId: searchResult.searchId, fromIndex: 0, toIndex: searchResult.resultCount}, sid);
  
  console.error('Found nodes:', nodeIds.nodeIds);
  
  for (const nodeId of nodeIds.nodeIds) {
    try {
      const props = await send(ws, 'DOM.resolveNode', {nodeId}, sid);
      // Try setFiles
      await send(ws, 'DOM.setFileInputFiles', {files: [filePath], nodeId}, sid);
      console.error('setFileInputFiles OK for nodeId:', nodeId);
      
      // Dispatch change event via Runtime.evaluate
      const evalRes = await send(ws, 'Runtime.evaluate', {
        expression: `(function(){var fi=document.querySelector('input[type=file]'); fi.dispatchEvent(new Event('input',{bubbles:true,composed:true})); fi.dispatchEvent(new Event('change',{bubbles:true,composed:true})); return 'dispatched, files='+fi.files.length;})()`,
        returnByValue: true
      }, sid);
      console.error('Eval result:', JSON.stringify(evalRes));
    } catch(e) {
      console.error('Failed for nodeId', nodeId, ':', e.message);
    }
  }
  
  ws.close();
  process.exit(0);
})().catch(e => { console.error('FATAL:', e); process.exit(1); });
