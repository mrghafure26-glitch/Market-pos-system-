# 🛒 Market POS System

سیستەمی کاشێری بۆ بازاڕ — کاری ئۆفلاین لەسەر کۆمپیوتەری ناوخۆیی.
An offline Point of Sale (POS) system for local computers, built with
**Python**, **CustomTkinter** and **SQLite**.

## ✨ Features / تایبەتمەندییەکان

- Modern UI with a dark sidebar (CustomTkinter)
- Kurdish interface (UTF-8) / ڕووکاری کوردی
- Local SQLite database, created automatically on first run
- Modular structure that is easy to extend / پێکهاتەی مۆدیوولار

## 📁 Project Structure

```text
market POS System/
├── main.py               # Entry point
├── database.py           # SQLite data layer
├── auth.py               # Login screen
├── theme.py              # Colors, fonts and layout constants
├── requirements.txt
├── components/
│   ├── __init__.py       # Shared widgets (live clock)
│   ├── sidebar.py        # Sidebar menu
│   └── header.py         # Header bar and clock
└── pages/
    ├── __init__.py       # BasePage skeleton
    ├── dashboard.py      # داشبۆرد
    ├── products.py       # بەرهەمەکان (بەڕێوەبردنی کۆگا)
    ├── sales.py          # فرۆشتن
    ├── sales_history.py  # مێژووی فرۆشتن
    ├── debts.py          # قەرزەکان
    ├── suppliers.py      # دابینکەرەکان
    ├── returns.py        # گەڕاوەکان
    ├── reports.py        # ڕاپۆرتەکان
    └── settings.py       # ڕێکخستن
```

## 🖥️ Installation (English)

1. Install **Python 3.8+** from [python.org](https://www.python.org/downloads/).
2. Open a terminal (CMD or PowerShell) inside the project folder.
3. Install the dependencies:

   ```bash
   pip install -r requirements.txt
   ```

4. Start the system:

   ```bash
   python main.py
   ```

### Default Login / ژمارەی بنەڕەت

- Username / ناوی بەکارهێنەر: `admin`
- Password / وشەی نهێنی: `admin123`

## 📥 ڕێنمایی دامەزراندن (بە کوردی)

١. **پایتۆن دابمەزرێنە**: پایتۆنی ٣.٨ یان نوێتر لە سایتی
   [python.org](https://www.python.org/downloads/) دابمەزرێنە.

٢. **تێرمیناڵ بکەرەوە**: فۆڵدەری پرۆژەکە بکەرەوە و لەوێ تێرمیناڵ
   (CMD یان PowerShell) بکەرەوە.

٣. **پێداویستییەکان دابمەزرێنە**:

   ```bash
   pip install -r requirements.txt
   ```

٤. **سیستەمەکە بکەرەوە**:

   ```bash
   python main.py
   ```

> 💡 سیستەمەکە بە تەواوی ئۆفلاین کار دەکات و پێویستی بە ئینتەرنێت نییە.

## 🗄️ Database / داتابەیس

- The file `pos_database.db` is created automatically next to `database.py` on first run.
- Base tables: `users`, `products`, `sales`, `customers`, `suppliers`.
- Passwords are stored as SHA-256 hashes (never as plain text).

## 📌 Notes / تێبینی

- `pages/products.py` (inventory management) is fully implemented; the remaining pages are placeholders ready to be built on top of `BasePage`.
- To reset the system, simply delete `pos_database.db`; it will be recreated on the next start.
