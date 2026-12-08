# SuryaSetu app menu guides

These focused guides explain why each menu exists, what it contains, and the recommended workflow. Install the Playwright browser once with `npx playwright install chromium`, then regenerate the PDFs with `npm run menu-guides`. Use the Settings guide before entering company-wide configuration, and follow your organisation's approval process for financial records.

## Dashboard

### Why it exists
The Dashboard gives owners and managers a quick view of business health without opening every record. It highlights sales, collections, open work, and items needing attention.

### What it contains
The default dashboard shows key performance indicators, charts, lead sources and pipeline, top customers, alerts, and a map of sales activity. You can also create a personal dashboard with selected tiles, charts, records, notes, and alerts.

### Recommended workflow
1. Review invoiced, collected, and outstanding amounts and compare the period with recent sales.
2. Check open leads, projects, and alerts; open a chart or record to investigate its detail.
3. Use **Create my dashboard** to start with the solar template or an empty layout.
4. Add, move, resize, or remove dashboard sections, then return to the dashboard to monitor the measures you chose.

### Safe-use tips
Dashboard values reflect the records and date ranges stored in the workspace. Check the underlying invoice, payment, or project before making a financial decision. A personal dashboard changes only the layout, not business records.

## CRM

### Why it exists
CRM keeps enquiries, customer details, and follow-up history together so opportunities are not lost between calls, site visits, and handovers.

### What it contains
CRM includes **Leads**, **Customers**, and **Activities & Notes**. Leads track source, contact details, stage, and next follow-up. Customers hold the long-term contact and site details used by quotations, projects, invoices, and service.

### Recommended workflow
1. Choose **CRM → Leads → + New Lead**. Enter the person's name and Indian mobile number, then add the source, location, and next follow-up date.
2. Open the lead to call or message the prospect. Record calls and visits in Activities & Notes and update the lead stage as work progresses.
3. Schedule a site survey when the opportunity is qualified.
4. When the lead is won, convert it to a customer or confirm the conversion from the quotation flow.
5. Keep customer GSTIN, consumer number, address, and site location accurate for downstream documents.

### Safe-use tips
Check duplicate warnings before saving another lead. Use follow-up dates and notes to preserve continuity when another team member takes over.

## Sales

### Why it exists
Sales turns a qualified enquiry into a measured proposal and a clear customer decision before delivery work begins.

### What it contains
Sales includes site surveys and quotations. Surveys record the roof, usable area, shading, load, system size, photos, and site findings. Quotations contain priced product or service lines, GST, discount, system size, validity, and customer-facing print or sharing options.

### Recommended workflow
1. Start a survey from a qualified lead and record the site details; mark it completed when the visit is done.
2. Create a quotation from the lead, survey, or customer. Add the correct products, quantities, rates, GST, discount, and system capacity.
3. Review the totals, place of supply details, terms, and validity. Print the PDF or share it with the customer and mark it sent.
4. Update the quotation when the customer responds. Use **Confirm order** when accepted; this starts the project flow and updates the linked lead/customer.
5. Convert the accepted quotation to a draft invoice when billing is ready.

### Safe-use tips
Confirm product rates, tax, customer details, and quotation terms before sharing. A quotation is not a GST invoice; issue an invoice from Accounts only when it is ready to be sent.

## Projects

### Why it exists
Projects coordinate delivery after a customer accepts an offer. They give the team one place to track ownership, target dates, tasks, milestones, material movement, installation, and project-level costs.

### What it contains
Projects include a project record, milestones, tasks, linked customer and quotation, budget, schedule, and progress stage. A project can also connect to delivery challans, installations, invoices, and expenses.

### Recommended workflow
1. Open a customer and choose **New project**, or open the project created from an accepted quotation.
2. Set capacity, project manager, target date, and budget. Update the project stage and milestones as work advances.
3. Add tasks with an assigned person and due date; review overdue work during team check-ins.
4. Use **Send material** to prepare a delivery challan and select the warehouse. Mark it dispatched only when the vehicle leaves.
5. Schedule installation, record expenses against the project, and issue staged invoices when required.
6. Review the project printout before closing to compare billed, received, material cost, expenses, and margin.

### Safe-use tips
Use the linked challan to record dispatched and returned materials so stock stays consistent. Keep the project stage current for accurate dashboards and reports.

## Installation

### Why it exists
Installation provides a repeatable, auditable record of site work and commissioning, including who attended, what was checked, and whether the customer confirmed completion.

### What it contains
Installation records are linked to a project and customer. They include the schedule, lead technician, checklist, site location, photos, completion status, customer rating, and a printable Installation & Commissioning Certificate.

### Recommended workflow
1. From the project, choose **Schedule installation** and set the date and lead technician.
2. At the site, complete the checklist, record the location, and add completion photos and notes.
3. Record the customer's rating and tick **Customer confirmed completion** only after confirmation.
4. Set the installation status to **Completed** after the work is actually complete.
5. Open **Print / PDF** to review and provide the certificate for the customer's signature.

### Safe-use tips
Ask permission before taking or sharing site photos. Check that the right project and customer are linked before marking the work complete.

