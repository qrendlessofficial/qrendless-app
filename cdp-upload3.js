const WebSocket = require('ws');
const cdpUrl = process.argv[2];
const filePath = process.argv[3];
let msgId = 0;
const pending = new Map();

function send(ws, method, params = {}, sid = null) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    const msg = { id, method, params };
    if (sid) msg.sessionId = sid;
    pending.set(id, {resolve, reject});
    ws.send(JSON.stringify(msg));
  });
}

(async () => {
  const ws = new WebSocket(cdpUrl);
  ws.on('message', (data) => {
    try {
      const resp = JSON.parse(data.toString());
      if (resp.id && pending.has(resp.id)) {
        const {resolve, reject} = pending.get(resp.id);
        pending.delete(resp.id);
        if (resp.error) reject(new Error(JSON.stringify(resp.error)));
        else resolve(resp.result);
      } else if (resp.method === 'Page.fileChooserOpened') {
        // Handle file chooser event
        console.error('FILE CHOOSER OPENED:', JSON.stringify(resp.params));
        // Send accept
        send(ws, 'Page.handleFileChooser', {action: 'accept', files: [filePath], frameId: resp.params.frameId}, sid);
      }
    } catch(e) {}
  });
  
  await new Promise(r => ws.once('open', r));
  
  const tgts = await send(ws, 'Target.getTargets');
  const pageTargets = tgts.targetInfos.filter(t => t.type === 'page');
  const target = pageTargets.find(t => t.url.includes('localhost:3000')) || pageTargets[0];
  const attached = await send(ws, 'Target.attachToTarget', {targetId: target.targetId, flatten: true});
  const sid = attached.sessionId;
  console.error('Session:', sid);
  
  // Enable Page
  await send(ws, 'Page.enable', {}, sid);
  await send(ws, 'Page.setInterceptFileChooserDialog', {enabled: true}, sid);
  console.error('File chooser intercept enabled');
  
  // Get button box
  const evalRes = await send(ws, 'Runtime.evaluate', {
    expression: `(function(){
      var btn = document.querySelector("[class*='border-dashed'] button");
      var r = btn.getBoundingClientRect();
      return JSON.stringify({x: r.x + r.width/2, y: r.y + r.height/2});
    })()`,
    returnByValue: true
  }, sid);
  const box = JSON.parse(evalRes.result.value);
  console.error('Box:', box);
  
  // Try dispatching key events or alternative API
  // First, let me see what Input commands are available
  try {
    await send(ws, 'Input.dispatchMouseEvent', {type: 'mouseMoved', x: box.x, y: box.y}, sid);
    console.error('dispatchMouseEvent OK');
  } catch(e) {
    console.error('dispatchMouseEvent ERR:', e.message);
    // Try alternative: Input.dispatchKeyEvent or other
    try {
      await send(ws, 'Input.emulateTouchFromMouseEvent', {type: 'mousePressed', x: box.x, y: box.y, button: 'left', timestamp: Date.now(), deltaSpan: 0, modifiers: 0}, sid);
      console.error('emulateTouch OK');
    } catch(e2) {
      console.error('emulateTouch ERR:', e2.message);
    }
  }
  
  ws.close();
  process.exit(0);
})().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
