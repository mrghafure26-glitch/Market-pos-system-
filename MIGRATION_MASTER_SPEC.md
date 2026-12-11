# MIGRATION MASTER SPECIFICATION
## Market POS System (Python/CustomTkinter to Electron/React/TypeScript)

---

### Document Overview
This document serves as the **authoritative, definitive migration master specification** for transitioning the existing offline-first Kurdish retail Point of Sale (POS) system from Python/CustomTkinter/SQLite to a modern, robust desktop application built with:
- **TypeScript** (Strict mode)
- **React 18 / 19**
- **Electron** (with `contextIsolation: true`, `sandbox: true`, secure IPC)
- **Vite** (bundler & dev server)
- **SQLite** via **`better-sqlite3`** (synchronous, transaction-safe, WAL mode)
- **Zustand** (lightweight frontend client state management)
- **Zod** (runtime schema validation on IPC boundaries and form models)
- **React Router** (client-side routing)
- **Recharts** (modern analytics and sales trend charts)
- **Vitest** (unit and integration testing)
- **Playwright** (desktop E2E automation testing)

> **CORE PRINCIPLE**: The existing Python application code and its existing SQLite database (`pos_database.db`) are the **UNQUESTIONED SOURCE OF TRUTH**. No business rules shall be invented, altered, or omitted. No unrelated features shall be added. The system must operate 100% offline.

---

## 1. Existing Project Structure

```text
market POS System/
│
├── main.py                   # Application entry point, window management, router & responsive manager
├── database.py               # SQLite single-connection manager, migrations, seeds, all queries
├── auth.py                   # Kurdish login page with SHA-256 validation
├── theme.py                  # "Minimal Light" design system (colors, typography, spacing, breakpoints)
├── requirements.txt          # Python dependencies (customtkinter, Pillow, matplotlib, arabic-reshaper, python-bidi)
├── pos_database.db           # Existing SQLite database with production data
│
├── components/
│   ├── __init__.py           # LiveClockLabel (self-updating clock ticker)
│   ├── sidebar.py            # Right-side navigation rail (200px expanded / 56px compact rail, RTL)
│   ├── header.py             # Topbar with brand title, live clock, and logged-in user badge
│   └── responsive.py         # ResponsiveManager (MODE_WIDE, MODE_SQUARE, MODE_COMPACT)
│
├── pages/
│   ├── __init__.py           # BasePage skeleton, format_dinar(), receipt generator & disk saver
│   ├── dashboard.py          # Dashboard with 3x2 stats grid, 7-day trend chart, top products, alerts
│   ├── products.py           # Inventory CRUD, barcode validator, low stock filter, pagination (50/page)
│   ├── sales.py              # POS register with 3 parallel shopping carts, barcode scan, cash/card checkout
│   ├── sales_history.py      # Transaction history with 7 filters, pagination, CSV export, full refund dialog
│   ├── debts.py              # Customer management, debt ledger, positive/negative transaction modal
│   ├── suppliers.py          # Vendor directory CRUD, search, pagination
│   ├── returns.py            # Partial item returns, stock restoration, reason dropdown, history
│   ├── reports.py            # Analytics by date ranges (today/week/month/3m/custom), category breakdown, CSV
│   └── settings.py           # Admin profile info, SHA-256 password change, DB backup, VACUUM
│
├── receipts/                 # Plain-text Kurdish receipts (receipt_<sale_id>.txt)
│   ├── receipt_1.txt ... receipt_22.txt
│
└── backups/                  # Database backup snapshots (pos_YYYYMMDD_HHMMSS.db)
```

---

## 2. Existing Database Schema & Entity Relationships

The database is an embedded SQLite 3 database (`pos_database.db`). Foreign keys are enforced via `PRAGMA foreign_keys = ON`.

### 2.1 Table Specifications

#### 1. `users`
Stores system operators and cashiers.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | Auto-assigned primary key |
| `username` | `TEXT` | `UNIQUE` | Unique login username (e.g., `admin`) |
| `password` | `TEXT` | | SHA-256 hex digest of plain-text password |
| `role` | `TEXT` | | Operator role (`admin`, etc.) |
| `full_name` | `TEXT` | | Display name of cashier/manager |

*Default Seed:* `admin` / `admin123` (hashed with SHA-256: `240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa82280f1a26e79d8`). Seeded only if `SELECT COUNT(*) FROM users` == 0.

