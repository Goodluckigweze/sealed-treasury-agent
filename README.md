# Sealed Treasury Agent

An AI treasury agent that runs private payroll inside encrypted budget rules, proves the total to an auditor, and reveals each amount only to the person paid.

Live site https://goodluckigweze.github.io/sealed-treasury-agent/

## Try it in two minutes, no install

Open the live site. The demo panel runs in your browser.

1. Run agent checks on the seeded pay list. Three warnings block sealing: over cap, duplicate invoice, wallet changed.
2. Tap Fix planted problems and run again. Clean total 4000 dollars, five people, sealed.
3. Switch roles. Employer sees all payslips, employee Amina sees only 1200, auditor sees total and cap verdict only, public sees sealed amounts.
4. Upload your own CSV and run it. The file never leaves your browser.

## Live Zama proof, BNB testnet chain 97

Contract 0xc221cae4ef043c7aec6d86d8f1a10803a55cb115

Explorer https://testnet.bscscan.com/address/0xc221cae4ef043c7aec6d86d8f1a10803a55cb115

Deploy tx https://testnet.bscscan.com/tx/0x22a411b6beda80075a2518a9bf028c6a22d81a18a17064b122d0199f28910798

Seal run tx https://testnet.bscscan.com/tx/0x549029b5ebae8ae001fce3fd2ceae02076ca7fa86ab68977d8831abdb69811ef

Encrypted cap 4000, five encrypted payslips, encrypted total at or under encrypted cap. Employee decrypts own payslip 1200. Auditor decrypts total 4000 and within cap true. Auditor blocked from employee payslip. Proof in deployment.json.

## Agent package, one call

```bash
npm install @goodluckigweze/sealed-treasury-agent --registry=https://npm.pkg.github.com
# No token route, same code: npm install github:Goodluckigweze/sealed-treasury-agent#clean-demo
```

```js
import { runPayrollWorkflow, getRoleView } from "@goodluckigweze/sealed-treasury-agent";

const result = runPayrollWorkflow(csvText, { cap: 4000 });
if (!result.ok) showWarnings(result.warnings);
else {
  const amina = getRoleView(result, "employee", "Amina");
  const auditor = getRoleView(result, "auditor");
}
```

CSV columns name, amount, wallet, invoice, lastWallet. Amounts are whole dollars. Example in examples/payroll.csv.

Checks over cap, duplicate invoice, wallet changed, duplicate wallet, duplicate name, bad amounts, bad wallets, missing columns. Warnings block sealing and fail closed. Clean runs return payslips for the employer, auditorPack for the auditor, publicView for everyone else. Use getRoleView so no salary leaks to the wrong role.

Run tests with npm test.

## Honest limits

Amounts hidden, addresses and timing public. This is confidentiality, not full anonymity. Testnet proof layer, no real funds moved. Mainnet business payments need security audit and legal review.

## Exact taps on the website

1. Open https://goodluckigweze.github.io/sealed-treasury-agent/
2. Tap Try it now: upload your CSV, or scroll to the Try it now panel.
3. Tap the red dashed Upload your payroll CSV here box and choose your file, or drag and drop it, or paste CSV text in the box under it. No file handy: tap Download sample CSV, or Paste clean sample.
4. Set Monthly cap if yours is not 4000.
5. Tap Run agent checks. Warnings appear in red and block sealing. Clean runs show a green sealed box.
6. Tap Employer, Employee Amina, Auditor, Public to see who sees what. Download payslip or auditor pack if needed.

## Exact Muse steps

1. Start a Muse chat and attach your payroll CSV file.
2. Paste: Use the Sealed Treasury Agent package on the payroll CSV I attached. Install npm install @goodluckigweze/sealed-treasury-agent --registry=https://npm.pkg.github.com
# No token route, same code: npm install github:Goodluckigweze/sealed-treasury-agent#clean-demo, read my CSV as text, run runPayrollWorkflow(csvText, { cap: 4000 }), list warnings and stop if not ok, otherwise show employer total and getRoleView for employee, auditor and public. Never show one person's amount to another.
3. Expected clean output: ok true, total 4000, headcount 5, auditorPack withinCap true amountsSealed true, employee Amina amount 1200, auditor and public views carry no individual amounts.

## Run it locally, web2 no agent needed

```bash
npm install @goodluckigweze/sealed-treasury-agent --registry=https://npm.pkg.github.com
# No token route, same code: npm install github:Goodluckigweze/sealed-treasury-agent#clean-demo
npx sealed-treasury payroll.csv --cap 4000
npx sealed-treasury payroll.csv --cap 4000 --employee Amina
```

Clean run prints ok true, total, auditor view and public view as JSON. Warnings print in plain JSON and the command exits 1, nothing seals. No install route: download the release tarball, unzip, then node bin/sealed-treasury.js examples/payroll.csv --cap 4000.

GitHub Packages note: npm may ask for a GitHub token with read:packages to install, even for public packages. The website demo needs no install, no token, no wallet.
