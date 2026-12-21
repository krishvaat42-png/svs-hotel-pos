-- SVS Hotel POS - Cloudflare D1 Database Schema
-- Powered by NEXORA TECHNOLOGIES

CREATE TABLE IF NOT EXISTS menu_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cat TEXT NOT NULL,
  en TEXT NOT NULL,
  ta TEXT NOT NULL,
  price REAL NOT NULL,
  is_weight INTEGER DEFAULT 0,
  is_top INTEGER DEFAULT 0,
  stock REAL DEFAULT 50,
  img TEXT DEFAULT '',
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS days (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_date TEXT NOT NULL UNIQUE,
  is_open INTEGER DEFAULT 1,
  open_cash REAL DEFAULT 0,
  cash_sales REAL DEFAULT 0,
  upi_sales REAL DEFAULT 0,
  actual_cash REAL,
  diff_cash REAL,
  opened_at TEXT DEFAULT (datetime('now')),
  closed_at TEXT
);

CREATE TABLE IF NOT EXISTS bills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_date TEXT NOT NULL,
  token_no INTEGER NOT NULL,
  bill_time TEXT NOT NULL,
  pay_mode TEXT NOT NULL,
  items_json TEXT NOT NULL,
  total REAL NOT NULL,
  created_by TEXT DEFAULT 'cashier',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_date TEXT NOT NULL,
  note TEXT NOT NULL,
  amount REAL NOT NULL,
  exp_time TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
