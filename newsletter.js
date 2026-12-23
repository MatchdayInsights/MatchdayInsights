/* The weekly email's sign-up box (newsletter.py, Greg, 2026-12: "Build the
   newsletter"). Loaded by app_install.js on the homepage, club pages, the
   day recaps, the track record and the press page. Shows only when
   /newsletter.json names the Buttondown account ({} = not set up yet).
   The form goes straight to Buttondown, which asks the reader to confirm by
   email; nothing is stored on our side. A reader who closes it or signs up
   doesn't see it again on that device. */
(function () {
  var KEY = "mi_nl";
  try { if (localStorage.getItem(KEY)) return; } catch (e) {}
  if (document.getElementById("mi-nl")) return;
  fetch("/newsletter.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
    if (!d || !d.u || !/^[\w.-]+$/.test(d.u)) return;
    var css = "#mi-nl{max-width:720px;margin:28px auto;padding:16px 18px;border:1px solid rgba(127,127,127,.35);border-radius:14px;" +
      "font:15px/1.4 Inter,system-ui,sans-serif;position:relative;box-sizing:border-box}" +
      "#mi-nl b{display:block;font-size:17px;margin-bottom:4px}" +
      "#mi-nl p{margin:0 0 10px;opacity:.8}" +
      "#mi-nl form{display:flex;gap:8px;flex-wrap:wrap}" +
      "#mi-nl input[type=email]{flex:1 1 200px;min-width:0;padding:10px 12px;border-radius:10px;border:1px solid rgba(127,127,127,.45);" +
      "background:transparent;color:inherit;font:inherit}" +
      "#mi-nl button[type=submit]{padding:10px 16px;border:0;border-radius:10px;background:#1f9d55;color:#fff;font:600 15px Inter,system-ui,sans-serif;cursor:pointer}" +
      "#mi-nl .x{position:absolute;top:6px;right:10px;background:none;border:0;color:inherit;opacity:.5;font-size:20px;cursor:pointer}" +
      "@media (max-width:760px){#mi-nl{margin:24px 12px}}";
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var box = document.createElement("div"); box.id = "mi-nl";
    box.innerHTML = '<button class="x" type="button" aria-label="Close">\u00d7</button>' +
      "<b>The week in football, by email</b>" +
      "<p>Every Monday: the ranking's big moves, the week's shocks, how our odds did and the games to watch. Free.</p>" +
      '<form method="post" target="_blank" action="https://buttondown.com/api/emails/embed-subscribe/' + d.u + '">' +
      '<input type="email" name="email" placeholder="Your email" required aria-label="Your email">' +
      '<input type="hidden" name="embed" value="1"><button type="submit">Sign up</button></form>';
    function done() { try { localStorage.setItem(KEY, "1"); } catch (e) {} }
    box.querySelector(".x").addEventListener("click", function () { done(); box.remove(); });
    box.querySelector("form").addEventListener("submit", function () {
      done();
      setTimeout(function () { box.querySelector("p").textContent = "Thanks - check your inbox to confirm."; box.querySelector("form").remove(); }, 50);
    });
    var foot = document.querySelector("footer");
    if (foot && foot.parentNode) foot.parentNode.insertBefore(box, foot);
    else (document.querySelector("main") || document.body).appendChild(box);
  }).catch(function () {});
})();
