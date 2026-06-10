/* Founder results dashboard. Loads the submission from localStorage by ?id=,
   renders the dashboard + review table, and wires PDF / JSON / CSV export
   and the investor share file. */
(function () {
  "use strict";
  var ST = IRDX.storage, R = IRDX.render;

  function param(name) { return new URLSearchParams(location.search).get(name); }

  document.addEventListener("DOMContentLoaded", function () {
    var id = param("id");
    var sub = id ? ST.get(id) : null;
    var root = document.getElementById("app");
    if (!sub) {
      root.innerHTML = "<div class='card center'><h2 style='color:var(--navy)'>Submission not found</h2>" +
        "<p class='muted'>This dashboard reads from this browser's local storage. If you're on a different device, open the investor view and load the exported JSON file instead.</p>" +
        "<a class='btn btn-primary' href='index.html'>Back home</a></div>";
      return;
    }

    var head = "<div class='card'><div class='pillar-head'><h3>Readiness Dashboard — " + R.esc(sub.profile.startup_name) + "</h3>" +
      "<span class='muted'>" + R.esc(sub.profile.industry) + " · " + R.esc(sub.profile.stage) + "</span></div>" +
      R.dashboard(sub, { investor: false }) +
      "<div class='btn-row' style='margin-top:20px'>" +
        "<button class='btn btn-primary' id='btn-pdf'>⬇ Download PDF report</button>" +
        "<button class='btn btn-navy' id='btn-json'>Export JSON</button>" +
        "<button class='btn btn-navy' id='btn-csv'>Export CSV</button>" +
        "<button class='btn btn-navy' id='btn-share'>Download investor file</button>" +
      "</div>" +
      "<p class='help' style='display:inline-block;margin-top:12px'>This is a static app with no server: your data stays in this browser. Send the <b>investor file</b> (JSON) to share your results — the investor opens it in the read-only review.</p>" +
      "</div>";

    root.innerHTML = head + R.reviewTables(sub, { investor: false });

    document.getElementById("btn-pdf").addEventListener("click", function () { IRDX.pdf.generate(sub); });
    document.getElementById("btn-json").addEventListener("click", function () {
      ST.download(slug(sub) + ".json", ST.exportBlob(sub));
    });
    document.getElementById("btn-csv").addEventListener("click", function () {
      ST.download(slug(sub) + ".csv", new Blob([ST.toCsv(sub)], { type: "text/csv" }));
    });
    document.getElementById("btn-share").addEventListener("click", function () {
      ST.download(slug(sub) + "_investor.json", ST.exportBlob(sub));
    });
  });

  function slug(sub) { return (sub.profile.startup_name || "readiness").replace(/[^a-z0-9]+/gi, "_").toLowerCase(); }
})();
