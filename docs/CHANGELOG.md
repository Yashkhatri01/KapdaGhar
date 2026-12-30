# Changelog

All notable changes to KapdaGhar are documented in this file.

## 2026-12-30

### Added
- **Self Consumption (Ghar ka Use) Frontend** (`apps/desktop-ui/src/features/self-consumption/`):
  - Two-column entry workspace connected to existing `/self-consumptions` backend endpoints.
  - Uses `InventorySelector` with optional `priceType="purchase"` and `clearOnSelect` props so business cost is displayed at purchase price.
  - Enforces stock limits, supports quick-fill reason chips and custom remarks, and displays a recent entries preview.
  - Added **Self Consumption History** page with summary `StatCard`s, search, and item detail modal (`SelfConsumptionItemsModal`).
  - Added sidebar navigation link, routes (`/self-consumption`, `/self-consumption/history`), and Dashboard quick action card.
- **Credit Accounts (Udhari / Bakaya Khata)** (`apps/server` + `apps/desktop-ui/src/features/credit-accounts/`):
  - Added `credit_accounts` and `credit_transactions` SQLite tables in `apps/server/src/db/init.js`.
  - Added `/credit-accounts` backend API (`GET /`, `GET /summary`, `GET /:customerId`, `POST /payments`, `POST /opening-balance`).
  - Integrated `CREDIT` (displayed as **Udhari / Pay Later**) into Sales: blocks walk-in customers, supports inline customer creation, validates partial payment (`0 <= paid_amount < grand_total`), auto-creates/updates customer credit accounts, and records only upfront money received in `cashbook`.
  - Added safe reversal/guard logic when updating or deleting credit sales if repayments have already been collected.
  - Built **Udhari / Bakaya Khata** page with summary cards, status filters, search, repayment modal (`ReceivePaymentModal`), opening balance modal (`AddOpeningBalanceModal`), and full ledger modal (`CreditLedgerModal`).
  - Added Cash Book source formatting for `credit_payments` (`Udhari Jama #<id>`).
  - Added sidebar link, route (`/credit-accounts`), and Dashboard quick action card.
- **History Search**:
  - Added reusable `SearchBar` filtering on **Sales History** (bill `#`, customer, payment method, amount, date) and **Purchase History** (purchase `#`, supplier, amount, date).

### Improved
- **Sales & Purchase Detail Modals**:
  - Rebuilt `SaleItemsModal` and `PurchaseItemsModal` using the reusable animated `Modal`, `Currency`, and `Button` components.
  - Added 4-card metadata strips, clean item tables, and a detailed **Udhari / Payment Breakdown** panel in `SaleItemsModal` (Bill Total, Paid at Sale + upfront mode, Pending at Sale, progress bar, and live customer total bakaya with link to Udhari Khata).
- **Unified Table Design System**:
  - Added `.kg-table-wrap`, `.kg-table`, `.kg-table-compact`, `.kg-id-badge`, and `.kg-action-btn` styles in `apps/desktop-ui/src/index.css`.
  - Updated `Table.tsx` and tables across Dashboard, Inventory, Customers, Suppliers, Sales, Purchases, Returns, Cash Book, Self Consumption, and Credit Accounts for consistent spacing, alignment (`tabular-nums`), action buttons, and increased readability (`text-[15px]` body, `text-xs` headers).
- **Gap-Free Sequential History Numbering**:
  - Sales History and Purchase History now compute sequential display numbers (`total - index`, oldest `#1` to latest `#N`) while keeping SQLite primary keys intact for foreign-key safety.
  - Preserved sequential numbers when filtering via search and matched modal titles (`Sale #<n> Details`, `Purchase #<n> Details`).
- **Bug Fixes**:
  - Fixed fallback `cashbook.transaction_type` in `saleService.js` (`finishSaleUpdate`) from `"SALE"` to `"INCOME"`.
  - Removed duplicate `getSale` call in `SalesPage.tsx` edit mode.
  - Added `ct.payment_method AS paid_method` to `getAllSales` so upfront payment mode renders in Sales History modals.
  - Updated `SalesHistoryPage.tsx` delete handler to display server error messages when deletion is blocked.