## Inventory

### Why it exists
Inventory helps the team know what is available, where it is stored, what is committed to site, and which stock movements explain a balance.

### What it contains
Inventory includes products, warehouses, stock movements, and dispatches/delivery challans. Product records hold identifiers, units, tax and cost information. Stock is tracked by warehouse when the product is configured to track stock.

### Recommended workflow
1. Add products with the correct name, unit, HSN/GST, cost, and stock-tracking setting.
2. Add warehouses for each store or depot. Check a product's record for per-warehouse quantity, stock value, average cost, and recent movements.
3. Receive purchases through **Purchase → Purchase Orders → Goods received** rather than making an unrelated stock adjustment.
4. Use **Count / adjust** for a verified count or damage, and **Move between warehouses** for an actual transfer.
5. Create a project delivery challan, select the source warehouse, and mark it dispatched when it leaves.
6. Record unused material with **Return from site** on the challan.

### Safe-use tips
Do not edit stock movements created by a purchase order, challan, or transfer on their own. Correct the source transaction so the audit trail and quantities remain aligned.

## Purchase

### Why it exists
Purchase records supplier commitments, goods actually received, and payments to vendors so stock and payable balances can be reconciled.

### What it contains
Purchase includes vendors, purchase orders, goods received, and supplier payments. Orders store products, quantities, costs, GST, delivery warehouse, and status. Part deliveries are supported.

### Recommended workflow
1. Add the vendor with its legal name, contact details, and GSTIN where applicable.
2. Create a purchase order, choose the vendor and products, verify rates and GST, and select the receiving warehouse.
3. Print or share the order and set it to **Ordered** when it has been sent to the supplier.
4. When goods arrive, open **Goods received → Receive goods**, enter the actual quantities and date, and choose **Add to stock**. Repeat for later deliveries.
5. Record each supplier payment from the order or Supplier Payments, choosing the mode and adding the bank/UTR reference.
6. Check the order's received quantity and still-to-pay balance before closing it.

### Safe-use tips
Record only quantities physically received. After the first receipt, use a new purchase order for extra items rather than changing the received order's lines.

## Accounts

### Why it exists
Accounts provides a traceable view of customer billing, GST, collections, and business expenses so the team can see what has been issued, paid, or remains due.

### What it contains
Accounts includes invoices, payments, and expenses. Invoices carry numbered tax documents and balances; payments are linked to invoices; expenses can be associated with projects. Reports use these records for GST and cash-flow summaries.

### Recommended workflow
1. Create a draft invoice from an accepted quotation or project and review the customer, items, rates, discount, tax, and place of supply.
2. Select **Issue invoice** only when ready to send. Confirm the date and state so the app applies CGST + SGST or IGST correctly.
3. Print or share the issued invoice with the customer.
4. Choose **Record payment** on the invoice when money is received. Enter the actual amount, date, mode, and transaction reference; use part payments when appropriate.
5. Add business expenses with a date, category, amount, and optional project link.
6. Review the invoice balance and payment receipt, then check Reports for the selected period.

### Safe-use tips
An issued invoice is a statutory record and cannot be deleted. If it is wrong, follow the app's cancellation process and issue a corrected invoice; do not change a payment to hide a discrepancy.

## Subsidy

### Why it exists
Subsidy tracking gives the team a checklist for scheme applications and portal progress without confusing the customer's subsidy with the installer's invoice collection.

### What it contains
Subsidy records link a customer to a scheme, application number, applied date, capacity, estimated amount, submitted documents, and current status. Alerts identify applications that have been pending for an extended period.

### Recommended workflow
1. Create a subsidy record for the customer and select the relevant scheme.
2. Enter the portal application number and date applied; use the linked project or accepted quotation for system capacity where available.
3. Tick documents as they are submitted and update the status to match the latest official portal update.
4. Recheck pending applications and contact the customer or portal support when an item needs action.
5. Mark approval and disbursement only when confirmed by the official source.

### Safe-use tips
For PM Surya Ghar, the subsidy is paid to the customer's bank account. The customer generally pays the installer invoice in full; record a subsidy as an invoice payment only when the applicable scheme actually pays the installer.

## Solar Loans

### Why it exists
Solar Loans tracks financing progress and expected instalments so customer, sales, and accounts teams can coordinate documents and payment milestones.

### What it contains
Loan records include the customer, lender, principal amount, interest rate, tenure, calculated monthly EMI, application status, required documents, first EMI date, and a printable EMI schedule.

### Recommended workflow
1. Create a loan from the customer record or Solar Loans menu and enter the lender, amount, interest rate, and tenure.
2. Tick off documents as they are collected and update status from application through approval and disbursal.
3. Confirm the EMI and first due date with the lender; use the schedule as a tracking aid.
4. Record a payment with mode **Loan Disbursal** on the invoice when the bank's funds are actually received.
5. Review upcoming reminders and update the record if the lender changes the terms.

### Safe-use tips
The EMI is an app calculation, not a lender's binding offer. Verify interest method, fees, dates, and final repayment schedule with the bank before advising the customer.

## Service

