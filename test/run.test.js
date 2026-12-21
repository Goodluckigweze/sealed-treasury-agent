"use strict";
const test = require("node:test");
const assert = require("node:assert");
const lib = require("../src/index.js");

test("clean payroll passes: five people, total 4000, cap 4000", () => {
  const r = lib.runPayrollWorkflow(lib.CLEAN_CSV, { cap: 4000 });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.total, 4000);
  assert.strictEqual(r.people, 5);
  assert.deepStrictEqual(r.warnings, []);
  assert.deepStrictEqual(r.errors, []);
});

test("planted payroll is blocked with seeded warnings", () => {
  const r = lib.runPayrollWorkflow(lib.PLANTED_CSV, { cap: 4000 });
  assert.strictEqual(r.blocked, true);
  const joined = r.warnings.join(" ");
  assert.match(joined, /Wallet changed for Bola/);
  assert.match(joined, /Duplicate invoice INV-104 for Amina/);
  assert.match(joined, /Efe is over cap: 4500 vs cap 4000/);
});

test("fail closed on bad amount, bad wallet, missing column", () => {
  const bad = "name,wallet,amount,invoice\nX,not-a-wallet,abc,INV-1\nY,0x1111111111111111111111111111111111111111,-5,INV-2";
  const r = lib.runPayrollWorkflow(bad, { cap: 4000 });
  assert.strictEqual(r.blocked, true);
  assert.ok(r.errors.length >= 3);
  const missing = lib.runPayrollWorkflow("name,amount\nAmina,1200", { cap: 4000 });
  assert.strictEqual(missing.blocked, true);
  assert.strictEqual(lib.runPayrollWorkflow("", { cap: 4000 }).blocked, true);
});

test("role views do not leak salaries", () => {
  const r = lib.runPayrollWorkflow(lib.CLEAN_CSV, { cap: 4000 });
  const emp = lib.getRoleView(r, "employee", "Amina");
  assert.strictEqual(emp.amount, 1200);
  assert.ok(!JSON.stringify(emp).includes("800"));
  const aud = lib.getRoleView(r, "auditor", "Amina");
  assert.strictEqual(aud.total, 4000);
  assert.strictEqual(aud.withinCap, true);
  assert.ok(!JSON.stringify(aud).includes("1200"));
  const pub = lib.getRoleView(r, "public", "Amina");
  assert.ok(!JSON.stringify(pub).includes("Amina"));
  assert.ok(!JSON.stringify(pub).includes("1200"));
  const boss = lib.getRoleView(r, "employer", "Amina");
  assert.strictEqual(boss.rows.length, 5);
});

test("invoice includes confidential token transfer proof and escapes XSS", () => {
  const r = lib.runPayrollWorkflow(lib.CLEAN_CSV, { cap: 4000 });
  const inv = lib.buildPayslipInvoice(r, "Amina");
  assert.strictEqual(inv.amount, 1200);
  assert.strictEqual(inv.confidentialTokenTransfer.symbol, "sMOCK");
  const svg = lib.renderInvoiceSvg(inv);
  assert.match(svg, /MockConfidentialToken/);
  assert.match(svg, /0x5e211df409b837d31774dd060d37a813b06ebb7f9b12943bb0fcffd12f4c8f77/);
  assert.match(svg, /not Zama FHE, not spendable/);
  const evil = Object.assign({}, inv, { employee: '<script>alert(1)</script>' });
  const evilSvg = lib.renderInvoiceSvg(evil);
  assert.ok(!evilSvg.includes("<script>alert"));
  assert.match(evilSvg, /&lt;script&gt;/);
});

test("auditor pack carries all hashes, proof constants present", () => {
  const r = lib.runPayrollWorkflow(lib.CLEAN_CSV, { cap: 4000 });
  const pack = lib.buildAuditorPack(r);
  assert.strictEqual(pack.rowHashes.length, 5);
  assert.match(pack.csvHash, /^0x[0-9a-f]{64}$/);
  assert.strictEqual(pack.hashes.transferTx, lib.PROOF.confidentialTokenTransfer.transferTx);
  assert.strictEqual(lib.PROOF.chainId, 97);
  assert.strictEqual(lib.PROOF.confidentialTokenTransfer.block, 149845553);
  assert.strictEqual(lib.PROOF.zamaProof.employeeAmount, 1200);
});

test("parseCsv handles quoted fields", () => {
  const csv = 'name,wallet,amount,invoice\n"Amina, A.",0x1111111111111111111111111111111111111111,1200,INV-104';
  const parsed = lib.parseCsv(csv);
  assert.strictEqual(parsed.rows[0].name, "Amina, A.");
});
