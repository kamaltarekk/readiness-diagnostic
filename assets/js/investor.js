/* Investor read-only review. Loads a founder's exported JSON file (drag/drop
   or file picker), or ?id= from this browser's localStorage. Hides founder
   notes. Recomputes scores from the answers as an integrity check. */
(function () {
  "use strict";
  var ST = IRDX.storage, R = IRDX.render, S = IRDX.scoring;

  function param(name) { return new URLSearchParams(location.search).get(name); }

  function renderSubmission(sub) {
    // Re-derive scores so the investor never trusts a stale/edited score blob.
    sub.scores = S.computeAll(sub.answers || {});
    sub.evidence = sub.evidence || {};
    var root = document.getElementById("app");
    var p = sub.profile || {};
    var head = "<div class='card'><div class='pillar-head'>" +
      "<h3>Investor Review — " + R.esc(p.startup_name) + "</h3><span class='readonly-note'>READ-ONLY</span></div>" +
      "<p class='muted'>" + R.esc(p.industry) + " · Stage: " + R.esc(p.stage) + " · Revenue today: " + R.esc(p.revenue_today) +
      " · Previous funding: " + R.esc(p.previous_funding) + (p.previous_funding === "Other" && p.previous_funding_other ? " (" + R.esc(p.previous_funding_other) + ")" : "") +
      " · Fundraising 12m: " + R.esc(p.fundraise_12m) + "</p>" +
      R.dashboard(sub, { investor: true }) +
      "<div class='btn-row' style='margin-top:18px'><button class='btn btn-primary' id='btn-pdf'>⬇ Download PDF report</button></div>" +
      "<p class='help' style='display:inline-block;margin-top:12px'>You are viewing the founder's status, format, confidence and uploaded evidence. Founder written explanations are not shown here — detailed data is available on request.</p>" +
      "</div>";
    root.innerHTML = head + R.reviewTables(sub, { investor: true });
    document.getElementById("btn-pdf").addEventListener("click", function () { IRDX.pdf.generate(sub); });
  }

  function loadFile(file) {
    var r = new FileReader();
    r.onload = function () {
      try {
        var sub = JSON.parse(r.result);
        if (!sub.answers || !sub.profile) throw new Error("Not a valid submission file.");
        renderSubmission(sub);
      } catch (e) {
        alert("Could not read that file: " + e.message);
      }
    };
    r.readAsText(file);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var id = param("id");
    if (id) {
      var local = ST.get(id);
      if (local) { renderSubmission(local); return; }
    }
    // Show the loader UI
    var root = document.getElementById("app");
    root.innerHTML =
      "<div class='card'><div class='pillar-head'><h3>Investor Review</h3><span class='readonly-note'>READ-ONLY</span></div>" +
      "<p class='muted'>Load the founder's exported <b>investor file</b> (.json) to review their assessment.</p>" +
      "<div id='dropzone' class='evidence' style='text-align:center;padding:34px;cursor:pointer'>" +
        "<label class='upload' for='jsonfile' style='cursor:pointer'>📂 Choose submission file</label>" +
        "<input type='file' id='jsonfile' accept='.json,application/json' style='display:none'>" +
        "<p class='help-inline' style='margin-top:10px'>…or drag &amp; drop the .json file here</p>" +
      "</div></div>";

    var input = document.getElementById("jsonfile");
    var dz = document.getElementById("dropzone");
    input.addEventListener("change", function () { if (input.files[0]) loadFile(input.files[0]); });
    dz.addEventListener("dragover", function (e) { e.preventDefault(); dz.style.background = "#fff2cc"; });
    dz.addEventListener("dragleave", function () { dz.style.background = ""; });
    dz.addEventListener("drop", function (e) {
      e.preventDefault(); dz.style.background = "";
      if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
    });
  });
})();
