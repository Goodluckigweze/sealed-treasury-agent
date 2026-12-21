export function checkPayroll(rows,{cap=Infinity}={}){const warnings=[];if(!rows.length)warnings.push({type:"empty",message:"Empty payroll"});for(const r of rows)if(!Number.isFinite(r.amount)||r.amount<=0)warnings.push({type:"bad_amount",name:r.name,message:"Amount must be positive"});const total=rows.reduce((s,r)=>s+r.amount,0);
if(total>cap)warnings.push({type:"over_cap",total,cap,message:`Total ${total} beats cap ${cap}`});
const seen=new Set();for(const r of rows){if(r.invoice&&seen.has(r.invoice))warnings.push({type:"duplicate_invoice",invoice:r.invoice,message:`Duplicate invoice ${r.invoice}`});if(r.invoice)seen.add(r.invoice);
if(r.lastWallet&&r.wallet!==r.lastWallet)warnings.push({type:"wallet_changed",name:r.name,message:`Wallet changed for ${r.name}, confirm with the person`});}
return{ok:warnings.length===0,total,headcount:rows.length,warnings}}
export function auditorProof(rows,{cap=Infinity}={}){const total=rows.reduce((s,r)=>s+r.amount,0);
return{total,headcount:rows.length,cap,capResult:total<=cap?"PASS":"FAIL",individualAmounts:"sealed"}}
export function employeePayslip(rows,name){const r=rows.find(x=>x.name===name);if(!r)return null;
return{employee:r.name,amount:r.amount,proof:"included in sealed run, coworkers hidden"}}
export const agentTool={name:"sealed_payroll_check",description:"Check payroll for cap, duplicate invoice and wallet change, return auditor proof without individual amounts."};
