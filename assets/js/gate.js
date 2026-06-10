/* Lightweight password gate for the investor page.
 *
 * IMPORTANT — this is a *deterrent*, not real security. A static site has no
 * server, so the check runs in the browser: a determined person can read the
 * source or open the JSON file directly. It keeps casual visitors out of the
 * investor view. For true server-enforced protection, upgrade the Netlify plan
 * (Pro) and use built-in site password / SSO. Note also that the founder's data
 * lives in the exported JSON file they share — not on this site.
 *
 * The password is stored only as a SHA-256 hash (the literal password is not in
 * the source). Auth is remembered for the browser tab (sessionStorage).
 */
(function () {
  "use strict";
  var PASSWORD_SHA256 = "171c7aa12cfab1471aacb419cc402d63d082881f182c21b72639672f2c0e0726";
  var KEY = "irdx_gate_ok";

  if (sessionStorage.getItem(KEY) === "1") return;

  // Build a full-screen overlay immediately so content isn't shown first.
  var ov = document.createElement("div");
  ov.id = "irdx-gate";
  ov.setAttribute("style",
    "position:fixed;inset:0;z-index:9999;background:linear-gradient(120deg,#161149,#1f1a5e 70%);" +
    "display:flex;align-items:center;justify-content:center;padding:20px;");
  ov.innerHTML =
    "<div style='background:#fff;border-radius:14px;max-width:420px;width:100%;padding:28px;" +
    "box-shadow:0 12px 40px rgba(0,0,0,.35);font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif'>" +
      "<div style='display:flex;align-items:center;gap:10px;margin-bottom:6px'>" +
        "<span style='width:5px;height:28px;background:#f5b921;border-radius:3px;display:inline-block'></span>" +
        "<h2 style='margin:0;color:#161149;font-size:1.15rem'>Investor access</h2></div>" +
      "<p style='color:#6b6b80;font-size:.88rem;margin:6px 0 16px'>This review area is password protected. " +
      "Enter the password the founder shared with you.</p>" +
      "<input id='irdx-gate-pw' type='password' placeholder='Password' autocomplete='off' " +
        "style='width:100%;padding:11px 12px;border:1px solid #e2e3ec;border-radius:8px;font-size:1rem;box-sizing:border-box'>" +
      "<div id='irdx-gate-err' style='color:#c0392b;font-size:.82rem;margin-top:8px;display:none'>Incorrect password.</div>" +
      "<button id='irdx-gate-btn' style='margin-top:14px;width:100%;border:none;border-radius:10px;padding:12px;" +
        "background:#f5b921;color:#3a2c00;font-weight:700;font-size:.95rem;cursor:pointer'>Unlock review</button>" +
    "</div>";

  function mount() {
    document.body.appendChild(ov);
    document.documentElement.style.overflow = "hidden";
    var input = document.getElementById("irdx-gate-pw");
    var btn = document.getElementById("irdx-gate-btn");
    var err = document.getElementById("irdx-gate-err");
    input.focus();

    function sha256Hex(str) {
      if (window.crypto && window.crypto.subtle) {
        var bytes = new TextEncoder().encode(str);
        return window.crypto.subtle.digest("SHA-256", bytes).then(function (buf) {
          return Array.prototype.map.call(new Uint8Array(buf), function (b) {
            return b.toString(16).padStart(2, "0");
          }).join("");
        });
      }
      return Promise.reject(new Error("crypto.subtle unavailable (use https)"));
    }

    function attempt() {
      sha256Hex(input.value).then(function (h) {
        if (h === PASSWORD_SHA256) {
          sessionStorage.setItem(KEY, "1");
          document.documentElement.style.overflow = "";
          ov.remove();
        } else {
          err.style.display = "block";
          input.value = ""; input.focus();
        }
      }).catch(function () {
        err.textContent = "Cannot verify password in this context — open the site over HTTPS.";
        err.style.display = "block";
      });
    }

    btn.addEventListener("click", attempt);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") attempt(); });
  }

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
