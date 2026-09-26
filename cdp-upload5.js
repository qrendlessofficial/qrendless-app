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
  
  // Call input.click() directly via Runtime.evaluate - this should open the file dialog
  console.error('Calling input.click()...');
  const clickRes = await send(ws, 'Runtime.evaluate', {
    expression: `(function(){
      var fi = document.querySelector('input[type=file]');
      fi.style.display = 'block';
      fi.click();
      return 'clicked';
    })()`,
    returnByValue: true
  }, sid);
  console.error('Click result:', clickRes.result.value);
  
  // Wait for file chooser
  await new Promise(r => setTimeout(r, 2000));
  
  // Check state
  const stateRes = await send(ws, 'Runtime.evaluate', {
    expression: `JSON.stringify({drop: !!document.querySelector("[class*='border-dashed']"), btns: Array.from(document.querySelectorAll('button')).filter(function(b){return b.offsetParent!==null}).map(function(b){return b.textContent.trim().substring(0,40)}).filter(function(t){return t}).slice(0,25)})`,
    returnByValue: true
  }, sid);
  console.error('STATE:', stateRes.result.value);
  
  ws.close();
  process.exit(0);
})().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
