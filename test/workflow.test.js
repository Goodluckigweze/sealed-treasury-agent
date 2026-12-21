import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCsv, runPayrollWorkflow, getRoleView } from "../src/index.js";

const W = (n) => "0x" + String(n).repeat(40).slice(0, 40);
const clean = readFileSync(new URL("../examples/payroll.csv", import.meta.url), "utf8");

test("clean CSV seals, auditor total only", () => {
  const r = runPayrollWorkflow(clean, { cap: 4000 });
  assert.equal(r.ok, true);
  assert.equal(r.total, 4000);
  assert.equal(r.headcount, 5);
  assert.equal(r.auditorPack.withinCap, true);
  assert.equal("payslips" in r.auditorPack, false);
});

test("role views never leak another salary", () => {
  const r = runPayrollWorkflow(clean, { cap: 4000 });
  const emp = getRoleView(r, "employee", "Amina");
  assert.equal(emp.amount, 1200);
  assert.equal(JSON.stringify(emp).includes("700"), false);
  const aud = getRoleView(r, "auditor");
  assert.equal(aud.total, 4000);
  assert.equal(JSON.stringify(aud).includes("1200"), false);
  assert.equal(getRoleView(r, "public").amountsSealed, true);
  assert.equal(getRoleView(r, "employee", "Nobody").error, "payslip_not_found");
});

test("duplicate invoice, wallet change, over cap block sealing", () => {
  const csv = `name,amount,wallet,invoice,lastWallet\nA,3000,${W(1)},INV-1,${W(2)}\nB,2000,${W(3)},inv-1,${W(3)}\n`;
  const r = runPayrollWorkflow(csv, { cap: 4000 });
  assert.equal(r.ok, false);
  const types = r.warnings.map((w) => w.type);
  assert.ok(types.includes("duplicate_invoice"));
  assert.ok(types.includes("wallet_changed"));
  assert.ok(types.includes("over_cap"));
});

test("bad inputs fail closed, never throw to caller", () => {
  for (const bad of ["", "name,amount\nA,10\n", "name,amount,wallet\nA,10.5," + W(1) + "\n",
    "name,amount,wallet\nA,-5," + W(1) + "\n", "name,amount,wallet\nA,10,notawallet\n"]) {
    const r = runPayrollWorkflow(bad, { cap: 4000 });
    assert.equal(r.ok, false, bad);
  }
  assert.equal(runPayrollWorkflow(clean, { cap: NaN }).ok, false);
  assert.equal(runPayrollWorkflow(clean, { cap: -1 }).ok, false);
});

test("quoted names with commas and BOM parse safely", () => {
  const csv = "\uFEFFname,amount,wallet\n\"Ada, Lovelace\",500," + W(7) + "\n";
  const { rows } = parseCsv(csv);
  assert.equal(rows[0].name, "Ada, Lovelace");
  assert.equal(runPayrollWorkflow(csv, { cap: 4000 }).ok, true);
});

test("duplicate wallet and name are flagged", () => {
  const csv = `name,amount,wallet\nA,100,${W(1)}\nA,100,${W(1)}\n`;
  const types = runPayrollWorkflow(csv, { cap: 4000 }).warnings.map((w) => w.type);
  assert.ok(types.includes("duplicate_wallet"));
  assert.ok(types.includes("duplicate_name"));
});

test("unknown and proto columns cannot pollute rows", () => {
  const csv = `name,amount,wallet,__proto__\nA,100,${W(1)},polluted\n`;
  const r = runPayrollWorkflow(csv, { cap: 4000 });
  assert.equal(r.ok, true);
  assert.equal({}.polluted, undefined);
});
