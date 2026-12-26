import { SAMPLE_INVOICES, createRecord, markPaid } from "./core.js";
import { issuePassport, verifyPassport, unionCheck, fourDoors, bnbRoadmap, purposesFor, optimiseForPurpose, issueOptimisedPassport } from "./elite-core.js";
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function studioRecord() {
  const val = (id, fallback) => { const el = $(id); return el && el.value.trim() ? el.value.trim() : fallback; };
  const s = SAMPLE_INVOICES[0];
  const inv = {
    invoiceId: val("f-invoiceId", s.invoiceId), payer: val("f-payer", s.payer), payee: val("f-payee", s.payee),
    amount: Number(val("f-amount", s.amount)) || s.amount, currency: val("f-currency", s.currency),
    dueDate: val("f-dueDate", s.dueDate), memo: val("f-memo", s.memo), taxId: val("f-taxId", s.taxId),
    walletHint: val("f-walletHint", s.walletHint),
  };
  let record = createRecord(inv, val("f-salt", "veil-salt-keep-private"), "2026-12-26");
  const paid = Number($("f-paidAmount")?.value);
  if (paid > 0) record = markPaid(record, paid, val("f-paidOn", "2026-12-26"));
  else record = markPaid(record, inv.amount, "2026-12-26");
  return record;
}
let currentPacket = null;

function renderDoors() {
  const m = fourDoors(studioRecord());
  $("doorsOut").innerHTML =
    '<div class="doorsHead">' + m.doors.map((d) =>
      '<div class="doorCard"><b>' + esc(d.label) + '</b><strong>' + d.privacyScore + '</strong><small>privacy / 100</small><span>' + esc(d.amountBand) + "</span></div>").join("") + "</div>" +
    '<div class="doorsTableWrap"><table class="doorsTable"><thead><tr><th>Field</th>' +
    m.doors.map((d) => "<th>" + esc(d.label) + "</th>").join("") + "</tr></thead><tbody>" +
    m.rows.map((r) => "<tr><td>" + esc(r.label) + ' <small>heat ' + r.sensitivity + "</small></td>" +
      r.shown.map((s) => '<td class="' + (s ? "shown" : "veiled") + '">' + (s ? "Shown" : "Veiled") + "</td>").join("") + "</tr>").join("") +
    "</tbody></table></div>";
}
function renderChecks(el, result) {
  el.innerHTML = result.checks.map((c, i) =>
    '<li class="passportCheck ' + (c.pass ? "pass" : "fail") + '" style="animation-delay:' + (i * 90) + 'ms">' +
    "<b>" + (c.pass ? "Pass" : "Fail") + " · " + esc(c.label) + "</b><span>" + esc(c.detail) + "</span></li>").join("") +
    '<li class="passportVerdict ' + (result.ok ? "pass" : "fail") + '">' +
    (result.ok ? "Passport verified. This packet is fit to send through its door." : "Verification failed closed. Issue a fresh packet from the desk.") + "</li>";
}
$("passportIssueBtn")?.addEventListener("click", () => {
  currentPacket = issuePassport(studioRecord(), $("passportAudience").value, "2026-12-26");
  $("passportText").value = JSON.stringify(currentPacket, null, 2);
  $("passportMsg").textContent = "Passport packet issued for the " + currentPacket.audienceLabel + " door. Expires " + currentPacket.passport.expiresOn + ". Privacy " + currentPacket.privacyScore + " out of 100.";
  renderDoors();
});
$("passportVerifyBtn")?.addEventListener("click", () => {
  let packet = currentPacket;
  const raw = $("passportText").value.trim();
  if (raw) { try { packet = JSON.parse(raw); } catch (e) { $("passportMsg").textContent = "That text is not packet JSON. Issue a packet first, then verify it."; return; } }
  if (!packet) { $("passportMsg").textContent = "Issue a passport packet first, then verify it."; return; }
  renderChecks($("passportChecks"), verifyPassport(packet, "2026-12-26"));
});
$("passportTamperBtn")?.addEventListener("click", () => {
  if (!currentPacket) { $("passportMsg").textContent = "Issue a passport packet first, then tamper with it."; return; }
  const copy = JSON.parse(JSON.stringify(currentPacket));
  copy.amountBand = "over 100,000";
  $("passportText").value = JSON.stringify(copy, null, 2);
  renderChecks($("passportChecks"), verifyPassport(copy, "2026-12-26"));
  $("passportMsg").textContent = "Amount band changed after issue. Watch the integrity and digest checks fail closed.";
});
$("unionBtn")?.addEventListener("click", () => {
  const keys = [...document.querySelectorAll(".unionDoor:checked")].map((c) => c.value);
  if (keys.length < 2) { $("unionOut").innerHTML = "<p>Tick at least two doors. The check shows what one reader learns by holding both packets.</p>"; return; }
  const u = unionCheck(studioRecord(), keys);
  $("unionOut").innerHTML =
    '<p class="unionScore">Best single door <b>' + u.bestSingleScore + "/100</b> · combined <b>" + u.unionScore + "/100</b> · drop <b>" + u.scoreDrop + "</b></p>" +
    "<p><b>Union reveals:</b> " + esc(u.unionLabels.join(", ")) + "</p>" +
    "<p><b>Still veiled:</b> " + esc(u.hiddenLabels.join(", ") || "nothing") + "</p>" +
    (u.dangerous.length ? '<ul class="unionDanger">' + u.dangerous.map((d) => "<li>" + esc(d) + "</li>").join("") + "</ul>" : "") +
    '<p class="unionVerdict">' + esc(u.verdict) + "</p>";
});
const road = $("bnbRoadmapList");
if (road) road.innerHTML = bnbRoadmap().map((s) => "<li><b>" + esc(s.step) + "</b><span>" + esc(s.state) + "</span></li>").join("");
renderDoors();
// Pointer tilt for the hero stage, off under reduced motion.
(function tilt() {
  const stage = document.querySelector(".hero-stage");
  if (!stage || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let raf = 0;
  stage.addEventListener("pointermove", (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      stage.style.transform = "perspective(1100px) rotateY(" + (x * 4) + "deg) rotateX(" + (-y * 3) + "deg)";
    });
  });
  stage.addEventListener("pointerleave", () => { stage.style.transform = ""; });
})();


