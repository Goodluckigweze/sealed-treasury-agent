#!/usr/bin/env node
// Agent and local command: sealed-treasury payroll.csv --cap 4000
import { readFileSync } from "node:fs";
import { runPayrollWorkflow, getRoleView } from "../src/index.js";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const capIdx = args.indexOf("--cap");
const cap = capIdx >= 0 ? Number(args[capIdx + 1]) : 4000;
if (!file) {
  console.error("Usage: sealed-treasury <payroll.csv> [--cap 4000] [--employee Name]");
  process.exit(2);
}
const csvText = readFileSync(file, "utf8");
const result = runPayrollWorkflow(csvText, { cap });
const empIdx = args.indexOf("--employee");
const out = result.ok
  ? { ...result, payslips: undefined,
      employeeView: empIdx >= 0 ? getRoleView(result, "employee", args[empIdx + 1]) : undefined,
      auditorView: getRoleView(result, "auditor"),
      publicView: getRoleView(result, "public") }
  : result;
console.log(JSON.stringify(out, null, 2));
process.exit(result.ok ? 0 : 1);