#### 2. `products`
Inventory master catalog.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | Auto-assigned primary key |
| `name` | `TEXT` | | Product title / description |
| `barcode` | `TEXT` | `UNIQUE` | Numeric barcode (6 to 20 digits) |
| `price` | `REAL` | | Unit selling price in Iraqi Dinars (positive) |
| `quantity` | `INTEGER` | | On-hand physical inventory count (>= 0) |
| `category` | `TEXT` | | Category name (`خواردن`, `خواردنەوە`, etc.) |

*Threshold:* `LOW_STOCK_THRESHOLD = 10`. Any product with `quantity < 10` is flagged low-stock. `quantity < 1` is out-of-stock.

#### 3. `sales`
Transaction header record for completed checkouts.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | Transaction/receipt number |
| `date` | `TEXT` | | Timestamp format: `YYYY-MM-DD HH:MM:SS` |
| `total` | `REAL` | | Grand total in Dinars |
| `user_id` | `INTEGER` | | Cashier ID (implicit FK -> `users.id`) |
| `payment_method`| `TEXT` | | Payment type: `'cash'` or `'card'` |
| `status` | `TEXT` | `DEFAULT 'completed'`| Status: `'completed'` or `'refunded'` |

*Migration History:* Older versions lacked `status`; dynamically migrated via `ALTER TABLE sales ADD COLUMN status TEXT DEFAULT 'completed'`.

#### 4. `sale_items`
Line items associated with each sale transaction.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | Unique line item record ID |
| `sale_id` | `INTEGER` | `NOT NULL, FK -> sales(id)` | Parent transaction ID |
| `product_id` | `INTEGER` | `NOT NULL, FK -> products(id)`| Reference product ID |
| `product_name` | `TEXT` | `NOT NULL` | Historical snapshot of name at sale time |
| `quantity` | `INTEGER` | `NOT NULL` | Sold quantity (>= 1) |
| `unit_price` | `REAL` | `NOT NULL` | Historical snapshot of unit price |
| `total_price` | `REAL` | `NOT NULL` | Line total (`quantity * unit_price`) |

#### 5. `customers`
Customer directory with persistent debt balances.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | Auto-assigned primary key |
| `name` | `TEXT` | | Unique customer full name |
| `phone` | `TEXT` | | Phone number (optional) |
| `address` | `TEXT` | | Address (optional) |
| `debt` | `REAL` | | Current outstanding debt balance (default 0.0) |

#### 6. `debt_transactions`
Ledger of debt adjustments (credit purchases and repayments).
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Ledger entry ID |
| `customer_id` | `INTEGER` | `NOT NULL, FK -> customers(id) ON DELETE CASCADE` | Target customer |
| `amount` | `REAL` | `NOT NULL` | `+amount` = New debt; `-amount` = Repayment |
| `date` | `TEXT` | `NOT NULL` | Timestamp: `YYYY-MM-DD HH:MM:SS` |
| `note` | `TEXT` | | Description/reason (e.g., `کڕینی کاڵا` or payment) |
| `user_id` | `INTEGER` | `FK -> users(id)` | User who recorded the transaction |

#### 7. `suppliers`
Vendor directory for product procurement.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | Auto-assigned primary key |
| `name` | `TEXT` | | Unique supplier company/individual name |
| `phone` | `TEXT` | | Contact telephone number |
| `address` | `TEXT` | | Physical business address |
| `products` | `TEXT` | | Supplied goods / internal notes |

#### 8. `returns`
Partial line-item returns with restock tracking.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Return entry ID |
| `sale_id` | `INTEGER` | `NOT NULL, FK -> sales(id)` | Parent sale receipt ID |
| `sale_item_id` | `INTEGER` | `NOT NULL, FK -> sale_items(id)` | Specific line item returned |
| `product_id` | `INTEGER` | `NOT NULL, FK -> products(id)` | Restocked product ID |
| `product_name` | `TEXT` | `NOT NULL` | Product title at return time |
| `quantity` | `INTEGER` | `NOT NULL` | Units returned to inventory (>= 1) |
| `unit_price` | `REAL` | `NOT NULL` | Unit refund rate |
| `total_refund` | `REAL` | `NOT NULL` | Refund sum (`quantity * unit_price`) |
| `reason` | `TEXT` | | Reason selected from standard Kurdish dropdown |
| `note` | `TEXT` | | Additional optional notes |
| `return_date` | `TEXT` | `NOT NULL` | Timestamp: `YYYY-MM-DD HH:MM:SS` |
| `returned_by` | `INTEGER` | `NOT NULL, FK -> users(id)` | Cashier ID processing the return |

