# Sealed Treasury Agent

Private payroll. Public proof.

Live site: https://goodluckigweze.github.io/sealed-treasury-agent/

Sealed Treasury checks a payroll batch before anyone gets paid. It catches duplicate invoices, wallet changes and amounts over the cap, then gives each role a different view. The employer sees everything. An employee sees only their own payslip. An auditor sees the total, the cap check and hashes. The public sees proof hashes and counts only.

## Try it

Open the live site and use the Try it now section. Upload or paste a payroll CSV, run the agent checks, fix the planted problems, then download a payslip invoice as PNG, SVG or JSON.

Sample clean batch: five people, total 4000, cap 4000. Amina is paid 1200 on invoice INV-104.

Planted sample problems: a wallet changed for Bola, a duplicate INV-104 for Amina, and Efe over cap at 4500 vs cap 4000.

## Agent package

Install:

```bash
npm install github:Goodluckigweze/sealed-treasury-agent
```

Run the CLI:

```bash
npx sealed-treasury payroll.csv --cap 4000 --employee Amina --invoice payslip.svg
```

Use it in code:

```js
const { runPayrollWorkflow, getRoleView, buildPayslipInvoice, renderInvoiceSvg, buildAuditorPack, PROOF } = require("sealed-treasury-agent");
const result = runPayrollWorkflow(csvText, { cap: 4000 });
console.log(result.status, result.total, result.warnings);
console.log(getRoleView(result, "auditor", "Amina"));
```

Exports: `runPayrollWorkflow`, `parseCsv`, `getRoleView`, `buildPayslipInvoice`, `renderInvoiceSvg`, `buildAuditorPack`, `PROOF`.

Tests:

```bash
npm test
```

## CSV format

Columns: `name,wallet,amount,invoice,previous_wallet`

Bad amounts, bad wallets, duplicates and wallet changes fail closed. Payment stays blocked until the batch is clean.

## Onchain proof, BNB Chain testnet chain 97

Zama proof contract: `0xc221cae4ef043c7aec6d86d8f1a10803a55cb115`

Deploy transaction: `0x22a411b6beda80075a2518a9bf028c6a22d81a18a17064b122d0199f28910798`

Seal transaction: `0x549029b5ebae8ae001fce3fd2ceae02076ca7fa86ab68977d8831abdb69811ef`

Employee amount 1200. Auditor total 4000, within cap. Payslip blocked for others.

Details in `deployment.json`.

## Confidential token transfer proof, mock

MockConfidentialToken, symbol sMOCK. This is clearly a mock. It is not Zama FHE and it is not spendable.

Contract: `0x66C03D0019ED25Fb345Dc6846Bd8D51c032d02c6`

Deploy transaction: `0xef9736370b314fe87511d2ba194ce24e3826b861d0750d6cb9a1cbbbd9a4a8cf`

Transfer transaction: `0x5e211df409b837d31774dd060d37a813b06ebb7f9b12943bb0fcffd12f4c8f77`

From burner `0x7ef57F369F640DD9c8A782dc8Ae24deb1177620B` to Amina test wallet `0x1111111111111111111111111111111111111111`. Amount 1 unit, hidden offchain by commitment `0x30ac763aa766cf1a91d5d81453dc05c7f6fc8e4ef998bf6f7303dfc1c982a0f1`. Block 149845553.

Details in `transfer-proof.json`. Explorer: https://testnet.bscscan.com

## Video

The site has a Watch how it works section. It embeds `how-it-works.mp4` with a poster and a captions track, `how-it-works.vtt`. The video file is added after recording.

## Honest limits

Amounts are hidden from public view. Addresses and timing are public onchain. This is testnet only and holds no real funds. Mainnet use needs a security audit and legal review first. The mock token proves the transfer shape, not real confidential value transfer.

## License

MIT
