const WebSocket = require('ws');
const cdpUrl = process.argv[2];
const filePath = process.argv[3];
let msgId = 0;
const pending = new Map();
let globalSid = null;
let globalWs = null;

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
  globalWs = ws;
  ws.on('message', (data) => {
    try {
      const resp = JSON.parse(data.toString());
      if (resp.id && pending.has(resp.id)) {
        const {resolve, reject} = pending.get(resp.id);
        pending.delete(resp.id);
        if (resp.error) reject(new Error(JSON.stringify(resp.error)));
        else resolve(resp.result);
      } else if (resp.method === 'Page.fileChooserOpened') {
        console.error('FILE CHOOSER OPENED:', JSON.stringify(resp.params));
        // Handle file chooser with the requested file
        send(globalWs, 'Page.handleFileChooser', {action: 'accept', files: [filePath], frameId: resp.params.frameId}, globalSid)
          .then(() => console.error('File chooser handled!'))
          .catch(e => console.error('handleFileChooser ERR:', e.message));
      }
    } catch(e) {}
  });
  
  await new Promise(r => ws.once('open', r));
  
  const tgts = await send(ws, 'Target.getTargets');
  const pageTargets = tgts.targetInfos.filter(t => t.type === 'page');
  const target = pageTargets.find(t => t.url.includes('localhost:3000')) || pageTargets[0];
  const attached = await send(ws, 'Target.attachToTarget', {targetId: target.targetId, flatten: true});
  const sid = attached.sessionId;
  globalSid = sid;
  console.error('Session:', sid);
  
  await send(ws, 'Page.enable', {}, sid);
  await send(ws, 'Page.setInterceptFileChooserDialog', {enabled: true}, sid);
  console.error('File chooser intercept enabled');
  
  // Get button box
  const evalRes = await send(ws, 'Runtime.evaluate', {
    expression: `(function(){
      var btn = document.querySelector("[class*='border-dashed'] button");
      if (!btn) return 'NO_BTN';
      var r = btn.getBoundingClientRect();
      return JSON.stringify({x: r.x + r.width/2, y: r.y + r.height/2});
    })()`,
    returnByValue: true
  }, sid);
  const box = JSON.parse(evalRes.result.value);
  console.error('Button center:', box);
  
  // Dispatch mouse: move, press, release (real click)
  await send(ws, 'Input.dispatchMouseEvent', {type: 'mouseMoved', x: box.x, y: box.y}, sid);
  await new Promise(r => setTimeout(r, 100));
  await send(ws, 'Input.dispatchMouseEvent', {type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1, buttons: 1}, sid);
  await new Promise(r => setTimeout(r, 50));
  await send(ws, 'Input.dispatchMouseEvent', {type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1, buttons: 0}, sid);
  console.error('Mouse click dispatched');
  
  // Wait for state update
  await new Promise(r => setTimeout(r, 4000));
  
  // Check state
  const stateRes = await send(ws, 'Runtime.evaluate', {
    expression: `JSON.stringify({drop: !!document.querySelector("[class*='border-dashed']"), workspace: !!document.querySelector("[class*='bg-gradient-to-br']"), btns: Array.from(document.querySelectorAll('button')).filter(function(b){return b.offsetParent!==null}).map(function(b){return b.textContent.trim().substring(0,40)}).filter(function(t){return t}).slice(0,25)})`,
    returnByValue: true
  }, sid);
  console.error('STATE:', stateRes.result.value);
  
  ws.close();
  process.exit(0);
})().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
