const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

app.use(express.json());

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || "0.0.0.0";

// Health check
const db = require("./db/connection");
const initDB = require("./db/init");
const { runDailyBackup } = require("./db/backup");

app.get("/health", (req, res) => {
  db.get("SELECT 1", (err) => {
    if (err) {
      return res.status(503).json({
        status: "error",
        database: "disconnected",
        message: err.message,
      });
    }

    res.json({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  });
});

// Optional offline single-server mode: serve pre-built React frontend
const frontendDist =
  process.env.FRONTEND_DIST ||
  (process.env.SERVE_FRONTEND === "true"
    ? path.join(__dirname, "../../desktop-ui/dist")
    : null);
const serveOfflineFrontend = Boolean(frontendDist && fs.existsSync(frontendDist));

if (serveOfflineFrontend) {
  // Distinguish browser page navigations/refreshes (Accept: text/html) from
  // Axios API calls (Accept: application/json) when both share the same origin.
  app.use((req, res, next) => {
    const accept = req.headers.accept || "";
    const isBrowserNavigation =
      req.method === "GET" &&
      req.path !== "/health" &&
      accept.indexOf("text/html") !== -1 &&
      path.extname(req.path) === "";

    if (isBrowserNavigation) {
      const indexPath = path.join(frontendDist, "index.html");
      if (fs.existsSync(indexPath)) {
        return res.sendFile(indexPath);
      }
    }
    return next();
  });

  app.use(express.static(frontendDist));
}

// Initialize database tables before handling requests
initDB();

if (process.env.ENABLE_AUTO_BACKUP === "true") {
  // Run shortly after startup so initDB finishes creating tables on a fresh DB
  setTimeout(() => runDailyBackup(db, db.DB_PATH), 3000);
}

const customerRoutes = require("./routes/customerRoutes");

app.use("/customers", customerRoutes);

const inventoryRoutes = require("./routes/inventoryRoutes");

app.use("/inventory", inventoryRoutes);

const salesRoutes = require("./routes/salesRoutes");

app.use("/sales", salesRoutes);

const cashbookRoutes = require("./routes/cashbookRoutes");

app.use("/cashbook", cashbookRoutes);

const supplierRoutes = require("./routes/supplierRoutes");

app.use("/suppliers", supplierRoutes);

const purchaseRoutes = require("./routes/purchaseRoutes");

app.use("/purchases", purchaseRoutes);

const customerReturnRoutes = require("./routes/customerReturnRoutes");

app.use("/customer-returns", customerReturnRoutes);

const supplierReturnRoutes = require("./routes/supplierReturnRoutes");

app.use("/supplier-returns", supplierReturnRoutes);

const reportRoutes = require("./routes/reportRoutes");

app.use("/reports", reportRoutes);

const selfConsumptionRoutes = require("./routes/selfConsumptionRoutes");

app.use("/self-consumptions", selfConsumptionRoutes);

const creditAccountRoutes = require("./routes/creditAccountRoutes");

app.use("/credit-accounts", creditAccountRoutes);

if (serveOfflineFrontend) {
  // SPA fallback compatible with both Express 4 and Express 5
  app.use((req, res, next) => {
    if (req.method !== "GET") return next();
    const indexPath = path.join(frontendDist, "index.html");
    if (fs.existsSync(indexPath)) {
      return res.sendFile(indexPath);
    }
    return next();
  });

  console.log("Serving frontend from:", frontendDist);
} else {
  app.get("/", (req, res) => {
    res.send("KapdaGhar backend is running 🚀");
  });
}

app.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
});