const WebSocket = require('ws');
const cdpUrl = process.argv[2];
const filePath = process.argv[3];
let msgId = 0;

function send(ws, method, params = {}, sid = null) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    const msg = { id, method, params };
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
  
  const tgts = await send(ws, 'Target.getTargets');
  const pageTargets = tgts.targetInfos.filter(t => t.type === 'page');
  const target = pageTargets.find(t => t.url.includes('localhost:3000')) || pageTargets[0];
  const attached = await send(ws, 'Target.attachToTarget', {targetId: target.targetId, flatten: true});
  const sid = attached.sessionId;
  
  // Enable Page domain to handle file chooser
  await send(ws, 'Page.enable', {}, sid);
  
  // Set up file chooser intercept
  await send(ws, 'Page.setInterceptFileChooserDialog', {enabled: true}, sid);
  console.error('File chooser intercept enabled');
  
  // Get the bounding box of the dropzone's "Select PDF files" button
  const evalRes = await send(ws, 'Runtime.evaluate', {
    expression: `(function(){
      var btn = document.querySelector("[class*='border-dashed'] button");
      if (!btn) return 'NO_BTN';
      var r = btn.getBoundingClientRect();
      return JSON.stringify({x: r.x + r.width/2, y: r.y + r.height/2, w: r.width, h: r.height, text: btn.textContent.trim()});
    })()`,
    returnByValue: true
  }, sid);
  console.error('Button box:', evalRes.result.value);
  
  const box = JSON.parse(evalRes.result.value);
  
  // Dispatch real mouse click on the button
  await send(ws, 'Input.dispatchMouseEvent', {
    type: 'mouseMoved', x: box.x, y: box.y
  });
  await send(ws, 'Input.dispatchMouseEvent', {
    type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1, buttons: 1
  });
  await send(ws, 'Input.dispatchMouseEvent', {
    type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1, buttons: 0
  });
  console.error('Mouse click dispatched');
  
  // Wait a tiny bit for file chooser
  await new Promise(r => setTimeout(r, 200));
  
  // Handle file chooser
  try {
    await send(ws, 'Page.handleFileChooser', {action: 'accept', files: [filePath]}, sid);
    console.error('File chooser handled!');
  } catch(e) {
    console.error('FileChooser err:', e.message);
  }
  
  // Wait for state update
  await new Promise(r => setTimeout(r, 3000));
  
  // Check state
  const stateRes = await send(ws, 'Runtime.evaluate', {
    expression: `JSON.stringify({drop: !!document.querySelector("[class*='border-dashed']"), btns: Array.from(document.querySelectorAll('button')).filter(function(b){return b.offsetParent!==null}).map(function(b){return b.textContent.trim().substring(0,30)}).filter(function(t){return t}).slice(0,15)})`,
    returnByValue: true
  }, sid);
  console.error('State after upload:', stateRes.result.value);
  
  ws.close();
  process.exit(0);
})().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
