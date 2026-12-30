const fs = require("fs");
const path = require("path");

const MAX_BACKUPS = 30;

function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function runDailyBackup(db, dbPath) {
  if (!dbPath || !fs.existsSync(dbPath)) {
    return;
  }

  const backupDir = path.join(path.dirname(dbPath), "backups");

  try {
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const todayFile = path.join(
      backupDir,
      `kapdaghar-${formatDate(new Date())}.db`
    );

    if (fs.existsSync(todayFile)) {
      return;
    }

    // Flush WAL pages into the main DB file before copying
    db.run("PRAGMA wal_checkpoint(PASSIVE)", (err) => {
      if (err) {
        console.warn("WAL checkpoint warning before backup:", err.message);
      }

      try {
        fs.copyFileSync(dbPath, todayFile);
        console.log("Daily DB backup created:", todayFile);
        pruneOldBackups(backupDir);
      } catch (copyErr) {
        console.error("Daily DB backup failed:", copyErr.message);
      }
    });
  } catch (err) {
    console.error("Backup directory setup failed:", err.message);
  }
}

function pruneOldBackups(backupDir) {
  try {
    const files = fs
      .readdirSync(backupDir)
      .filter((f) => f.startsWith("kapdaghar-") && f.endsWith(".db"))
      .sort();

    while (files.length > MAX_BACKUPS) {
      const oldest = files.shift();
      fs.unlinkSync(path.join(backupDir, oldest));
    }
  } catch (err) {
    console.warn("Backup cleanup warning:", err.message);
  }
}

module.exports = { runDailyBackup };
