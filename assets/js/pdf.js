/* Client-side PDF report using jsPDF + autotable (loaded via CDN in the page).
   Mirrors the Flask report.py: exec summary, pillar scoreboard, per-pillar
   breakdown with evidence filenames, founder notes EXCLUDED. */
(function (global) {
  "use strict";
  var NAVY = [22, 17, 73], NAVY2 = [31, 26, 94], GOLD = [245, 185, 33], LIGHT = [244, 245, 248];

  function generate(sub) {
    if (!global.jspdf || !global.jspdf.jsPDF) { alert("PDF library failed to load (no internet?)."); return; }
    var D = global.IRDX.data;
    var doc = new global.jspdf.jsPDF({ unit: "pt", format: "a4" });
    var sc = sub.scores, p = sub.profile, M = 40, y = 48;

    doc.setTextColor.apply(doc, NAVY); doc.setFont("helvetica", "bold"); doc.setFontSize(20);
    doc.text(D.ASSESSMENT_TITLE, M, y); y += 18;
    doc.setFontSize(11); doc.setTextColor.apply(doc, NAVY2); doc.setFont("helvetica", "normal");
    doc.text("Investor Readiness Report", M, y); y += 20;

    // Executive summary
    doc.autoTable({
      startY: y, theme: "grid",
      head: [["Executive Summary", ""]],
      body: [
        ["Startup", p.startup_name || "—"],
        ["Industry", p.industry || "—"],
        ["Stage", p.stage || "—"],
        ["Revenue today", p.revenue_today || "—"],
        ["Planning to fundraise (12m)", p.fundraise_12m || "—"],
        ["Overall Readiness", sc.overall_pct + "%   (" + sc.band + ")"],
        ["Overall Confidence", sc.overall_confidence == null ? "—" : sc.overall_confidence + " / 5"],
        ["Generated", (sub.created_at || "").slice(0, 19).replace("T", " ")],
      ],
      headStyles: { fillColor: NAVY, textColor: 255 },
      columnStyles: { 0: { fillColor: LIGHT, textColor: NAVY, fontStyle: "bold", cellWidth: 170 } },
      styles: { fontSize: 9, cellPadding: 5 },
      didParseCell: function (d) { if (d.section === "body" && d.row.index === 5) { d.cell.styles.fillColor = GOLD; d.cell.styles.fontStyle = "bold"; } },
      margin: { left: M, right: M },
    });
    y = doc.lastAutoTable.finalY + 18;

    // Pillar scoreboard
    doc.autoTable({
      startY: y, theme: "grid",
      head: [["Pillar", "Score", "Weighted pts", "Avg confidence"]],
      body: sc.pillars.map(function (pl) {
        return [pl.name, pl.score_pct + "%", pl.earned + " / " + pl.possible, pl.avg_confidence == null ? "—" : pl.avg_confidence + " / 5"];
      }),
      headStyles: { fillColor: NAVY, textColor: 255 },
      styles: { fontSize: 9, cellPadding: 5 },
      alternateRowStyles: { fillColor: LIGHT },
      margin: { left: M, right: M },
    });
    y = doc.lastAutoTable.finalY + 20;

    // Per-pillar breakdowns
    D.PILLARS.forEach(function (pillar) {
      var ps = sc.pillars.filter(function (x) { return x.pillar_id === pillar.id; })[0] || {};
      if (y > 720) { doc.addPage(); y = 48; }
      doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor.apply(doc, NAVY);
      doc.text(pillar.name + " — " + ps.score_pct + "% (confidence " + (ps.avg_confidence == null ? "—" : ps.avg_confidence) + "/5)", M, y);
      y += 8;
      doc.autoTable({
        startY: y, theme: "grid",
        head: [["Question", "Status", "Format", "Conf.", "Evidence (filenames)"]],
        body: pillar.questions.map(function (q) {
          var a = sub.answers[q.id] || {};
          var fmt = a.format || "—";
          if (a.format === "Other" && a.format_other) fmt = "Other: " + a.format_other;
          var files = sub.evidence[q.id] || [];
          var ev = files.length ? files.map(function (f) { return "• " + f.name; }).join("\n") : (q.yellow ? "— (required, missing)" : "—");
          return [(q.yellow ? "[EVIDENCE] " : "") + q.text, a.status || "—", fmt, String(a.confidence || "—"), ev];
        }),
        headStyles: { fillColor: NAVY2, textColor: 255 },
        styles: { fontSize: 8, cellPadding: 4, valign: "top" },
        alternateRowStyles: { fillColor: LIGHT },
        columnStyles: { 0: { cellWidth: 200 }, 1: { cellWidth: 45 }, 2: { cellWidth: 75 }, 3: { cellWidth: 32 }, 4: { cellWidth: 150 } },
        didParseCell: function (d) {
          if (d.section === "body" && pillar.questions[d.row.index] && pillar.questions[d.row.index].yellow && d.column.index === 0) {
            d.cell.styles.fillColor = [255, 248, 230];
          }
        },
        margin: { left: M, right: M },
      });
      y = doc.lastAutoTable.finalY + 16;
    });

    if (y > 740) { doc.addPage(); y = 48; }
    doc.setFont("helvetica", "italic"); doc.setFontSize(8); doc.setTextColor.apply(doc, NAVY2);
    doc.text("Founder written explanations are excluded from this standard report. Detailed data (including notes) is available on request via the data export.", M, y, { maxWidth: 515 });

    var slug = (p.startup_name || "readiness").replace(/[^a-z0-9]+/gi, "_").toLowerCase();
    doc.save(slug + "_readiness_report.pdf");
  }

  global.IRDX = global.IRDX || {};
  global.IRDX.pdf = { generate: generate };
})(typeof globalThis !== "undefined" ? globalThis : this);
