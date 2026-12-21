# Sealed Treasury Agent skill

Use this when a user attaches a payroll CSV and wants private payroll checks, role views, or an invoice payslip.

Install: npm install github:Goodluckigweze/sealed-treasury-agent#clean-invoice

Call runPayrollWorkflow(csvText, { cap }) with the CSV text and the monthly cap in whole dollars.

If ok is false, list every warning and stop. Never seal a blocked run.

If ok is true, use getRoleView for employer, employee, auditor and public views. Never reveal one person's amount to another role. Auditor and public views must carry no individual amounts.

For a payslip, call buildPayslipInvoice(result, employeeName) and renderInvoiceSvg(invoice), then save the SVG image for the user.

State plainly: the CSV check ran locally and created no new transaction. The transaction hash on the invoice is the seeded Zama FHE proof run on BNB Chain testnet, shown for verification.
