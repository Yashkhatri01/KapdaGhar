const { run, get, all, exec } = require("../db/database");

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Find or create a credit account for a customer.
 * Safe to call inside an existing transaction.
 */
async function getOrCreateAccount(customerId) {
  let account = await get(
    `SELECT * FROM credit_accounts WHERE customer_id = ?`,
    [customerId]
  );

  if (!account) {
    const result = await run(
      `
      INSERT INTO credit_accounts (customer_id, total_borrowed, total_paid, balance)
      VALUES (?, 0, 0, 0)
      `,
      [customerId]
    );

    account = await get(
      `SELECT * FROM credit_accounts WHERE id = ?`,
      [result.lastID]
    );
  }

  return account;
}

async function getSummary() {
  const row = await get(
    `
    SELECT
      COALESCE(SUM(balance), 0) AS total_outstanding,
      COALESCE(SUM(total_borrowed), 0) AS total_borrowed,
      COALESCE(SUM(total_paid), 0) AS total_paid,
      COALESCE(SUM(CASE WHEN balance > 0 THEN 1 ELSE 0 END), 0) AS active_accounts,
      COUNT(*) AS total_accounts
    FROM credit_accounts
    `
  );

  return {
    total_outstanding: roundMoney((row && row.total_outstanding) || 0),
    total_borrowed: roundMoney((row && row.total_borrowed) || 0),
    total_paid: roundMoney((row && row.total_paid) || 0),
    active_accounts: (row && row.active_accounts) || 0,
    total_accounts: (row && row.total_accounts) || 0,
  };
}

async function getAllAccounts(filters = {}) {
  const { search = "", status = "ALL" } = filters;
  const params = [];

  let query = `
    SELECT
      ca.*,
      c.name AS customer_name,
      c.phone AS customer_phone,
      (
        SELECT COUNT(*)
        FROM credit_transactions ct
        WHERE ct.account_id = ca.id
      ) AS transaction_count,
      (
        SELECT MAX(ct.created_at)
        FROM credit_transactions ct
        WHERE ct.account_id = ca.id
      ) AS last_transaction_at
    FROM credit_accounts ca
    INNER JOIN customers c
      ON c.id = ca.customer_id
    WHERE 1 = 1
  `;

  if (search && search.trim()) {
    const keyword = `%${search.trim()}%`;
    query += ` AND (c.name LIKE ? OR c.phone LIKE ?)`;
    params.push(keyword, keyword);
  }

  if (status === "DUE") {
    query += ` AND ca.balance > 0`;
  } else if (status === "CLEARED") {
    query += ` AND ca.balance = 0`;
  }

  query += `
    ORDER BY
      CASE WHEN ca.balance > 0 THEN 0 ELSE 1 END,
      ca.balance DESC,
      ca.updated_at DESC
  `;

  return await all(query, params);
}

async function getAccountDetails(customerId) {
  const customer = await get(
    `SELECT * FROM customers WHERE id = ?`,
    [customerId]
  );

  if (!customer) {
    const err = new Error("Customer not found.");
    err.statusCode = 404;
    throw err;
  }

  const account = await get(
    `SELECT * FROM credit_accounts WHERE customer_id = ?`,
    [customerId]
  );

  if (!account) {
    return {
      customer,
      account: null,
      transactions: [],
    };
  }

  const transactions = await all(
    `
    SELECT
      ct.*,
      s.grand_total AS sale_grand_total,
      s.payment_status AS sale_payment_status
    FROM credit_transactions ct
    LEFT JOIN sales s
      ON s.id = ct.sale_id
    WHERE ct.account_id = ?
    ORDER BY ct.created_at DESC, ct.id DESC
    `,
    [account.id]
  );

  return {
    customer,
    account,
    transactions,
  };
}

