import { SAMPLE_INVOICES, createRecord, markPaid } from "./core.js";
import { computeVerdict, createAuditorDesk, lenderScorecard, passportUnionGate, tamperFails, proofPack, ZAMA_BSC_TESTNET } from "./verdict-core.js";

const SAMPLE = [
  { invoiceId: "VP-1042", amount: 4850, paidAmount: 4850, dueDate: "2026-12-20", paidOn: "2026-12-18" },
  { invoiceId: "VP-1043", amount: 920, paidAmount: 400, dueDate: "2026-12-22", paidOn: "2026-12-21" },
  { invoiceId: "VP-1044", amount: 12500, paidAmount: 12500, dueDate: "2026-12-10", paidOn: "2026-12-14" },
];
const $ = (id) => document.getElementById(id);
function render() {
  const v = computeVerdict(SAMPLE[0]);
  $("verdictOut").innerHTML =
    `<div class="verdict-seal"><b>${v.paidInFull ? "Paid in full" : "Part paid"}</b><span>${v.onTime ? "On time" : "Late"}</span><span>Band ${v.bandLabel}</span></div>` +
    `<p>Invoice ${v.invoiceId}. Exact amount stays veiled. Only the verdict opens: paid in full, on time, amount band.</p>` +
    `<p class="mono">Verdict handle digest ${v.handleDigest}</p>`;
  const desk = createAuditorDesk();
  desk.grant("VP-1042", "auditor", "2026-12-26", 14);
  const inside = desk.canDecrypt("VP-1042", "auditor", "2027-01-05");
  desk.revoke("VP-1042", "auditor", "2027-01-06");
  const after = desk.canDecrypt("VP-1042", "auditor", "2027-01-07");
  $("auditorOut").innerHTML = `<p>Grant window decrypt: <b>${inside ? "allowed" : "denied"}</b>. After revoke: <b>${after ? "allowed" : "denied"}</b>.</p>` +
    "<ul>" + desk.log.map((l) => `<li>${l.event} ${l.invoiceId} ${l.on}</li>`).join("") + "</ul>";
  const s = lenderScorecard(SAMPLE);
  $("lenderOut").innerHTML = `<p><b>${s.paidInFull} of ${s.invoices}</b> paid in full. On time streak <b>${s.onTimeStreak}</b>. Bands: ${s.bands.join(", ")}.</p><p>Built from revealed verdicts only. No exact amounts enter the scorecard.</p>`;
  $("proofOut").innerHTML = "<ul>" + proofPack().map((p) => `<li><b>${p.label}:</b> ${p.value}</li>`).join("") + "</ul>" +
    `<p><a href="${ZAMA_BSC_TESTNET.explorer}/address/${ZAMA_BSC_TESTNET.cUSDCMock}" target="_blank" rel="noopener">cUSDCMock on BSC testnet explorer</a> · <a href="${ZAMA_BSC_TESTNET.faucet}" target="_blank" rel="noopener">Free tBNB faucet</a></p>`;
}
$("verdictBtn")?.addEventListener("click", render);
$("tamperVerdictBtn")?.addEventListener("click", () => {
  const record = markPaid(createRecord(SAMPLE_INVOICES[0], "veil-salt-keep-private", "2026-12-26"), SAMPLE_INVOICES[0].amount, "2026-12-26");
  const t = tamperFails(record);
  const u = passportUnionGate(record, ["public", "lender"]);
  $("tamperOut").innerHTML = `<p>Clean packet verifies: <b>${t.cleanVerifies}</b>. Tampered packet verifies: <b>${t.tamperedVerifies}</b>. Union of public plus lender doors safe to send: <b>${u.safeToSend}</b>, score ${u.unionScore}.</p>`;
});
render();

document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const ov = a.closest('.bold-overlay,.nav-panel,.menu-overlay,[class*="overlay"]'); if (!ov) return; const c = ov.querySelector('button'); if (c) c.click(); ov.classList.remove('open','active','show'); document.body.classList.remove('nav-open','menu-open'); document.body.style.overflow = ''; const t = document.querySelector('.nav-toggle,.menu-toggle,[aria-label="Menu"]'); if (t) t.setAttribute('aria-expanded', 'false'); });

document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || a.getAttribute('href') === '#') return; document.querySelectorAll('button').forEach((b) => { if (/close/i.test(b.textContent || '') || /close/i.test(b.getAttribute('aria-label') || '')) b.click(); }); document.querySelectorAll('[class*="overlay"],[class*="nav-panel"],[class*="menu-panel"]').forEach((o) => o.classList.remove('open','active','show')); document.body.classList.remove('nav-open','menu-open'); document.body.style.overflow = ''; document.documentElement.style.overflow = ''; });
