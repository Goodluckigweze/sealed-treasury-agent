import test from "node:test";
import assert from "node:assert/strict";
import { runPayrollWorkflow, getRoleView, buildPayslipInvoice, renderInvoiceSvg, buildAuditorPack, PROOF } from "../src/index.js";

const clean = `name,amount,wallet,invoice,lastWallet
Amina,1200,0x1111111111111111111111111111111111111111,INV-101,0x1111111111111111111111111111111111111111
Bola,700,0x2222222222222222222222222222222222222222,INV-102,0x2222222222222222222222222222222222222222
Chidi,900,0x3333333333333333333333333333333333333333,INV-103,0x3333333333333333333333333333333333333333
Efe,800,0x4444444444444444444444444444444444444444,INV-104,0x4444444444444444444444444444444444444444
Vendor,400,0x5555555555555555555555555555555555555555,INV-105,0x5555555555555555555555555555555555555555`;
const dirty = clean.replace("INV-105", "INV-104").replace("Vendor,400", "Vendor,900");

test("clean run seals locally, no chain tx claimed", () => {
  const r = runPayrollWorkflow(clean, { cap: 4000 });
  assert.equal(r.ok, true); assert.equal(r.total, 4000); assert.equal(r.headcount, 5);
  assert.equal(r.onchainTxCreated, false); assert.equal(r.runKind, "browser-or-local-check");
  assert.equal(r.proofReference.sealTx, PROOF.sealTx);
});
test("dirty run blocked", () => {
  const r = runPayrollWorkflow(dirty, { cap: 4000 });
  assert.equal(r.ok, false);
  assert.ok(r.warnings.some((w) => w.code === "duplicate_invoice"));
  assert.ok(r.warnings.some((w) => w.code === "over_cap"));
});
test("role views do not leak", () => {
  const r = runPayrollWorkflow(clean, { cap: 4000 });
  assert.equal(getRoleView(r, "employee", "Amina").amount, 1200);
  assert.equal(getRoleView(r, "auditor").total, 4000);
  assert.equal(JSON.stringify(getRoleView(r, "public")).includes("1200"), false);
});
test("invoice carries amount, wallet, tx hash, honest note", () => {
  const r = runPayrollWorkflow(clean, { cap: 4000 });
  const inv = buildPayslipInvoice(r, "Amina", { date: "2026-12-21" });
  assert.equal(inv.amountUsd, 1200); assert.equal(inv.invoiceNo, "INV-101");
  assert.equal(inv.proof.sealTx, PROOF.sealTx); assert.equal(inv.onchainTxCreated, false);
  const svg = renderInvoiceSvg(inv);
  assert.ok(svg.includes("$1,200")); assert.ok(svg.includes(PROOF.sealTx));
  assert.ok(svg.includes("no new")); assert.ok(svg.startsWith("<svg"));
});
test("invoice null for unknown or blocked", () => {
  assert.equal(buildPayslipInvoice(runPayrollWorkflow(dirty, { cap: 4000 }), "Amina"), null);
  assert.equal(buildPayslipInvoice(runPayrollWorkflow(clean, { cap: 4000 }), "Nobody"), null);
});
test("empty and missing column fail closed", () => {
  assert.equal(runPayrollWorkflow("", { cap: 4000 }).ok, false);
  assert.equal(runPayrollWorkflow("name,amount\nA,5", { cap: 4000 }).ok, false);
});
test("wallet changed and bad amount flagged", () => {
  const csv = clean.replace("Amina,1200,0x1111", "Amina,12.5,0x9999");
  const r = runPayrollWorkflow(csv, { cap: 4000 });
  assert.ok(r.warnings.some((w) => w.code === "bad_amount"));
});

test("anchor invoice and auditor pack carry every hash", () => {
  const r = runPayrollWorkflow(clean, { cap: 4000 });
  const anchor = "0x" + "ab".repeat(32);
  const inv = buildPayslipInvoice(r, "Amina", { anchorTx: anchor, commitment: "cd".repeat(32) });
  assert.equal(inv.anchorTx, anchor); assert.equal(inv.onchainTxCreated, true);
  assert.ok(renderInvoiceSvg(inv).includes("your anchor tx"));
  const pack = buildAuditorPack(r, { anchorTx: anchor, commitment: "cd".repeat(32) });
  assert.equal(pack.hashes.anchorTx, anchor);
  assert.equal(pack.hashes.sealTx, PROOF.sealTx);
  assert.equal(pack.hashes.deployTx, PROOF.deployTx);
  assert.equal(pack.individualAmountsIncluded, false);
  assert.equal(JSON.stringify(pack).includes("1200"), false);
});
