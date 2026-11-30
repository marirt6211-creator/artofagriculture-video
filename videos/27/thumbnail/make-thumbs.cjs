// v27 thumbnails: vertical Shorts cover + horizontal. Host = transparent stills from V27-ThumbHost.
const { chromium } = require('playwright');
const R = '/home/user/artofagriculture-video', O = R + '/out/th27';
const css = `@font-face{font-family:Anton;src:url(file://${R}/public/fonts/Anton-Regular.ttf)}
body{margin:0;overflow:hidden;position:relative;background:#000}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.t{position:absolute;font-family:Anton;line-height:.95;letter-spacing:1px;text-transform:uppercase;color:#fff;text-shadow:0 6px 24px rgba(0,0,0,.85),0 2px 4px rgba(0,0,0,.9)}
.p{color:#ff9fd2;text-shadow:0 0 34px rgba(243,127,191,.75),0 6px 24px rgba(0,0,0,.85)}
.pill{position:absolute;font-family:Anton;letter-spacing:2px;color:#fff;background:rgba(10,22,12,.75);border:5px solid #c8f08a;border-radius:60px;padding:8px 34px 12px}
.logo{position:absolute;filter:drop-shadow(0 4px 12px rgba(0,0,0,.6))}
.host{position:absolute;filter:drop-shadow(0 14px 24px rgba(0,0,0,.55))}
.ring{position:absolute;border:9px solid #fff;border-radius:50%;box-shadow:0 0 30px rgba(255,255,255,.8)}
.panel{position:absolute;overflow:hidden;border-radius:26px;border:6px solid #fbf7ee;box-shadow:0 14px 34px rgba(0,0,0,.6)}
.panel img{position:absolute;height:100%;left:50%;transform:translateX(-50%)}
.tag{position:absolute;left:14px;top:12px;font-family:Anton;font-size:38px;color:#0d1a0f;background:#fbf7ee;border-radius:12px;padding:0 14px 4px}`;
const logo = (s) => `<img class="logo" src="file://${R}/public/brand/aoa-logo.png" style="${s}">`;
const V = {
 'A-vertical': [1080, 1920, `<img class="bg" src="file://${R}/public/v27/footage/handflower.jpg" style="object-position:50% 40%;transform:scale(1.06)">
  <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.65) 0%,rgba(0,0,0,.1) 30%,rgba(0,0,0,0) 55%,rgba(0,0,0,.55) 100%)"></div>
  <div class="t" style="left:0;right:0;top:80px;text-align:center;font-size:150px">THIS PLANT<br>CAN <span class="p">FEEL</span><br>YOUR TOUCH!</div>
  <img class="host" src="file://${O}/host-surprised.png" style="left:-70px;top:1170px;width:560px">
  <div class="pill" style="right:60px;top:1560px;font-size:72px">THE SHY PLANT</div>
  ${logo('width:150px;height:150px;right:40px;top:1720px')}`],
 'B-horizontal': [1280, 720, `<img class="bg" src="file://${O}/open.jpg" style="filter:blur(18px) brightness(.45);transform:scale(1.1)">
  <div class="panel" style="left:40px;top:250px;width:370px;height:430px"><img src="file://${O}/open.jpg"><div class="tag">BEFORE</div></div>
  <div class="panel" style="left:500px;top:250px;width:370px;height:430px;border-color:#ff9fd2"><img src="file://${O}/closed.jpg"><div class="tag" style="background:#ff9fd2">1 TOUCH</div></div>
  <svg style="position:absolute;left:412px;top:418px;filter:drop-shadow(0 4px 10px rgba(0,0,0,.7))" width="90" height="100" viewBox="0 0 90 100"><path d="M10 20 L60 50 L10 80 Z" fill="#c8f08a" stroke="#0d1a0f" stroke-width="6" stroke-linejoin="round"/></svg>
  <div class="t" style="left:40px;top:40px;font-size:100px">IT CAN <span class="p">FEEL</span> YOUR TOUCH!</div>
  <img class="host" src="file://${O}/host-surprised.png" style="left:880px;top:200px;width:430px">
  ${logo('width:110px;height:110px;right:24px;top:24px')}`],
};
(async () => { const b = await chromium.launch();
 for (const [k, [w, h, html]] of Object.entries(V)) { const p = await b.newPage({ viewport: { width: w, height: h } });
  require('fs').writeFileSync(O + '/t.html', `<html><head><style>${css}</style></head><body style="width:${w}px;height:${h}px">${html}</body></html>`);
  await p.goto('file://' + O + '/t.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  await p.screenshot({ path: `${__dirname}/thumb-${k}.jpg`, type: 'jpeg', quality: 92 }); await p.close(); }
 await b.close(); })();
