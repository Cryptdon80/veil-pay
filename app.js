import {
  AUDIENCES, FIELD_DEFS, SAMPLE_INVOICES,
  buildDisclosure, compareAudiences, createRecord, markPaid,
  tamperPacket, verifyPacket,
} from "./core.js";

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Hamburger to X
const menuBtn = $("menuBtn"), menu = $("menu");
function setMenu(open) {
  menu.classList.toggle("open", open);
  menuBtn.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  menu.setAttribute("aria-hidden", String(!open));
}
menuBtn.addEventListener("click", e => { e.stopPropagation(); setMenu(!menu.classList.contains("open")); });
menu.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("click", e => { if (menu.classList.contains("open") && !e.target.closest("#menu,#menuBtn")) setMenu(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

let record = null;
let audience = "lender";
let packet = null;

const sampleSel = $("sampleSel");
SAMPLE_INVOICES.forEach((inv, i) => {
  const o = document.createElement("option");
  o.value = i;
  o.textContent = inv.invoiceId + " · " + inv.payer + " to " + inv.payee;
  sampleSel.appendChild(o);
});

function loadSample(i) {
  const inv = SAMPLE_INVOICES[i];
  for (const f of FIELD_DEFS) $("f-" + f.key).value = inv[f.key];
  $("f-paidAmount").value = inv.amount;
  $("f-paidOn").value = "2027-01-09";
  commit(false);
}

function readInvoice() {
  const inv = {};
  for (const f of FIELD_DEFS) inv[f.key] = $("f-" + f.key).value;
  inv.amount = Number(inv.amount);
  return inv;
}

function setState(el, msg, bad) {
  el.textContent = msg;
  el.classList.toggle("bad", Boolean(bad));
}

function commit(announce = true) {
  try {
    record = createRecord(readInvoice(), $("f-salt").value);
    packet = null;
    setState($("recordState"),
      "Committed. Commitment " + record.commitment.slice(0, 18) + "... Status: unpaid. " +
      "Change any field now and the commitment no longer matches.");
    render();
    if (announce) setState($("packetState"), "Fresh commitment made. Record a payment or switch audience.");
  } catch (err) {
    setState($("recordState"), err.message, true);
  }
}

function pay() {
  if (!record) commit(false);
  if (!record) return;
  try {
    record = markPaid(record, Number($("f-paidAmount").value), $("f-paidOn").value);
    setState($("recordState"),
      "Payment recorded. Status: " + record.status +
      ". Paid total " + record.paidAmount.toLocaleString("en-US") + " " + record.invoice.currency +
      " on " + record.paidOn + ". Statements and packets update from this record.");
    render();
  } catch (err) {
    setState($("recordState"), err.message, true);
  }
}

const seg = $("audienceSeg");
for (const key of Object.keys(AUDIENCES)) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = AUDIENCES[key].label;
  b.dataset.audience = key;
  b.setAttribute("role", "tab");
  b.addEventListener("click", () => { audience = key; render(); });
  seg.appendChild(b);
}

function render() {
  if (!record) return;
  packet = buildDisclosure(record, audience);
  for (const b of seg.children) {
    const active = b.dataset.audience === audience;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", String(active));
  }
  $("audiencePurpose").textContent = AUDIENCES[audience].purpose;
  $("privacyScore").textContent = packet.privacyScore + " / 100";
  $("privacyBar").style.width = packet.privacyScore + "%";

  $("fieldList").innerHTML = FIELD_DEFS.map(f => {
    const shown = Object.prototype.hasOwnProperty.call(packet.revealed, f.key);
    const raw = record.invoice[f.key];
    const display = f.key === "amount"
      ? Number(raw).toLocaleString("en-US", { minimumFractionDigits: 2 }) + " " + record.invoice.currency
      : raw;
    return "<li><span class='fname'>" + esc(f.label) +
      "<span class='tag " + (shown ? "shown" : "hidden") + "'>" + (shown ? "Shown" : "Veiled") + "</span></span>" +
      (shown ? "<b>" + esc(display) + "</b>" : "<span class='hidden-val'>" + esc(display) + "</span>") + "</li>";
  }).join("") +
    "<li><span class='fname'>Amount band<span class='tag shown'>Statement</span></span><b>" +
    esc(packet.amountBand) + " " + esc(record.invoice.currency) + "</b></li>";

  $("statementList").innerHTML = packet.statements.map(s =>
    "<li><svg class='" + (s.pass ? "pass" : "fail") + "'><use href='#i-" + (s.pass ? "check" : "eyeoff") + "'/></svg>" +
    "<span><b>" + esc(s.label) + ": " + (s.pass ? "yes" : "not yet") + "</b><small>" + esc(s.detail) + "</small></span></li>"
  ).join("");

  $("warningList").innerHTML = packet.warnings.map(w => "<li>" + esc(w) + "</li>").join("");

  $("audienceCards").innerHTML = compareAudiences(record).map(c =>
    "<article class='audience-card reveal in' data-tilt><h3>" + esc(c.label) + "</h3><p>" + esc(c.purpose) + "</p>" +
    "<div class='big'>" + c.privacyScore + "<small> privacy / 100</small></div>" +
    "<ul><li>" + c.revealedCount + " fields shown, " + c.hiddenCount + " veiled</li>" +
    c.warnings.map(w => "<li>" + esc(w) + "</li>").join("") + "</ul></article>"
  ).join("");
}

$("commitBtn").addEventListener("click", () => commit(true));
$("payBtn").addEventListener("click", pay);
sampleSel.addEventListener("change", () => loadSample(Number(sampleSel.value)));

$("copyBtn").addEventListener("click", async () => {
  if (!packet) return;
  const text = JSON.stringify(packet, null, 2);
  try {
    await navigator.clipboard.writeText(text);
    setState($("packetState"), "Proof packet copied. Paste it in the verify section below.");
  } catch (e) {
    $("verifyInput").value = text;
    setState($("packetState"), "Clipboard blocked here, so the packet was loaded into the verify box instead.");
  }
});

$("downloadBtn").addEventListener("click", () => {
  if (!packet) return;
  const blob = new Blob([JSON.stringify(packet, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "veilpay-" + packet.audience + "-packet.json";
  a.click();
  URL.revokeObjectURL(a.href);
  setState($("packetState"), "Packet downloaded as JSON.");
});

function showVerify(result) {
  $("verifyResults").innerHTML = result.checks.map(c =>
    "<li><svg class='" + (c.pass ? "pass" : "fail") + "'><use href='#i-" + (c.pass ? "check" : "eyeoff") + "'/></svg>" +
    "<span><b>" + esc(c.label) + ": " + (c.pass ? "pass" : "fail") + "</b><small>" + esc(c.detail) + "</small></span></li>"
  ).join("") +
    "<li><span><b>Verdict: " + (result.ok ? "packet holds together." : "do not trust this packet.") + "</b></span></li>";
}

$("tamperBtn").addEventListener("click", () => {
  if (!packet) return;
  const bad = tamperPacket(packet);
  $("verifyInput").value = JSON.stringify(bad, null, 2);
  showVerify(verifyPacket(bad));
  setState($("packetState"), "Tampered copy loaded in the verify box. Integrity check should fail.", true);
  document.getElementById("verify").scrollIntoView({ behavior: "smooth" });
});

$("loadCurrentBtn").addEventListener("click", () => {
  if (packet) $("verifyInput").value = JSON.stringify(packet, null, 2);
});

function parseVerifyInput() {
  try { return JSON.parse($("verifyInput").value); }
  catch (e) {
    showVerify({ ok: false, checks: [{ label: "JSON parse", pass: false, detail: "That text is not valid JSON." }] });
    return null;
  }
}

$("verifyBtn").addEventListener("click", () => {
  const p = parseVerifyInput();
  if (p) showVerify(verifyPacket(p));
});

$("verifyFullBtn").addEventListener("click", () => {
  const p = parseVerifyInput();
  if (p) showVerify(verifyPacket(p, readInvoice(), $("f-salt").value));
});

// Seeded sample: committed and paid, lender view first, so the page proves itself in 10 seconds.
loadSample(0);
pay();
audience = "lender";
render();
$("verifyInput").value = JSON.stringify(packet, null, 2);
