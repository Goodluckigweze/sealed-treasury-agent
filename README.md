# Sealed Treasury Agent

Private payroll. Public proof.

An AI treasury agent that checks a payroll CSV, seals salaries with Zama FHE on BNB Chain testnet, proves the total to an auditor, and issues a modern invoice payslip image with the transaction hash on it.

Live site: https://goodluckigweze.github.io/sealed-treasury-agent/

## Honest run labels

Uploading a CSV on the site, or calling the package, runs the agent checks locally in the browser or Node. It does not create a new onchain transaction instantly.

The Zama proof is a separate seeded run already sealed onchain. Its contract and transaction hashes are printed on every invoice payslip so anyone can verify the sealing mechanism. A per-upload onchain run needs a wallet signature, testnet gas and client-side FHE encryption. The site labels that state plainly and never fakes instant settlement.

## Test it yourself

1. Open the live site and tap Try it now.
2. Upload your payroll CSV, paste it, or tap Paste clean sample. Columns: name, amount, wallet, invoice, lastWallet.
3. Set the cap and tap Run agent checks. Red warnings name the exact row to fix.
4. A clean run unlocks Employer, Employee, Auditor and Public role views.
5. Pick an employee and download the invoice payslip as PNG or SVG, or print it.

## Use it with an agent

Attach your payroll CSV to a Muse or other agent chat and paste:

Install the package with: npm install github:Goodluckigweze/sealed-treasury-agent#clean-invoice
Read my attached payroll CSV. Import runPayrollWorkflow, getRoleView, buildPayslipInvoice and renderInvoiceSvg. Run runPayrollWorkflow(csvText, { cap: 4000 }). If ok is false, list every warning and stop. If ok is true, show the employer total, the employee view, the auditor view and the public view, then build the invoice payslip and save the SVG image. Never reveal one person's amount to another role.

## Local run

```bash
npm install github:Goodluckigweze/sealed-treasury-agent#clean-invoice
npx sealed-treasury payroll.csv --cap 4000
npx sealed-treasury payroll.csv --cap 4000 --employee Amina --invoice payslip.svg
```

## Onchain proof

- Contract: https://testnet.bscscan.com/address/0xc221cae4ef043c7aec6d86d8f1a10803a55cb115
- Seal transaction: https://testnet.bscscan.com/tx/0x549029b5ebae8ae001fce3fd2ceae02076ca7fa86ab68977d8831abdb69811ef
- Machine readable: deployment.json

Encrypted cap 4000, five encrypted payslips, employee decrypts 1200, auditor decrypts total 4000 within cap, auditor blocked from the payslip.

## Honest limits

Amounts hidden, addresses and timing public. This is confidentiality, not full anonymity. Testnet proof layer, no real funds moved. Mainnet business payments need security audit and legal review. Saved payroll history needs the business backend.
