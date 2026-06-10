/* Weighted scoring engine — exact mirror of the Flask app's scoring.py.
   Configurable: change STATUS_VALUES / CRITICAL_WEIGHT / SUPPORTING_WEIGHT. */
(function (global) {
  "use strict";
  var data = (global.IRDX && global.IRDX.data) || (typeof require !== "undefined" ? require("./data.js") : null);

  var STATUS_VALUES = { Yes: 1.0, Partial: 0.5, No: 0.0 };
  var CRITICAL_WEIGHT = 2;
  var SUPPORTING_WEIGHT = 1;

  function weightFor(q) { return q.yellow ? CRITICAL_WEIGHT : SUPPORTING_WEIGHT; }

  var WEIGHTS = {};
  data.ALL_QUESTIONS.forEach(function (q) { WEIGHTS[q.id] = weightFor(q); });

  function statusValue(s) {
    if (!s) return 0.0;
    var key = String(s).trim();
    key = key.charAt(0).toUpperCase() + key.slice(1).toLowerCase();
    return STATUS_VALUES.hasOwnProperty(key) ? STATUS_VALUES[key] : 0.0;
  }

  function round1(n) { return Math.round(n * 10) / 10; }

  function computePillar(pillar, answers) {
    var earned = 0, possible = 0, conf = [];
    pillar.questions.forEach(function (q) {
      var w = WEIGHTS[q.id];
      possible += w;
      var a = answers[q.id] || {};
      earned += statusValue(a.status) * w;
      var c = a.confidence;
      if (c !== null && c !== undefined && c !== "" && c !== 0) {
        var ci = parseInt(c, 10);
        if (!isNaN(ci)) conf.push(ci);
      }
    });
    return {
      pillar_id: pillar.id,
      name: pillar.name,
      score_pct: possible ? round1((earned / possible) * 100) : 0.0,
      earned: round1(earned),
      possible: round1(possible),
      avg_confidence: conf.length ? round1(conf.reduce(function (a, b) { return a + b; }, 0) / conf.length) : null,
      total_questions: pillar.questions.length,
    };
  }

  function readinessBand(pct) {
    if (pct >= 80) return "Investor Ready";
    if (pct >= 60) return "Nearly Ready";
    if (pct >= 40) return "Developing";
    return "Early / Not Ready";
  }

  function computeAll(answers) {
    var pillars = data.PILLARS.map(function (p) { return computePillar(p, answers); });
    var te = 0, tp = 0;
    pillars.forEach(function (p) { te += p.earned; tp += p.possible; });
    var overall = tp ? round1((te / tp) * 100) : 0.0;
    var pconf = pillars.filter(function (p) { return p.avg_confidence !== null; }).map(function (p) { return p.avg_confidence; });
    var oconf = pconf.length ? round1(pconf.reduce(function (a, b) { return a + b; }, 0) / pconf.length) : null;
    return {
      pillars: pillars,
      overall_pct: overall,
      overall_confidence: oconf,
      total_earned: round1(te),
      total_possible: round1(tp),
      band: readinessBand(overall),
    };
  }

  var api = {
    STATUS_VALUES: STATUS_VALUES,
    CRITICAL_WEIGHT: CRITICAL_WEIGHT,
    SUPPORTING_WEIGHT: SUPPORTING_WEIGHT,
    WEIGHTS: WEIGHTS,
    computePillar: computePillar,
    computeAll: computeAll,
    readinessBand: readinessBand,
    statusValue: statusValue,
  };
  global.IRDX = global.IRDX || {};
  global.IRDX.scoring = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
