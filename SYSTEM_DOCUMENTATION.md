# POS System - Technical Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Project Structure](#project-structure)
3. [Architecture & Design Patterns](#architecture--design-patterns)
4. [Coding Conventions](#coding-conventions)
5. [Common UI Patterns](#common-ui-patterns)
6. [Database Schema](#database-schema)
7. [Platform-Specific Notes](#platform-specific-notes)
8. [How to Extend](#how-to-extend)
9. [Testing Guidelines](#testing-guidelines)
10. [Troubleshooting](#troubleshooting)
11. [Future Roadmap](#future-roadmap)
12. [Maintenance Notes](#maintenance-notes)
13. [License & Credits](#license--credits)

---

## 1. Project Overview

A modular offline Point of Sale system built with Python and CustomTkinter, designed for small to medium retail businesses. The system supports Kurdish language (Sorani) and runs entirely on a local SQLite database.

### Tech Stack
- **Python:** 3.14+ (developed and tested on 3.14.7)
- **UI Framework:** CustomTkinter 6.0.0 (modern, themeable widgets)
- **Database:** SQLite3 (embedded, no server required)
- **Image Handling:** Pillow
- **Platform:** Windows, Linux, macOS

### Key Features
- ✅ **Inventory Management** - Add, edit, delete products with barcode support
- ✅ **User Authentication** - Secure login with role-based access
- ✅ **Kurdish Language** - Full RTL and UTF-8 support
- ✅ **Sales Processing** - Three-cart POS with barcode scanning, payments and receipts
- 🔲 **Customer Debt Tracking** - Credit management (planned)
- 🔲 **Supplier Management** - Vendor tracking (planned)
- ✅ **Dashboard & Analytics** - Live stats cards, matplotlib charts, alerts and quick actions
- ✅ **Sales History & Refunds** - Filtered transaction history, atomic refunds, CSV export

### System Status (as of September 2026)

- **Completed Modules:**
  - ✅ Authentication & User Management
  - ✅ Products/Inventory Management
  - ✅ Sales/POS Interface (3 carts)
  - ✅ Dashboard with Analytics
  - ✅ Sales History (filters, refunds, CSV export)
  - ✅ Debts/Customer Debt Tracking
  - ✅ Returns/Partial Product Returns
  - ✅ Suppliers/Vendor Management
  - ✅ Reports/Analytics & Export
  - ✅ Settings (password, backup, vacuum)

- **Planned:**
  - 🔲 Multi-user management (admin panel)
  - 🔲 PDF export
  - 🔲 Cloud backup
  - 🔲 Dark theme

---

## 2. Project Structure

### File Organization
```text
market POS System/
│
├── main.py               # Application entry point & main window
├── database.py           # Database layer & all SQL operations
├── auth.py               # Login/authentication page
├── theme.py              # Global colors, fonts, layout constants
│
├── components/
│   ├── __init__.py       # Reusable UI components (LiveClockLabel)
│   ├── sidebar.py        # Right navigation menu with 9 pages (RTL layout)
│   └── header.py         # Top bar with clock & logged-in user
│
├── pages/
│   ├── __init__.py       # BasePage + format_dinar + helpers
│   ├── products.py       # ✅ Inventory CRUD (COMPLETE)
│   ├── dashboard.py      # ✅ Analytics dashboard (COMPLETE)
│   ├── sales.py          # ✅ POS 3-cart interface (COMPLETE)
│   ├── sales_history.py  # ✅ History + refunds (COMPLETE)
│   ├── debts.py          # ✅ Customer debt tracking (COMPLETE)
│   ├── returns.py        # ✅ Partial product returns (COMPLETE)
│   ├── suppliers.py      # ✅ Vendor management (COMPLETE)
│   ├── reports.py        # ✅ Analytics + CSV export (COMPLETE)
│   └── settings.py       # ✅ Password + backup (COMPLETE)
│
├── pos_database.db       # SQLite database (auto-created on first run)
├── requirements.txt      # Python dependencies
└── README.md             # User documentation (English + Kurdish)
```

### Module Responsibilities

| Module | Purpose | Dependencies |
|--------|---------|--------------|
| `main.py` | Window management, page navigation, logout | All page classes |
| `database.py` | All SQL operations, schema creation | sqlite3 |
| `auth.py` | Login UI, password validation | database.py, theme.py |
| `theme.py` | Color palette, fonts, spacing | None (constants only) |
| `components/sidebar.py` | Navigation menu, clock, active page indicator | theme.py |
| `components/header.py` | Top bar UI | theme.py, components/__init__ |
| `pages/__init__.py` | BasePage + shared helpers (format_dinar, receipt text/save) | customtkinter, theme.py, os |
| `pages/products.py` | Full inventory CRUD, search, pagination | BasePage, database.py, theme.py |
| `pages/sales.py` | Full POS interface with 3 carts, barcode scanning, payments | BasePage, database.py, theme.py |
| `pages/dashboard.py` | Live analytics dashboard with stats cards, charts (matplotlib), alerts, quick actions | BasePage, database.py, matplotlib |
| `pages/sales_history.py` | Filtered sales history, details dialog, atomic refunds, CSV export | BasePage, database.py, theme.py |
| Other pages (5) | Placeholder content (to be implemented) | BasePage |

### Dependencies

The system requires these Python packages (see `requirements.txt`):

```
customtkinter>=5.2.2
Pillow>=10.0.0
matplotlib>=3.7.0
arabic-reshaper>=3.0.0
python-bidi>=0.4.2
```

**Installation:**

```bash
pip install -r requirements.txt
```

**Purpose:**

- `customtkinter` - modern UI widgets
- `Pillow` - image handling
- `matplotlib` - charts and graphs (dashboard)
- `arabic-reshaper` - Kurdish/Arabic text shaping in charts
- `python-bidi` - bidirectional text algorithm for RTL display

### Data Flow
```text
User Interaction
      ↓
Page Widget (e.g., products.py)
      ↓
Database Method (database.py)
      ↓
SQLite Database (pos_database.db)
      ↓
Return Data to Page
      ↓
Update UI
```

---

## 3. Architecture & Design Patterns

### 3.1 Page-Based Navigation System

All pages inherit from the `BasePage` class defined in `pages/__init__.py`.

**Base Pattern (actual signature):**

```python
from pages import BasePage


class MyNewPage(BasePage):
    # Class attributes rendered by BasePage's title header card:
    PAGE_TITLE = "ناوی پەڕە بە کوردی"   # Kurdish page title
    PAGE_ICON = "🔷"                     # Emoji icon

    def __init__(self, master, controller=None, **kwargs) -> None:
        super().__init__(master, controller=controller, **kwargs)

        # Optional post-build setup (widgets already exist here):
        self.refresh_data()
        self.some_entry.focus_set()

    def _build_content(self) -> None:
        """Override this method to build page-specific UI.

        BasePage has already created self.content_card (a white rounded
        frame that fills the page) - place all widgets inside it.
        """
        label = ctk.CTkLabel(
            self.content_card,
            text="ناوەڕۆکی پەڕەکە",
            font=FONT_BODY,
        )
        label.pack(pady=20)
```

**What BasePage Provides:**
- Automatic title header card with the page icon and Kurdish title
- Pre-configured white content card: `self.content_card`
- Database access via the `self.db` shortcut (`self.controller.db`)
- Consistent light-gray page background and styling
- Default "coming soon" placeholder (until `_build_content()` is overridden)

**Important Rules:**
- ✅ Always call `super().__init__(master, controller=controller, **kwargs)` first
- ✅ Override `_build_content()` to add your UI (never build widgets before it runs)
- ✅ Reach services through `self.controller` (MainApp) and `self.db`
- ❌ Never call `.grid()` / `.pack()` on the page itself - `main.py` places pages
- ❌ Never write raw SQL in a page - always go through `self.db` methods

### 3.2 Page Registry & Navigation

**How Navigation Works:**

In `main.py`, every page is registered in a dictionary keyed by a string:

```python
PAGE_REGISTRY = {
    "dashboard": DashboardPage,
    "products": ProductsPage,
    "sales": SalesPage,
    # ... one entry per sidebar button
}
```

The matching sidebar entries live in `components/sidebar.py`:

```python
MENU_ITEMS = [
    ("dashboard",     "📊", "داشبۆرد"),
    ("products",      "📦", "بەرهەمەکان"),
    ("sales",         "🛒", "فرۆشتن"),
    ("sales_history", "📜", "مێژووی فرۆشتن"),
    ("debts",         "💰", "قەرزەکان"),
    ("suppliers",     "🚚", "دابینکەران"),
    ("returns",       "↩️", "گەڕاوەکان"),
    ("reports",       "📈", "ڕاپۆرتەکان"),
    ("settings",      "⚙️", "ڕێکخستن"),
]
```

**Switching Pages (from any page or component):**

```python
self.controller.switch_page("products")   # pages receive controller=MainApp
```

**Navigation Flow:**

```text
User clicks a sidebar button
      ↓
Sidebar calls controller.switch_page(page_key)
      ↓
Current page widget is destroyed
      ↓
New page instance created from PAGE_REGISTRY
      ↓
New page is gridded into the content area
      ↓
Sidebar highlight updated via sidebar.set_active_page(page_key)
```

**Adding a New Page:**

```python
# 1. Create the page file: pages/mypage.py
class MyPage(BasePage):
    PAGE_TITLE = "ناوی کوردی"
    PAGE_ICON = "🔷"

# 2. Import it in main.py:
from pages.mypage import MyPage

# 3. Register it:
PAGE_REGISTRY = {
    # ... existing pages
    "mypage": MyPage,
}

# 4. Add the sidebar entry in components/sidebar.py:
MENU_ITEMS = [
    # ... existing items
    ("mypage", "🔷", "ناوی کوردی"),
]
```

The sidebar builds its buttons from `MENU_ITEMS` automatically, so no other
change is needed.

### 3.3 Database Layer Pattern

**Golden Rule:** all database operations go through `database.py` methods.
Pages never touch SQL.

❌ **Never do this** (raw SQL inside a page):

```python
cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,))
```

✅ **Always do this** (method on the Database class):

```python
product = self.db.get_product_by_id(product_id)
```

**Method Naming Conventions:**

| Prefix | Purpose | Returns | Example |
|--------|---------|---------|---------|
| `get_*()` | SELECT queries | Data (dict, list, or None) | `get_all_products()` |
| `add_*()` | INSERT queries | New row id (int) | `add_product(...)` |
| `update_*()` | UPDATE queries | None | `update_product(...)` |
| `delete_*()` | DELETE queries | None | `delete_product(id)` |
| `check_*()` | Validation queries | Boolean | `check_barcode_exists(...)` |
| `search_*()` | Complex SELECT | List of results | `search_products(query)` |

Shared low-level helpers used by all of the above: `execute()` (write +
commit, raises `RuntimeError` on failure), `fetch_one()`, `fetch_all()`.

**Example Implementation (from database.py):**

```python
def add_product(self, name, barcode, price, quantity, category) -> int:
    """Insert a new product and return its database id."""
    try:
        cursor = self.execute(
            "INSERT INTO products (name, barcode, price, quantity, category) "
            "VALUES (?, ?, ?, ?, ?)",
            (name, barcode, price, quantity, category),
        )
        return int(cursor.lastrowid)
    except RuntimeError as exc:
        # Translate the UNIQUE constraint failure on the barcode column.
        if "UNIQUE constraint failed: products.barcode" in str(exc):
            raise RuntimeError("Barcode already exists") from exc
        raise
```

Usage in a page (`pages/products.py`):

```python
try:
    self.db.add_product(name, barcode, price, quantity, category)
    self._show_form_status(TXT_SUCCESS_ADDED, False)   # green message
except RuntimeError as exc:
    if "barcode" in str(exc).lower():
        self._show_form_status(f"{TXT_ERROR_PREFIX} {TXT_ERR_BARCODE_EXISTS}", True)
    else:
        self._show_form_status(f"{TXT_ERROR_PREFIX} {TXT_ERR_DATABASE}", True)
```

**Transaction Pattern (for multi-table operations):**

`self.execute()` commits after every statement. When several statements must
succeed or fail together (e.g. the future Sales page), use an explicit
transaction:

```python
def process_sale(self, items, customer_id, payment_method):
    """Save a sale with multiple items (atomic transaction)."""
    try:
        with self.connection:                 # commit on success
            sale_id = self._create_sale_record(items, customer_id, payment_method)
            for item in items:
                self._add_sale_item(sale_id, item)
                self._reduce_product_stock(item["product_id"], item["quantity"])
            self._update_customer_debt(customer_id, payment_method)
        return sale_id
    except Exception:
        self.connection.rollback()            # undo everything on error
        raise
```

Note: `sqlite3` starts an implicit transaction on the first write statement;
`with self.connection:` commits at the end of the block and rolls back when
an exception escapes it.

**Atomic Transactions - the real `process_sale()` (Sales page):**

For operations that must complete fully or not at all, skip the
auto-committing `execute()` helper and drive the connection directly:

```python
def process_sale(self, cart_items, user_id, payment_method) -> int:
    """Create the sale, insert line items, reduce stock - all or nothing."""
    if not cart_items:
        raise RuntimeError("سەبەتە بەتاڵە - هیچ بەرهەمێک هەڵنەبژێردراوە")
    try:
        total = sum(item["price"] * item["quantity"] for item in cart_items)
        cursor = self.connection.execute(
            "INSERT INTO sales (date, total, user_id, payment_method) "
            "VALUES (?, ?, ?, ?)",
            (datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
             total, user_id, payment_method),
        )
        sale_id = int(cursor.lastrowid)

        for item in cart_items:
            product = self.connection.execute(
                "SELECT quantity FROM products WHERE id = ?",
                (item["product_id"],),
            ).fetchone()
            # Stock is checked BEFORE anything is deducted (Kurdish error).
            if product is None or product["quantity"] < item["quantity"]:
                raise RuntimeError(f"بڕی کافی نییە بۆ: {item['name']}")
            self.connection.execute(
                "INSERT INTO sale_items (sale_id, product_id, product_name, "
                "quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?)",
                (sale_id, item["product_id"], item["name"], item["quantity"],
                 item["price"], item["price"] * item["quantity"]))
            self.connection.execute(
                "UPDATE products SET quantity = quantity - ? WHERE id = ?",
                (item["quantity"], item["product_id"]))

        self.connection.commit()      # everything succeeded
        return sale_id
    except RuntimeError:
        self.connection.rollback()    # undo ALL changes on any failure
        raise
    except sqlite3.Error as exc:
        self.connection.rollback()
        raise RuntimeError(f"نەتوانرا فرۆشتن تەواو بکرێت: {exc}") from exc
```

**Why this pattern:**
- Stock checks happen BEFORE inventory reduction
- If item 3 fails, items 1-2 are rolled back - the database is never left
  inconsistent
- `self.execute()` is deliberately avoided here because it commits after
  every statement (which would break atomicity)
- Kurdish error messages for business-logic failures

### 3.4 Theme & Styling System

Always use the constants from `theme.py` - never hardcode colors or fonts.
`theme.py` exposes individual constants (not dictionaries).

**Color Palette:**

```python
from theme import (
    COLOR_PRIMARY, COLOR_PRIMARY_HOVER,     # #1E88E5 / #1565C0
    COLOR_SUCCESS, COLOR_SUCCESS_HOVER,     # #43A047 / #2E7D32
    COLOR_DANGER, COLOR_DANGER_HOVER,       # #E53935 / #C62828
    COLOR_NEUTRAL, COLOR_NEUTRAL_HOVER,     # #757575 / #616161
    COLOR_SIDEBAR_BG, COLOR_SIDEBAR_HOVER,  # #2B2B2B / #3D3D3D
    COLOR_MAIN_BG, COLOR_CARD,              # #F0F0F0 / #FFFFFF
    COLOR_TEXT_ON_DARK,                     # #FFFFFF (text on dark backgrounds)
    COLOR_TEXT_ON_LIGHT,                    # #000000 (text on light backgrounds)
    COLOR_TEXT_MUTED,                       # #757575 (hints, captions)
    COLOR_TEXT_ON_PRIMARY,                  # #FFFFFF (text on blue elements)
    COLOR_TEXT_ON_NEUTRAL,                  # #FFFFFF (text on gray elements)
    COLOR_DASHBOARD_ORANGE,                 # #FB8C00 (dashboard month stats)
)
```

**Typography:**

```python
from theme import (
    FONT_TITLE,       # ("Segoe UI", 20, "bold")  - page titles
    FONT_HEADING,     # ("Segoe UI", 16, "bold")  - section headings, cards
    FONT_BODY,        # ("Segoe UI", 14)          - normal text, inputs
    FONT_BODY_BOLD,   # ("Segoe UI", 14, "bold")  - field labels
    FONT_SMALL,       # ("Segoe UI", 12)          - hints, captions
    FONT_SMALL_BOLD,  # ("Segoe UI", 12, "bold")  - table headers, compact buttons
    FONT_LARGE,       # ("Segoe UI", 18)          - barcode entry, large inputs
    FONT_LARGE_BOLD,  # ("Segoe UI", 18, "bold")  - complete sale button
    FONT_TOTAL,       # ("Segoe UI", 32, "bold")  - total amount display
)
```

**Layout & Other Constants:**

```python
from theme import (
    BUTTON_HEIGHT,     # 40    - minimum clickable height
    CORNER_RADIUS,     # 10    - rounded corners for cards/buttons
    SIDEBAR_WIDTH,     # 200   - fixed sidebar width
    CLOCK_UPDATE_MS,   # 1000  - live clock refresh interval
    WINDOW_WIDTH,      # 1200  - main window width
    WINDOW_HEIGHT,     # 700   - main window height
    PADDING,           # 10    - standard widget padding
    SECTION_PADDING,   # 20    - padding between major sections
)
from database import LOW_STOCK_THRESHOLD   # 10 - "low stock" cut-off
```

**Usage Examples:**

```python
# Button
save_button = ctk.CTkButton(
    parent,
    text=TXT_SAVE,
    fg_color=COLOR_SUCCESS,           # green background
    hover_color=COLOR_SUCCESS_HOVER,  # darker green on hover
    text_color=COLOR_TEXT_ON_DARK,    # white text
    height=BUTTON_HEIGHT,             # 40px
    corner_radius=CORNER_RADIUS,      # 10px corners
)

# Error label
error_label = ctk.CTkLabel(
    parent,
    text=f"{TXT_ERROR_PREFIX} {TXT_ERR_BARCODE_EXISTS}",
    text_color=COLOR_DANGER,          # red text
    font=FONT_SMALL,                  # 12px
)

# Card / panel
card = ctk.CTkFrame(
    parent,
    fg_color=COLOR_CARD,              # white card on light background
    corner_radius=CORNER_RADIUS,
)
card.pack(fill="x", padx=14, pady=8)

# Table header cell
header = ctk.CTkLabel(
    table,
    text="ناوی بەرهەم",
    font=FONT_SMALL_BOLD,
    fg_color=COLOR_PRIMARY,
    bg_color=COLOR_PRIMARY,
    text_color=COLOR_TEXT_ON_DARK,
)
```

**Color Usage Guidelines:**

| Element | Constant | Example |
|---------|----------|---------|
| Primary action buttons | `COLOR_PRIMARY` (+ `_HOVER`) | Edit, Search, Show All |
| Success feedback | `COLOR_SUCCESS` | "بەرهەم بەسەرکەوتوویی زیادکرا" |
| Delete / destructive actions | `COLOR_DANGER` (+ `_HOVER`) | Delete button, error text |
| Warnings / low stock | `COLOR_DANGER` | ⚠️ low-stock quantity cells |
| Cancel / secondary buttons | `COLOR_NEUTRAL` (+ `_HOVER`) | Clear, pagination buttons |
| Sidebar background | `COLOR_SIDEBAR_BG` | Navigation menu |
| Page background | `COLOR_MAIN_BG` | Main window, inner panels |
| Cards and panels | `COLOR_CARD` | White rounded containers |

> Note: `COLOR_DASHBOARD_ORANGE = "#FB8C00"` was added for the dashboard's
> month-statistics card (the app now has a dedicated warning/orange color).

### 3.5 Matplotlib Integration for Charts

**For embedding charts in CustomTkinter** (used by the Dashboard page):

```python
# Setup (once, at the module top)
import matplotlib
matplotlib.use("TkAgg")   # must precede the figure imports
from matplotlib.figure import Figure
from matplotlib.backends.backend_tkagg import FigureCanvasTkAgg
from matplotlib.ticker import FuncFormatter

# Configure for Kurdish text
matplotlib.rcParams["font.family"] = "Segoe UI"
matplotlib.rcParams["axes.unicode_minus"] = False

# RTL text shaping helper
import arabic_reshaper
from bidi.algorithm import get_display

def shape_rtl(text):
    """Reshape Kurdish/Arabic text for matplotlib display."""
    return get_display(arabic_reshaper.reshape(text))

# Create the figure and embed it in a parent widget
figure = Figure(figsize=(6, 3), dpi=100, facecolor=COLOR_CARD)
ax = figure.add_subplot(111)
canvas = FigureCanvasTkAgg(figure, parent_widget)
canvas.get_tk_widget().pack(fill="both", expand=True)

# Plot data, then render
ax.plot(x_data, y_data, color=COLOR_PRIMARY)
canvas.draw()
```

**Dependencies:**

- `matplotlib>=3.7.0` - chart rendering
- `arabic-reshaper>=3.0.0` - Arabic-script text shaping
- `python-bidi>=0.4.2` - bidirectional text ordering

**Why RTL shaping is needed:** matplotlib does not perform Arabic-script
shaping or bidirectional text ordering. Without `shape_rtl()`, Kurdish text
appears as disconnected, reversed letters inside charts.


---

## 4. Coding Conventions

### 4.1 Language Rules

**Code & Comments: English only**

```python
# ✅ GOOD:
def calculate_total(self, items):
    """Calculate total price of items."""
    total = sum(item["price"] * item["qty"] for item in items)
    return total

# ❌ BAD:
def کۆی_گشتی(self, بەرهەمەکان):
    """حیسابکردنی کۆی گشتی"""
    ...
```

**UI Text: Kurdish (Sorani) only**

```python
# ✅ GOOD:
button = ctk.CTkButton(text="پاشەکەوتکردن")
label = ctk.CTkLabel(text="ناوی بەرهەم:")
error = "هەڵە: بارکۆد داخڵ بکە"

# ❌ BAD:
button = ctk.CTkButton(text="Save")
label = ctk.CTkLabel(text="Product Name:")
```

**String Constants Pattern** - all Kurdish strings live at the top of the
module with a `TXT_` prefix (see the top of `pages/products.py`):

```python
# pages/products.py - module level, before the class definition
TXT_FORM_TITLE_ADD = "زیادکردنی بەرهەم"
TXT_FORM_TITLE_EDIT = "دەستکاریکردنی بەرهەم"
TXT_SAVE = "پاشەکەوتکردن"
TXT_UPDATE = "نوێکردنەوە"
TXT_CLEAR = "سڕینەوە"
TXT_CANCEL = "هەڵوەشاندنەوە"

TXT_ERROR_PREFIX = "هەڵە:"
TXT_SUCCESS_ADDED = "بەرهەم بەسەرکەوتوویی زیادکرا"
TXT_ERR_BARCODE_EXISTS = "ئەم بارکۆدە پێشتر تۆمارکراوە"
```

Success messages are plain strings (no prefix); error messages are always
assembled as `f"{TXT_ERROR_PREFIX} {message}"` and shown in red.

### 4.2 Widget Naming Conventions

| Widget Type | Suffix | Examples from products.py |
|-------------|--------|---------------------------|
| Entry fields | `_entry` | `self.name_entry`, `self.price_entry`, `self.search_entry` |
| Buttons | `_button` | `self.save_button`, `self.clear_button`, `self.show_all_button` |
| Labels | `_label` | `self.form_status_label`, `self.result_count_label` |
| Frames | `_frame` | `self.table_frame`, `self.content_card` |
| ComboBoxes | `_combo` | `self.category_combo` |
| Cards / panels | `_panel`, `_card` | `panel` (local), `self.total_card` |

```python
# ✅ GOOD - clear, consistent naming:
self.name_entry = ctk.CTkEntry(...)
self.save_button = ctk.CTkButton(...)
self.form_status_label = ctk.CTkLabel(...)
self.category_combo = ctk.CTkComboBox(...)

# ❌ BAD - unclear, inconsistent:
self.e1 = ctk.CTkEntry(...)
self.button = ctk.CTkButton(...)
self.lbl = ctk.CTkLabel(...)
```

> Note: the codebase consistently uses the `_button` suffix (not `_btn`).

### 4.3 Method Naming Conventions

**Public methods (no underscore)** - called from outside the class:

```python
def refresh_table(self) -> None:
    """Public API for rebuilding the products table."""

def update_stats(self) -> None:
    """Public API for refreshing the stat cards."""

def edit_product(self, product_id: int) -> None:
    """Load a product into the form (called by table row buttons)."""
```

**Private / internal methods (prefix `_`)** - UI construction and helpers:

```python
def _build_content(self) -> None:
    """Internal UI construction (BasePage hook)."""

def _save_product(self) -> None:
    """Internal save workflow."""

def _show_form_status(self, message: str, is_error: bool) -> None:
    """Internal helper for the form status label."""
```

**Event handlers (prefix `_on_`)** - bound to widget events:

```python
def _on_search_changed(self, _event=None) -> None:
    """Search entry <KeyRelease> handler."""

def _on_clear_clicked(self) -> None:
    """Clear button click handler."""

def _on_menu_click(self, page_key: str) -> None:   # in components/sidebar.py
    """Sidebar button click handler."""
```

### 4.4 Error Handling Pattern

**Standard structure used in `_save_product()` (products.py):**

```python
def _save_product(self) -> None:
    """Validate the form, then insert or update the product."""
    name = self.name_entry.get().strip()
    barcode = self.barcode_entry.get().strip()
    # ... read every field first, then:

    # 1. Validate inputs - show a red message and stop on the first problem
    if not name:
        self._show_form_status(f"{TXT_ERROR_PREFIX} {TXT_ERR_NAME}", True)
        return
    if not re.fullmatch(r"\d{6,20}", barcode):
        self._show_form_status(f"{TXT_ERROR_PREFIX} {TXT_ERR_BARCODE_FORMAT}", True)
        return
    # ... (category, price, quantity checks follow the same pattern)

    # 2. Database work - save button disabled while processing
    self.save_button.configure(state="disabled")
    try:
        # ... duplicate-barcode check, then add_product / update_product
        self._show_form_status(TXT_SUCCESS_ADDED, False)   # green feedback
        self._clear_form(keep_status=True)
        self.update_stats()
        self.refresh_table()
    except RuntimeError as exc:
        # database.py reports SQL failures as RuntimeError
        if "barcode" in str(exc).lower():
            self._show_form_status(f"{TXT_ERROR_PREFIX} {TXT_ERR_BARCODE_EXISTS}", True)
        else:
            self._show_form_status(f"{TXT_ERROR_PREFIX} {TXT_ERR_DATABASE}", True)
    finally:
        self.save_button.configure(state="normal")
```

Key points:
- Validation errors are shown in red and abort before touching the database
- `database.py` translates SQLite failures into `RuntimeError`
- The save button is disabled during processing and always re-enabled in
  `finally`
- Unexpected exceptions propagate to Tkinter's callback reporter (printed to
  the console) - never swallow them silently

For pages with complex forms, the same checks can be grouped into a
`_validate_form() -> bool` helper that shows the first error and returns
`False` - products.py currently validates inline, which is fine for its five
fields.

### 4.5 Number Formatting Standards

**Kurdish locale display formatting** - `format_dinar()` (shared helper,
defined once in `pages/__init__.py` so every page can import it):

```python
# In pages/__init__.py:
TXT_CURRENCY = "د"

def format_dinar(value) -> str:
    """Format a number as Kurdish dinars with thousand separators.

    Examples: 5000 -> '5,000 د', 3500.5 -> '3,500.50 د'
    """
    value = float(value)
    if value == int(value):
        return f"{int(value):,} {TXT_CURRENCY}"
    return f"{value:,.2f} {TXT_CURRENCY}"

# Usage in any page:
from pages import BasePage, format_dinar

label.configure(text=format_dinar(5000))       # "5,000 د"
label.configure(text=format_dinar(1250000))    # "1,250,000 د"
label.configure(text=format_dinar(3500.5))     # "3,500.50 د"
```

**Price input cleaning** - remove separators (English AND Kurdish comma)
before validating or storing:

```python
price_str = self.price_entry.get()
price_str = price_str.replace(",", "").replace("،", "").strip()  # both commas
price = float(price_str)
```

**Real-time price formatting** (as the user types) - `_format_price_input()`
bound to `<KeyRelease>` on the price entry:

```python
def _format_price_input(self, _event=None) -> None:
    """Bug fix #1 (UX): format the price with thousand separators while
    the user types, so "5000" shows up as "5,000" in real time."""
    value = self.price_entry.get().replace(",", "").replace("،", "").strip()
    # Only reformat plain numbers with at most one decimal point; the
    # save-time validation reports anything else (e.g. letters).
    if value and value.count(".") <= 1 and value.replace(".", "").isdigit():
        integer_part, dot, decimal_part = value.partition(".")
        if integer_part:
            formatted = f"{int(integer_part):,}"
            if dot:
                formatted += "." + decimal_part
            # Rewrite the field only when the text actually changed.
            if self.price_entry.get() != formatted:
                self.price_entry.delete(0, "end")
                self.price_entry.insert(0, formatted)

# Binding (in _build_form_panel):
self.price_entry.bind("<KeyRelease>", self._format_price_input)
```

**Quantity formatting** - plain integers, no decimals (add this helper to a
page only when it is needed):

```python
def format_quantity(qty: int) -> str:
    """Format quantity: 5000 -> '5,000'."""
    return f"{qty:,}"
```

---

## 5. Common UI Patterns

Working examples for every pattern below live in `pages/products.py` -
copy from there when building a new page.

### 5.1 Creating a Form Panel

**Standard Form Layout** (actual code from `_build_form_panel()`):

```python
def _build_form_panel(self) -> None:
    # Panel card sits INSIDE the white content card; the light-gray fill
    # creates visual separation from the page background:
    panel = ctk.CTkFrame(
        self.content_card,
        fg_color=COLOR_MAIN_BG,
        corner_radius=CORNER_RADIUS,
    )
    panel.grid(row=0, column=0, sticky="nsew", padx=(0, 10))

    # Form title (switched to the edit title by _enter_edit_mode)
    self.form_title_label = ctk.CTkLabel(
        panel, text=TXT_FORM_TITLE_ADD,
        font=FONT_HEADING, text_color=COLOR_PRIMARY,
    )
    self.form_title_label.pack(anchor="w", padx=14, pady=(12, 8))

    # Input field pattern - label above entry (repeat per field):
    ctk.CTkLabel(
        panel, text=TXT_NAME, font=FONT_BODY_BOLD,
        text_color=COLOR_TEXT_ON_LIGHT, anchor="w",
    ).pack(fill="x", padx=14)
    self.name_entry = ctk.CTkEntry(
        panel, height=BUTTON_HEIGHT, corner_radius=CORNER_RADIUS,
        font=FONT_BODY, placeholder_text=TXT_NAME_PH,
    )
    self.name_entry.pack(fill="x", padx=14, pady=(2, 8))
    # ... barcode entry, category combo, price entry, quantity entry ...
```

Notes:
- Entries use `fill="x"` (no fixed widths) so the form adapts to resizing
- `keep_status=True` variant of `_clear_form()` preserves the status label
- Enter submits the form: `entry.bind("<Return>", lambda _e: self._save_product())`

**ComboBox (Dropdown) Pattern** (readonly for fixed choices):

```python
self.category_combo = ctk.CTkComboBox(
    panel, values=CATEGORIES, state="readonly", height=BUTTON_HEIGHT,
    corner_radius=CORNER_RADIUS, font=FONT_BODY, fg_color=COLOR_CARD,
    button_color=COLOR_PRIMARY, button_hover_color=COLOR_PRIMARY_HOVER,
    dropdown_fg_color=COLOR_CARD, dropdown_text_color=COLOR_TEXT_ON_LIGHT,
)
self.category_combo.set(CATEGORIES[0])   # default selection
```

**Buttons Row + Status Label:**

```python
buttons = ctk.CTkFrame(panel, fg_color="transparent")
buttons.pack(fill="x", padx=14, pady=(2, 0))
self.save_button = ctk.CTkButton(
    buttons, text=TXT_SAVE, command=self._save_product,
    font=FONT_BODY, height=BUTTON_HEIGHT, corner_radius=CORNER_RADIUS,
    fg_color=COLOR_SUCCESS, hover_color=COLOR_SUCCESS_HOVER,
    text_color=COLOR_TEXT_ON_DARK,
)
self.save_button.pack(side="left", expand=True, fill="x", padx=(0, 6))
self.clear_button = ctk.CTkButton(
    buttons, text=TXT_CLEAR, command=self._on_clear_clicked, width=84,
    font=FONT_SMALL_BOLD, height=BUTTON_HEIGHT, corner_radius=CORNER_RADIUS,
    fg_color=COLOR_NEUTRAL, hover_color=COLOR_NEUTRAL_HOVER,
    text_color=COLOR_TEXT_ON_DARK,
)
self.clear_button.pack(side="left")

# Status label - green success / red error, auto-clears (see 5.4)
self.form_status_label = ctk.CTkLabel(
    panel, text="", font=FONT_SMALL, text_color=COLOR_DANGER,
    wraplength=230, justify="left", anchor="w",
)
self.form_status_label.pack(fill="x", padx=14, pady=(0, 4))
```

> Refactor idea: the five label+entry pairs are built explicitly. If a
> future page needs many fields, a `_create_form_field(parent, label,
> attr_name, placeholder)` helper using `setattr()` would remove the
> repetition (products.py keeps it explicit for clarity).

### 5.2 Creating a Data Table

**Table construction** (actual code from `_build_table_panel()`):

```python
panel = ctk.CTkFrame(self.content_card, fg_color=COLOR_MAIN_BG,
                     corner_radius=CORNER_RADIUS)
panel.grid(row=0, column=1, sticky="nsew")
panel.grid_rowconfigure(2, weight=1)   # row 2 = table, expands
panel.grid_columnconfigure(0, weight=1)

# Title row: heading on the left, live result count on the right
title_row = ctk.CTkFrame(panel, fg_color="transparent")
title_row.grid(row=0, column=0, columnspan=2, sticky="ew", padx=14, pady=(12, 4))
ctk.CTkLabel(title_row, text=TXT_TABLE_TITLE, font=FONT_HEADING,
             text_color=COLOR_TEXT_ON_LIGHT, anchor="w").pack(side="left")
self.result_count_label = ctk.CTkLabel(title_row, text="", font=FONT_SMALL,
                                       text_color=COLOR_TEXT_MUTED)
self.result_count_label.pack(side="right")

# Search bar (real-time filtering on every keystroke)
search_bar = ctk.CTkFrame(panel, fg_color="transparent")
search_bar.grid(row=1, column=0, columnspan=2, sticky="ew", padx=14, pady=(0, 8))
ctk.CTkLabel(search_bar, text="🔍", font=FONT_BODY).pack(side="left", padx=(0, 6))
self.search_entry = ctk.CTkEntry(search_bar, placeholder_text=TXT_SEARCH_PH,
                                 height=36, corner_radius=CORNER_RADIUS, font=FONT_BODY)
self.search_entry.pack(side="left", expand=True, fill="x")
self.search_entry.bind("<KeyRelease>", self._on_search_changed)

# Scrollable table (all rows rebuilt on every refresh)
self.table_frame = ctk.CTkScrollableFrame(panel, fg_color=COLOR_CARD, corner_radius=0)
self.table_frame.grid(row=2, column=0, columnspan=2, sticky="nsew",
                      padx=(14, 8), pady=(0, 12))
for column, (minsize, weight) in enumerate(self.TABLE_COLUMNS):
    self.table_frame.grid_columnconfigure(column, minsize=minsize, weight=weight)
```

**Column widths** - class attribute; `minsize` guarantees readability,
`weight=1` lets the name column stretch:

```python
TABLE_COLUMNS = ((26, 0), (84, 1), (74, 0), (66, 0), (70, 0), (46, 0), (64, 0))
#                  #    name   barcode cat.  price  qty  actions
```

**Headers and rows live in ONE grid** - header cells and data cells are
gridded into the same scrollable frame, so column alignment is automatic.
`refresh_table()` destroys and rebuilds everything on every refresh (simple
and safe; result sets are paginated - see 5.5):

```python
# Header row (bold labels on the primary color)
for column, header in enumerate(TABLE_HEADERS):
    ctk.CTkLabel(
        self.table_frame, text=header, font=FONT_SMALL_BOLD, height=30,
        fg_color=COLOR_PRIMARY, bg_color=COLOR_PRIMARY, text_color="#FFFFFF",
        corner_radius=6,
    ).grid(row=0, column=column, sticky="ew", padx=1, pady=(1, 6))

**Data rows** (`_add_table_row()` - zebra striping, low-stock warning,
stacked action buttons):

```python
def _add_table_row(self, row_number: int, product, zebra_index: int) -> None:
    row = zebra_index + 1                 # header occupies row 0
    bg = ROW_COLOR_EVEN if zebra_index % 2 == 0 else ROW_COLOR_ODD
    product_id = product["id"]            # sqlite3.Row -> dict-style access
    quantity = product["quantity"]

    # Simple cells: (text, anchor, color)
    cells = (
        (str(row_number), "center", COLOR_TEXT_ON_LIGHT),
        (str(product["name"]), "w", COLOR_TEXT_ON_LIGHT),
        (str(product["barcode"]), "center", COLOR_TEXT_MUTED),
        (str(product["category"]), "center", COLOR_TEXT_ON_LIGHT),
        (format_dinar(product["price"]), "center", COLOR_TEXT_ON_LIGHT),
    )
    for column, (text, anchor, color) in enumerate(cells):
        ctk.CTkLabel(self.table_frame, text=text, font=FONT_SMALL,
                     anchor=anchor, fg_color=bg, bg_color=bg,
                     text_color=color, padx=6, height=32,
                     ).grid(row=row, column=column, sticky="ew", padx=1, pady=1)

    # Quantity cell - highlight low stock with a warning icon
    low_stock = quantity < LOW_STOCK_THRESHOLD
    ctk.CTkLabel(self.table_frame,
                 text=f"⚠️ {quantity}" if low_stock else str(quantity),
                 font=FONT_SMALL_BOLD if low_stock else FONT_SMALL,
                 fg_color=bg, bg_color=bg,
                 text_color=COLOR_DANGER if low_stock else COLOR_TEXT_ON_LIGHT,
                 height=32,
                 ).grid(row=row, column=5, sticky="ew", padx=1, pady=1)

    # Actions cell - edit and delete buttons stacked
    actions = ctk.CTkFrame(self.table_frame, fg_color=bg, bg_color=bg,
                           corner_radius=0)
    actions.grid(row=row, column=6, sticky="ew", padx=1, pady=1)
    ctk.CTkButton(actions, text=TXT_EDIT, width=58, height=24,
                  corner_radius=CORNER_RADIUS, font=FONT_SMALL,
                  fg_color=COLOR_PRIMARY, hover_color=COLOR_PRIMARY_HOVER,
                  text_color=COLOR_TEXT_ON_DARK,
                  command=lambda pid=product_id: self.edit_product(pid),
                  ).pack(padx=2, pady=(2, 1))
    ctk.CTkButton(actions, text=TXT_DELETE, width=58, height=24,
                  corner_radius=CORNER_RADIUS, font=FONT_SMALL,
                  fg_color=COLOR_DANGER, hover_color=COLOR_DANGER_HOVER,
                  text_color=COLOR_TEXT_ON_DARK,
                  command=lambda pid=product_id: self.delete_product(pid),
                  ).pack(padx=2, pady=(1, 2))
```

**Display flow** (`refresh_table()`):

```python
for widget in self.table_frame.winfo_children():
    widget.destroy()                      # clear everything (headers too)

query = self.search_entry.get().strip()
products = self._get_visible_products()   # search / low-stock filter aware

# ... pagination slicing (see 5.5) ...

# Empty state vs data rows
if not page_products:
    message = TXT_NO_RESULTS if (has_any_product or query) else TXT_EMPTY_TABLE
    ctk.CTkLabel(self.table_frame, text=message, font=FONT_BODY,
                 text_color=COLOR_TEXT_MUTED,
                 ).grid(row=1, column=0, columnspan=len(TABLE_HEADERS), pady=40)
else:
    for zebra_index, product in enumerate(page_products):
        # Row numbers continue across pages (51, 52, ... on page 2)
        self._add_table_row(start_index + zebra_index + 1, product, zebra_index)

# Result count: "... دۆزرایەوە" while searching / filtering
if self.low_stock_filter_active or query:
    count_text = f"{total_items} {TXT_FOUND_SUFFIX}"
else:
    count_text = f"{total_items} {TXT_COUNT_ALL}"
self.result_count_label.configure(text=count_text)
```

### 5.3 Confirmation Dialogs

**Delete confirmation** (`delete_product()` - fire-and-forget dialog with
callback commands; a single-dialog guard prevents stacking):

```python
def delete_product(self, product_id: int) -> None:
    if self._confirm_dialog is not None and self._confirm_dialog.winfo_exists():
        return                          # a dialog is already open
    product = self.db.get_product_by_id(product_id)
    if product is None:
        return

    dialog = ctk.CTkToplevel(self)
    self._confirm_dialog = dialog
    dialog.title(TXT_CONFIRM_TITLE)
    dialog.geometry("380x210")
    dialog.resizable(False, False)
    dialog.transient(self.winfo_toplevel())

    def _center_dialog():
        """Center over the main window, then make modal."""
        try:
            root = self.winfo_toplevel()
            x = root.winfo_rootx() + (root.winfo_width() - 380) // 2
            y = root.winfo_rooty() + (root.winfo_height() - 210) // 2
            dialog.geometry(f"+{max(x, 0)}+{max(y, 0)}")
            dialog.grab_set()
        except Exception:
            pass

    dialog.after(120, _center_dialog)   # deferred: grab needs a viewable window
    dialog.protocol("WM_DELETE_WINDOW", lambda: self._close_confirm_dialog(dialog))
    dialog.bind("<Escape>", lambda _event: self._close_confirm_dialog(dialog))
    # ... icon + message labels, then the two buttons:
    #   No  -> self._close_confirm_dialog(dialog)
    #   Yes -> self._confirm_delete(product_id, dialog)
```

`_confirm_delete()` performs the delete inside `try/except RuntimeError`,
shows the green result message, refreshes table + stats, and always closes
the dialog in `finally`.

**Discard-changes confirmation** (`_confirm_discard_changes()` - blocking
`wait_window()` variant that RETURNS the user's choice; used by the Bug #1
guard in `edit_product()` / `_on_clear_clicked()`):

```python
def _confirm_discard_changes(self) -> bool:
    dialog = ctk.CTkToplevel(self)
    self._confirm_dialog = dialog
    # ... title, geometry, transient, center + grab_set after 120 ms ...
    result = {"confirmed": False}

    def _on_confirm():
        result["confirmed"] = True
        dialog.destroy()

    def _on_cancel():
        dialog.destroy()

    # ... "بەڵێ، هەڵیانوەشێنەوە" (danger) / "نەخێر" (neutral) buttons ...
    dialog.bind("<Escape>", lambda _event: _on_cancel())

    dialog.wait_window()                  # blocks until a button closes it
    if self._confirm_dialog is dialog:
        self._confirm_dialog = None
    return result["confirmed"]
```

Rule of thumb: use the callback pattern for "do something after
confirmation" and the `wait_window()` pattern when the calling code needs
the answer before continuing.

### 5.4 Status Messages (Auto-Clear)

Single status label under the form - green for success, red for errors - that
clears itself after 5 seconds (`_show_form_status()` in products.py):

```python
def _show_form_status(self, message: str, is_error: bool) -> None:
    """Show a message below the form (red = error, green = success)."""
    if self._status_after_job is not None:
        try:
            self.after_cancel(self._status_after_job)   # cancel previous timer
        except Exception:
            pass
        self._status_after_job = None
    color = COLOR_DANGER if is_error else COLOR_SUCCESS
    self.form_status_label.configure(text=message, text_color=color)
    # Auto-clear the message after a few seconds.
    self._status_after_job = self.after(5000, self._safe_clear_status)

def _safe_clear_status(self) -> None:
    """Clear the status message (tolerates a destroyed page)."""
    self._status_after_job = None
    try:
        self.form_status_label.configure(text="")
    except Exception:
        pass  # the page is being destroyed

def destroy(self) -> None:
    """Cancel the pending auto-clear before the page goes away."""
    if self._status_after_job is not None:
        try:
            self.after_cancel(self._status_after_job)
        except Exception:
            pass
        self._status_after_job = None
    super().destroy()
```

Key details: the pending `after` job id is stored and cancelled on every new
message and on page destruction, and the clear callback itself tolerates a
destroyed widget (prevents Tkinter callback errors on page switches).

### 5.5 Pagination Controls

State (in `__init__`): `self.current_page = 1`, `self.items_per_page = 50`,
`self.total_pages = 1`.

**Controls** (built in `_build_table_panel()`, grid row 3 below the table):

```python
pagination = ctk.CTkFrame(panel, fg_color="transparent")
pagination.grid(row=3, column=0, columnspan=2, sticky="ew", padx=14, pady=(0, 12))
self.prev_page_button = ctk.CTkButton(
    pagination, text=TXT_PAGE_PREV, command=self._previous_page, ...)
self.page_label = ctk.CTkLabel(pagination, text="", font=FONT_SMALL,
                               text_color=COLOR_TEXT_MUTED)
self.next_page_button = ctk.CTkButton(
    pagination, text=TXT_PAGE_NEXT, command=self._next_page, ...)
```

**Sync** (`_update_pagination_controls()`, called at the end of every
`refresh_table()`):

```python
def _update_pagination_controls(self) -> None:
    self.page_label.configure(text=f"لاپەڕە {self.current_page} لە {self.total_pages}")
    self.prev_page_button.configure(
        state="normal" if self.current_page > 1 else "disabled")
    self.next_page_button.configure(
        state="normal" if self.current_page < self.total_pages else "disabled")
    if self.total_pages <= 1:
        self.prev_page_button.pack_forget()   # hide entirely on one page
        self.page_label.pack_forget()
        self.next_page_button.pack_forget()
    else:
        self.prev_page_button.pack(side="left")
        self.page_label.pack(side="left", expand=True)
        self.next_page_button.pack(side="right")
```

**Page slicing** (in `refresh_table()`):

```python
total_items = len(products)
self.total_pages = max(1, (total_items + self.items_per_page - 1) // self.items_per_page)
self.current_page = max(1, min(self.current_page, self.total_pages))  # clamp
start_index = (self.current_page - 1) * self.items_per_page
page_products = products[start_index:start_index + self.items_per_page]
```

**Page reset rules**: the search input, the low-stock toggle and
`_clear_all_filters()` set `self.current_page = 1` (their result sets
differ); saves/deletes keep the current page (clamped if it no longer
exists).

### 5.6 Multi-Cart Shopping System (Sales Page)

**Pattern:** three independent shopping carts the cashier can switch between
while serving several customers.

**State** (in `__init__`, set BEFORE `super().__init__()` because
`_build_content()` renders the cart data):

```python
self.carts = {1: [], 2: [], 3: []}   # three independent carts
self.active_cart = 1                 # currently displayed cart

# Cart item structure:
{
    "product_id": 123,
    "name": "شیری دۆمەک",
    "barcode": "1234567890",
    "price": 2500.0,
    "quantity": 2,
    "total": 5000.0,      # price × quantity
}
```

**Switching carts:**

```python
def _switch_cart(self, cart_num: int) -> None:
    if cart_num == self.active_cart:
        return
    self.active_cart = cart_num
    self._update_cart_buttons()
    self._refresh_cart_display()
    self._update_total()
```

**Cart selector buttons** (three in a row, text built by
`_get_cart_button_text()`):

```python
button = ctk.CTkButton(
    button_container,
    text=self._get_cart_button_text(cart_num),
    # "سەبەتە ١\n(5 بەرهەم)\n125,000 د"
    command=lambda num=cart_num: self._switch_cart(num),
    height=80,
)
```

**Key features:**
- Each cart keeps fully independent state
- The payment method selection is shared across carts
- Active cart highlighted blue (`COLOR_PRIMARY`), inactive gray
- Buttons show live item count and total for every cart

### 5.7 Receipt Generation (Sales Page)

**Pattern:** generate a Kurdish plain-text receipt for a completed sale and
save it to `receipts/receipt_<sale_id>.txt` in the project root.

```python
def _generate_receipt_text(self, sale: dict) -> str:
    """Create the Kurdish plain-text receipt for a sale."""
    lines = [
        "=" * 46,
        "          وەسڵی فرۆشتن",
        "=" * 46,
        "",
        f"کۆدی فرۆشتن: {sale['id']}",
        f"بەروار: {sale['date']}",
        f"کاشێر: {sale['cashier']}",
        "شێوازی پارەدان: " + PAYMENT_LABELS.get(
            sale["payment_method"], sale["payment_method"]),
        "",
        "-" * 46,
    ]
    for item in sale["items"]:
        name = item["name"]
        if len(name) > 24:
            name = name[:23] + "…"
        lines.append(
            f"{name}  ×{item['quantity']}  =  {format_dinar(item['total'])}")
    lines.extend([
        "-" * 46,
        f"کۆی گشتی: {format_dinar(sale['total'])}",
        "=" * 46,
        "",
        "        سوپاس بۆ کڕینەکەت!",
    ])
    return "\n".join(lines)

def _print_receipt(self, sale_id) -> None:
    """Generate the receipt text and save it to the receipts folder."""
    sale = self.db.get_sale_details(sale_id)
    if sale is None:
        self._show_error(f"فرۆشتن نەدۆزرایەوە: {sale_id}")
        return

    receipt_text = self._generate_receipt_text(sale)

    # Receipts live in the project root (next to pos_database.db), not
    # inside the pages/ code package.
    receipts_dir = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        RECEIPTS_DIR_NAME)
    os.makedirs(receipts_dir, exist_ok=True)
    filename = os.path.join(receipts_dir, f"receipt_{sale_id}.txt")

    with open(filename, "w", encoding="utf-8") as f:
        f.write(receipt_text)
```

- `_print_last_receipt()` re-renders `self.last_sale_id` (the print button
  stays disabled until the first sale is completed)
- Long product names are truncated with an ellipsis to keep the receipt
  readable

### 5.8 Dashboard Analytics Display

**Pattern:** live statistics dashboard with auto-refresh, charts, alerts
and quick actions.

**Stats cards** - enhanced card with icon, large value, secondary detail
line and title; cards are clickable for navigation:

```python
def _create_stat_card(self, parent, title, icon, color, row, col,
                      on_click=None) -> dict:
    card = ctk.CTkFrame(parent, fg_color=color, corner_radius=CORNER_RADIUS)
    card.grid(row=row, column=col, padx=PADDING, pady=PADDING, sticky="nsew")
    icon_label = ctk.CTkLabel(card, text=icon, font=(FONT_FAMILY, 26),
                              text_color=COLOR_TEXT_ON_DARK)
    value_label = ctk.CTkLabel(card, text="0", font=FONT_TOTAL)   # 32px bold
    secondary_label = ctk.CTkLabel(card, text="", font=FONT_SMALL)
    title_label = ctk.CTkLabel(card, text=title, font=FONT_BODY)
    if on_click is not None:
        for widget in (card, icon_label, value_label,
                       secondary_label, title_label):
            widget.configure(cursor="hand2")
            widget.bind("<Button-1>", lambda _event: on_click())
    return {"card": card, "value": value_label,
            "secondary": secondary_label, "title": title_label}
```

The dashboard has 6 cards in a 3×2 grid: Today's Sales (blue → Sales page),
This Week (green), This Month (orange `COLOR_DASHBOARD_ORANGE`), Sale Count
(blue), Low Stock (red → Products page), Inventory Value (green).

**Kurdish text shaping for charts** (critical - see section 3.5):

```python
# Every Kurdish label passed to matplotlib goes through shape_rtl():
day_labels = [shape_rtl(KURDISH_DAY_NAMES[d.weekday()])
              for d in daily_sales]
names = [shape_rtl(p["product_name"][:15]) for p in top_products]
```

**7-day sales trend** (line chart):

```python
daily_sales = self.db.get_daily_sales_last_7_days()
totals = [day["total"] for day in daily_sales]
ax.plot(range(len(day_labels)), totals, marker="o", linewidth=2.5,
        color=COLOR_PRIMARY, markerfacecolor=COLOR_SUCCESS)
ax.fill_between(range(len(day_labels)), totals, alpha=0.2,
                color=COLOR_PRIMARY)
ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _p: f"{v:,.0f}"))
```

**Top products bar chart** (monthly, horizontal, green gradient):

```python
top_products = self.db.get_top_selling_products(limit=5,
    start_date=start_of_month, end_date=today)
bars = ax.barh([shape_rtl(p["product_name"][:15]) for p in top_products],
               [p["total_revenue"] for p in top_products],
               color=["#43A047", "#66BB6A", "#81C784", "#A5D6A7", "#C8E6C9"])
for bar, revenue in zip(bars, revenues):
    ax.text(bar.get_width(), bar.get_y() + bar.get_height() / 2,
            f" {format_dinar(revenue)}", va="center")
```

**Auto-refresh with lifecycle safety:**

```python
def _schedule_refresh(self) -> None:
    if not self.winfo_exists():
        return
    self.refresh_data()
    self._refresh_job = self.after(30000, self._schedule_refresh)

def destroy(self) -> None:
    for job_name in ("_refresh_job", "_chart_build_job"):
        job = getattr(self, job_name, None)
        if job is not None:
            try:
                self.after_cancel(job)
            except Exception:
                pass
            setattr(self, job_name, None)
    super().destroy()
```

Critical: every `after` callback checks `winfo_exists()` before touching
widgets, and all timer ids are cancelled in `destroy()` - otherwise stale
timers would raise TclErrors after navigating away from the dashboard.

**Alerts panel** - colored alert cards (out-of-stock red, low-stock orange,
no-sales-after-noon gray, ✅ empty state), each with an action button:

```python
def _add_alert(self, icon, title, message, items, color,
               action_text, action_callback) -> None:
    alert_frame = ctk.CTkFrame(self.alerts_scroll, fg_color=color,
                               border_width=2, border_color=color)
    # ... white content frame inside, then icon + title header, message,
    #     bullet list of items, and an action button ...
```

**Quick actions** - 5 buttons + today's report dialog:
- 🛒 New sale → sales page
- 📦 New product → products page
- 📜 Sales history → sales_history page
- 📊 Today's report → dialog with 6 stat rows
- 🔄 Refresh data → `refresh_data()`

### 5.9 Debt Transactions Dialog (Debts Page)

**Pattern:** Modal dialog with two forms (add/reduce debt) and transaction
history.

**UI Structure:**

```text
┌────────────────────────────────────────┐
│ مامەڵەکانی قەرز - Ahmad                │
├────────────────────────────────────────┤
│ قەرزی ئێستا: 50,000 د (large, red)     │
│                                        │
│ ┌─ زیادکردنی قەرز (red border) ─┐      │
│ │ بڕی پارە:   [50000        ]   │      │
│ │ تێبینی:     [کڕینی کاڵا   ]   │      │
│ │ [تۆمارکردن]                   │      │
│ └───────────────────────────────┘      │
│                                        │
│ ┌─ کەمکردنەوەی قەرز (green) ─┐         │
│ │ بڕی پارە:   [25000       ]    │      │
│ │ تێبینی:     [پارەدان     ]    │      │
│ │ [تۆمارکردن]                   │      │
│ └───────────────────────────────┘      │
│                                        │
│ مێژووی مامەڵەکان:                      │
│ ┌──────────────────────────────┐       │
│ │ قەرزی نوێ        +50,000 د   │       │
│ │ کڕینی کاڵا                    │       │
│ │ 2026-09-15 | 14:30 (Admin)    │       │
│ └──────────────────────────────┘       │
│ ┌──────────────────────────────┐       │
│ │ پارەدان          -25,000 د   │       │
│ │ پارەدان                       │       │
│ │ 2026-09-15 | 14:45 (Admin)    │       │
│ └──────────────────────────────┘       │
│                                        │
│ [داخستن]                               │
└────────────────────────────────────────┘
```

**Implementation (`pages/debts.py`):**

```python
def _show_transactions(self, customer_id: int) -> None:
    """Open modal dialog with two transaction forms + history."""
    # Creates CTkToplevel with grab_set (modal)
    # Builds: debt display, add form, reduce form, history list
    # Stores dialog._refresh_history function for updates

def _record_transaction(self, customer_id, amount_entry, note_entry,
                       is_payment, debt_label, dialog) -> None:
    """Validate inputs, record transaction atomically, refresh UI."""
    # 1. Get & clean input (normalize Arabic/Kurdish digits -> Latin)
    # 2. Validate: amount > 0, note not empty
    # 3. Calculate: transaction_amount = -amount if is_payment else amount
    # 4. Save: db.add_debt_transaction (atomic)
    # 5. Update: debt label, history list, main table, stats cards
    # 6. Show success in dialog status label (auto-clears after 5s)

def _add_transaction_row(self, parent, transaction: dict) -> None:
    """Render one transaction card in history (newest first)."""
    # Card border: green for payments, red for new debt
    # Shows: type, amount (with +/- sign), note, date, user
```

**Key Features:**

- **In-dialog status messages:** validation errors and success messages
  appear inside the dialog (a modal `grab_set` dialog hides the main
  page's status label, so the dialog has its own)
- **Number normalization:** Arabic/Kurdish digits (`٠-٩`, `۰-۹`) are
  converted to Latin digits before validation
- **Atomic transactions:** the database commit happens only after both the
  transaction insert AND the customer debt update succeed
- **Real-time updates:** debt display, history list, main table, and stats
  cards all refresh after a successful transaction
- **Visual feedback:** transaction cards are color-coded (red border for
  new debt, green border for payments)

**Validation Rules:**

- Amount: must be > 0 (entered as a positive number, the sign is applied
  automatically based on the form used)
- Note: required (cannot be empty)
- Debt can go negative (customer overpayment / credit balance)

---

## 6. Database Schema

The schema is created by `Database.create_tables()` (a single
`executescript` of `CREATE TABLE IF NOT EXISTS` statements, wrapped in
`with self.connection:`). The file `pos_database.db` is created
automatically on first run.

### 5.10 Arabic/Kurdish Digit Normalization

Before any `float()` or `int()` conversion:

```python
def _normalize_digits(text: str) -> str:
    """Convert Arabic/Kurdish digits to Latin."""
    return text.translate(
        str.maketrans(
            '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹',
            '01234567890123456789'
        )
    )
```

### 5.11 Sidebar RTL Layout

Sidebar moved to RIGHT for Kurdish RTL users.
Only main.py grid columns changed (0 ↔ 1).

```python
# Content left (col 0), Sidebar right (col 1)
self.content_frame.grid(row=0, column=0, sticky="nsew")
self.sidebar.grid(row=0, column=1, sticky="nsew")
self.grid_columnconfigure(0, weight=1)
self.grid_columnconfigure(1, weight=0)
```


### users - User Accounts

```sql
CREATE TABLE IF NOT EXISTS users (
    id        INTEGER PRIMARY KEY,
    username  TEXT UNIQUE,
    password  TEXT,                 -- SHA-256 hex digest (never plain text)
    role      TEXT,                 -- 'admin' (more roles planned)
    full_name TEXT
);
```

Default data (seeded by `create_default_admin()` when the users table is
empty):

| Field | Value |
|-------|-------|
| username | `admin` |
| password | `admin123` (stored as SHA-256 hash) |
| role | `admin` |
| full_name | `Admin` |

### products - Inventory Items

```sql
CREATE TABLE IF NOT EXISTS products (
    id       INTEGER PRIMARY KEY,
    name     TEXT,
    barcode  TEXT UNIQUE,           -- 6-20 digits (validated in the UI)
    price    REAL,                  -- dinars
    quantity INTEGER,               -- stock level
    category TEXT                    -- see categories below
);
```

Categories (Kurdish, defined in `CATEGORIES` in pages/products.py):
`خواردن` (Food), `خواردنەوە` (Beverages), `پاککەرەوە` (Cleaning),
`تەندروستی` (Health), `هیتر` (Other).

Constraints: primary key on `id`, UNIQUE on `barcode` (duplicate attempts
are caught in `_save_product()` and reported in Kurdish).

### sales - Transaction Records

```sql
CREATE TABLE IF NOT EXISTS sales (
    id             INTEGER PRIMARY KEY,
    date           TEXT,            -- ISO format: '2026-09-15 14:30:00'
    total          REAL,            -- amount in dinars
    user_id        INTEGER,         -- cashier who processed the sale
    payment_method TEXT,            -- 'cash', 'card', ...
    status         TEXT DEFAULT 'completed'   -- 'completed' | 'refunded'
);
```

Populated by the Sales/POS page (completed) - see `sale_items` below.

> `status` was added by the `_migrate_add_sales_status()` migration (see
> 6.6) so databases created before the Sales History module get the column
> without losing any data. `COALESCE(status, 'completed')` is used in every
> query so NULL (pre-migration) rows still display as "completed".

### sale_items - Transaction Line Items

```sql
CREATE TABLE IF NOT EXISTS sale_items (
    id           INTEGER PRIMARY KEY,
    sale_id      INTEGER NOT NULL,
    product_id   INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    quantity     INTEGER NOT NULL,
    unit_price   REAL NOT NULL,
    total_price  REAL NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
);
```

**Purpose:** stores the individual items for each sale transaction.

**Key features:**
- Preserves product name and price at the moment of sale (historical
  snapshot - receipts stay accurate even if a product is later renamed or
  repriced)
- `total_price` = `quantity` × `unit_price` for quick reporting

> Note: due to the foreign key on `product_id`, deleting a product that has
> been sold raises a constraint error - by design, to preserve data
> integrity.

### returns - Product Return Records

```sql
CREATE TABLE IF NOT EXISTS returns (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id       INTEGER NOT NULL,
    sale_item_id  INTEGER NOT NULL,
    product_id    INTEGER NOT NULL,
    product_name  TEXT NOT NULL,      -- snapshot at return time
    quantity      INTEGER NOT NULL,
    unit_price    REAL NOT NULL,
    total_refund  REAL NOT NULL,      -- quantity × unit_price
    reason        TEXT,
    note          TEXT,
    return_date   TEXT NOT NULL,
    returned_by   INTEGER NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id),
    FOREIGN KEY (sale_item_id) REFERENCES sale_items(id),
    FOREIGN KEY (product_id) REFERENCES products(id),
    FOREIGN KEY (returned_by) REFERENCES users(id)
);
```

**Key rules:**

- Return is per item (not full sale like refund)
- Stock always restored on return
- Cannot return more than remaining (sold - already_returned)
- Cannot return from a refunded sale

**Database Methods:**

```python
def get_sale_for_return(self, sale_id) -> dict
    # Returns sale + items with sold/returned/remaining quantities
    # Raises RuntimeError if not found or already refunded

def get_returned_quantity(self, sale_item_id) -> int
    # SUM of returns.quantity for one sale line item

def process_return(self, sale_id, items, reason, note, user_id) -> int
    # ATOMIC: validate → INSERT returns → UPDATE stock → commit

def get_all_returns(self, start_date, end_date, sale_id) -> list

def get_returns_summary(self, start_date, end_date) -> dict
    # Returns: {total_returns, total_amount, total_items}
```

**Updated method:**

```python
def refund_sale(self, user_id) -> None:
    # UPDATED: now subtracts already-returned quantities
    # stock_to_restore = sold_qty - already_returned_qty
    # Prevents double-counting when partial returns exist
```

### customers - Customer Records

```sql
CREATE TABLE IF NOT EXISTS customers (
    id      INTEGER PRIMARY KEY,
    name    TEXT,
    phone   TEXT,
    address TEXT,
    debt    REAL                    -- outstanding balance
);
```

Placeholder - superseded: debt tracking is fully implemented (see
`debt_transactions` below).

### debt_transactions - Debt Transaction History

```sql
CREATE TABLE IF NOT EXISTS debt_transactions (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    amount      REAL NOT NULL,      -- Positive = add debt, Negative = payment
    date        TEXT NOT NULL,      -- ISO format: "2026-09-15 14:30:00"
    note        TEXT,               -- Kurdish description (required)
    user_id     INTEGER,            -- Who recorded this transaction
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**Purpose:** records all debt changes for customers (separate from sales).

**Key features:**

- Positive amount = customer takes new debt (قەرزی نوێ)
- Negative amount = customer makes payment (پارەدان)
- `customers.debt` = SUM of all transactions for that customer
- `ON DELETE CASCADE` removes transactions when a customer is deleted
- Transactions are atomic (all-or-nothing with the customer debt update)

**Key rules:**

- Debt accounting is SEPARATE from sales
- `amount > 0` = new debt (قەرزی نوێ)
- `amount < 0` = payment (پارەدان)
- `customers.debt` = SUM of all transactions
- Debt can go negative (overpayment/credit)

**Database Methods:**

```python
def get_all_customers(self) -> list
def search_customers(self, query) -> list
def get_customer_by_id(self, customer_id) -> dict
def add_customer(self, name, phone, address) -> int
def update_customer(self, customer_id, name, phone, address) -> None
def delete_customer(self, customer_id) -> None
def check_customer_name_exists(self, name, exclude_id) -> bool

def add_debt_transaction(self, customer_id, amount, note, user_id) -> int
    # ATOMIC: INSERT transaction + UPDATE customers.debt

def get_customer_transactions(self, customer_id) -> list
def get_total_active_debts(self) -> float
def get_customers_stats(self) -> dict
    # Returns: {total_customers, customers_with_debt, total_active_debts}
```

### suppliers - Vendor Information

```sql
CREATE TABLE IF NOT EXISTS suppliers (
    id       INTEGER PRIMARY KEY,
    name     TEXT,
    phone    TEXT,
    address  TEXT,
    products TEXT                    -- JSON array or comma-separated list
);
```

**Status:** Fully implemented (was placeholder before)

**Database Methods:**
- `get_all_suppliers()` → list ordered by name
- `search_suppliers(query)` → filter by name or phone
- `get_supplier_by_id(supplier_id)` → single record
- `add_supplier(name, phone, address, note)` → int ID
- `update_supplier(supplier_id, name, phone, address, note)` → None
- `delete_supplier(supplier_id)` → None
- `check_supplier_name_exists(name, exclude_id)` → bool
- `get_suppliers_stats()` → {total_suppliers: int}

**Note:** `products` column used as general `note` field
(comma-separated product types or any text description).

### Initialization & Conventions

- `PRAGMA foreign_keys = ON` is set on every connection (ready for the
  foreign-key relationships the Sales page will add)
- Schema changes go into the `executescript` in `create_tables()`; existing
  databases gain new tables via `CREATE TABLE IF NOT EXISTS` - column
  migrations need manual handling
- Seeding: `create_default_admin()` inserts the admin account only when
  `SELECT COUNT(*) FROM users` returns 0
- New queries follow the `get_/add_/update_/delete_/check_/search_` naming
  rules (see 3.3) and go through `execute()` / `fetch_one()` / `fetch_all()`

### 6.5 Dashboard Analytics Methods

The following methods (in `database.py`, "Dashboard analytics" section)
provide the aggregated statistics used by the Dashboard page.

**Sales statistics:**

- **`get_sales_stats(start_date, end_date)`** - returns a `dict` with
  `total_sales`, `sale_count`, `avg_sale`, `cash_sales`, `card_sales` for
  any date range; uses `COALESCE` so empty ranges return zeros instead of
  `None`.
- **`get_today_stats()`** - today's statistics (same structure).
- **`get_week_stats()`** - current week, Monday to today.
- **`get_month_stats()`** - current month, 1st to today.
- **`get_daily_sales_last_7_days()`** - list of `{'date', 'total',
  'count'}` for each of the last `CHART_DAYS` days, zero-filling days
  without sales so the chart always has a complete series.

**Product analytics:**

- **`get_top_selling_products(limit=5, start_date=None, end_date=None)`** -
  top N products by revenue ordered best-first; each item has
  `product_name`, `quantity_sold`, `total_revenue`.
- **`get_sales_by_category(start_date=None, end_date=None)`** - sales
  breakdown per category (JOINs `sale_items` → `sales` → `products`, safe
  under the FK constraints); each item has `category`, `total`,
  `percentage`.
- **`get_low_stock_products(threshold=10)`** - products with
  `quantity < threshold`, ordered by stock ascending.
- **`get_out_of_stock_products()`** - products with zero stock
  (`get_low_stock_products(threshold=1)`).
- **`get_inventory_value()`** - `{'total_value' | 'product_count'}` for
  products with `quantity > 0`.

**Constants:**

```python
LOW_STOCK_THRESHOLD = 10   # already existed (products module)
TOP_PRODUCTS_LIMIT = 5     # new: default for top-products queries
CHART_DAYS = 7             # new: days shown in the sales chart
```

### 6.6 Customer & Debt Methods

The following methods (in `database.py`, "Customers & debts" section) back
the Debts page.

**Customer CRUD:**

```python
def get_all_customers() -> list
def search_customers(query: str) -> list
def get_customer_by_id(customer_id: int) -> dict
def add_customer(name, phone="", address="") -> int
def update_customer(customer_id, name, phone, address) -> None
def delete_customer(customer_id: int) -> None
def check_customer_name_exists(name, exclude_id=None) -> bool
```

**Debt transactions:**

```python
def add_debt_transaction(customer_id, amount, note, user_id) -> int
    # ATOMIC: insert transaction + update customers.debt
    # amount > 0 = add debt, amount < 0 = reduce debt

def get_customer_transactions(customer_id) -> list
    # Newest first; each item: {id, amount, date, note, user_name}

def get_total_active_debts() -> float
def get_customers_stats() -> dict
    # Returns: {total_customers, customers_with_debt, total_active_debts}
```

### 6.7 Settings Methods

```python
def change_user_password(user_id, old_password, new_password) -> None
    # Validates old (SHA-256), saves new hash
    # Raises RuntimeError if wrong old password

def backup_database() -> str
    # Copies DB to backups/pos_YYYYMMDD_HHMMSS.db
    # Returns full backup path

def vacuum_database() -> None
    # VACUUM to reclaim unused space

def get_database_info() -> dict
    # {size_mb, file_path, backup_count}
```

### 6.8 Reports Methods

```python
def get_daily_sales_by_range(start_date, end_date) -> list
    # Daily totals for any date range
    # Zero-fills days with no sales
    # [{date, total, count}, ...]

def get_returns_stats(start_date, end_date) -> dict
    # {total_returns, total_amount}
```

### 6.9 Suppliers Methods

```python
def get_all_suppliers() -> list
def search_suppliers(query) -> list
def get_supplier_by_id(supplier_id) -> dict
def add_supplier(name, phone, address, note) -> int
def update_supplier(supplier_id, name, phone, address, note) -> None
def delete_supplier(supplier_id) -> None
def check_supplier_name_exists(name, exclude_id) -> bool
def get_suppliers_stats() -> dict  # {total_suppliers}
```

### 6.10 Customer (Debts) Methods

```python
def get_all_customers() -> list
def search_customers(query) -> list
def get_customer_by_id(customer_id) -> dict
def add_customer(name, phone, address) -> int
def update_customer(customer_id, name, phone, address) -> None
def delete_customer(customer_id) -> None
def check_customer_name_exists(name, exclude_id) -> bool
def get_total_active_debts() -> float
```

---

## 7. Platform-Specific Notes

### Windows - CTkToplevel Crash Fix

On Python 3.14 + CustomTkinter 6.0.0, dialog windows can cause intermittent
native crashes (access violations) because CustomTkinter manipulates the
Windows titlebar color via ctypes (DWM calls + withdraw/update). Fixed in
`main.py`:

```python
import platform

# Only apply on Windows - the flag is meaningless elsewhere
if platform.system() == "Windows":
    ctk.CTkToplevel._deactivate_windows_window_header_manipulation = True
```

Why this works:
- The titlebar manipulation triggers access violations on some Python/Tk builds
- Disabling it prevents the crashes entirely (verified with dialog cycle tests)
- Light-theme apps don't need the dark titlebar tint anyway

### File Paths (Cross-Platform)

The database path is built from the module location, never hard-coded:

```python
# database.py - works on every platform
DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "pos_database.db")
```

### Font Handling

`theme.py` fixes `FONT_FAMILY = "Segoe UI"` (Windows default, full Kurdish
glyph coverage). Tk silently falls back to a system default font on
Linux/macOS. If dedicated fonts are ever needed per platform:

```python
import platform
if platform.system() == "Darwin":     # macOS
    FONT_FAMILY = "SF Pro"
elif platform.system() == "Linux":
    FONT_FAMILY = "Ubuntu"
else:                                 # Windows
    FONT_FAMILY = "Segoe UI"
```

### Kurdish Text Encoding

- All source files are UTF-8 (Python 3 default)
- SQLite stores and returns UTF-8 natively - no conversion needed
- Widget text, placeholders and dialogs render Kurdish (Sorani) correctly

**Console printing gotcha (Windows):** a redirected Windows console defaults
to the cp1252 codec, so `print()` with Kurdish text can raise
`UnicodeEncodeError`. In test/debug scripts, reconfigure the streams first:

```python
import sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
sys.stderr.reconfigure(encoding="utf-8", errors="replace")
```

### Resetting the Database

```bash
# Backup first (optional)
copy pos_database.db pos_database.backup.db     # Windows

# Delete to trigger recreation on next run (any OS)
rm pos_database.db

# Next launch recreates a fresh database with the default admin
python main.py
```

> Warning: deleting the file erases all products, sales and users - there
> is no built-in backup.

### 7.4 Sidebar Position (RTL Layout)

The sidebar was moved to the **right side** for a better Kurdish RTL
experience.

**Change made in `main.py`:**

```python
# Before (sidebar left):
self.sidebar.grid(row=0, column=0, sticky="nsew")
self.content_frame.grid(row=0, column=1, sticky="nsew")
self.grid_columnconfigure(0, weight=0)  # sidebar fixed
self.grid_columnconfigure(1, weight=1)  # content expands

# After (sidebar right):
self.content_frame.grid(row=0, column=0, sticky="nsew")
self.sidebar.grid(row=0, column=1, sticky="nsew")
self.grid_columnconfigure(0, weight=1)  # content expands
self.grid_columnconfigure(1, weight=0)  # sidebar fixed
```

**Why:** Kurdish is written right-to-left, so having the navigation sidebar
on the right side feels more natural for Kurdish users. No other files were
changed — only the grid positions and column weights in `main.py`.
---

## 8. How to Extend the System

### 8.1 Adding a New Page

**Complete Step-by-Step Guide**

#### Step 1: Create the Page File

Create `pages/mynewpage.py`:

```python
"""My New Page - brief description of what it does."""

import customtkinter as ctk

from pages import BasePage
from theme import FONT_BODY, COLOR_TEXT_MUTED


class MyNewPage(BasePage):
    """Page for [feature description]."""

    # Class attributes rendered by BasePage's title header card:
    PAGE_TITLE = "ناوی پەڕە"
    PAGE_ICON = "🔷"

    def __init__(self, master, controller=None, **kwargs) -> None:
        super().__init__(master, controller=controller, **kwargs)
        # Widgets exist now - load data / set focus if needed.

    def _build_content(self) -> None:
        """Build the page UI inside self.content_card."""
        label = ctk.CTkLabel(
            self.content_card,
            text="ئەم بەشە بەم نزیکانە تەواودەکرێت",
            font=FONT_BODY,
            text_color=COLOR_TEXT_MUTED,
        )
        label.pack(pady=50)
        # TODO: add the real UI components (see patterns in 5.1-5.5)
```

Notes:
- `self.controller` (MainApp) and the `self.db` shortcut come from BasePage -
  never store or override them yourself
- Kurdish UI strings belong at the top of the module as `TXT_*` constants
  (see 4.1)

### 8.2 Adding a Database Column

⚠️ SQLite has limited `ALTER TABLE` support (add column / rename table only).

**Safe Migration Pattern** (add a column):

```python
# In database.py - call from create_tables() after table creation:
def migrate_add_product_supplier(self) -> None:
    """Add 'supplier_id' column to products (migration v1)."""
    try:
        cursor = self.connection.execute("PRAGMA table_info(products)")
        columns = [row[1] for row in cursor.fetchall()]
        if "supplier_id" not in columns:
            self.execute("ALTER TABLE products ADD COLUMN supplier_id INTEGER")
            print("Migration: added supplier_id to products")
        else:
            print("Migration: supplier_id already exists")
    except Exception as exc:
        print(f"Migration failed: {exc}")
        raise
```

**Complex Changes** (rename a column / change a type - rebuild the table):

```python
def migrate_restructure_products(self) -> None:
    """Example: rename 'price' to 'sale_price'."""
    with self.connection:
        self.connection.execute("""
            CREATE TABLE products_new (
                id       INTEGER PRIMARY KEY,
                name     TEXT,
                barcode  TEXT UNIQUE,
                sale_price REAL,
                quantity INTEGER,
                category TEXT
            )
        """)
        self.connection.execute("""
            INSERT INTO products_new (id, name, barcode, sale_price, quantity, category)
            SELECT id, name, barcode, price, quantity, category FROM products
        """)
        self.connection.execute("DROP TABLE products")
        self.connection.execute("ALTER TABLE products_new RENAME TO products")
```

Always back up `pos_database.db` before running migrations.

### 8.3 Adding a Feature to an Existing Page

Example: "Export to CSV" on the Products page.

```python
# 1. String constant (top of pages/products.py)
TXT_BTN_EXPORT = "دەرهێنان بۆ CSV"

# 2. Button in _build_table_panel() - next to the search entry:
export_button = ctk.CTkButton(
    search_bar, text=TXT_BTN_EXPORT, command=self._export_to_csv,
    font=FONT_SMALL_BOLD, width=110, height=36, corner_radius=CORNER_RADIUS,
    fg_color=COLOR_SUCCESS, hover_color=COLOR_SUCCESS_HOVER,
    text_color=COLOR_TEXT_ON_DARK,
)
export_button.pack(side="right", padx=(8, 0))

# 3. Implementation:
def _export_to_csv(self) -> None:
    """Export all products to a CSV file."""
    import csv
    from datetime import datetime
    from tkinter import filedialog

    filename = filedialog.asksaveasfilename(
        defaultextension=".csv",
        filetypes=[("CSV files", "*.csv"), ("All files", "*.*")],
        initialfile=f"products_{datetime.now():%Y%m%d}.csv",
    )
    if not filename:
        return  # user cancelled

    try:
        products = self.db.get_all_products()
        with open(filename, "w", newline="", encoding="utf-8-sig") as f:
            writer = csv.writer(f)
            writer.writerow(["ID", "ناو", "بارکۆد", "نرخ", "بڕ", "جۆر"])
            for product in products:
                writer.writerow(list(product))
        self._show_form_status(f"دەرهێنرا: {len(products)} بەرهەم", False)
    except Exception as exc:
        self._show_form_status(f"{TXT_ERROR_PREFIX} {TXT_ERR_DATABASE}", True)
        print(f"[Export] failed: {exc}")
```

Note `encoding="utf-8-sig"` - the BOM lets Excel open Kurdish CSV files
correctly.

---

## 9. Testing Guidelines

### 9.1 Pre-Commit Checklist

**Basic checks:**

```bash
# 1. Syntax check (every file must compile)
python -m compileall .

# 2. Run the application
python main.py

# 3. Test login: wrong password -> error; admin/admin123 -> main page
```

**Navigation:**
- [ ] Every sidebar menu item opens its page without errors
- [ ] The active page is highlighted in the sidebar
- [ ] Logout returns to the login screen; logging in works again

**Products page:**
- [ ] Add product -> saved and appears in the table
- [ ] Duplicate barcode -> Kurdish error shown, nothing saved
- [ ] Edit product -> changes saved; unchanged barcode stays valid
- [ ] Delete -> confirmation dialog -> removed; stats update
- [ ] Search by name / barcode / category -> correct filtering
- [ ] Low-stock filter toggles on/off; "نیشاندانی هەموو" clears it
- [ ] Unsaved-changes warning appears when switching products or clearing
- [ ] Pagination appears with 50+ products; prev/next work

**Error handling:**
- [ ] Empty required fields -> Kurdish validation errors
- [ ] Invalid numbers (letters, negatives, ",," price) -> rejected
- [ ] Save button disabled while processing

**UI/UX:**
- [ ] Kurdish text renders correctly (no boxes □□)
- [ ] Prices show thousand separators ("5,000 د")
- [ ] Success/error messages auto-clear after 5 seconds
- [ ] Hover effects and theme colors match theme.py

### 9.2 Database Testing

**Empty database test** (verifies auto-creation and seeding):

```bash
copy pos_database.db pos_database.backup.db   # 1. backup first
del pos_database.db                            # 2. remove
python main.py                                 # 3. recreates DB + admin
```

Verify: file created, all five tables exist, default admin works.

**Populated database test** - create `test_data.py` (barcodes below use a
reserved `TEST` prefix so cleanup is easy):

```python
# test_data.py
from database import Database

db = Database()
for i in range(1, 101):
    db.add_product(
        name=f"بەرهەمی تاقیکردنەوە {i}",
        barcode=f"TEST{i:05d}",
        price=1000 + (i * 100),
        quantity=50 - (i % 60),   # some rows land below 10 (low stock)
        category=["خواردن", "خواردنەوە", "پاککەرەوە"][i % 3],
    )
print(f"Added 100 test products: {db.get_products_stats()}")
db.close()
```

Run `python test_data.py`, then `python main.py` and verify pagination,
search, filters and stats. Clean up afterwards:

```python
# cleanup.py
from database import Database
db = Database()
db.execute("DELETE FROM products WHERE barcode LIKE 'TEST%'")
db.close()
```

### 9.3 Performance Testing

```python
# test_performance.py
import time
from database import Database

db = Database()
start = time.time()
for i in range(10000):
    db.add_product(f"Product {i}", f"PERF{i:08d}", 5000, 100, "خواردن")
print(f"10,000 inserts: {time.time() - start:.2f}s")

start = time.time()
results = db.search_products("Product")
print(f"search over 10,000 rows: {time.time() - start:.3f}s ({len(results)} rows)")
db.close()
```

Targets: inserts < 5 s for 10,000 rows; search < 0.1 s; UI stays responsive
(pagination renders at most 50 rows). If slower, add indexes in
`create_tables()`:

```python
self.connection.execute(
    "CREATE INDEX IF NOT EXISTS idx_products_name ON products(name)")
self.connection.execute(
    "CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode)")
```

Delete the performance rows afterwards
(`DELETE FROM products WHERE barcode LIKE 'PERF%'`).

---

## 10. Troubleshooting

### 10.1 Common Issues

**Issue: Kurdish text shows as boxes (□□□)**

Cause: the selected font has no Kurdish glyphs.

```python
# theme.py - try fonts in this order:
FONT_FAMILY = "Tahoma"        # fallback 1 (Windows, Kurdish-capable)
FONT_FAMILY = "Arial"         # fallback 2
FONT_FAMILY = "DejaVu Sans"   # fallback 3 (Linux)
```

**Issue: "database is locked"**

Cause: an unclosed connection or a long-running transaction.

```python
# The app already closes cleanly in MainApp._on_close():
def _on_close(self) -> None:
    try:
        self.db.close()
    finally:
        self.destroy()
```

For future multi-threaded access, open the connection with
`sqlite3.connect(DB_FILE, timeout=10.0, check_same_thread=False)`.

**Issue: table / stats don't update after a data change**

Cause: the refresh calls were forgotten.

```python
# After ANY successful database write:
self.refresh_table()
self.update_stats()
```

**Issue: CTkToplevel crashes natively on Windows**

Cause: Python 3.14 + CustomTkinter titlebar manipulation (see section 7).
Already fixed in `main.py`:

```python
if platform.system() == "Windows":
    ctk.CTkToplevel._deactivate_windows_window_header_manipulation = True
```

**Issue: search doesn't react to typing**

Cause: the KeyRelease binding is missing or the refresh was forgotten.

```python
# Binding must exist (in _build_table_panel):
self.search_entry.bind("<KeyRelease>", self._on_search_changed)

# And the handler must rebuild the table:
def _on_search_changed(self, _event=None) -> None:
    self.current_page = 1
    ...
    self.refresh_table()
```

**Issue: numbers display without thousand separators**

Cause: the formatting helper was not used.

```python
# ❌ BAD:
label.configure(text=f"{price} د")

# ✅ GOOD:
label.configure(text=format_dinar(price))   # "5,000 د"
```

**Issue: UnicodeEncodeError when printing Kurdish to the console**

Cause: redirected Windows consoles default to cp1252 (discovered during
testing - see section 7).

```python
import sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
sys.stderr.reconfigure(encoding="utf-8", errors="replace")
```

Or avoid printing Kurdish at all - use UI messages instead.

**Issue: Validation errors not visible in Debts transaction dialog**

Cause: status messages were shown on the main page form, which is hidden
behind the modal (`grab_set`) transaction dialog.

Solution (already implemented): the dialog has its own status label. The
`_record_transaction()` method shows errors inside the dialog via
`_show_dialog_status()` (a local label on the dialog), not via
`self.show_status()` which targets the main form. Success confirmations are
mirrored to both labels and auto-clear after 5 seconds.

**Issue: Arabic/Kurdish numbers not accepted in amount field**

Cause: `float()` doesn't recognize Eastern Arabic digits (`٠-٩`) or
Kurdish digits (`۰-۹`).

Solution (already implemented): input is cleaned with digit normalization
before validation:

```python
def _normalize_digits(text: str) -> str:
    """Convert Arabic/Kurdish digits to Latin (0-9)."""
    arabic_to_latin = str.maketrans('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹',
                                    '01234567890123456789')
    return text.translate(arabic_to_latin)

# Used before float() conversion
amount_str = _normalize_digits(amount_entry.get().strip())
```

### 10.2 Debugging Tips

**Inspect the database** (requires the sqlite3 CLI, or any SQLite GUI
browser):

```bash
sqlite3 pos_database.db
.tables                              # list all tables
.schema products                     # table schema
SELECT * FROM products LIMIT 10;     # sample data
.quit
```

**Print the widget tree** (temporary helper inside any page):

```python
def debug_widgets(self, widget, indent=0) -> None:
    """Print the widget hierarchy."""
    print("  " * indent + str(widget))
    for child in widget.winfo_children():
        self.debug_widgets(child, indent + 1)

# Call: self.debug_widgets(self)
```

**Watch the console** - unexpected exceptions in Tkinter callbacks are
reported to stderr, and `database.py` prints `[Database] ...` messages for
soft failures.

### 10.3 Getting Help

Gather this information first:
1. The full error message / stack trace
2. `python --version` output
3. `pip show customtkinter` output
4. Operating system
5. What you were doing when the error occurred
6. Steps to reproduce the issue

Then check: this documentation, `README.md` (user-level information), and
the code comments in the relevant files.

### 10.4 Dashboard Performance

**Issue:** dashboard loads slowly or charts take time to render.

**Solutions:**

1. **Lazy chart creation** (already implemented): charts are built ~100 ms
   after page load for a smoother initial display.
2. **Reduce the auto-refresh frequency:**

   ```python
   # In _schedule_refresh():
   self._refresh_job = self.after(60000, self._schedule_refresh)  # 60s
   ```

3. **Limit chart data** (e.g. only the top 3 products):

   ```python
   top_products = self.db.get_top_selling_products(limit=3)
   ```

4. **Database indexing** (if the aggregations feel slow):

   ```python
   # In database.py create_tables():
   self.connection.execute(
       "CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(date)")
   ```

**Expected performance:** page load < 0.5 s (lazy charts); chart render
< 0.3 s; auto-refresh < 0.2 s.

---

## 11. Future Roadmap

### Completed ✅

| Module | Features |
|--------|---------|
| Sales History | Filters, refunds, CSV export |
| Debts | Customer CRUD, transactions, history |
| Returns | Partial returns, stock restore, history |
| Suppliers | Vendor CRUD, search, pagination |
| Reports | Charts, category table, CSV export |
| Settings | Password change, backup, vacuum |

### Planned 🔲

1. **Multi-user Management**
   - Add/edit/delete users (admin only)
   - Role-based permissions

2. **PDF Export**
   - Reports as PDF
   - Receipt printing

3. **Advanced Reports**
   - Profit margin analysis
   - Inventory valuation report

4. **UI Improvements**
   - Dark theme option
   - Font size settings

5. **Backup & Security**
   - Auto daily backup
   - Cloud backup option

## 12. Maintenance Notes

**Automatic backup (recommended)** - add to `main.py` startup:

```python
import os
import shutil
from datetime import datetime
from database import DB_FILE

def backup_database() -> None:
    """Create a daily backup of the database."""
    os.makedirs("backups", exist_ok=True)
    backup_path = os.path.join(
        "backups", f"pos_database_{datetime.now():%Y%m%d}.db")
    shutil.copy(DB_FILE, backup_path)
    print(f"Backup created: {backup_path}")

# Call at the top of MainApp.__init__:
backup_database()
```

**Manual backup:**

```bash
copy pos_database.db backups\pos_database_YYYYMMDD.db     # Windows
```

**Update checklist:**
- [ ] Back up the database
- [ ] Re-read the comments in every changed file
- [ ] Test new features thoroughly (see section 9)
- [ ] Update this documentation if patterns changed
- [ ] Update README.md if user-facing features changed
- [ ] Test with a fresh database AND a populated database

## 13. License & Credits

- **Project:** POS System for Kurdish retailers (offline, single machine)
- **Language:** Python 3.14+ | **UI:** CustomTkinter 6.0.0 | **DB:** SQLite3
- **Created:** August 2026 | **Documentation completed:** September 2026
- **Kurdish support:** full Sorani UI via UTF-8 encoding

**END OF DOCUMENTATION**

This documentation was written to help developers (and AI agents) understand
and extend the POS system while keeping the code consistent. Keep it updated
when patterns change.

---

*Last Updated: September 2026 - Sales History page polish: Kurdish date placeholders, quick-date filter buttons, refund success constant (TXT_SUCCESS_REFUND)*
