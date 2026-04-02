const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");
const Database = require("better-sqlite3");
const { printInvoice } = require("./printer");

let mainWindow;

// --------------------
// DATABASE
// --------------------
const dbPath = path.join(app.getPath("userData"), "erp.db");
const db = new Database(dbPath);

db.prepare(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    price REAL,
    stock INTEGER,
    updatedAt INTEGER
  )
`).run();

// --------------------
// WINDOW
// --------------------
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  const indexPath = path.join(__dirname, "..", "dist", "index.html");

  if (!fs.existsSync(indexPath)) {
    console.error("❌ index.html not found");
    return;
  }

  mainWindow.loadFile(indexPath);
  mainWindow.once("ready-to-show", () => mainWindow.show());
}

// --------------------
// PRODUCT IPC
// --------------------
ipcMain.handle("products:add", (_, product) => {
  db.prepare(
    "INSERT INTO products (name, price, stock, updatedAt) VALUES (?, ?, ?, ?)"
  ).run(product.name, product.price, product.stock, Date.now());
});

ipcMain.handle("products:getAll", () => {
  return db.prepare("SELECT * FROM products").all();
});

// --------------------
// PRINT IPC
// --------------------
ipcMain.handle("print:invoice", (_, invoice) => {
  printInvoice(invoice);
  return { success: true };
});

// --------------------
// APP LIFE CYCLE
// --------------------
app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
