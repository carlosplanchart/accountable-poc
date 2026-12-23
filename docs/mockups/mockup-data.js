// Shared sample data and helpers for the three mockups.
// "Today" is 23 Dec 2026. Figures follow docs/spec.md (R-DASH, R-PIPE).

const TODAY = "2026-12-23";

const STAGES = [
  { key: "new", name: "New", prob: 10, color: "#118AB2", text: "#0D6E8F", tint: "rgba(17,138,178,.12)" },
  { key: "qualified", name: "Qualified", prob: 25, color: "#FFC145", text: "#8A5D00", tint: "rgba(255,193,69,.18)" },
  { key: "proposal", name: "Proposal", prob: 50, color: "#F78C6B", text: "#B8492A", tint: "rgba(247,140,107,.16)" },
  { key: "negotiation", name: "Negotiation", prob: 75, color: "#05A57C", text: "#047A5B", tint: "rgba(5,165,124,.14)" },
  { key: "won", name: "Won", prob: 100, color: "#06D6A0", text: "#047A5B", tint: "rgba(6,214,160,.16)" },
  { key: "lost", name: "Lost", prob: 0, color: "#5B7680", text: "#5B7680", tint: "rgba(91,118,128,.12)" },
];
const OPEN = ["new", "qualified", "proposal", "negotiation"];

const DEALS = [
  // New
  { name: "Fleet tracking pilot", org: "Northwind Logistics", value: 24000, close: "2027-03-15", contact: "Jordan Shaw", stage: "new" },
  { name: "Clinic scheduling", org: "Harbor Health", value: 18500, close: "2027-02-28", contact: "Aisha Khan", stage: "new" },
  { name: "POS upgrade", org: "Brightside Retail", value: 36000, close: "2027-04-10", contact: null, stage: "new" },
  { name: "Analytics add-on", org: "Lumen Software", value: 12000, close: "2027-02-01", contact: "Marco Rossi", stage: "new" },
  { name: "Campus Wi-Fi survey", org: "Westbrook College", value: 9500, close: "2026-12-15", contact: "Tara Lin", stage: "new" },
  // Qualified
  { name: "Warehouse sensors", org: "Ironvale Manufacturing", value: 62000, close: "2027-03-01", contact: "Dev Patel", stage: "qualified" },
  { name: "Loyalty platform", org: "Brightside Retail", value: 48000, close: "2027-02-20", contact: "Kim Sato", stage: "qualified" },
  { name: "Booking engine", org: "Seaview Hotels", value: 27500, close: "2026-12-10", contact: "Emma Walsh", stage: "qualified" },
  { name: "Compliance reporting", org: "Crestline Finance", value: 55000, close: "2027-04-30", contact: "Oliver Brandt", stage: "qualified" },
  // Proposal
  { name: "ERP integration", org: "Ironvale Manufacturing", value: 120000, close: "2027-01-31", contact: "Dev Patel", stage: "proposal" },
  { name: "Patient portal", org: "Harbor Health", value: 84000, close: "2027-02-15", contact: "Aisha Khan", stage: "proposal" },
  { name: "Route optimization", org: "Northwind Logistics", value: 46000, close: "2026-12-18", contact: "Jordan Shaw", stage: "proposal" },
  { name: "Learning portal", org: "Westbrook College", value: 31000, close: "2027-01-20", contact: "Tara Lin", stage: "proposal" },
  // Negotiation
  { name: "Treasury dashboard", org: "Crestline Finance", value: 142000, close: "2027-01-28", contact: "Oliver Brandt", stage: "negotiation" },
  { name: "Data platform renewal", org: "Lumen Software", value: 96000, close: "2027-01-15", contact: "Marco Rossi", stage: "negotiation" },
  { name: "Guest app rollout", org: "Seaview Hotels", value: 38000, close: "2027-01-09", contact: "Emma Walsh", stage: "negotiation" },
  // Won
  { name: "Store rollout phase 1", org: "Brightside Retail", value: 140000, close: "2026-12-05", contact: "Kim Sato", stage: "won" },
  { name: "Annual support", org: "Lumen Software", value: 52000, close: "2026-11-20", contact: "Marco Rossi", stage: "won" },
  { name: "Telehealth module", org: "Harbor Health", value: 45000, close: "2026-08-14", contact: "Aisha Khan", stage: "won" },
  // Lost
  { name: "Kiosk pilot", org: "Seaview Hotels", value: 22000, close: "2026-10-02", contact: "Emma Walsh", stage: "lost" },
  { name: "Payroll sync", org: "Crestline Finance", value: 30000, close: "2026-09-12", contact: "Oliver Brandt", stage: "lost" },
];
DEALS.forEach((d) => {
  const s = STAGES.find((s) => s.key === d.stage);
  d.prob = s.prob;
  d.expected = (d.value * d.prob) / 100;
  d.late = OPEN.includes(d.stage) && d.close < TODAY;
});