### Why it exists
Service maintains post-installation support so complaints, maintenance visits, technician assignments, and contract renewals are not lost after a project is closed.

### What it contains
Service includes customer tickets and Annual Maintenance Contracts (AMCs). Tickets record issue type, priority, assigned technician, resolution deadline, status, and resolution. AMCs track their dates, value, and planned visits.

### Recommended workflow
1. Create a ticket from the customer and select the type, priority, and resolve-by date.
2. Assign a technician and include enough detail for them to reproduce or investigate the issue.
3. Update status as work begins and record the resolution when complete; print the Service Report if the customer needs a record.
4. Create an AMC with its start/end dates and visits per year, then record visits as they occur.
5. Review expiry alerts before the contract ends. After renewal, mark the old contract renewed and create the new term.

### Safe-use tips
Use ticket notes to document customer approvals and work performed. Do not mark an unresolved issue complete merely to clear it from the alert list.

## Documents

### Why it exists
Documents keeps customer, project, agreement, invoice, warranty, and site evidence attached to the right business record and searchable by category.

### What it contains
The menu supports KYC, project, agreement, invoice, subsidy, warranty, and other files, with customer/project links and optional expiry dates. It also provides photo capture, preview, and download.

### Recommended workflow
1. Choose files or take a photo. Upload several files together when useful.
2. Select a category and link each file to the correct customer, project, or other record.
3. Add a valid-until date for warranties and agreements so expiry reminders can be generated.
4. Use the category filters to find records and the preview/download actions to review or share them.
5. For site evidence, use **Site photo** where available and confirm the location and note before saving.

### Safe-use tips
Upload only documents needed for the business purpose and share them with authorised people. Mask the first eight Aadhaar digits before storing a copy. Cloud files can be up to 20 MB.

## Team

### Why it exists
Team helps managers plan field work and keep employee and attendance information together for day-to-day operations.

### What it contains
The menu includes employee records and attendance. Employee records hold staff details; attendance records the day, attendance status, and check-in/check-out times.

### Recommended workflow
1. Add each employee with accurate contact and role information.
2. Record attendance for the relevant date as Present, Absent, Half Day, Leave, or Late.
3. Add check-in and check-out times where your process requires them.
4. Review the records with the team before using them for payroll or compliance processes.
5. Configure login accounts and module permissions separately in **Settings → Users & access**.

### Safe-use tips
Limit employee and attendance access to authorised staff. Confirm the period and records before using them for payroll; the attendance screen is an operational record, not a payroll approval.

## Reports

### Why it exists
Reports aggregates transaction records over a selected period so owners can review performance, tax figures, and operational trends in a consistent format.

### What it contains
Reports includes sales and collections by month, GST invoice summaries, HSN/product sales, purchase input-tax information, lead source/conversion data, and expense totals. Tables can be exported for further review.

### Recommended workflow
1. Select the start and end dates; make sure the range is valid.
2. Review invoice totals, collections, expenses, supplier payments, leads, and GST summaries.
3. Use the detail rows to identify the source invoice, customer, supplier, or lead.
4. Export the table when it needs to be reviewed or shared with an authorised accountant.
5. Reconcile important totals against the corresponding source records and official accounting records.

### Safe-use tips
Reports are based on data entered in SuryaSetu and are not a substitute for professional tax advice or statutory filings. Check cancelled/draft handling and the selected date range before relying on totals.

## Alerts

### Why it exists
Alerts turn due dates and overdue items into a prioritised work list, helping the team act before a follow-up, EMI, document, service, or project commitment is missed.

### What it contains
Alerts show due and overdue actions derived from business records, including follow-ups, tasks, payment/loan dates, document expiries, and service or project items. The notification menu can show a short list; the Alerts screen provides the fuller list.

### Recommended workflow
1. Open Alerts at the start of the day and review the highest-priority overdue items first.
2. Open an alert's linked record to see the context and take action.
3. Update the underlying record—such as the follow-up date, task status, payment date, or ticket status—after work is done.
4. Adjust alert preferences in **Settings → Alerts** if you need to change which reminders are shown.

### Safe-use tips
An alert is a reminder, not proof that an action is complete. Update the source record so other team members and reports see the same status.

## Settings

### Why it exists
Settings defines how the workspace represents the company, controls team access, and handles documents, preferences, and data safety.

### What it contains
Settings includes company profile, sales/accounting/purchase defaults, print templates, WhatsApp messages, users and access, subscription, alert preferences, personal account settings, and backup/data tools.

### Recommended workflow
1. Before issuing documents, set the company name, address, state, GSTIN, logo, and relevant print details.
2. Review sales, accounts, and purchase defaults with the business owner/accountant.
3. Add team accounts and grant only the module permissions each person needs.
4. Set alert preferences and personal account options.
5. Admins should create a regular backup in **Backup & data** and verify where it is saved before making major changes.
6. Review subscription status on the website; buying or renewing is not available in the Android app.

### Safe-use tips
Settings affect the whole workspace. Restrict admin access and take a fresh backup before restore, import, or other bulk data operations. Removing demo data affects only the isolated demo workspace.
