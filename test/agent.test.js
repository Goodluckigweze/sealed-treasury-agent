import test from "node:test";import assert from "node:assert";
import {checkPayroll,auditorProof,employeePayslip} from "../src/index.js";
const rows=[{name:"Amina",amount:1200,wallet:"0x1",lastWallet:"0x1"},{name:"Vendor",amount:450,wallet:"0x2",lastWallet:"0x2",invoice:"INV-104"},{name:"Vendor copy",amount:450,wallet:"0x2",lastWallet:"0x2",invoice:"INV-104"},{name:"Tunde",amount:600,wallet:"0xNEW",lastWallet:"0xOLD"}];
test("checks cap duplicate wallet",()=>{const r=checkPayroll(rows,{cap:2000});assert.equal(r.ok,false);assert.equal(r.warnings.length,3)});
test("auditor proof hides amounts",()=>{const p=auditorProof(rows,{cap:5000});assert.equal(p.total,2700);assert.equal(p.individualAmounts,"sealed")});
test("payslip own only",()=>{assert.equal(employeePayslip(rows,"Amina").amount,1200)});
