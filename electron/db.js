const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "erp.db");
const db = new Database(dbPath);

// Create tables
db.prepare(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    price REAL,
    stock INTEGER,
    updatedAt INTEGER
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    total REAL,
    createdAt INTEGER
  )
`).run();

module.exports = db;