// Disclosure optimiser: audience plus purpose, minimum set, union leak check.
function fillPurposes() {
  const aud = $("optAudience").value;
  $("optPurpose").innerHTML = purposesFor(aud)
    .map((p) => '<option value="' + p.id + '">' + esc(p.label) + "</option>").join("");
  if ($("optAlso").value === aud) $("optAlso").value = aud === "public" ? "lender" : "public";
}
function renderOptimiser() {
  const plan = optimiseForPurpose(studioRecord(), $("optAudience").value, $("optPurpose").value, $("optAlso").value);
  const gain = plan.gain > 0 ? "+" + plan.gain + " privacy points" : "no change, preset already minimum";
  $("optPlan").innerHTML =
    '<div class="scoreShift">' +
    '<div class="scoreBox"><small>Preset privacy, before</small><strong>' + plan.beforeScore + '</strong><small>' + esc(plan.audienceLabel) + " preset, " + plan.preset.length + " fields</small></div>" +
    '<span class="scoreArrow" aria-hidden="true">&rarr;</span>' +
    '<div class="scoreBox"><small>Minimum set privacy, after</small><strong>' + plan.afterScore + '</strong><small>' + plan.recommended.length + " fields kept</small></div>" +
    '<span class="scoreGain">' + gain + "</span></div>" +
    '<p class="optVerdict">' + esc(plan.verdict) + "</p>" +
    "<p><b>Keep, minimum set:</b></p>" +
    '<ul class="fieldChips">' + plan.kept.map((f) => '<li class="kept">' + esc(f.label) + ' <small>heat ' + f.heat + "</small></li>").join("") + "</ul>" +
    '<ul class="keptWhy">' + plan.kept.map((f) => "<li><b>" + esc(f.label) + ".</b> <span>" + esc(f.why) + "</span></li>").join("") + "</ul>" +
    (plan.dropped.length
      ? "<p><b>Drop from the preset:</b></p>" + '<ul class="fieldChips">' +
        plan.dropped.map((f) => '<li class="dropped">' + esc(f.label) + ' <small>heat ' + f.heat + "</small></li>").join("") + "</ul>"
      : "<p><b>Drop from the preset:</b> nothing. Every preset field earns its place for this purpose.</p>") +
    "<p><b>Still veiled:</b> " + esc(plan.hiddenLabels.join(", ") || "nothing") + "</p>" +
    '<div class="optUnion' + (plan.union.dangerous.length ? " danger" : "") + '">' +
    "<p><b>Union leak check.</b> If this reader also holds the " + esc(plan.union.alsoHoldsLabel) +
    " packet, the union reveals " + esc(plan.union.unionLabels.join(", ")) +
    ". Privacy falls from <b>" + plan.afterScore + "</b> to <b>" + plan.union.unionScore + "/100</b>, a drop of <b>" + plan.union.drop + "</b>.</p>" +
    (plan.union.dangerous.length ? '<ul class="unionDanger">' + plan.union.dangerous.map((d) => "<li>" + esc(d) + "</li>").join("") + "</ul>" : "") +
    '<p class="unionVerdict">' + esc(plan.union.verdict) + "</p></div>";
  $("optIssueBtn").disabled = !plan.fitsDoor;
  return plan;
}
$("optAudience")?.addEventListener("change", () => { fillPurposes(); renderOptimiser(); });
$("optPurpose")?.addEventListener("change", renderOptimiser);
$("optAlso")?.addEventListener("change", renderOptimiser);
$("optIssueBtn")?.addEventListener("click", () => {
  try {
    currentPacket = issueOptimisedPassport(studioRecord(), $("optAudience").value, $("optPurpose").value, "2026-12-26");
  } catch (e) {
    $("optMsg").textContent = e.message;
    return;
  }
  $("passportAudience").value = currentPacket.audience;
  $("passportText").value = JSON.stringify(currentPacket, null, 2);
  $("optMsg").textContent = "Minimum passport packet issued for " + currentPacket.audienceLabel +
    ", purpose " + currentPacket.optimiser.purposeLabel + ". Privacy " + currentPacket.optimiser.beforeScore +
    " to " + currentPacket.optimiser.afterScore + " out of 100. Fields: " +
    currentPacket.passport.fieldSet.join(", ") + ". Verify it in Packet Passport below.";
  $("passportMsg").textContent = $("optMsg").textContent;
  renderChecks($("passportChecks"), verifyPassport(currentPacket, "2026-12-26"));
});
if ($("optAudience")) { fillPurposes(); renderOptimiser(); }
