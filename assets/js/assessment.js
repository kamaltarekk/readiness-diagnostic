/* Founder assessment: renders the form from IRDX.data, tracks state, live
   scoring (IRDX.scoring), reads evidence files to base64, validates, and saves
   the submission to localStorage before redirecting to the results dashboard. */
(function () {
  "use strict";
  var D = IRDX.data, S = IRDX.scoring, ST = IRDX.storage;

  var answers = {};   // qid -> {status, format, format_other, confidence, notes}
  var files = {};     // qid -> [{name, dataUrl, size}]

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function qstate(qid) { if (!answers[qid]) answers[qid] = { status: "", format: "", format_other: "", confidence: null, notes: "" }; return answers[qid]; }

  // ---- Render profile ----
  function renderProfile() {
    var box = document.getElementById("profile-fields");
    D.PROFILE_FIELDS.forEach(function (f) {
      var field = el("div", { class: "field" });
      var lbl = "<label for='pf-" + f.key + "'>" + esc(f.label) + (f.required ? " <span class='req'>*</span>" : "") + "</label>";
      var control;
      if (f.type === "select") {
        var opts = "<option value=''>— select —</option>" + f.options.map(function (o) { return "<option>" + esc(o) + "</option>"; }).join("");
        control = "<select id='pf-" + f.key + "' name='" + f.key + "' data-profile " + (f.other ? "data-other='1'" : "") + ">" + opts + "</select>";
        if (f.other) control += "<input type='text' id='pf-" + f.key + "-other' name='" + f.key + "_other' data-profile placeholder='Please specify…' style='display:none;margin-top:8px'>";
      } else {
        control = "<input type='" + f.type + "' id='pf-" + f.key + "' name='" + f.key + "' data-profile>";
      }
      field.innerHTML = lbl + control;
      box.appendChild(field);
    });
    // profile Other reveal
    box.querySelectorAll("select[data-other]").forEach(function (sel) {
      var other = document.getElementById(sel.id + "-other");
      sel.addEventListener("change", function () {
        var show = sel.value === "Other";
        other.style.display = show ? "block" : "none";
        if (!show) other.value = "";
      });
    });
  }

  // ---- Render legend ----
  function renderLegend() {
    var box = document.getElementById("legend");
    box.innerHTML = "<div class='help'>" + esc(D.LEGEND.status) + "</div>" +
      "<div class='help'>" + esc(D.LEGEND.format) + "</div>" +
      "<div class='help'>" + esc(D.LEGEND.confidence) + "</div>";
  }

  // ---- Render scorebar ----
  function renderScorebar() {
    var bar = document.getElementById("scorebar");
    var html = "<span class='overall'>Overall: <b id='sb-overall'>0%</b></span>";
    D.PILLARS.forEach(function (p) { html += "<span class='pill'>" + p.id + " <b id='sb-" + p.id + "'>0%</b></span>"; });
    html += "<span class='pill' style='margin-left:auto'>Evidence <b id='sb-evidence'>0/" + D.YELLOW_QUESTION_IDS.length + "</b></span>";
    bar.innerHTML = html;
  }

  // ---- Render pillars ----
  function renderPillars() {
    var box = document.getElementById("pillars");
    D.PILLARS.forEach(function (p, pi) {
      var sec = el("section", { class: "card pillar", "data-pillar": p.id });
      var head = "<div class='pillar-head'><h3><span class='idx'>Pillar " + (pi + 1) + "</span> — " + esc(p.name) +
        "</h3><span class='muted'>Pillar score: <b id='pscore-" + p.id + "'>0%</b></span></div>";
      sec.innerHTML = head;
      p.questions.forEach(function (q) {
        sec.appendChild(renderQuestion(q));
      });
      box.appendChild(sec);
    });
  }

  function renderQuestion(q) {
    qstate(q.id);
    var block = el("div", { class: "q " + (q.yellow ? "yellow" : ""), "data-qid": q.id, "data-yellow": q.yellow ? "1" : "0" });
    var statusOpts = "<option value=''>— select —</option>" + D.STATUS_OPTIONS.map(function (s) { return "<option>" + s + "</option>"; }).join("");
    var formatOpts = "<option value=''>— select —</option>" + D.FORMAT_OPTIONS.map(function (f) { return "<option>" + esc(f) + "</option>"; }).join("");
    var confBtns = D.CONFIDENCE_OPTIONS.map(function (c) { return "<button type='button' data-val='" + c + "' aria-pressed='false'>" + c + "</button>"; }).join("");

    block.innerHTML =
      "<div class='qtext'>" + esc(q.text) + (q.yellow ? "<span class='badge'>EVIDENCE REQUIRED</span>" : "") + "</div>" +
      "<div class='q-grid'>" +
        "<div class='field'><label>Status <span class='req'>*</span></label><select data-role='status'>" + statusOpts + "</select></div>" +
        "<div class='field'><label>Format <span class='req'>*</span></label><select data-role='format'>" + formatOpts + "</select>" +
          "<input type='text' data-role='format_other' placeholder='Specify other format…' style='display:none;margin-top:8px'></div>" +
        "<div class='field'><label>Confidence <span class='req'>*</span></label>" +
          "<div class='conf' role='group' aria-label='Confidence 1 to 5 for " + q.id + "' data-role='confidence'>" + confBtns + "</div></div>" +
      "</div>" +
      "<div class='field' style='margin-top:10px'><label class='muted' style='font-weight:600'>Notes <span class='muted' style='font-weight:400'>(optional — excluded from the standard report)</span></label>" +
        "<textarea data-role='notes' placeholder='Context for reviewers…'></textarea></div>" +
      (q.yellow ?
        "<div class='evidence'><label class='upload' for='file-" + q.id + "'>📎 Attach evidence <span class='req'>*</span></label>" +
        "<input type='file' id='file-" + q.id + "' multiple accept='.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,.png,.jpg,.jpeg,.gif,.webp,.zip'>" +
        "<span class='help-inline'>Required: attach the document, deck slide, sheet or data-room file that proves this item.</span>" +
        "<div class='filechips' id='chips-" + q.id + "'></div>" +
        "<div class='missing' id='miss-" + q.id + "' style='display:none'>Evidence required before you can submit.</div></div>" : "");

    wireQuestion(block, q);
    return block;
  }

  function wireQuestion(block, q) {
    var qid = q.id;
    var status = block.querySelector("[data-role='status']");
    status.addEventListener("change", function () { qstate(qid).status = status.value; recompute(); });

    var fmt = block.querySelector("[data-role='format']");
    var fmtO = block.querySelector("[data-role='format_other']");
    fmt.addEventListener("change", function () {
      qstate(qid).format = fmt.value;
      var isOther = fmt.value === "Other";
      fmtO.style.display = isOther ? "block" : "none";
      if (!isOther) { fmtO.value = ""; qstate(qid).format_other = ""; }
      recompute();
    });
    fmtO.addEventListener("input", function () { qstate(qid).format_other = fmtO.value; });

    block.querySelectorAll("[data-role='confidence'] button").forEach(function (b) {
      b.addEventListener("click", function () {
        qstate(qid).confidence = parseInt(b.dataset.val, 10);
        block.querySelectorAll("[data-role='confidence'] button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        recompute();
      });
    });

    var notes = block.querySelector("[data-role='notes']");
    notes.addEventListener("input", function () { qstate(qid).notes = notes.value; });

    if (q.yellow) {
      var input = block.querySelector("#file-" + qid);
      input.addEventListener("change", function () {
        var picked = Array.prototype.slice.call(input.files);
        Promise.all(picked.map(ST.fileToRecord)).then(function (recs) {
          files[qid] = (files[qid] || []).concat(recs);
          input.value = "";
          renderChips(qid);
          recompute();
        });
      });
    }
  }

  function renderChips(qid) {
    var box = document.getElementById("chips-" + qid);
    box.innerHTML = "";
    (files[qid] || []).forEach(function (f, i) {
      var chip = el("span", { class: "chip" }, "📄 " + esc(f.name) + " <button type='button' aria-label='Remove'>✕</button>");
      chip.querySelector("button").addEventListener("click", function () { files[qid].splice(i, 1); renderChips(qid); recompute(); });
      box.appendChild(chip);
    });
    var miss = document.getElementById("miss-" + qid);
    if (miss) miss.style.display = (files[qid] && files[qid].length) ? "none" : "block";
  }

  // ---- Live scoring (uses the shared engine) ----
  function recompute() {
    var res = S.computeAll(answers);
    document.getElementById("sb-overall").textContent = res.overall_pct + "%";
    var have = 0;
    D.YELLOW_QUESTION_IDS.forEach(function (qid) { if (files[qid] && files[qid].length) have++; });
    document.getElementById("sb-evidence").textContent = have + "/" + D.YELLOW_QUESTION_IDS.length;
    res.pillars.forEach(function (p) {
      setText("sb-" + p.pillar_id, p.score_pct + "%");
      setText("pscore-" + p.pillar_id, p.score_pct + "%");
    });
  }
  function setText(id, t) { var e = document.getElementById(id); if (e) e.textContent = t; }

  // ---- Validation + submit ----
  function collectProfile() {
    var profile = {};
    document.querySelectorAll("[data-profile]").forEach(function (e) { profile[e.name] = e.value.trim(); });
    return profile;
  }

  function validate() {
    var problems = [];
    document.querySelectorAll("#profile-fields .field").forEach(function (field) {
      var lbl = field.querySelector("label");
      var ctrl = field.querySelector("[data-profile]");
      if (!ctrl) return;
      var required = lbl && lbl.querySelector(".req");
      if (required && !ctrl.value.trim()) problems.push("Profile: " + lbl.textContent.replace("*", "").trim() + " is required.");
      if (ctrl.id === "pf-email" && ctrl.value.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ctrl.value.trim())) problems.push("Profile: enter a valid email address.");
      if (ctrl.hasAttribute("data-other") && ctrl.value === "Other") {
        var other = document.getElementById(ctrl.id + "-other");
        if (other && !other.value.trim()) problems.push("Profile: please specify the 'Other' value.");
      }
    });
    D.ALL_QUESTIONS.forEach(function (q) {
      var s = qstate(q.id);
      var label = "Q " + q.id;
      if (!s.status) problems.push(label + ": Status is required.");
      if (!s.format) problems.push(label + ": Format is required.");
      else if (s.format === "Other" && !s.format_other.trim()) problems.push(label + ": specify the 'Other' format.");
      if (!s.confidence) problems.push(label + ": Confidence (1–5) is required.");
      if (q.yellow && !(files[q.id] && files[q.id].length)) {
        problems.push(label + ": evidence file is required.");
        var miss = document.getElementById("miss-" + q.id);
        if (miss) miss.style.display = "block";
      }
    });
    return problems;
  }

  function onSubmit(e) {
    e.preventDefault();
    var warn = document.getElementById("submit-warning");
    var problems = validate();
    if (problems.length) {
      warn.style.display = "block";
      warn.innerHTML = "<b>Please complete the following before submitting:</b><ul>" +
        problems.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>";
      warn.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    warn.style.display = "none";

    var submission = {
      id: ST.newId(),
      created_at: new Date().toISOString(),
      profile: collectProfile(),
      answers: answers,
      evidence: files,
      scores: S.computeAll(answers),
    };
    ST.save(submission);
    window.location.href = "results.html?id=" + submission.id;
  }

  // ---- init ----
  document.addEventListener("DOMContentLoaded", function () {
    renderScorebar();
    renderProfile();
    renderLegend();
    renderPillars();
    document.getElementById("assessment-form").addEventListener("submit", onSubmit);
    recompute();
  });
})();
