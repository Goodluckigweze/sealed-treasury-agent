const CAP=4000;
let rows=[
{name:"Amina · design",amount:1200,wallet:"0xAmina…41",lastWallet:"0xAmina…41",invoice:""},
{name:"Chidi · engineering",amount:1050,wallet:"0xChidi…07",lastWallet:"0xChidi…07",invoice:""},
{name:"Funmi · operations",amount:700,wallet:"0xFunmi…93",lastWallet:"0xFunmi…93",invoice:""},
{name:"Tunde · support",amount:600,wallet:"0xNEW…88",lastWallet:"0xTunde…12",invoice:""},
{name:"Vendor · studio",amount:450,wallet:"0xVend…55",lastWallet:"0xVend…55",invoice:"INV-104"},
{name:"Vendor · studio copy",amount:450,wallet:"0xVend…55",lastWallet:"0xVend…55",invoice:"INV-104"}];
let sealed=false,role="employer",fixed={};
const $=id=>document.getElementById(id);
const money=n=>"$"+n.toLocaleString();
function total(){return rows.reduce((s,r)=>s+r.amount,0)}
function renderList(){$("paylist").innerHTML=rows.map(r=>`<div class="payrow"><span>${r.name}</span><b class="${sealed?"masked":""}">${money(r.amount)}</b><span>${r.wallet} ${r.invoice}</span></div>`).join("")+`<div class="payrow"><b>Total</b><b>${money(total())}</b><span>Cap ${money(CAP)}</span></div>`}
function warnings(){const w=[];if(total()>CAP)w.push({id:"cap",t:`Over budget: total ${money(total())} beats cap ${money(CAP)} by ${money(total()-CAP)}.`,fix:"Trim vendor copy row",act:()=>{rows.pop()}});
const seen={};rows.forEach(r=>{if(r.invoice&&seen[r.invoice])w.push({id:"dup",t:`Duplicate invoice ${r.invoice}: this vendor was already in the run. Paying twice is the classic spreadsheet loss.`,fix:"Remove duplicate",act:()=>{let seen2=0;rows=rows.filter(x=>!x.invoice||x.invoice!==r.invoice||++seen2===1)}});seen[r.invoice]=1});
rows.forEach(r=>{if(r.wallet!==r.lastWallet)w.push({id:"wallet",t:`Wallet changed for ${r.name}: ${r.lastWallet} last month, ${r.wallet} now. Confirm with the person, a hacked email sends exactly this.`,fix:"Confirm with person, keep new wallet",act:()=>{r.lastWallet=r.wallet}})});
return w}
function check(){const w=warnings();if(!w.length){$("checks").innerHTML=`<div class="okbox"><b>Agent: run is clean.</b><br>Total ${money(total())} inside cap ${money(CAP)}. No duplicate invoice. No wallet change unconfirmed. Safe to seal.</div>`;$("sealBtn").disabled=false;return}
$("sealBtn").disabled=true;$("checks").innerHTML=w.map((x,i)=>`<div class="warn"><b>Stop.</b> ${x.t}<br><button class="btn ghost" data-fix="${i}">${x.fix}</button></div>`).join("");
document.querySelectorAll("[data-fix]").forEach(b=>b.onclick=()=>{w[+b.dataset.fix].act();renderList();check();renderRole()})}
$("checkBtn").onclick=check;
$("sealBtn").onclick=()=>{sealed=true;renderList();renderRole();document.querySelectorAll(".ledger .amt").forEach(e=>e.classList.add("masked"));$("heroStamp").textContent="SEALED";$("sealStatus").textContent="Sealed on testnet design path. Salaries masked, auditor total still provable. Demo hash 0xsealed…demo, no real funds moved.";$("sealBtn").disabled=true};
function renderRole(){const v=$("roleView");const mask=a=>sealed?`<span class="masked">${money(a)}</span>`:"Seal the run first";
if(role==="employer")v.innerHTML=`<p><b>Employer</b> sees the full run they approved: ${rows.length} rows, total ${money(total())}, cap ${money(CAP)}.</p>`+rows.map(r=>`<div class="payrow"><span>${r.name}</span><b>${money(r.amount)}</b><span>${r.wallet}</span></div>`).join("");
if(role==="employee")v.innerHTML=`<p><b>${rows[0].name}, employee,</b> opens only their payslip: <b>${sealed?money(rows[0].amount):"seal first"}</b>, December, included in sealed run. They cannot see coworkers. This receipt works as income proof.</p>`;
if(role==="auditor")v.innerHTML=`<p><b>Auditor</b> sees total <b>${money(total())}</b>, headcount <b>${rows.length}</b>, cap result <b>${total()<=CAP?"PASS":"FAIL"}</b>, date and proof hashes. No names with amounts. Deeper access only if employer grants it for an investigation, logged and revocable.</p>`;
if(role==="public")v.innerHTML=`<p><b>Public</b> sees payments happened, addresses and timing. Amounts: ${rows.map(r=>mask(r.amount)).join(" · ")}. Confidentiality, not full anonymity.</p>`}
document.querySelectorAll("[data-role]").forEach(b=>b.onclick=()=>{role=b.dataset.role;document.querySelectorAll("[data-role]").forEach(x=>x.classList.toggle("active",x===b));renderRole()});
function download(name,obj){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:"application/json"}));a.download=name;a.click()}
$("payslipBtn").onclick=()=>{if(!sealed){$("sealStatus").textContent="Seal the run first, then payslip downloads.";return}download("payslip.json",{employee:rows[0].name,amount:rows[0].amount,month:"December",proof:"included in sealed run, coworkers hidden"})};
$("auditBtn").onclick=()=>{if(!sealed){$("sealStatus").textContent="Seal the run first, then auditor proof downloads.";return}download("auditor-proof-pack.json",{total:total(),headcount:rows.length,cap:CAP,capResult:total()<=CAP?"PASS":"FAIL",date:new Date().toISOString(),individualAmounts:"sealed",hashes:["0xsealed…demo"]})};
$("csv").onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{const lines=t.trim().split(/\n/).slice(1);const parsed=lines.map(l=>{const[name,amount,wallet,invoice]=l.split(",");return{name:name||"Payee",amount:+amount||0,wallet:wallet||"",lastWallet:wallet||"",invoice:invoice||""}}).filter(r=>r.amount>0);if(parsed.length){rows=parsed;sealed=false;renderList();check();renderRole()}})};
const clips=[["Budget cap stop","Boss sets $4,000 cap.","Pay list totals $4,450.","Agent stops run before money moves.","Fix row, total $4,000, pass."],
["Duplicate invoice","Vendor INV-104 appears twice.","Agent matches invoice history.","Second payment blocked.","Company keeps $450."],
["Wallet change warning","Tunde wallet differs from last month.","Agent asks confirm with person.","Hacked email trick caught.","Pay only after confirmation."],
["Private payslip","Amina opens her receipt.","She sees $1,200 only.","Coworker pay stays sealed.","Income proof without exposure."],
["Auditor proof","Accountant opens proof pack.","Total $4,000, 5 people, cap pass.","No salary list.","Books close, privacy holds."],
["Agent package","Another AI agent calls checkPayroll.","Warnings return in plain words.","Boss approves once.","Proof pack returned to agent."]];
$("clips").innerHTML=clips.map((c,i)=>`<article class="clip"><h3>${c[0]}</h3><div class="screen" id="clip${i}">Press play. Real example, step by step.</div><button class="btn ghost" data-clip="${i}" style="color:#fff;border-color:#fff">Play clip</button></article>`).join("");
document.querySelectorAll("[data-clip]").forEach(b=>b.onclick=()=>{const c=clips[+b.dataset.clip];let i=1;const el=$("clip"+b.dataset.clip);el.textContent=c[i];const t=setInterval(()=>{i++;if(i>=c.length){clearInterval(t);el.textContent=c[c.length-1]+" ✓";return}el.textContent=c[i]},1100)});
const copies={install:"npm install github:Goodluckigweze/sealed-treasury-agent",call:`import { checkPayroll, auditorProof } from "sealed-treasury-agent";\n\nconst result = checkPayroll(rows, { cap: 5000 });\n// result.warnings: duplicate invoice, wallet change, over cap\nconst proof = auditorProof(rows, { cap: 5000 });\n// proof: total, headcount, capResult. No individual amounts.`,
tool:`{\n  "name": "sealed_payroll_check",\n  "description": "Check a payroll run for cap, duplicate invoice and wallet change, then return auditor proof without individual amounts.",\n  "input": { "rows": [], "cap": 5000 }\n}`};
let copyKey="install";function renderCopy(){$("copyBox").textContent=copies[copyKey]}
document.querySelectorAll("[data-copy]").forEach(b=>b.onclick=()=>{copyKey=b.dataset.copy;document.querySelectorAll("[data-copy]").forEach(x=>x.classList.toggle("active",x===b));renderCopy()});
$("copyBtn").onclick=async()=>{await navigator.clipboard.writeText(copies[copyKey]);$("copyMsg").textContent=" Copied."};
renderList();renderRole();renderCopy();
