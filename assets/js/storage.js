/* Client-side persistence: localStorage for the founder's own submissions,
   plus portable JSON export/import (evidence embedded as base64 data URLs so a
   single file carries everything an investor needs). No server involved. */
(function (global) {
  "use strict";
  var KEY = "irdx_submissions";

  function newId() {
    if (global.crypto && global.crypto.randomUUID) return global.crypto.randomUUID().replace(/-/g, "");
    var s = "";
    for (var i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
    return s;
  }

  function readAll() {
    try { return JSON.parse(global.localStorage.getItem(KEY) || "[]"); }
    catch (e) { return []; }
  }
  function writeAll(list) { global.localStorage.setItem(KEY, JSON.stringify(list)); }

  function save(submission) {
    var list = readAll();
    var i = list.findIndex(function (s) { return s.id === submission.id; });
    if (i >= 0) list[i] = submission; else list.unshift(submission);
    writeAll(list);
    return submission;
  }
  function get(id) { return readAll().find(function (s) { return s.id === id; }) || null; }
  function list() { return readAll(); }
  function remove(id) { writeAll(readAll().filter(function (s) { return s.id !== id; })); }

  // Read a File -> { name, dataUrl } promise
  function fileToRecord(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve({ name: file.name, dataUrl: r.result, size: file.size }); };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  function exportBlob(submission) {
    return new Blob([JSON.stringify(submission, null, 2)], { type: "application/json" });
  }

  function download(filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 0);
  }

  function toCsv(submission) {
    var data = global.IRDX.data;
    var rows = [["question_id", "pillar", "question", "yellow", "status", "format",
      "format_other", "confidence", "notes", "evidence_files"]];
    data.PILLARS.forEach(function (p) {
      p.questions.forEach(function (q) {
        var a = submission.answers[q.id] || {};
        var files = (submission.evidence[q.id] || []).map(function (f) { return f.name; }).join("; ");
        rows.push([q.id, p.name, q.text, q.yellow ? "yes" : "no", a.status || "",
          a.format || "", a.format_other || "", a.confidence || "", a.notes || "", files]);
      });
    });
    return rows.map(function (r) {
      return r.map(function (c) {
        c = String(c);
        return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c;
      }).join(",");
    }).join("\n");
  }

  global.IRDX = global.IRDX || {};
  global.IRDX.storage = {
    newId: newId, save: save, get: get, list: list, remove: remove,
    fileToRecord: fileToRecord, exportBlob: exportBlob, download: download, toCsv: toCsv,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
