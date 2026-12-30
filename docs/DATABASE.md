# Database Schema Reference

KapdaGhar uses SQLite initialized automatically on server startup via `apps/server/src/db/init.js`. Foreign keys are enabled (`PRAGMA foreign_keys = ON`).

- **Development DB:** `database/kapdaghar.db`
- **Production DB:** `apps/server/database/kapdaghar.db`

## Core Tables

| Table | Purpose |
| --- | --- |
| `customers` | Registered customer records (`id`, `name`, `phone`, `created_at`) |
| `suppliers` | Supplier records (`id`, `name`, `phone`, `address`, `created_at`) |
| `inventory` | Product catalog with purchase/selling price, stock, min stock, barcode, and status |
| `inventory_transactions` | Audit log of every stock movement (`PURCHASE`, `SALE`, `SALE_DELETE`, `SELF_CONSUMPTION`, returns, etc.) |
| `cashbook` | Financial ledger (`INCOME` / `EXPENSE`) linked via `reference_type` and `reference_id` |

## Sales & Purchases

| Table | Purpose |
| --- | --- |
| `sales` | Sale headers (`customer_id`, `subtotal`, `discount`, `tax`, `grand_total`, `payment_method`, `payment_status`) |
| `sale_items` | Line items for each sale (`sale_id`, `inventory_id`, `quantity`, `selling_price`, `discount`, `total`) |
| `purchases` | Purchase headers (`supplier_id`, `total`, `created_at`) |
| `purchase_items` | Line items for each purchase (`purchase_id`, `inventory_id`, `quantity`, `unit_cost`, `total`) |

`sales.payment_method` supports `CASH`, `UPI`, and `CREDIT` (displayed as **Udhari / Pay Later** in the UI). For `CREDIT` sales, `sales.payment_status` is `PARTIAL` (upfront payment > 0) or `UNPAID` (upfront payment = 0).

## Returns

| Table | Purpose |
| --- | --- |
| `customer_returns` | Customer return headers linked to `sales` and `customers` |
| `customer_return_items` | Returned line items linked to `sale_items` |
| `customer_return_exchange_items` | Replacement items issued during an exchange |
| `supplier_returns` | Supplier return headers linked to `purchases` and `suppliers` |
| `supplier_return_items` | Returned line items linked to `purchase_items` |

## Self Consumption

| Table | Purpose |
| --- | --- |
| `self_consumptions` | Non-sale stock usage headers (`total_cost` at purchase price, `remarks`, `created_at`) |
| `self_consumption_items` | Items consumed (`self_consumption_id`, `inventory_id`, `quantity`, `unit_cost`, `total`) |

Revenue is always `₹0`; stock decreases via `inventory_transactions` with `movement_type = 'SELF_CONSUMPTION'`.

## Credit Accounts (Udhari / Bakaya)

| Table | Purpose |
| --- | --- |
| `credit_accounts` | One summary row per customer (`customer_id` UNIQUE, `total_borrowed`, `total_paid`, `balance`, `created_at`, `updated_at`) |
| `credit_transactions` | Full credit ledger (`account_id`, `customer_id`, optional `sale_id`, `type` in `'BORROWED' \| 'PAYMENT'`, `amount`, `payment_method`, `remarks`, `created_at`) |

- `balance` always equals `total_borrowed - total_paid` (`>= 0`).
- Only actual money received is written to `cashbook`:
  - Upfront partial payment on a `CREDIT` sale → `reference_type = 'sales'`, `reference_id = sale.id`.
  - Subsequent repayment → `reference_type = 'credit_payments'`, `reference_id = credit_transactions.id`.
- Opening balances (`POST /credit-accounts/opening-balance`) insert a `BORROWED` transaction with `sale_id = NULL` and do not affect `cashbook` or `inventory`.