async function receivePayment(data) {
  const customerId = Number(data.customer_id);
  const amount = roundMoney(data.amount);
  const paymentMethod = String(data.payment_method || "CASH").toUpperCase();
  const remarks = data.remarks ? String(data.remarks).trim() : null;

  if (!customerId || Number.isNaN(customerId)) {
    const err = new Error("Valid customer select karein.");
    err.statusCode = 400;
    throw err;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    const err = new Error("Payment amount 0 se zyada hona chahiye.");
    err.statusCode = 400;
    throw err;
  }

  if (paymentMethod !== "CASH" && paymentMethod !== "UPI") {
    const err = new Error("Payment method CASH ya UPI hona chahiye.");
    err.statusCode = 400;
    throw err;
  }

  try {
    await exec("BEGIN TRANSACTION");

    const customer = await get(
      `SELECT id, name FROM customers WHERE id = ?`,
      [customerId]
    );

    if (!customer) {
      const err = new Error("Customer not found.");
      err.statusCode = 404;
      throw err;
    }

    const account = await get(
      `SELECT * FROM credit_accounts WHERE customer_id = ?`,
      [customerId]
    );

    if (!account) {
      const err = new Error("Is customer ka koi Udhari khata nahi hai.");
      err.statusCode = 404;
      throw err;
    }

    if (account.balance <= 0) {
      const err = new Error("Is customer ka koi bakaya nahi hai.");
      err.statusCode = 400;
      throw err;
    }

    if (amount > roundMoney(account.balance)) {
      const err = new Error(
        `Amount bakaya (₹${account.balance}) se zyada nahi ho sakta.`
      );
      err.statusCode = 400;
      throw err;
    }

    const txResult = await run(
      `
      INSERT INTO credit_transactions
      (account_id, customer_id, sale_id, type, amount, payment_method, remarks)
      VALUES (?, ?, NULL, 'PAYMENT', ?, ?, ?)
      `,
      [account.id, customerId, amount, paymentMethod, remarks]
    );

    const newPaid = roundMoney(account.total_paid + amount);
    const newBalance = Math.max(0, roundMoney(account.total_borrowed - newPaid));

    await run(
      `
      UPDATE credit_accounts
      SET
        total_paid = ?,
        balance = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
      `,
      [newPaid, newBalance, account.id]
    );

    // Record received money in Cashbook
    const description = remarks
      ? `Udhari Jama - ${customer.name} (${paymentMethod}) • ${remarks}`
      : `Udhari Jama - ${customer.name} (${paymentMethod})`;

    await run(
      `
      INSERT INTO cashbook
      (transaction_type, amount, description, reference_type, reference_id)
      VALUES ('INCOME', ?, ?, 'credit_payments', ?)
      `,
      [amount, description, txResult.lastID]
    );

    await exec("COMMIT");

    const updatedAccount = await get(
      `SELECT * FROM credit_accounts WHERE id = ?`,
      [account.id]
    );

    return {
      transaction_id: txResult.lastID,
      account: updatedAccount,
    };
  } catch (err) {
    try {
      await exec("ROLLBACK");
    } catch (_) {}
    throw err;
  }
}

async function addOpeningBalance(data) {
  const customerId = Number(data.customer_id);
  const amount = roundMoney(data.amount);
  const remarks = data.remarks ? String(data.remarks).trim() : null;

  if (!customerId || Number.isNaN(customerId)) {
    const err = new Error(
      "Walk-in customer ka Udhari khata nahi ban sakta. Customer select karein."
    );
    err.statusCode = 400;
    throw err;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    const err = new Error("Bakaya amount 0 se zyada hona chahiye.");
    err.statusCode = 400;
    throw err;
  }

  try {
    await exec("BEGIN TRANSACTION");

    const customer = await get(
      `SELECT id, name FROM customers WHERE id = ?`,
      [customerId]
    );

    if (!customer) {
      const err = new Error("Customer not found.");
      err.statusCode = 404;
      throw err;
    }

    const account = await getOrCreateAccount(customerId);

    const txResult = await run(
      `
      INSERT INTO credit_transactions
      (account_id, customer_id, sale_id, type, amount, payment_method, remarks)
      VALUES (?, ?, NULL, 'BORROWED', ?, NULL, ?)
      `,
      [account.id, customerId, amount, remarks || "Purana Bakaya"]
    );

    const newBorrowed = roundMoney(account.total_borrowed + amount);
    const newBalance = Math.max(0, roundMoney(newBorrowed - account.total_paid));

    await run(
      `
      UPDATE credit_accounts
      SET
        total_borrowed = ?,
        balance = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
      `,
      [newBorrowed, newBalance, account.id]
    );

    await exec("COMMIT");

    const updatedAccount = await get(
      `SELECT * FROM credit_accounts WHERE id = ?`,
      [account.id]
    );

    return {
      transaction_id: txResult.lastID,
      account: updatedAccount,
    };
  } catch (err) {
    try {
      await exec("ROLLBACK");
    } catch (_) {}
    throw err;
  }
}

module.exports = {
  getOrCreateAccount,
  getSummary,
  getAllAccounts,
  getAccountDetails,
  receivePayment,
  addOpeningBalance,
};
