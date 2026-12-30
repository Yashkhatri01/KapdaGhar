const express = require("express");
const router = express.Router();
const controller = require("../controllers/creditAccountController");

// Summary
router.get("/summary", controller.getSummary);

// Receive repayment
router.post("/payments", controller.receivePayment);

// Add opening / manual balance
router.post("/opening-balance", controller.addOpeningBalance);

// List accounts
router.get("/", controller.listAccounts);

// Single customer account + ledger history
router.get("/:customerId", controller.getAccountDetails);

module.exports = router;
