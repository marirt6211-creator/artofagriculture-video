// v27 vertical cover from the user's own image (uploads/v27/thumb-base.jpg) + the host + logo.
const { chromium } = require('playwright');
const R = '/home/user/artofagriculture-video', O = R + '/out/th27';
const html = (hx, hy, hw, flip) => `<html><body style="margin:0;width:1080px;height:1920px;overflow:hidden;position:relative">
<img src="file://${R}/uploads/v27/thumb-base.jpg" style="position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover">
<img src="file://${O}/host-point.png" style="position:absolute;left:${hx}px;top:${hy}px;width:${hw}px;transform:scaleX(${flip ? -1 : 1});filter:drop-shadow(0 16px 26px rgba(0,0,0,.55))">
<style>@font-face{font-family:Fredoka;src:url(file://${R}/public/fonts/Fredoka.ttf)}</style>
<div style="position:absolute;right:28px;top:1235px;transform:rotate(-4deg);font-family:Fredoka;font-weight:700;font-size:54px;line-height:1;color:#fff;background:#1f6b2a;border:6px solid #ffe600;border-radius:60px;padding:14px 34px 18px;box-shadow:0 10px 26px rgba(0,0,0,.5);white-space:nowrap;text-shadow:0 3px 0 rgba(0,0,0,.35)">The Shy Plant</div>
<img src="file://${R}/public/brand/aoa-logo.png" style="position:absolute;right:36px;bottom:36px;width:150px;height:150px;filter:drop-shadow(0 4px 12px rgba(0,0,0,.6))">
</body></html>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  require('fs').writeFileSync(O + '/u.html', html(-60, 1180, 560, false));
  await p.goto('file://' + O + '/u.html'); await p.waitForTimeout(400);
  await p.screenshot({ path: `${__dirname}/thumb-C-vertical-user.jpg`, type: 'jpeg', quality: 92 }); await b.close(); })();
