const sqlite3 = require("sqlite3").verbose();
const fs = require("fs");
const path = require("path");

// Priority:
// 1. Explicit DATABASE_PATH (used by offline Windows setup and custom deployments)
// 2. Production Render path
// 3. Local dev path
const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : process.env.NODE_ENV === "production"
  ? path.join(__dirname, "../../database/kapdaghar.db")
  : path.join(__dirname, "../../../../database/kapdaghar.db");

// Ensure the database directory exists so a fresh DB file can be created on first run
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

console.log("Using DB at:", DB_PATH);

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error("DB Connection Error:", err.message);
  } else {
    console.log("SQLite connected successfully");

    db.run("PRAGMA foreign_keys = ON", (err) => {
      if (err) {
        console.error("Foreign keys enable failed:", err.message);
      } else {
        console.log("Foreign keys enabled");
      }
    });

    // Safer against sudden power cuts and faster on HDDs
    db.run("PRAGMA journal_mode = WAL", (err) => {
      if (err) {
        console.warn("WAL mode enable warning:", err.message);
      }
    });
    db.run("PRAGMA synchronous = NORMAL");
    db.run("PRAGMA busy_timeout = 5000");
  }
});

db.DB_PATH = DB_PATH;

module.exports = db;
