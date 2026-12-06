const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, "..");
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server = http.createServer((request,response) => {
  const url = new URL(request.url,'http://localhost');
  const pathname = url.pathname;
  const file = path.resolve(root,'.'+decodeURIComponent(pathname));
  if (!file.startsWith(root + path.sep) || !(path.extname(file) in types)) { response.writeHead(404).end(); return; }
  fs.readFile(file,(error,content) => {
    if (error) response.writeHead(404).end();
    else {
      const fixture = pathname === '/builder.html' && url.searchParams.has('without-dialog');
      const body = fixture ? content.toString().replace(/<dialog\b[^>]*id="cart-success-dialog"[^>]*>[\s\S]*?<\/dialog>/, '') : content;
      response.writeHead(200, {'Content-Type':types[path.extname(file)]}).end(body);
    }
  });
});
const {spawn} = require('node:child_process');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mixora-builder-qa-'));
const edge = spawn(process.env.MIXORA_QA_EDGE ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
  '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--disable-background-networking', '--remote-debugging-port=0',
  '--user-data-dir=' + path.join(dir, 'profile'), 'about:blank',
], {stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true});
let edgeErrors = '';
edge.stderr.on('data', data => { edgeErrors += data; });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function main() {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const baseURL = 'http://127.0.0.1:'+server.address().port+'/';
  const activePort = path.join(dir, 'profile', 'DevToolsActivePort');
  for (let i = 0; i < 120 && !fs.existsSync(activePort); i++) {
    if (edge.exitCode !== null) throw new Error(edgeErrors || 'Edge stopped');
    await wait(125);
  }
  if (!fs.existsSync(activePort)) throw new Error(edgeErrors || 'Edge did not open DevTools');
  let port;
  for (let i=0;i<40&&!port;i++) {
    try { port = fs.readFileSync(activePort,'utf8').split(/\r?\n/)[0]; } catch (error) {
      if (!['ENOENT','EBUSY','EPERM'].includes(error.code)) throw error;
    }
    if (!port) await wait(100);
  }
  if (!port) throw new Error('DevTools port unavailable');
  const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  const ws = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve);
    ws.addEventListener('error', reject);
  });
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', ({data}) => {
    const msg = JSON.parse(data);
    if (!pending.has(msg.id)) return;
    const [resolve, reject] = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  });
  const cdp = (method, params = {}) => new Promise((resolve,reject) => {
    const requestId = ++id;
    pending.set(requestId, [resolve, reject]);
    ws.send(JSON.stringify({id: requestId, method, params}));
  });
  const evaluate = async expression => {
    const {result, exceptionDetails} = await cdp('Runtime.evaluate', {expression, awaitPromise:true, returnByValue:true});
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || expression);
    return result.value;
  };
  async function open(name) {
    const url = new URL(name,baseURL).href;
    await cdp('Page.navigate', {url});
    for (let i = 0; i < 100; i++) {
      if (await evaluate("location.href === " + JSON.stringify(url) + " && document.readyState === 'complete'")) break;
      await wait(125);
    }
    await evaluate('Promise.race([document.fonts.ready.then(() => true),new Promise(r => setTimeout(r, 2000))])');
  }

  const errors = [];
  ws.addEventListener('message', ({data}) => {
    const msg = JSON.parse(data);
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description);
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') errors.push(msg.params.entry.text);
  });
  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Log.enable');
  const q = selector => 'document.querySelector(' + JSON.stringify(selector) + ')';
  const valueOf = (selector, property) => evaluate(q(selector) + '?.' + property);
  const expect = async (selector, expected) => assert.equal(await valueOf(selector, 'textContent'), expected, selector);
  const attr = (selector, attribute) => evaluate(q(selector) + '.getAttribute(' + JSON.stringify(attribute) + ')');
  const active = () => valueOf('.builder-step:not([hidden])', 'id');
  const step = () => '.builder-step:not([hidden]) ';
  const setWidth = width => cdp('Emulation.setDeviceMetricsOverride', {width,height:1000,deviceScaleFactor:1,mobile:false});

  async function click(selector) {
    let target = q(selector);
    const [x,y] = await evaluate('(() => { const e = ' + target + '; if (!e) throw new Error("Missing " + ' + JSON.stringify(selector) + '); e.scrollIntoView({block:"center",behavior:"instant"}); const r=e.getBoundingClientRect(); const x=r.x+r.width/2,y=r.y+r.height/2; if (!e.contains(document.elementFromPoint(x,y))) throw new Error("Obstructed " + e.outerHTML.slice(0,180)); return [x,y]; })()');
    await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
    await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
  }

  const codes = {ArrowUp:38,ArrowDown:40,ArrowLeft:37,ArrowRight:39,Home:36,End:35,Escape:27,Enter:13,Tab:9,' ':32};
  async function press(key) {
    const params = { key, windowsVirtualKeyCode:codes[key] };
    await cdp('Input.dispatchKeyEvent',{type:'rawKeyDown', ...params});
    if (key === 'Enter') await cdp('Input.dispatchKeyEvent',{type:'char',key,text:'\r',unmodifiedText:'\r',windowsVirtualKeyCode:13});
    if (key === ' ') await cdp('Input.dispatchKeyEvent',{type:'char',key,text:' ',unmodifiedText:' ',windowsVirtualKeyCode:32});
    await cdp('Input.dispatchKeyEvent',{type:'keyUp', ...params});
  }
  const focus = selector => evaluate(q(selector) + '.focus()');
  const nav = selector => click(step() + selector);
  const next = () => nav('[data-builder-next]');
  const back = () => nav('[data-builder-back]');
  const preview = (type, value) => expect(step() + '.preview-attribute:has(.preview-icon--' + type + ') strong', value);
  const radio = (name,value) => nav('label:has(input[name="'+name+'"][value="'+value+'"])');
  const dropdown = type => step() + '[data-dropdown="' + type + '"]';
  const trigger = type => dropdown(type) + ' .dropdown-field';
  const select = async (type, value) => {
    await click(trigger(type));
    assert.equal(await attr(trigger(type),'aria-expanded'),'true');
    await click(dropdown(type) + ' [data-value="'+value+'"]');
    assert.equal(await attr(trigger(type),'aria-expanded'),'false');
  };

  async function verifyLayout(width, vertical = false) {
    const m = await evaluate('(() => {' +
      'const rect = e => {const b=e.getBoundingClientRect();return {x:b.x,w:b.width,right:b.right,top:b.top,bottom:b.bottom};};' +
      'const step = document.querySelector(".builder-step:not([hidden])"); const shell=step.querySelector(".builder-shell"); const form=step.querySelector(".builder-form"); const preview=step.querySelector(".builder-preview"); const faq=step.querySelector(".faq-panel"); const footer=document.querySelector(".builder-footer-main");' +
      'const controls=[...form.querySelectorAll("button:not(.dropdown-option), .lot-group, .blend-card, .format-card, .roast-card, .package-card, .ratio-input, .name-input")].filter(e=>e.getClientRects().length&&!e.closest("[popover]"));' +
      'const formBox=rect(form); return {viewport:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,shell:rect(shell),form:formBox,preview:rect(preview),footer:rect(footer),faq:faq?rect(faq):null,clipped:controls.filter(e=>{const b=rect(e);return b.x<formBox.x||b.right>formBox.right||b.bottom>formBox.bottom+1;}).map(e=>e.className),' +
      'stages:[...document.querySelectorAll(".builder-step")].every(s=>s===step?!s.inert:s.hidden&&s.inert)};})()');
    const gutter = width <= 769 ? 16 : 48;
    assert.equal(m.viewport,width);
    assert.equal(m.scrollWidth,width,JSON.stringify(m));
    for (const region of [m.shell,m.footer,...m.faq?[m.faq]:[]]) {
      assert.equal(region.x,gutter,JSON.stringify(m));
      assert.equal(region.w,width-2*gutter);
    }
    if (!vertical) assert.equal(m.form.right,m.preview.x);
    else assert.ok(m.form.bottom<=m.preview.top+1);
    assert.deepEqual(m.clipped,[]);
    assert.ok(m.stages);
    if (width === 1440) assert.deepEqual([m.form.w,m.preview.w],[784,560]);
    if (m.faq) assert.ok(m.faq.top >= m.shell.bottom-1 && m.footer.top >= m.faq.bottom-1);
    return m;
  }

  const dialog = '#cart-success-dialog';
  const add = '[data-builder-add-to-cart]';
  const raw = () => evaluate('localStorage.getItem("mixora.cart.v1")');
  const saved = async () => JSON.parse(await raw()) ?? [];
  const price = (selector) => valueOf(selector,'textContent').then(text=>Number(text.replace(/[\s\u20b4]/g,'').replace(',','.')));
  const estimate = () => price(step()+'[data-price="estimate"]');
  const pause = () => wait(75);
  const pass = (id, result) => console.log(`PASS ${id} — ${result}`);
  async function until(expression) {
    for(let attempt=0;attempt<100;attempt++) {
      if(await evaluate(expression)) return;
      await pause();
    }
    throw new Error('Timed out: '+expression);
  }
  async function reloadPage() {
    const previousDocument = await evaluate('performance.timeOrigin');
    const {identifier} = await cdp('Page.addScriptToEvaluateOnNewDocument', {
      // Register at load so the cart's pageshow refresh runs before the marker.
      source: `window.addEventListener('load', () => {
        window.addEventListener('pageshow', () => { window.__mixoraQaPageShown = true; }, {once: true});
      }, {once: true});`,
    });
    try {
      await cdp('Page.reload', {ignoreCache:true});
      await until(`performance.timeOrigin !== ${previousDocument} && window.__mixoraQaPageShown === true`);
    } finally {
      await cdp('Page.removeScriptToEvaluateOnNewDocument', {identifier});
    }
  }
  async function navigateBy(selector,path,hash='') {
    await click(selector);
    await until('location.pathname==="/'+path+'" && location.hash==='+JSON.stringify(hash)+' && document.readyState!=="loading"');
    if(path==='builder.html') await until('document.querySelector("#step-01 .lot-card") !== null');
  }
  async function checkNavigation(page,selector,mobile=false) {
    await setWidth(mobile?390:1440);
    await open(page);
    if(mobile) {
      await click('button[aria-controls="mobile-navigation-drawer"]');
      await wait(350);
    }
    assert.equal(await attr(selector,'href'),'builder.html');
    await navigateBy(selector,'builder.html');
    await until('document.querySelector("#step-01 .lot-card") !== null');
    assert.equal(await active(),'step-01');
  }
  async function checkSaveFailure(mode, message) {
    if(mode==='corrupt') await evaluate('localStorage.setItem("mixora.cart.v1","not JSON")');
    if(mode==='write') await evaluate('window.originalStorageMethod=Storage.prototype.setItem; Storage.prototype.setItem=function(key,value){if(key==="mixora.cart.v1")throw new DOMException("Full storage","QuotaExceededError");return originalStorageMethod.call(this,key,value);}');
    if(mode==='read') await evaluate('window.originalStorageMethod=Storage.prototype.getItem;Storage.prototype.getItem=function(key){if(key==="mixora.cart.v1")throw new DOMException("Blocked storage","SecurityError");return originalStorageMethod.call(this,key);}');
    await click(add);
    await until('document.getElementById("checkout-status").textContent.includes('+JSON.stringify(message)+')');
    assert.equal(await valueOf(dialog,'open'),false);
    assert.equal(await valueOf(add,'disabled'),false);
    if(mode==='corrupt') {
      assert.equal(await raw(),'not JSON');
      await evaluate('localStorage.removeItem("mixora.cart.v1")');
    } else {
      await evaluate('Storage.prototype.'+(mode==='write'?'setItem':'getItem')+'=window.originalStorageMethod');
      assert.equal(await raw(),null);
    }
  }

  await cdp('Emulation.setScrollbarsHidden',{hidden:true});
  for(const selector of [
    '#primary-navigation a[href="builder.html"]',
    '.hero .actions .pill-dark',
    'main .text-link[href="builder.html"]',
    'footer a[href="builder.html"]',
  ]) await checkNavigation('index.html',selector);
  await checkNavigation('index.html','#mobile-navigation-drawer nav a[href="builder.html"]',true);
  for(const selector of ['#primary-navigation a[href="builder.html"]','footer a[href="builder.html"]']) await checkNavigation('contact.html',selector);
  await checkNavigation('contact.html','#mobile-navigation-drawer nav a[href="builder.html"]',true);
  await checkNavigation('builder.html','#primary-navigation a[href="builder.html"]');
  await checkNavigation('builder.html','footer a[href="builder.html"]');
  pass('B01','Ten existing desktop/mobile Create links delivered the user to Builder Step 01');

  await setWidth(1440);
  await open('cart.html');
  await open('builder.html#step-05');
  assert.equal(await active(),'step-03');
  assert.equal(await raw(),null);
  await open('builder.html');
  await verifyLayout(1440);
  assert.equal(await estimate(),390);
  await focus(trigger('country'));
  await press('ArrowDown');
  assert.equal(await attr(trigger('country'),'aria-expanded'),'true');
  assert.equal(await evaluate('document.activeElement.textContent'),'Ethiopia');
  await press('Escape');
  assert.equal(await attr(trigger('country'),'aria-expanded'),'false');
  assert.equal(await evaluate('document.activeElement.matches(".dropdown-field")'),true);
  await select('country','brazil');
  assert.equal(await estimate(),330);
  await preview('origin','Brazil');
  await select('country','colombia');
  assert.equal(await estimate(),360);
  await select('country','ethiopia');
  await nav('summary');
  assert.equal(await valueOf(step()+'details','open'),true);
  await nav('summary');
  await focus('#step-01 input[name="lot-step-1"]:checked');
  await press('ArrowDown');
  assert.equal(await valueOf('#step-01 input[name="lot-step-1"]:checked','value'),'ethiopia-b');
  assert.equal(await cssOrDisplay('#step-01 .lot-card:has(input:checked) .radio-control','outlineWidth'),'3px');
  assert.equal(await estimate(),420);
  await preview('processing','Natural');
  pass('B02','Country options, FAQ, radio arrows, Escape focus return, focus outline and 390/330/360/420 ₴ estimates');
  await next();
  await next();
  assert.equal(await active(),'step-02');
  assert.match(await valueOf(step()+'.step-error','textContent'),/different second lot/);
  await radio('blend-type','single-origin');
  assert.equal(await estimate(),420);
  assert.equal(await valueOf(step()+'.ratio-section','hidden'),true);
  await radio('blend-type','custom-blend');
  await radio('lot-step-2','colombia');
  const range = '#step-02 .ratio-input';
  await focus(range);
  await press('Home');
  assert.equal(await valueOf(range,'value'),'1');
  assert.equal(await estimate(),390.6);
  await press('End');
  assert.equal(await valueOf(range,'value'),'99');
  assert.equal(await estimate(),449.4);
  for (const [input,value] of [['garbage','50'],['-500','1'],['1000','99'],['60','60']]) {
    await evaluate('(() => {const e='+q(range)+';e.value='+JSON.stringify(input)+';e.dispatchEvent(new Event("input",{bubbles:true}));})()');
    assert.equal(await valueOf(range,'value'),value);
    assert.equal(await valueOf('#step-02 .ratio-heading strong','textContent'),value+'% / '+(100-Number(value))+'%');
  }
  for(let i=0;i<5;i++) await press('ArrowRight');
  assert.equal(await estimate(),429);
  pass('B03','Single/custom modes, second lot and 1/99% keyboard limits; malformed range sanitized; 65/35% = 429 ₴');
  await next();
  await next();
  assert.equal(await active(),'step-03');
  assert.match(await valueOf(step()+'.step-error','textContent'),/roast level/);
  await radio('roast','medium');
  assert.equal(await estimate(),449);
  await next();
  await next();
  assert.equal(await active(),'step-04');
  assert.match(await valueOf(step()+'.step-error','textContent'),/coffee format/);
  pass('B04','Missing second lot, roast, or format stopped Continue; direct Step 05 URL landed on Step 03');
  await radio('format','whole-bean');
  await select('brewing','pour-over');
  await radio('format','ground-coffee');
  assert.equal(await cssOrDisplay('#step-04 .brewing-section','display'),'none');
  await radio('format','whole-bean');
  assert.equal(await attr('#step-04 [data-value="pour-over"]','aria-selected'),'true');
  await radio('package','500g');
  assert.equal(await estimate(),898);
  await next();
  assert.equal(await active(),'step-05');
  assert.equal(await valueOf(add,'disabled'),false);
  assert.equal(await valueOf('#checkout-status','textContent'),'');
  await focus('.name-input');
  const name = '<i>Night & Dawn</i>';
  await cdp('Input.insertText',{text:name});
  await back();
  assert.equal(await valueOf('#step-04 input[name="package"]:checked','value'),'500g');
  assert.equal(await attr('#step-04 [data-value="pour-over"]','aria-selected'),'true');
  await back();
  assert.equal(await valueOf('#step-03 input[name="roast"]:checked','value'),'medium');
  await back();
  assert.equal(await valueOf(range,'value'),'65');
  assert.equal(await valueOf('#step-02 input[name="lot-step-2"]:checked','value'),'colombia');
  await back();
  assert.equal(await valueOf('#step-01 input[name="lot-step-1"]:checked','value'),'ethiopia-b');
  for(let index=1;index<=4;index++) await next();
  assert.equal(await valueOf('.name-input','value'),name);
  assert.equal(await price('[data-price="total"]'),898);
  pass('B05','Back/Continue preserved both lots, ratio, roast, format, brewing, package and entered name');
  const components = [];
  for (const type of ['beansCost','blendFee','roastFee','formatFee']) components.push(await price('[data-price="'+type+'"]'));
  assert.deepEqual(components,[798,60,40,0]);
  assert.equal(components.reduce((sum,amount)=>sum+amount,0),await price('[data-price="total"]'));
  assert.equal(await valueOf('[data-price="packageMultiplier"]','textContent'),'500g (×2)');
  pass('B06','Step 05 breakdown 798 + 60 + 40 + 0 = 898 ₴ at 500 g');
  await checkSaveFailure('write','could not be saved');
  await checkSaveFailure('read','Allow site storage');
  await checkSaveFailure('corrupt','saved cart could not be read');
  pass('B07','Quota, storage access and malformed JSON blocked success; saved data preserved');

  await evaluate('(() => {const button=document.querySelector("[data-builder-add-to-cart]");button.click();button.click();button.click();})()');
  await until(q(dialog)+'.open');
  const firstItems = await saved();
  assert.equal(firstItems.length,1);
  const {id:itemId,...mix}=firstItems[0];
  assert.ok(itemId);
  assert.deepEqual(mix,{name,blendType:'custom-blend',lots:[{id:'ethiopia-b',name:'Ethiopia \u2014 Lot B',percentage:65},{id:'colombia',name:'Colombia',percentage:35}],roast:'Medium',format:'Whole Bean',brewingMethod:'Pour-over',packageGrams:500,unitPrice:89800,quantity:1});
  assert.equal(await evaluate('document.activeElement.id'),'cart-success-title');
  assert.equal(await valueOf('#cart-success-title','textContent'),'Your mix is in the cart!');
  pass('B08','Three immediate Add calls produced one persisted mix before confirmation');
  await navigateBy(dialog+' a[href="cart.html"]','cart.html');
  await until('document.querySelectorAll("[data-cart-id]").length===1');
  assert.equal(await valueOf('.cart-item h2','textContent'),name);
  assert.equal(await evaluate('Boolean(document.querySelector(".cart-item h2 i"))'),false);
  assert.match(await valueOf('.cart-item dl','textContent'),/Colombia \(35%\).*Medium.*Whole Bean.*Pour-over.*500 g/);
  assert.equal(await price('[data-cart-unit-price]'),898);
  assert.equal(await price('[data-cart-total]'),898);
  await reloadPage();
  await until('document.querySelector(".cart-item h2")?.textContent==='+JSON.stringify(name));
  assert.deepEqual(await saved(),firstItems);
  assert.equal(await price('[data-cart-total]'),898);
  pass('B09','Go to cart displayed exact stored options, safe literal name, and 898 ₴ after reload');
  for(const value of [0,-1,1.5,'','abc','1e99']) {
    await evaluate('(() => {const q=document.querySelector("[data-cart-quantity]");q.value='+JSON.stringify(value)+';q.dispatchEvent(new Event("change",{bubbles:true}));})()');
    assert.match(await valueOf('[data-cart-error]','textContent'),/whole quantity/);
    assert.equal(await valueOf('[data-cart-quantity]','value'),'1');
  }
  await evaluate('(() => {const q=document.querySelector("[data-cart-quantity]");q.value=Number.MAX_SAFE_INTEGER;q.dispatchEvent(new Event("change",{bubbles:true}));})()');
  await until('document.querySelector("[data-cart-error]").textContent.includes("smaller quantity")');
  assert.equal((await saved())[0].quantity,1);
  assert.equal(await valueOf('[data-cart-quantity]','value'),'1');
  assert.equal(await price('[data-cart-total]'),898);
  await focus('[data-cart-quantity]');
  await press('ArrowUp');
  await until('document.querySelector("[data-cart-total]").textContent.replace(/\\s/g,"")==="1796\u20b4"');
  assert.equal((await saved())[0].quantity,2);
  assert.equal(await price('[data-cart-line-total]'),1796);
  pass('B10','Invalid quantities rejected, overflow rejected, keyboard quantity 2 saved and reconciled to 1,796 ₴');

  await navigateBy('#primary-navigation a[href="builder.html"]','builder.html');
  await next();
  await radio('blend-type','single-origin');
  await next();
  await radio('roast','light');
  await next();
  await radio('format','ground-coffee');
  assert.equal(await cssOrDisplay('#step-04 .brewing-section','display'),'none');
  await next();
  assert.equal(await valueOf('.name-input','value'),'');
  assert.equal(await price('[data-price="total"]'),400);
  await click(add);
  await until(q(dialog)+'.open');
  const both = await saved();
  assert.equal(both.length,2);
  assert.deepEqual(both[0],{...firstItems[0],quantity:2});
  assert.equal(both[1].unitPrice,40000);
  assert.equal(both[1].brewingMethod,null);
  assert.deepEqual(both[1].lots,[{id:'ethiopia-a',name:'Ethiopia \u2014 Lot A',percentage:100}]);
  assert.equal(await cssOrDisplay('html','overflowY'),'hidden');
  await press('Tab');
  assert.equal(await evaluate('document.activeElement.getAttribute("href")'),'cart.html');
  await press('Tab');
  assert.equal(await evaluate('document.activeElement.getAttribute("href")'),'index.html#products');
  await press('Tab');
  assert.equal(await evaluate('document.activeElement.getAttribute("href")'),'cart.html');
  await click('#cart-success-title');
  assert.equal(await valueOf(dialog,'open'),true);
  await press('Escape');
  await until('!'+q(dialog)+'.open && document.activeElement.matches("[data-builder-add-to-cart]")');
  assert.notEqual(await cssOrDisplay('html','overflowY'),'hidden');
  await evaluate(q(dialog)+'.showModal()');
  await wait(240);
  await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:12,y:15,button:'left',clickCount:1});
  await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:12,y:15,button:'left',clickCount:1});
  await until('!'+q(dialog)+'.open && document.activeElement.matches("[data-builder-add-to-cart]")');
  await evaluate(q(dialog)+'.showModal()');
  await navigateBy(dialog+' a[href="index.html#products"]','index.html','#products');
  await until('document.querySelector("[data-cart-badge]")?.textContent==="3"');
  pass('B11','Modal trapped Tab, stayed open on inside click, closed via Escape/backdrop, restored focus and opened shopping');
  await navigateBy('header [data-cart-link]','cart.html');
  await until('document.querySelectorAll("[data-cart-id]").length===2');
  assert.equal(await price('[data-cart-total]'),2196);

  await setWidth(390);
  assert.equal(await evaluate('document.documentElement.scrollWidth'),390);
  await click('header button[aria-controls="mobile-navigation-drawer"]');
  assert.equal(await attr('header button[aria-controls="mobile-navigation-drawer"]','aria-expanded'),'true');
  assert.equal(await attr('#mobile-navigation-drawer nav a[href="builder.html"]','href'),'builder.html');
  await wait(350);
  await click('[data-drawer-close]');
  await wait(350);
  await click('.cart-item:first-child [data-cart-remove]');
  await until('document.querySelectorAll("[data-cart-id]").length===1');
  assert.equal(await price('[data-cart-total]'),400);
  await click('.cart-item [data-cart-remove]');
  await until('!document.querySelector("[data-cart-empty]").hidden');
  assert.deepEqual(await saved(),[]);
  assert.equal(await valueOf('[data-cart-summary]','hidden'),true);
  await reloadPage();
  await until('document.querySelector("[data-cart-empty]") && !document.querySelector("[data-cart-empty]").hidden');
  await navigateBy('[data-cart-empty] a','builder.html');
  pass('B12','Second mix preserved first item; total 2,196 ₴, then 400 ₴ after removal, then empty after reload; cart fits 390 px');
  await evaluate('localStorage.setItem("mixora.cart.v1",JSON.stringify([{id:"broken"}]))');
  await navigateBy('header [data-cart-link]','cart.html');
  await until('document.querySelector("[data-cart-error]").textContent.includes("could not be read")');
  assert.equal(await raw(),'[{"id":"broken"}]');
  assert.equal(await valueOf('[data-cart-empty]','hidden'),true);
  await evaluate('localStorage.removeItem("mixora.cart.v1")');
  pass('B13','Cart rejected incomplete JSON record without rewriting it or presenting a misleading empty state');

  function cssOrDisplay(selector, property) {
    return evaluate('getComputedStyle('+q(selector)+')['+JSON.stringify(property)+']');
  }
  const exceptions = errors.filter(error=>error && !/^Failed to load resource/.test(error));
  assert.deepEqual(exceptions,[]);
  pass('B14','No uncaught page JavaScript exceptions in the ordinary workflows above');

  async function audit(id, check) {
    try {
      const actual = await check();
      pass(id,actual);
    } catch (error) {
      process.exitCode = 1;
      console.error(`FAIL ${id} — ${error.message}`);
    }
  }

  await audit('B15',async () => {
    await setWidth(390);
    await open('builder.html?qa=mobile-menu');
    const menu = 'header button[aria-controls="mobile-navigation-drawer"]';
    await click(menu);
    const observed = [await attr(menu,'aria-expanded'),await evaluate('Boolean(document.getElementById("mobile-navigation-drawer"))')];
    assert.deepEqual(observed,['true',true],'expected an open menu with a real target; observed '+JSON.stringify(observed));
    assert.equal(await evaluate('document.activeElement.matches("[data-drawer-close]")'),true);
    assert.equal(await attr('#mobile-navigation-drawer a[href="builder.html"]','href'),'builder.html');
    await press('Escape');
    assert.equal(await attr(menu,'aria-expanded'),'false');
    assert.equal(await evaluate(q(menu)+' === document.activeElement'),true);
    return 'Shared mobile menu opens, contains the Builder link and restores focus on Escape';
  });

  await audit('B16',async () => {
    await setWidth(1440);
    await open('builder.html?qa=desktop-search');
    const search = 'header button[aria-label="Search coffee blends"]';
    await focus(search);
    await press('Enter');
    const observed = [await attr(search,'aria-expanded'),await evaluate('Boolean(document.querySelector("[data-desktop-search-panel]"))')];
    assert.deepEqual(observed,['true',true],'expected a keyboard-opened search panel; observed '+JSON.stringify(observed));
    assert.equal(await evaluate('document.activeElement.id'),'desktop-product-search');
    await cdp('Input.insertText',{text:'citrus'});
    assert.equal(await attr('#desktop-search-results [data-search-result]','href'),'index.html#product-citrus-bloom');
    await press('Escape');
    assert.equal(await attr(search,'aria-expanded'),'false');
    assert.equal(await evaluate(q(search)+' === document.activeElement'),true);
    return 'Shared desktop search opens by keyboard, filters the catalog and restores focus on Escape';
  });

  await audit('B17',async () => {
    await open('builder.html?qa=invalid-lot');
    await evaluate('window.qaErrors=[];window.addEventListener("error",e=>qaErrors.push(e.message));const e=document.querySelector("#step-01 input[name=lot-step-1]:not(:checked)");e.value="qa-unknown";e.click();');
    const messages = await evaluate('window.qaErrors');
    assert.deepEqual(messages,[],'a malformed lot control produced '+JSON.stringify(messages));
    assert.equal(await valueOf('#step-01 input[name="lot-step-1"]:checked','value'),'ethiopia-a');
    return 'Malformed lot ignored and previous selection retained';
  });

  await audit('B18',async () => {
    const before = errors.length;
    await open('builder.html?without-dialog');
    const observed = {
      lots:await evaluate('document.querySelectorAll("#step-01 .lot-card").length'),
      errors:errors.slice(before).filter(message=>message&&!/^Failed to load resource/.test(message)),
    };
    assert.deepEqual(observed,{lots:2,errors:[]},'missing dialog prevented Builder startup: '+JSON.stringify(observed));
    await next();
    await next();
    await radio('roast','medium');
    await next();
    await radio('format','ground-coffee');
    await next();
    assert.equal(await active(),'step-05');
    assert.equal(await price('[data-price="total"]'),426);
    assert.equal(await valueOf(add,'disabled'),true);
    assert.match(await valueOf('#checkout-status','textContent'),/Add to cart is unavailable/);
    assert.deepEqual(errors.slice(before).filter(message=>message&&!/^Failed to load resource/.test(message)),[]);
    return 'All five steps and pricing work without the dialog; Add is disabled with a clear status';
  });

  await audit('B19',async () => {
    const corruptItem = {...both[1],roast:'Unknown roast',format:'Unknown format'};
    await evaluate('localStorage.setItem("mixora.cart.v1",'+JSON.stringify(JSON.stringify([corruptItem]))+')');
    await open('cart.html?qa=invalid-options');
    const observed = [await valueOf('[data-cart-error]','textContent'),await valueOf('.cart-item dl','textContent')];
    assert.match(observed[0],/could not be read/,'cart accepted invalid saved options: '+JSON.stringify(observed));
    const badValues = [
      {roast:'Unknown roast'},
      {format:'Unknown format'},
      {lots:[{...both[1].lots[0],id:'unknown-lot'}]},
      {format:'Whole Bean',brewingMethod:'Unknown brewer'},
      {brewingMethod:'Espresso machine'},
    ];
    for (const [index,patch] of badValues.entries()) {
      const payload = JSON.stringify([both[0],{...both[1],...patch}]);
      await evaluate('localStorage.setItem("mixora.cart.v1",'+JSON.stringify(payload)+')');
      await open('cart.html?qa=invalid-option-'+index);
      assert.match(await valueOf('[data-cart-error]','textContent'),/could not be read/);
      assert.equal(await raw(),payload);
    }
    return 'Unsupported stored lots, roasts, formats and brewers rejected without overwriting saved items';
  });

  const burstPoint = async () => evaluate('(() => {const e='+q(add)+';window.scrollTo({top:e.getBoundingClientRect().top+scrollY-(innerHeight-116),behavior:"instant"});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];})()');
  await audit('B20',async () => {
    await open('builder.html?qa=cart-click-burst');
    await evaluate('localStorage.removeItem("mixora.cart.v1")');
    await next();
    await next();
    await radio('roast','medium');
    await next();
    await radio('format','ground-coffee');
    await next();
    assert.equal(await price('[data-price="total"]'),426);
    const [x,y] = await burstPoint();
    assert.equal(await evaluate(q(add)+'.contains(document.elementFromPoint('+x+','+y+'))'),true);
    await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});
    for (let index=0;index<10;index++) {
      // Changing the click target can reset the browser's click count.
      await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
      await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
      await wait(70);
    }
    const items = await saved();
    assert.equal(items.length,1,'ten pointer clicks saved '+items.length+' items');
    assert.equal(items[0].unitPrice,42600);
    assert.equal(items[0].quantity,1);
    assert.equal(await valueOf(dialog,'open'),true,'click burst must not dismiss or navigate the modal');
    assert.ok(await evaluate(q(dialog)+'.getBoundingClientRect().bottom<'+y),'the saved Add position must hit the backdrop');
    return 'Ten real pointer clicks at the original Add location saved one 426 ₴ item and kept its modal open';
  });

  await audit('B21',async () => {
    const [first] = await saved();
    await press('Escape');
    await until('!'+q(dialog)+'.open && document.activeElement.matches("[data-builder-add-to-cart]")');
    await wait(600);
    await click(add);
    await until(q(dialog)+'.open');
    const items = await saved();
    assert.equal(items.length,2);
    assert.deepEqual(items[0],first);
    assert.notEqual(items[1].id,first.id);
    assert.deepEqual(items[1],{...first,id:items[1].id});
    return 'A later deliberate click added the same configured mix as a separate item and preserved the first';
  });

  await audit('B22',async () => {
    assert.deepEqual(errors.filter(error=>error && !/^Failed to load resource/.test(error)),[]);
    return 'No uncaught JavaScript errors across the full browser suite';
  });

  ws.close();
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{edge.kill();server.close();});




