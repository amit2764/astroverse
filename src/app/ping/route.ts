/** A deliberately boring page: no framework bundle, no storage, no fonts, no
 *  CSS features newer than 2019. It exists to separate "Telegram cannot open
 *  anything on this domain" from "the app bundle is the problem". */
const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>ping</title>
<style>
  body { margin: 0; background: #f7f2e8; color: #241c15;
         font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
         padding: 24px 20px; font-size: 17px; line-height: 1.6; }
  h1 { font-size: 22px; margin: 0 0 12px; }
  p { margin: 0 0 10px; }
  .k { color: #6f6155; font-size: 14px; }
  #ok { font-size: 28px; margin: 0 0 16px; }
</style>
</head>
<body>
<h1>ok</h1>
<p class="k">AstroVerse ping page. If you can read this inside Telegram, the domain, the
mini app link and the WebView all work, and the fault is in the app bundle.</p>
<p class="k">Static HTML, no framework, no storage, no webfonts.</p>
<p class="k" id="sdk">Telegram SDK: waiting</p>
<p class="k" id="plat">Platform: unknown</p>
<p class="k" id="init">initData: unknown</p>
<p class="k" id="ua"></p>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<script>
  (function () {
    var sdk = document.getElementById("sdk");
    var plat = document.getElementById("plat");
    var init = document.getElementById("init");
    document.getElementById("ua").textContent = navigator.userAgent;
    var tg = window.Telegram && window.Telegram.WebApp;
    if (!tg) { sdk.textContent = "Telegram SDK: not present"; return; }
    sdk.textContent = "Telegram SDK: loaded";
    try { tg.ready(); } catch (e) { sdk.textContent += " (ready threw)"; }
    try { tg.expand(); } catch (e) { sdk.textContent += " (expand threw)"; }
    plat.textContent = "Platform: " + (tg.platform || "unknown") + " · version " + (tg.version || "unknown");
    init.textContent = "initData: " + (tg.initData ? tg.initData.length + " chars" : "empty");
  })();
</script>
</body>
</html>`;

export function GET() {
  return new Response(HTML, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    },
  });
}