// Last 12 months up to and including Dec 2026, by close date.
const MONTHS = [
  { m: "Jan", won: 0, rev: 0, lost: 0 },
  { m: "Feb", won: 1, rev: 38500, lost: 0 },
  { m: "Mar", won: 0, rev: 0, lost: 1 },
  { m: "Apr", won: 1, rev: 72000, lost: 0 },
  { m: "May", won: 1, rev: 24000, lost: 0 },
  { m: "Jun", won: 0, rev: 0, lost: 1 },
  { m: "Jul", won: 1, rev: 118000, lost: 0 },
  { m: "Aug", won: 1, rev: 45000, lost: 0 },
  { m: "Sep", won: 0, rev: 0, lost: 1 },
  { m: "Oct", won: 1, rev: 86000, lost: 1 },
  { m: "Nov", won: 1, rev: 52000, lost: 0 },
  { m: "Dec", won: 1, rev: 140000, lost: 0 },
];

const FOLLOW_UPS = [
  { text: "Send revised quote", rel: "Route optimization", date: "2026-12-16", overdue: true },
  { text: "Chase signed NDA", rel: "Dev Patel", date: "2026-12-19", overdue: true },
  { text: "Call back about budget", rel: "Emma Walsh", date: "2026-12-21", overdue: true },
  { text: "Demo for the finance team", rel: "Treasury dashboard", date: "2026-12-23", overdue: false },
  { text: "Send onboarding pack", rel: "Lumen Software", date: "2026-12-29", overdue: false },
  { text: "Check in after the holidays", rel: "Kim Sato", date: "2027-01-04", overdue: false },
];

const RECENT = [
  { type: "stage", text: "Moved from Proposal to Negotiation", rel: "Guest app rollout", when: "2 hours ago" },
  { type: "call", text: "Call: walked through the pricing tiers", rel: "Oliver Brandt", when: "Yesterday" },
  { type: "email", text: "Email: sent the revised proposal", rel: "ERP integration", when: "Yesterday" },
  { type: "note", text: "Note: budget approved for Q1", rel: "Data platform renewal", when: "2 days ago" },
  { type: "stage", text: "Moved from Negotiation to Won", rel: "Store rollout phase 1", when: "18 Dec" },
  { type: "call", text: "Call: intro with the IT lead", rel: "Tara Lin", when: "17 Dec" },
];

// ---- Derived figures ----
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const openDeals = DEALS.filter((d) => OPEN.includes(d.stage));
const FIG = {
  wonThisMonth: MONTHS[11].rev,
  wonLastMonth: MONTHS[10].rev,
  openValue: 849500,
  openCount: 16,
  expected: 405625,
  winRate: 8 / 12,
  wonYear: sum(MONTHS, (m) => m.rev),
};
// Stage totals for the full board (more deals than shown on cards)
const STAGE_TOTALS = {
  new: { count: 5, value: 100000 },
  qualified: { count: 4, value: 192500 },
  proposal: { count: 4, value: 281000 },
  negotiation: { count: 3, value: 276000 },
  won: { count: 8, value: 575500 },
  lost: { count: 4, value: 104000 },
};
for (const k in STAGE_TOTALS) {
  const s = STAGES.find((s) => s.key === k);
  STAGE_TOTALS[k].expected = (STAGE_TOTALS[k].value * s.prob) / 100;
}
// Value reaching each stage: open at that stage or later, plus won.
const FUNNEL = (() => {
  const keys = ["new", "qualified", "proposal", "negotiation", "won"];
  return keys.map((k, i) => {
    const later = keys.slice(i).filter((x) => x !== "won");
    const v = sum(later, (x) => STAGE_TOTALS[x].value) + STAGE_TOTALS.won.value;
    const c = sum(later, (x) => STAGE_TOTALS[x].count) + STAGE_TOTALS.won.count;
    return { stage: STAGES.find((s) => s.key === k), value: v, count: c };
  });
})();

