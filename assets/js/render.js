/* Shared rendering for the dashboard + per-pillar review table.
   mode = 'founder' shows Notes; mode = 'investor' hides founder notes. */
(function (global) {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function dashboard(sub, opts) {
    opts = opts || {};
    var D = global.IRDX.data, sc = sub.scores;
    var cards = sc.pillars.map(function (p) {
      return "<div class='score-card'><div class='name'>" + esc(p.name) + "</div>" +
        "<div class='pct'>" + p.score_pct + "%</div>" +
        "<div class='bar'><span style='width:" + p.score_pct + "%'></span></div>" +
        "<span class='conf'>" + (opts.investor ? "Founder confidence" : "Confidence") + ": " +
        (p.avg_confidence == null ? "—" : p.avg_confidence) + " / 5" +
        (opts.investor ? "" : " · weighted " + p.earned + "/" + p.possible) + "</span></div>";
    }).join("");

    return "<div class='gauge-wrap'>" +
      "<div class='gauge' style='--val:" + sc.overall_pct + "'><div class='inner'>" +
        "<div class='num'>" + sc.overall_pct + "%</div><div class='lbl'>Overall readiness</div></div></div>" +
      "<div><span class='band'>" + esc(sc.band) + "</span>" +
        "<p class='muted' style='margin:10px 0 4px'>" + (opts.investor ? "Founder overall confidence" : "Overall confidence") + ": " +
        "<b style='color:var(--blue-help)'>" + (sc.overall_confidence == null ? "—" : sc.overall_confidence) + " / 5</b></p>" +
        "<p class='help' style='display:inline-block'>Confidence (1–5) is reported separately and does not change the score.</p>" +
      "</div></div><div class='score-grid'>" + cards + "</div>";
  }

  function reviewTables(sub, opts) {
    opts = opts || {};
    var founder = !opts.investor;
    var D = global.IRDX.data;
    return D.PILLARS.map(function (p) {
      var ps = sub.scores.pillars.filter(function (x) { return x.pillar_id === p.id; })[0] || {};
      var rows = p.questions.map(function (q) {
        var a = sub.answers[q.id] || {};
        var st = a.status || "";
        var fmt = a.format || "—";
        if (a.format === "Other" && a.format_other) fmt += ": " + esc(a.format_other);
        var files = sub.evidence[q.id] || [];
        var ev;
        if (files.length) {
          ev = "<ul class='evlist'>" + files.map(function (f) {
            return "<li><a href='" + (f.dataUrl || "#") + "' download='" + esc(f.name) + "' target='_blank' rel='noopener'>" + esc(f.name) + "</a></li>";
          }).join("") + "</ul>";
        } else { ev = q.yellow ? "<span class='tag-no'>missing</span>" : "—"; }
        return "<tr class='" + (q.yellow ? "yellow" : "") + "'>" +
          "<td>" + (q.yellow ? "<span class='badge'>EVIDENCE</span> " : "") + esc(q.text) + "</td>" +
          "<td><span class='tag-" + st.toLowerCase() + "'>" + (st || "—") + "</span></td>" +
          "<td>" + fmt + "</td>" +
          "<td style='color:var(--blue-help);font-weight:700'>" + (a.confidence || "—") + (a.confidence ? " / 5" : "") + "</td>" +
          "<td>" + ev + "</td>" +
          (founder ? "<td class='muted'>" + esc(a.notes || "—") + "</td>" : "") +
        "</tr>";
      }).join("");
      return "<div class='card'><div class='pillar-head'><h3>" + esc(p.name) + "</h3>" +
        "<span class='muted'>Score <b>" + ps.score_pct + "%</b> · Confidence " +
        "<b style='color:var(--blue-help)'>" + (ps.avg_confidence == null ? "—" : ps.avg_confidence) + "/5</b></span></div>" +
        "<table class='review'><thead><tr><th style='width:34%'>Question</th><th>Status</th><th>Format</th>" +
        "<th>Confidence</th><th>Evidence</th>" + (founder ? "<th>Notes</th>" : "") + "</tr></thead><tbody>" +
        rows + "</tbody></table></div>";
    }).join("");
  }

  global.IRDX = global.IRDX || {};
  global.IRDX.render = { dashboard: dashboard, reviewTables: reviewTables, esc: esc };
})(typeof globalThis !== "undefined" ? globalThis : this);
