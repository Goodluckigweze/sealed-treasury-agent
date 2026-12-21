#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { runPayrollWorkflow, getRoleView, buildPayslipInvoice, renderInvoiceSvg } from "../src/index.js";
const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const cap = Number(args[args.indexOf("--cap") + 1] || 4000);
const empIdx = args.indexOf("--employee");
const employee = empIdx >= 0 ? args[empIdx + 1] : null;
if (!file) { console.error("Usage: sealed-treasury payroll.csv --cap 4000 [--employee Amina] [--invoice payslip.svg]"); process.exit(2); }
const result = runPayrollWorkflow(readFileSync(file, "utf8"), { cap });
console.log(JSON.stringify(employee ? getRoleView(result, "employee", employee) : result, null, 2));
const invIdx = args.indexOf("--invoice");
if (invIdx >= 0) {
  const inv = buildPayslipInvoice(result, employee || result.payslips[0]?.name);
  if (!inv) { console.error("No invoice: run blocked or employee not found."); process.exit(1); }
  writeFileSync(args[invIdx + 1], renderInvoiceSvg(inv));
  console.error(`Invoice image written to ${args[invIdx + 1]} (seal tx ${inv.proof.sealTx})`);
}
process.exit(result.ok ? 0 : 1);
