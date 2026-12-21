#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { runPayrollWorkflow, getRoleView } from "../src/index.js";
const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const capArg = args.indexOf("--cap");
const empArg = args.indexOf("--employee");
const cap = capArg >= 0 ? Number(args[capArg + 1]) : 4000;
if (!file) { console.error("Usage: sealed-treasury payroll.csv --cap 4000 [--employee Amina]"); process.exit(2); }
const result = runPayrollWorkflow(readFileSync(file, "utf8"), { cap });
const out = empArg >= 0 ? { ...result, employeeView: getRoleView(result, "employee", args[empArg + 1]) } : result;
console.log(JSON.stringify(out, null, 2));
process.exit(result.ok ? 0 : 1);