#### 9. `refunds`
Full-sale cancellation / refund records.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | Refund record ID |
| `sale_id` | `INTEGER` | `NOT NULL, FK -> sales(id)` | Refunded sale transaction ID |
| `refund_date` | `TEXT` | `NOT NULL` | Timestamp: `YYYY-MM-DD HH:MM:SS` |
| `reason` | `TEXT` | | Free-text reason for full sale refund |
| `refunded_by` | `INTEGER` | `NOT NULL, FK -> users(id)` | Cashier ID who processed the refund |

---

### 2.2 Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o{ SALES : "processes"
    USERS ||--o{ DEBT_TRANSACTIONS : "records"
    USERS ||--o{ RETURNS : "processes"
    USERS ||--o{ REFUNDS : "authorizes"

    SALES ||--|{ SALE_ITEMS : "contains"
    SALES ||--o| REFUNDS : "may be refunded by"
    SALES ||--o{ RETURNS : "may have returns on"

    PRODUCTS ||--o{ SALE_ITEMS : "sold in"
    PRODUCTS ||--o{ RETURNS : "restocked by"

    SALE_ITEMS ||--o{ RETURNS : "returned item"

    CUSTOMERS ||--o{ DEBT_TRANSACTIONS : "owns"
    SUPPLIERS
```

---

## 3. Business & Transaction Rules

### 3.1 Currency & Number Formatting
- **Currency Code:** Iraqi Dinar, displayed in Kurdish as `"د"`.
- **Formatting Rule (`format_dinar`):**
  - If numeric value is integer (`value == int(value)`): `f"{int(value):,} د"` (e.g. `5000` -> `5,000 د`).
  - If numeric value has fractional parts: `f"{value:,.2f} د"` (e.g. `3500.5` -> `3,500.50 د`).
  - Kurdish thousand separator `"،"` and standard comma `","` must both be supported during user input parsing.

### 3.2 Sales & POS Transactions (`process_sale`)
1. **Multi-Cart POS Architecture:**
   - The UI maintains **3 independent shopping carts** (سەبەتە ١, سەبەتە ٢, سەبەتە ٣).
   - Cashiers can switch freely between carts without losing scanned items.
   - Each cart independently tracks line items: `product_id`, `name`, `barcode`, `price`, `quantity`, `total`.
2. **Barcode Scanner Lookup:**
   - Scanning or typing an exact barcode matches `products.barcode`.
   - If product exists and already in the active cart: increment cart quantity by 1, subject to stock check.
   - If not in cart: add new item with quantity 1, subject to stock check (`stock >= 1`).
   - If product not found: display error `بەرهەم نەدۆزرایەوە`.
3. **Cart Stock Guard:**
   - At no point can a cart item quantity exceed available `products.quantity`.
   - Adding or incrementing beyond available stock raises `بڕی کافی نییە لە کۆگا`.
4. **Checkout Atomicity (ACID):**
   - Requires cart item count > 0 AND a selected payment method (`cash` or `card`).
   - Generates single timestamp `YYYY-MM-DD HH:MM:SS`.
   - Re-checks stock for every line item inside the database transaction.
   - Inserts row into `sales`.
   - Inserts line items into `sale_items` with snapshot product names and unit prices.
   - Decrements stock in `products`: `UPDATE products SET quantity = quantity - ? WHERE id = ?`.
   - On any failure (insufficient stock, missing product, lock): **ROLLBACK EVERYTHING**.
   - On success: commit transaction, generate and save plain-text receipt, clear active cart, reset payment method, enable "چاپ" (reprint) button.

### 3.3 Full Sale Refunds vs. Partial Returns
The system distinguishes between **Full Sale Refunds** (handled in Sales History) and **Partial Item Returns** (handled in Returns page):

#### A. Partial Product Returns (`process_return`)
1. Sale cannot be in `status = 'refunded'`.
2. For each line item in `sale_items`, already returned quantity is computed:
   $$\text{returned\_quantity} = \sum \text{returns.quantity for sale\_item\_id}$$
   $$\text{remaining\_quantity} = \text{sold\_quantity} - \text{returned\_quantity}$$
3. Customer cannot return more than `remaining_quantity`.
4. For each selected item with return quantity > 0:
   - Calculate line refund: `quantity * unit_price`.
   - Insert into `returns` table with `sale_id`, `sale_item_id`, `product_id`, `product_name`, `quantity`, `unit_price`, `total_refund`, `reason`, `note`, `return_date`, `returned_by`.
   - Increment product inventory: `UPDATE products SET quantity = quantity + ? WHERE id = ?`.
5. Atomic: either all returned items commit, or nothing changes.

#### B. Full Sale Refunds (`refund_sale`)
1. Sale cannot already be in `status = 'refunded'`.
2. Must prevent double-counting items already returned via partial returns:
   - For each line item:
     $$\text{already\_returned} = \text{get\_returned\_quantity}(\text{sale\_item\_id})$$
     $$\text{qty\_to\_return} = \text{item.quantity} - \text{already\_returned}$$
   - If $\text{qty\_to\_return} > 0$: restore stock `UPDATE products SET quantity = quantity + ? WHERE id = ?`.
3. Update sale header: `UPDATE sales SET status = 'refunded' WHERE id = ?`.
4. Record refund record in `refunds` table (`sale_id`, `refund_date`, `reason`, `refunded_by`).
5. Atomic commit/rollback.

### 3.4 Customer Debts & Credit Ledger
1. **Direct Customer CRUD:**
   - Adding a customer initializes `debt = 0.0`.
   - Updating customer info (`name`, `phone`, `address`) **never** updates the `debt` column directly.
2. **Debt Ledger Transactions (`add_debt_transaction`):**
   - Any debt modification requires an atomic ledger entry:
     - Positive amount (`amount > 0`): New debt (قەرزی نوێ) - customer took goods on credit.
     - Negative amount (`amount < 0`): Payment/Repayment (پارەدان) - customer paid off part of their debt.
   - Inserts record into `debt_transactions`.
   - Updates customer: `UPDATE customers SET debt = debt + ? WHERE id = ?`.
   - Requires non-empty Kurdish note explaining the reason.
3. **Cascade Delete:**
   - Deleting a customer deletes all corresponding `debt_transactions` via SQLite foreign key `ON DELETE CASCADE`.

### 3.5 Suppliers
- Full CRUD for vendors (`name`, `phone`, `address`, `products` note).
- Duplicate supplier name check (excluding current supplier ID in edit mode).
- Suppliers have no direct debt or stock links in the existing SQLite schema.

### 3.6 Reports & Analytics
- **Periods:**
  - `today`: Current date `00:00:00` to `23:59:59`.
  - `week`: Monday of current week to today.
  - `month`: 1st day of current month to today.
  - `3month`: 90 days ago to today.
  - `custom`: Arbitrary user-defined date range `YYYY-MM-DD` to `YYYY-MM-DD`.
- **Metrics Computed:**
  - `total_sales`: $\sum \text{sales.total}$ for completed sales.
  - `sale_count`: Count of completed sales.
  - `cash_sales`: $\sum \text{total}$ where `payment_method = 'cash'`.
  - `card_sales`: $\sum \text{total}$ where `payment_method = 'card'`.
  - `total_returns`: Total refund amount from `returns` table within date range.
  - `low_stock_count`: Count of products with `quantity < 10`.
- **Daily Sales Series:** Continuous sequence of dates zero-filled for days with no transactions.
- **Top 5 Selling Products:** Grouped by `sale_items.product_name`, sorted by $\sum \text{total\_price}$ descending, limit 5.
- **Category Breakdown:** Grouped by `products.category`, sorted by revenue descending with relative percentage of grand total.

### 3.7 Plain-Text Receipt Generation
- Format: Plain text, exact width 46 characters (`RECEIPT_WIDTH = 46`), UTF-8 encoded.
- File naming: `receipts/receipt_<sale_id>.txt`.
- Content structure:
  ```text
  ==============================================
            وەسڵی فرۆشتن
  ==============================================

  کۆدی فرۆشتن: <id>
  بەروار: <date>
  کاشێر: <cashier_full_name>
  شێوازی پارەدان: <نەقد | کارت>

  ----------------------------------------------
  <truncated_name_23>  ×<qty>  =  <formatted_total>
  ----------------------------------------------
  کۆی گشتی: <formatted_grand_total>
  ==============================================

          سوپاس بۆ کڕینەکەت!
  ```

### 3.8 Database Backup & Maintenance
- **Backup File Creation (`backup_database`):**
  - Creates backup in `backups/` relative to database directory.
  - Filename pattern: `pos_YYYYMMDD_HHMMSS.db`.
  - Collision check: if a backup in the exact same second exists, appends `_1`, `_2`, etc.
- **Vacuum (`vacuum_database`):**
  - Executes raw SQLite `VACUUM` to defragment storage and reclaim unused space.

---

## 4. UI & Page Requirements

### 4.1 Directionality & Design Tokens
- **Direction:** RTL (Right-to-Left) throughout the entire application.
- **Sidebar Position:** Mounted on the **RIGHT** side of the window.
- **Content Area:** Placed on the **LEFT** side of the window.
- **Color Palette (Minimal Light):**
  - `COLOR_MAIN_BG`: `#F6F7FB` (Light neutral background)
  - `COLOR_CARD`: `#FFFFFF` (Surface white for cards and panels)
  - `COLOR_BORDER`: `#E5E7EB` (Hairline dividers and borders)
  - `COLOR_ROW_ALT`: `#F5F6F8` (Zebra alternating table rows)
  - `COLOR_TABLE_HEADER_BG`: `#F1F2F6` (Header row background)
  - `COLOR_PRIMARY`: `#7C3AED` (Primary violet)
  - `COLOR_PRIMARY_HOVER`: `#6D28D9` (Darker violet hover)
  - `COLOR_PRIMARY_SOFT_BG`: `#F3E8FF` (Soft violet pill for active menu / selected item)
  - `COLOR_SUCCESS`: `#16A34A` / Hover: `#15803D`
  - `COLOR_DANGER`: `#DC2626` / Hover: `#B91C1C`
  - `COLOR_WARNING`: `#F59E0B` / Hover: `#D97706`
  - `COLOR_NEUTRAL`: `#6B7280` / Hover: `#4B5563`
  - `COLOR_TEXT`: `#0F172A` (Primary text ink)
  - `COLOR_TEXT_MUTED`: `#6B7280` (Muted caption/secondary text)
- **Typography:**
  - Font family: `Segoe UI`, system Arabic/Kurdish font fallback.
  - Sizes: Title 20px bold, Heading 16px bold, Body 14px, Small 12px, Large 18px, Total display 32px bold.
- **Responsiveness & Breakpoints:**
  - `BREAKPOINT_WIDE`: $\ge 1100\text{px}$ (Wide layout, full 200px sidebar)
  - `BREAKPOINT_COMPACT`: $< 760\text{px}$ (Compact rail 56px, icon-only)
  - Manual toggle button (`☰` / `✕`) allows user to pin expanded or collapsed.

### 4.2 The 9 Core Pages

| # | Page Key | Route | Kurdish Title | Icon | Purpose |
|---|---|---|---|---|---|
| 1 | `dashboard` | `/` | داشبۆرد | 📊 | Live statistics, 7-day trend chart, top products, low-stock/out-of-stock alerts, quick action shortcuts. |
| 2 | `products` | `/products` | بەرهەمەکان | 📦 | Inventory management: Form (30%), paginated table (50%, 50 items/page), stat cards (20%). Low stock click-filter. |
| 3 | `sales` | `/sales` | فرۆشتن | 🛒 | POS register: 3 independent carts, barcode entry, quantity spinner, cash/card buttons, receipt generation. |
| 4 | `sales_history` | `/sales-history` | مێژووی فرۆشتن | 📜 | Past sales ledger: 7 filters, pagination (20/page), transaction details dialog, full refund modal, CSV export. |
| 5 | `debts` | `/debts` | قەرزەکان | 💰 | Customer debt management: stats, customer form, table, debt transaction modal (+ new debt / - payment). |
| 6 | `suppliers` | `/suppliers` | دابینکەرەکان | 🚚 | Supplier directory: CRUD, search, pagination (50/page). |
| 7 | `returns` | `/returns` | گەڕاوەکان | ↩️ | Partial item return processor: Sale ID lookup, item return quantities, reason dropdown, returns history. |
| 8 | `reports` | `/reports` | ڕاپۆرتەکان | 📈 | Comprehensive business analytics: Today/Week/Month/3M/Custom filters, daily sales chart, top 5, category breakdown, CSV export. |
| 9 | `settings` | `/settings` | ڕێکخستن | ⚙️ | Admin user information, SHA-256 password update, DB backup trigger, VACUUM maintenance, about info. |

---

## 5. Validation Rules & Exact Kurdish Feedback

Every validation constraint must produce the **exact Kurdish feedback string** from the existing Python implementation:

### 5.1 Authentication (`auth.py`)
- Missing fields: `تکایە ناوی بەکارهێنەر و وشەی نهێنی پڕ بکەرەوە!`
- Invalid credentials: `ناوی بەکارهێنەر یان وشەی نهێنی هەڵەیە!`
- Unexpected failure: `هەڵەیەک ڕوویدا! تکایە دووبارە هەوڵ بدە.`

### 5.2 Products (`products.py`)
- Empty name: `هەڵە: تکایە ناوی بەکارهەم بنووسە`
- Barcode format: Must match regex `^\d{6,20}$` -> `هەڵە: بارکۆد دەبێت تەنها ژمارە بێت (٦ بۆ ٢٠ ژمارە)`
- Duplicate barcode: `هەڵە: ئەم بارکۆدە پێشتر تۆمارکراوە`
- Category: Must be one of `["خواردن", "خواردنەوە", "پاککەرەوە", "تەندروستی", "هیتر"]` -> `هەڵە: تکایە جۆرەکە هەڵبژێرە`
- Empty price: `هەڵە: نرخ داخڵ بکە`
- Invalid price: Must be positive number (`float > 0`) -> `هەڵە: تکایە نرخێکی دروست بنووسە`
- Invalid quantity: Must match regex `^\d+$` (non-negative integer) -> `هەڵە: بڕ دەبێت ژمارەیەکی پۆزەتیڤ بێت`
- Delete confirmation prompt: `دڵنیایت لە سڕینەوەی ئەم بەرهەمە؟`
- Unsaved changes discard prompt: `گۆڕانکاریەکانت پاشەکەوت نەکراون.\nدڵنیایت لە هەڵوەشاندنەوەیان؟`

### 5.3 Sales Register (`sales.py`)
- Empty cart at checkout: `سەبەتە بەتاڵە`
- No payment method selected: `شێوازی پارەدان هەڵبژێرە`
- Product not found on barcode scan: `بەرهەم نەدۆزرایەوە`
- Insufficient inventory: `بڕی کافی نییە لە کۆگا`
- Clear single cart confirmation: `دڵنیایت لە پاکردنەوەی سەبەتە {num}؟`
- Cancel all 3 carts confirmation: `دڵنیایت لە پاکردنەوەی هەر سێ سەبەتەکە؟`

### 5.4 Customer Debts (`debts.py`)
- Empty customer name: `هەڵە: ناوی کڕیار داخل بکە`
- Duplicate customer name: `هەڵە: ئەم ناوە پێشتر تۆمارکراوە`
- Invalid transaction amount: Must be `> 0` -> `هەڵە: بڕێکی دروست داخل بکە (>0)`
- Empty transaction note: `هەڵە: تێبینی داخل بکە`
- Customer delete confirmation: `دڵنیایت لە سڕینەوەی ئەم کڕیارە؟\n\nهەموو مامەڵەکانی دەسڕێنەوە!`

### 5.5 Returns (`returns.py`)
- Empty sale ID: `هەڵە: کۆدی وەسڵ داخل بکە`
- Non-numeric sale ID: `هەڵە: کۆدی وەسڵ دەبێت ژمارە بێت`
- No return quantity selected: `هەڵە: دانەیەک هەڵبژێرە بۆ گەڕاندنەوە`
- Return reason missing: `هەڵە: هۆکار هەڵبژێرە`
- Standard reasons list:
  1. `بەرهەم خراپە / شکاوە` (Defective/Broken)
  2. `بەروار بەسەرچووە` (Expired)
  3. `کڕیار پەشیمان بووەتەوە` (Customer changed mind)
  4. `کاڵای هەڵە فرۆشراوە` (Wrong item sold)
  5. `هیتر` (Other)
- Over-return validation: `ناتوانرێت {qty} دانە بگەڕێتەوە. تەنها {remaining} دانە ماوە: {product_name}`

### 5.6 Settings (`settings.py`)
- Password fields empty: `هەڵە: هەموو خانەکان پڕ بکەوە`
- New password too short: `< 6 characters` -> `هەڵە: وشەی نهێنی دەبێت لانیکەم 6 پیت بێت`
- New password mismatch: `new != confirm` -> `هەڵە: وشەی نهێنی نوێ یەکناگرێتەوە`
- Wrong old password: `هەڵە: وشەی نهێنی کۆن هەڵەیە`
- Vacuum confirm dialog: `ئایا دەتەوێت دەیتابەیس چاک بکرێتەوە؟\n\nئەم کردارە کۆگای ناکارەکان ئازاد دەکات\nو سیستەم سریعتر دەکات.`

---

## 6. Target Multi-Layered Architecture & Security

```text
┌────────────────────────────────────────────────────────┐
│                      React UI                          │
│     (Components, Pages, Zustand Stores, Recharts)     │
└──────────────────────────┬─────────────────────────────┘
                           │ window.posApi.*
                           ▼
┌────────────────────────────────────────────────────────┐
│                    Preload Bridge                      │
│     (contextBridge, contextIsolation: true)            │
└──────────────────────────┬─────────────────────────────┘
                           │ ipcRenderer.invoke(channel, payload)
                           ▼
┌────────────────────────────────────────────────────────┐
│                   Electron Main IPC                    │
│   (Validated by Zod schemas, error serialization)      │
└──────────────────────────┬─────────────────────────────┘
                           │ typed service calls
                           ▼
┌────────────────────────────────────────────────────────┐
│                 Application Services                   │
│   (processSale, refundSale, processReturn, backup)     │
└──────────────────────────┬─────────────────────────────┘
                           │ typed queries & transactions
                           ▼
┌────────────────────────────────────────────────────────┐
│                   Repository Layer                     │
│    (ProductRepo, SaleRepo, CustomerRepo, etc.)         │
└──────────────────────────┬─────────────────────────────┘
                           │ better-sqlite3
                           ▼
┌────────────────────────────────────────────────────────┐
│                     SQLite Engine                      │
│         (pos_database.db, WAL mode, FKs ON)            │
└────────────────────────────────────────────────────────┘
```

### Security Mandates
1. `contextIsolation: true` and `nodeIntegration: false` in `webPreferences`.
2. `sandbox: true` enabled on the renderer process.
3. React must **never** execute raw SQL queries or import `better-sqlite3`.
4. React must **never** import `fs`, `path`, or `child_process`.
5. All IPC handlers in the main process must validate input parameters using **Zod schemas** before passing to services.
6. Database errors must be sanitized so internal SQL errors do not leak unhandled stack traces to the user.

---

## 7. Migration Roadmap

1. **Phase 1: Architecture, Scaffolding & Specifications** (Current Phase)
   - Perform full project scan and create `MIGRATION_MASTER_SPEC.md`.
   - Scaffold `/src` directory tree: `main`, `preload`, `renderer`, `shared`, `services`, `repositories`, `database`, `models`.
   - Set up TypeScript configs, package dependencies, Vite config, Vitest, and Playwright configuration.
2. **Phase 2: Database & Repository Layer**
   - Implement `better-sqlite3` connection manager with foreign keys and WAL mode.
   - Implement type-safe repositories (`UserRepository`, `ProductRepository`, `SaleRepository`, `CustomerRepository`, `SupplierRepository`, `ReturnRepository`).
3. **Phase 3: Domain Services & IPC Layer**
   - Implement `AuthService`, `SaleService` (atomic checkout), `ReturnService`, `DebtService`, `ReportService`, `MaintenanceService`.
   - Implement Zod schema contracts and Electron IPC handlers.
   - Implement `preload.ts` with `contextBridge`.
4. **Phase 4: Renderer UI Layer**
   - Implement Kurdish RTL layout, Sidebar with responsive pin, Topbar Header, theme tokens.
   - Implement Zustand stores (`useAuthStore`, `useCartStore`, `useProductStore`, etc.).
   - Build the 9 core pages matching the exact layouts, shortcuts, and Kurdish strings.
5. **Phase 5: Verification & Testing**
   - Unit tests with Vitest for database transactions, stock deduction, and return quantity limits.
   - E2E testing with Playwright for complete sales checkout, debt ledger, and reports.
   - Verify zero modification to the original Python files and `pos_database.db`.
