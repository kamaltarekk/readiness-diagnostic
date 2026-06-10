/* Single source of truth for the static assessment — mirrors the Flask
   app's assessment_data.py + scoring config. Loaded as a global `IRDX`. */
(function (global) {
  "use strict";

  var ASSESSMENT_TITLE = "Startup Investor Readiness Mapping";

  var PROFILE_FIELDS = [
    { key: "email", label: "Email", type: "email", required: true },
    { key: "startup_name", label: "Startup Name", type: "text", required: true },
    { key: "industry", label: "Startup Industry", type: "text", required: true },
    { key: "stage", label: "Stage", type: "select", options: ["MVP", "Early Traction", "Growth"], required: true },
    { key: "support_programs", label: "Support Programs attended", type: "text", required: false },
    { key: "revenue_today", label: "Revenue today?", type: "select", options: ["Yes", "No"], required: true },
    { key: "previous_funding", label: "Previous Funding?", type: "select", options: ["Bootstrapped", "Grants", "Angels", "VC", "Other"], required: true, other: true },
    { key: "fundraise_12m", label: "Planning to fundraise within 12 months?", type: "select", options: ["Yes", "No", "Not sure"], required: true },
  ];

  var LEGEND = {
    status: "Status — Yes / Partial / No.",
    format: "Format — where this evidence lives: Deck (a slide in your pitch deck) · Sheet (a spreadsheet/model) · Document (a written doc/policy) · Data Room (filed in your data room) · None (does not exist yet) · Other (specify what/where).",
    confidence: "Confidence — score yourself 1 to 5: 1 = least confident, 5 = most confident. This same 1–5 confidence scale applies consistently across all five pillars.",
  };

  var STATUS_OPTIONS = ["Yes", "Partial", "No"];
  var FORMAT_OPTIONS = ["Deck", "Sheet", "Document", "Data Room", "None", "Other"];
  var CONFIDENCE_OPTIONS = [1, 2, 3, 4, 5];

  var PILLARS = [
    { id: "P1", name: "Market & Problem Reality", questions: [
      { id: "P1-Q1", text: "ICP is clearly defined", yellow: false },
      { id: "P1-Q2", text: "Customer pain is evidenced (interviews, usage data, LOIs, contracts)", yellow: true },
      { id: "P1-Q3", text: "Market sizing is calculated (TAM/SAM/SOM) with logic according to industry", yellow: true },
      { id: "P1-Q4", text: "Buyer + decision process is mapped (who pays, who decides, sales cycle)", yellow: false },
      { id: "P1-Q5", text: "Target segment has a clear go-to-market / wedge strategy (why you win first)", yellow: false },
    ]},
    { id: "P2", name: "Solution & Differentiation", questions: [
      { id: "P2-Q1", text: "Value proposition is clear and specific", yellow: true },
      { id: "P2-Q2", text: "Competitive landscape is mapped", yellow: true },
      { id: "P2-Q3", text: "Differentiation is explicit and provable", yellow: true },
      { id: "P2-Q4", text: "Defensibility is identified (data, distribution, IP, partnerships, switching costs)", yellow: true },
      { id: "P2-Q5", text: "Product roadmap is aligned to market demand (not just features)", yellow: false },
    ]},
    { id: "P3", name: "Traction & Unit Economics", questions: [
      { id: "P3-Q1", text: "Traction metrics are tracked consistently (by stage)", yellow: false },
      { id: "P3-Q2", text: "Revenue model is documented", yellow: false },
      { id: "P3-Q3", text: "CAC is calculated (even rough) OR a valid proxy exists", yellow: false },
      { id: "P3-Q4", text: "LTV is estimated with assumptions documented", yellow: false },
      { id: "P3-Q5", text: "Unit economics (gross margin, contribution margin, payback etc.) and pricing mechanisms are understood", yellow: false },
    ]},
    { id: "P4", name: "Team, Governance & Execution", questions: [
      { id: "P4-Q1", text: "Founder roles/responsibilities are clear", yellow: true },
      { id: "P4-Q2", text: "Cap table is clean and updated", yellow: false },
      { id: "P4-Q3", text: "Legal structure is investor-friendly (entity, shareholders agreements basics)", yellow: false },
      { id: "P4-Q4", text: "Key risks are identified and managed (regulatory, ops, dependency)", yellow: true },
      { id: "P4-Q5", text: "Hiring/execution plan exists for the next 12 months", yellow: false },
    ]},
    { id: "P5", name: "Deal & Data Room Readiness", questions: [
      { id: "P5-Q1", text: "Pitch deck is investor-aligned (problem → solution → market → traction → economics → ask → use of funds)", yellow: true },
      { id: "P5-Q2", text: "Financial model exists (12–24 months) (forecasts)", yellow: true },
      { id: "P5-Q3", text: "Historical financials exist (even simple P&L/cashflow)", yellow: false },
      { id: "P5-Q4", text: "Key legal/commercial docs are organized", yellow: false },
      { id: "P5-Q5", text: "Data room is share-ready within 48 hours", yellow: false },
    ]},
  ];

  var ALL_QUESTIONS = [];
  PILLARS.forEach(function (p) { p.questions.forEach(function (q) { ALL_QUESTIONS.push(q); }); });
  var YELLOW_QUESTION_IDS = ALL_QUESTIONS.filter(function (q) { return q.yellow; }).map(function (q) { return q.id; });

  global.IRDX = global.IRDX || {};
  global.IRDX.data = {
    ASSESSMENT_TITLE: ASSESSMENT_TITLE,
    PROFILE_FIELDS: PROFILE_FIELDS,
    LEGEND: LEGEND,
    STATUS_OPTIONS: STATUS_OPTIONS,
    FORMAT_OPTIONS: FORMAT_OPTIONS,
    CONFIDENCE_OPTIONS: CONFIDENCE_OPTIONS,
    PILLARS: PILLARS,
    ALL_QUESTIONS: ALL_QUESTIONS,
    YELLOW_QUESTION_IDS: YELLOW_QUESTION_IDS,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = global.IRDX.data;
})(typeof globalThis !== "undefined" ? globalThis : this);
