import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runPayrollWorkflow } from "../src/index.js";

test("clean CSV seals with auditor total only", () => {
  const csv = readFileSync(new URL("../examples/payroll.csv", import.meta.url), "utf8");
  const r = runPayrollWorkflow(csv, { cap: 4000 });
  assert.equal(r.ok, true);
  assert.equal(r.total, 4000);
  assert.equal(r.headcount, 5);
  assert.equal(r.auditorPack.withinCap, true);
  assert.equal(r.publicView.amountsSealed, true);
});

test("duplicate and wallet change block sealing", () => {
  const csv = "name,amount,wallet,invoice,lastWallet\nA,100,0xaaa,INV-1,0xbbb\nB,100,0xccc,INV-1,0xccc\n";
  const r = runPayrollWorkflow(csv, { cap: 4000 });
  assert.equal(r.ok, false);
  assert.equal(r.warnings.length, 2);
});
