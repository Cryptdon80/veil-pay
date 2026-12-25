import { AUDIENCES, FIELD_DEFS, SAMPLE_INVOICES, amountBand, privacyScore } from "./core.js";
import { optimiseDisclosure, behaviourScorecard, accessGrant, milestonePlan, leakageHeat, receiptModel } from "./desk-core.js";
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const val = id => ($(id) ? $(id).value : "");

// Optimiser
function runOptimiser() {
  const target = Number(val("optTarget")) || 70;
  $("optTargetOut").textContent = target;
  const must = [...document.querySelectorAll(".opt-must:checked")].map(x => x.value);
  const r = optimiseDisclosure(target, must);
  $("optOut").innerHTML = "<b>" + esc(r.label) + "</b> veil, privacy score <b>" + r.score + "/100</b>" +
    (r.ok ? " meets your " + target + " target." : " is the tightest veil for those fields, below your " + target + " target. Drop a must reveal field to lift it.") +
    "<br>Reveals: " + (r.reveals.length ? r.reveals.map(k => esc((FIELD_DEFS.find(f => f.key === k) || {}).label || k)).join(", ") : "nothing beyond the statements") + ".";
}
// Scorecard from samples plus studio invoice
function runScorecard() {
  const rows = SAMPLE_INVOICES.map((inv, i) => ({ ...inv, paidOn: ["2027-01-09", "2027-01-14", "2027-01-08"][i] }));
  rows.push({ amount: Number(val("f-amount")) || 0, dueDate: val("f-dueDate"), paidOn: val("f-paidOn") });
  const s = behaviourScorecard(rows);
  $("scoreOut").innerHTML = "<b>Grade " + s.grade + "</b> · " + esc(s.summary) +
    "<br>Bands: " + Object.entries(s.bands).map(([b, n]) => esc(b) + " × " + n).join(" · ");
}
// Access grant
function runGrant() {
  try {
    const g = accessGrant(val("grantAudience"), val("grantDate") || "2026-12-25", val("grantDays"));
    $("grantOut").innerHTML = "<b>" + esc(AUDIENCES[g.audience].label) + "</b> access from " + g.issuedOn +
      " to <b>" + g.expiresOn + "</b> (" + g.days + " days). Scope: " + g.scope.map(k => esc((FIELD_DEFS.find(f => f.key === k) || {}).label || k)).join(", ") +
      ".<br>" + g.checklist.map(esc).join(" · ") + ".";
    $("grantOut").dataset.json = JSON.stringify({ kind: "veilpay-access-grant", ...g }, null, 2);
  } catch (e) { $("grantOut").textContent = e.message; }
}
// Milestones
function runMilestones() {
  try {
    const p = milestonePlan(val("f-amount"), val("mileCount"), val("f-currency") || "USDT");
    $("mileOut").innerHTML = p.rows.map(r => "<div class='desk-row'><span>Milestone " + r.step + "</span><b>" +
      r.value.toLocaleString("en-US", { minimumFractionDigits: 2 }) + "</b><small>band " + esc(r.band) + "</small></div>").join("") +
      "<p class='desk-note'>Total " + p.sum.toLocaleString("en-US", { minimumFractionDigits: 2 }) + " across " + p.count + " proof gated releases. Each release carries its own band statement.</p>";
  } catch (e) { $("mileOut").textContent = e.message; }
}
// Heatmap
function runHeat() {
  const aud = val("heatAudience") || "lender";
  const h = leakageHeat(AUDIENCES[aud].reveals);
  $("heatOut").innerHTML = h.rows.map(r => "<div class='heat-row'><span>" + esc(r.label) + "</span>" +
    "<span class='heat-bar'><i style='width:" + r.heat + "%' class='" + (r.revealed ? "on" : "") + "'></i></span>" +
    "<b>" + (r.revealed ? "revealed" : "veiled") + "</b></div>").join("") +
    "<p class='desk-note'>" + esc(AUDIENCES[aud].label) + " veil: privacy " + h.score + "/100, average leakage heat " + h.risk + ".</p>";
}
// Receipt card PNG
function drawReceipt() {
  const audKey = val("heatAudience") || "lender";
  const m = receiptModel({ invoiceId: val("f-invoiceId"), audienceLabel: AUDIENCES[audKey].label,
    band: amountBand(Number(val("f-amount")) || 0).label + " " + (val("f-currency") || "USDT"),
    score: privacyScore(AUDIENCES[audKey].reveals), commitment: "vp_receipt", status: val("f-paidOn") ? "paid" : "committed" });
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1080;
  const x = c.getContext("2d");
  x.fillStyle = "#0b1226"; x.fillRect(0, 0, 1080, 1080);
  x.fillStyle = "#f0b90b"; x.font = "800 64px system-ui"; x.fillText("VeilPay", 80, 150);
  x.fillStyle = "#fff"; x.font = "700 52px system-ui"; x.fillText("Proof receipt", 80, 230);
  x.font = "400 44px system-ui"; x.fillStyle = "#cbd5e1";
  [["Invoice", m.invoiceId], ["Audience", m.audience], ["Amount band", m.band],
   ["Privacy score", m.score + "/100"], ["Status", m.status]].forEach((r, i) => {
    x.fillText(r[0], 80, 360 + i * 110); x.fillStyle = "#fff"; x.fillText(String(r[1]), 520, 360 + i * 110); x.fillStyle = "#cbd5e1";
  });
  x.fillStyle = "#2dd4bf"; x.font = "600 38px system-ui";
  x.fillText("Exact amount stays behind the veil.", 80, 980);
  const a = document.createElement("a"); a.download = "veilpay-receipt.png"; a.href = c.toDataURL("image/png"); a.click();
  $("receiptOut").textContent = "Receipt card downloaded. Band and score only, no exact amount.";
}
// Vault
const KEY = "veilpay-vault";
const vault = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
function renderVault() {
  const v = vault();
  $("vaultOut").innerHTML = v.length ? v.map((r, i) => "<div class='desk-row'><span>" + esc(r.invoiceId) +
    "</span><b>" + esc(r.band) + "</b><small>" + esc(r.audience) + " · privacy " + r.score + "</small>" +
    "<button type='button' class='btn ghost small' data-vault-del='" + i + "'>Remove</button></div>").join("")
    : "<p class='desk-note'>Vault is empty. Save the studio invoice to compare veils side by side.</p>";
}
function saveVault() {
  const audKey = val("heatAudience") || "lender";
  const v = vault();
  v.unshift({ invoiceId: val("f-invoiceId") || "INV", audience: AUDIENCES[audKey].label,
    band: amountBand(Number(val("f-amount")) || 0).label + " " + (val("f-currency") || "USDT"),
    score: privacyScore(AUDIENCES[audKey].reveals), savedOn: new Date().toISOString().slice(0, 10) });
  localStorage.setItem(KEY, JSON.stringify(v.slice(0, 12))); renderVault();
}
document.addEventListener("click", e => {
  const del = e.target.closest("[data-vault-del]");
  if (del) { const v = vault(); v.splice(Number(del.dataset.vaultDel), 1); localStorage.setItem(KEY, JSON.stringify(v)); renderVault(); }
});
["optTarget"].forEach(id => $(id) && $(id).addEventListener("input", runOptimiser));
document.querySelectorAll(".opt-must").forEach(x => x.addEventListener("change", runOptimiser));
[["scoreBtn", runScorecard], ["grantBtn", runGrant], ["mileBtn", runMilestones],
 ["receiptBtn", drawReceipt], ["vaultBtn", saveVault]].forEach(([id, fn]) => $(id) && $(id).addEventListener("click", fn));
$("heatAudience") && $("heatAudience").addEventListener("change", runHeat);
$("grantCopy") && $("grantCopy").addEventListener("click", async () => {
  runGrant();
  try { await navigator.clipboard.writeText($("grantOut").dataset.json || ""); $("grantOut").innerHTML += "<br>Copied access grant JSON."; } catch {}
});
runOptimiser(); runScorecard(); runGrant(); runMilestones(); runHeat(); renderVault();
