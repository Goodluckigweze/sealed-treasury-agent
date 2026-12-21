import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runPayrollWorkflow, getRoleView, parseCsv } from "../src/index.js";
const clean = readFileSync(new URL("../examples/payroll.csv", import.meta.url), "utf8");
test("clean CSV seals, total 4000 headcount 5", () => {
  const r = runPayrollWorkflow(clean, { cap: 4000 });
  assert.equal(r.ok, true); assert.equal(r.total, 4000); assert.equal(r.headcount, 5);
  assert.equal(r.auditorPack.withinCap, true); assert.equal(r.auditorPack.amountsSealed, true);
});
test("role views do not leak amounts", () => {
  const r = runPayrollWorkflow(clean, { cap: 4000 });
  assert.equal(getRoleView(r, "employee", "Amina").amount, 1200);
  assert.equal(JSON.stringify(getRoleView(r, "auditor")).includes("1200"), false);
  assert.equal(JSON.stringify(getRoleView(r, "public")).includes("4000"), false);
});
test("dirty CSV blocked duplicate and over cap", () => {
  const dirty = clean.replace("INV-101", "inv-104").replace("Amina,1200", "Amina,1700");
  const r = runPayrollWorkflow(dirty, { cap: 4000 });
  assert.equal(r.ok, false);
  assert.ok(r.warnings.some((w) => w.code === "duplicate_invoice"));
  assert.ok(r.warnings.some((w) => w.code === "over_cap"));
});
test("wallet changed, bad amount, bad wallet flagged", () => {
  const csv = "name,amount,wallet,invoice,lastWallet\nAmina,12.5,0x123,INV-1,0x9999999999999999999999999999999999999999\n";
  const codes = runPayrollWorkflow(csv, { cap: 4000 }).warnings.map((w) => w.code);
  assert.ok(codes.includes("bad_amount")); assert.ok(codes.includes("bad_wallet")); assert.ok(codes.includes("wallet_changed"));
});
test("empty and missing column fail closed", () => {
  assert.equal(runPayrollWorkflow("", { cap: 4000 }).ok, false);
  assert.equal(runPayrollWorkflow("name,amount\nAmina,10\n", { cap: 4000 }).ok, false);
  assert.equal(parseCsv("").warnings[0].code, "empty_csv");
});
test("quoted comma name and BOM parse", () => {
  const csv = "\uFEFFname,amount,wallet,invoice,lastWallet\n\"Ada, B\",100,0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa,INV-9,0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\n";
  const r = runPayrollWorkflow(csv, { cap: 4000 });
  assert.equal(r.ok, true); assert.equal(r.payslips[0].name, "Ada, B");
});
test("bad cap flagged", () => {
  assert.ok(runPayrollWorkflow(clean, { cap: 0 }).warnings.some((w) => w.code === "bad_cap"));
});