// ---- Formatting ----
const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");
const usdShort = (n) =>
  n >= 1e6 ? "$" + (n / 1e6).toFixed(2).replace(/0$/, "") + "M" : n >= 1000 ? "$" + (n / 1000).toFixed(n % 1000 ? 1 : 0) + "k" : usd(n);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtDate = (s) => { const [y, m, d] = s.split("-"); return `${+d} ${MON[+m - 1]} ${y}`; };
const fmtShort = (s) => { const [, m, d] = s.split("-"); return `${+d} ${MON[+m - 1]}`; };
const initials = (n) => n ? n.split(" ").map((p) => p[0]).join("") : "";
const stageOf = (k) => STAGES.find((s) => s.key === k);

// ---- SVG chart helpers ----
function lineChart({ w, h, data, color, pad = { l: 52, r: 16, t: 16, b: 28 }, area = true, ticks = 4, labelEvery = 1, dots = true, grid = "#E3EAEC", axis = "#5B7680" }) {
  const max = Math.ceil(Math.max(...data.map((d) => d.v)) / 50000) * 50000;
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const x = (i) => pad.l + (iw * i) / (data.length - 1);
  const y = (v) => pad.t + ih - (ih * v) / max;
  let g = "";
  for (let i = 0; i <= ticks; i++) {
    const v = (max * i) / ticks, yy = y(v);
    g += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${yy}" y2="${yy}" stroke="${grid}"/>`;
    g += `<text x="${pad.l - 10}" y="${yy + 4}" text-anchor="end" class="ax" fill="${axis}">${usdShort(v)}</text>`;
  }
  data.forEach((d, i) => { if (i % labelEvery === 0) g += `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" class="ax" fill="${axis}">${d.l}</text>`; });
  const pts = data.map((d, i) => `${x(i)},${y(d.v)}`).join(" ");
  const id = "g" + Math.random().toString(36).slice(2, 7);
  const fill = area ? `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><polygon points="${pad.l},${y(0)} ${pts} ${x(data.length - 1)},${y(0)}" fill="url(#${id})"/>` : "";
  const dd = dots ? data.map((d, i) => `<circle cx="${x(i)}" cy="${y(d.v)}" r="${i === data.length - 1 ? 5 : 3.2}" fill="#fff" stroke="${color}" stroke-width="2.2"/>`).join("") : "";
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">${g}${fill}<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>${dd}</svg>`;
}

function barChart({ w, h, data, series, pad = { l: 28, r: 8, t: 12, b: 28 }, grid = "#E3EAEC", axis = "#5B7680", radius = 4 }) {
  const max = Math.max(3, ...data.map((d) => Math.max(...series.map((s) => d[s.key]))));
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const band = iw / data.length, bw = Math.min(14, (band - 6) / series.length);
  const y = (v) => pad.t + ih - (ih * v) / max;
  let g = "";
  for (let i = 0; i <= max; i++) {
    g += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(i)}" y2="${y(i)}" stroke="${grid}"/><text x="${pad.l - 8}" y="${y(i) + 4}" text-anchor="end" class="ax" fill="${axis}">${i}</text>`;
  }
  data.forEach((d, i) => {
    const cx = pad.l + band * i + band / 2;
    series.forEach((s, j) => {
      const v = d[s.key]; if (!v) return;
      const bx = cx - (bw * series.length) / 2 + j * bw + 1;
      g += `<rect x="${bx}" y="${y(v)}" width="${bw - 2}" height="${y(0) - y(v)}" rx="${radius}" fill="${s.color}"/>`;
    });
    g += `<text x="${cx}" y="${h - 8}" text-anchor="middle" class="ax" fill="${axis}">${d.l}</text>`;
  });
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">${g}</svg>`;
}

const ICONS = {
  dashboard: '<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>',
  orgs: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1"/>',
  contacts: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 21c0-3-2-5-5-5"/>',
  deals: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  pipeline: '<rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="10" y="3" width="5" height="12" rx="1.5"/><rect x="17" y="3" width="4" height="8" rx="1.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  note: '<path d="M4 4h16v12l-4 4H4z"/><path d="M8 9h8M8 13h5"/>',
  call: '<path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
};
const icon = (k, size = 18, sw = 1.8) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>`;
