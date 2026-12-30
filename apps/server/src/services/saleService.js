const db = require("../db/connection");
const { run, get, all, exec } = require("../db/database");

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function makeBadRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function normalizeSalePayment(saleData) {
  const grandTotal = roundMoney(saleData.grand_total);
  const paymentMethod = String(saleData.payment_method || "CASH").toUpperCase();

  if (paymentMethod === "CREDIT") {
    if (!saleData.customer_id) {
      throw makeBadRequest(
        "Walk-in customer ko Udhari nahi di ja sakti. Kripya customer select karein."
      );
    }

    const paidAmount = roundMoney(
      saleData.paid_amount != null ? saleData.paid_amount : 0
    );

    if (!Number.isFinite(paidAmount) || paidAmount < 0) {
      throw makeBadRequest("Paid amount 0 ya usse zyada hona chahiye.");
    }

    if (paidAmount >= grandTotal) {
      throw makeBadRequest(
        "Full payment ho chuki hai. Kripya CASH ya UPI select karein."
      );
    }

    const dueAmount = roundMoney(grandTotal - paidAmount);
    const paidMethod =
      String(saleData.paid_method || "CASH").toUpperCase() === "UPI"
        ? "UPI"
        : "CASH";
    const paymentStatus = paidAmount > 0 ? "PARTIAL" : "UNPAID";

    return {
      paymentMethod: "CREDIT",
      paymentStatus,
      paidAmount,
      dueAmount,
      paidMethod,
      grandTotal,
    };
  }

  return {
    paymentMethod,
    paymentStatus: saleData.payment_status || "PAID",
    paidAmount: grandTotal,
    dueAmount: 0,
    paidMethod: paymentMethod,
    grandTotal,
  };
}

function applyCreditBorrowed(
  customerId,
  saleId,
  dueAmount,
  paidAmount,
  paidMethod,
  callback
) {
  db.get(
    `SELECT * FROM credit_accounts WHERE customer_id = ?`,
    [customerId],
    (err, existingAccount) => {
      if (err) return callback(err);

      const proceedWithAccount = (account) => {
        const remarks =
          paidAmount > 0
            ? `Sale #${saleId} (Abhi Jama ₹${paidAmount} via ${paidMethod})`
            : `Sale #${saleId} (Poora Udhar)`;

        db.run(
          `
          INSERT INTO credit_transactions
          (account_id, customer_id, sale_id, type, amount, payment_method, remarks)
          VALUES (?, ?, ?, 'BORROWED', ?, ?, ?)
          `,
          [
            account.id,
            customerId,
            saleId,
            dueAmount,
            paidAmount > 0 ? paidMethod : null,
            remarks,
          ],
          (err) => {
            if (err) return callback(err);

            const newBorrowed = roundMoney(account.total_borrowed + dueAmount);
            const newBalance = Math.max(
              0,
              roundMoney(newBorrowed - account.total_paid)
            );

            db.run(
              `
              UPDATE credit_accounts
              SET
                total_borrowed = ?,
                balance = ?,
                updated_at = CURRENT_TIMESTAMP
              WHERE id = ?
              `,
              [newBorrowed, newBalance, account.id],
              callback
            );
          }
        );
      };

      if (existingAccount) {
        proceedWithAccount(existingAccount);
      } else {
        db.run(
          `
          INSERT INTO credit_accounts (customer_id, total_borrowed, total_paid, balance)
          VALUES (?, 0, 0, 0)
          `,
          [customerId],
          function (err) {
            if (err) return callback(err);

            proceedWithAccount({
              id: this.lastID,
              customer_id: customerId,
              total_borrowed: 0,
              total_paid: 0,
              balance: 0,
            });
          }
        );
      }
    }
  );
}

function reverseCreditForSale(saleId, callback) {
  db.get(
    `
    SELECT * FROM credit_transactions
    WHERE sale_id = ? AND type = 'BORROWED'
    `,
    [saleId],
    (err, tx) => {
      if (err) return callback(err);
      if (!tx) return callback(null);

      db.get(
        `SELECT * FROM credit_accounts WHERE id = ?`,
        [tx.account_id],
        (err, account) => {
          if (err) return callback(err);
          if (!account) return callback(null);

          const newBorrowed = roundMoney(account.total_borrowed - tx.amount);
          if (newBorrowed < roundMoney(account.total_paid)) {
            return callback(
              makeBadRequest(
                "Is sale ke udhari par payment jama ho chuki hai. Pehle Udhari khata check karein."
              )
            );
          }

          const newBalance = Math.max(
            0,
            roundMoney(newBorrowed - account.total_paid)
          );

          db.run(
            `DELETE FROM credit_transactions WHERE id = ?`,
            [tx.id],
            (err) => {
              if (err) return callback(err);

              db.run(
                `
                UPDATE credit_accounts
                SET
                  total_borrowed = ?,
                  balance = ?,
                  updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                `,
                [newBorrowed, newBalance, account.id],
                callback
              );
            }
          );
        }
      );
    }
  );
}

// Create a complete sale
function createSale(saleData) {
  let paymentInfo;
  try {
    paymentInfo = normalizeSalePayment(saleData);
  } catch (err) {
    return Promise.reject(err);
  }

  const {
    customer_id,
    subtotal,
    discount,
    tax,
    items,
  } = saleData;

  const {
    paymentMethod,
    paymentStatus,
    grandTotal,
  } = paymentInfo;

  return new Promise((resolve, reject) => {
    const startTransaction = () => {
      db.serialize(() => {
        db.run("BEGIN TRANSACTION");

        // 1. Create Sale
        db.run(
          `
          INSERT INTO sales (
            customer_id,
            subtotal,
            discount,
            tax,
            grand_total,
            payment_method,
            payment_status
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)
          `,
          [
            customer_id || null,
            subtotal,
            discount,
            tax,
            grandTotal,
            paymentMethod,
            paymentStatus,
          ],
          function (err) {
            if (err) {
              db.run("ROLLBACK");
              return reject(err);
            }

            const saleId = this.lastID;

            processItems(
              saleId,
              items,
              grandTotal,
              paymentMethod,
              resolve,
              reject,
              false,
              customer_id || null,
              paymentInfo
            );
          }
        );
      });
    };

    if (paymentMethod === "CREDIT") {
      db.get(
        `SELECT id FROM customers WHERE id = ?`,
        [customer_id],
        (err, customer) => {
          if (err) return reject(err);
          if (!customer) {
            return reject(
              makeBadRequest("Selected customer record me nahi mila.")
            );
          }
          startTransaction();
        }
      );
    } else {
      startTransaction();
    }
  });
}

// Process every sold item
function processItems(
  saleId,
  items,
  grandTotal,
  paymentMethod,
  resolve,
  reject,
  isUpdate = false,
  customerId = null,
  paymentInfo = null
) {
  let completed = 0;

  if (items.length === 0) {
    db.run("ROLLBACK");
    return reject(new Error("Sale must contain at least one item."));
  }

  items.forEach((item) => {

    // Check stock first
    db.get(
      `SELECT stock FROM inventory WHERE id = ?`,
      [item.inventory_id],
      (err, row) => {

        if (err) {
          db.run("ROLLBACK");
          return reject(err);
        }

        if (!row) {
          db.run("ROLLBACK");
          return reject(
            new Error(`Inventory item ${item.inventory_id} not found.`)
          );
        }

        if (row.stock < item.quantity) {
          db.run("ROLLBACK");
          return reject(
            new Error(
              `Insufficient stock for inventory item ${item.inventory_id}.`
            )
          );
        }

        // Insert sale item
        db.run(
          `
          INSERT INTO sale_items
          (
            sale_id,
            inventory_id,
            quantity,
            selling_price,
            discount,
            total
          )
          VALUES (?, ?, ?, ?, ?, ?)
          `,
          [
            saleId,
            item.inventory_id,
            item.quantity,
            item.selling_price,
            item.discount || 0,
            item.total,
          ],
          (err) => {

            if (err) {
              db.run("ROLLBACK");
              return reject(err);
            }

            // Reduce stock
            db.run(
              `
              UPDATE inventory
              SET stock = stock - ?
              WHERE id = ?
              AND stock >= ?
              `,
              [
                item.quantity,
                item.inventory_id,
                item.quantity,
              ],
              function (err) {

                if (err) {
                  db.run("ROLLBACK");
                  return reject(err);
                }

                if (this.changes === 0) {
                  db.run("ROLLBACK");
                  return reject(
                    new Error(
                      `Insufficient stock for inventory item ${item.inventory_id}.`
                    )
                  );
                }

                // Record inventory movement
                db.run(
                  `
                  INSERT INTO inventory_transactions
                  (
                    inventory_id,
                    movement_type,
                    quantity,
                    reference_type,
                    reference_id,
                    remarks
                  )
                  VALUES (?, ?, ?, ?, ?, ?)
                  `,
                  [
                    item.inventory_id,
                    "SALE",
                    item.quantity,
                    "sales",
                    saleId,
                    "Sale completed",
                  ],
                  (err) => {

                    if (err) {
                      db.run("ROLLBACK");
                      return reject(err);
                    }

                    completed++;

                    if (completed === items.length) {

                    if (isUpdate) {
                    
                      finishSaleUpdate(
                        saleId,
                        grandTotal,
                        paymentMethod,
                        items.length,
                        resolve,
                        reject,
                        customerId,
                        paymentInfo
                      );
                    
                    } else {
                    
                      finishSale(
                        saleId,
                        grandTotal,
                        paymentMethod,
                        items.length,
                        resolve,
                        reject,
                        customerId,
                        paymentInfo
                      );
                    
                    }
                  
                  }

                                    }
                                  );
                                
                                }
                              );
                            
                            }
                          );
                        
                        }
                      );
                    
                    });
                  }

                  // Create cashbook entry and commit
                  function finishSale(
                    saleId,
                    grandTotal,
                    paymentMethod,
                    totalItems,
                    resolve,
                    reject,
                    customerId = null,
                    paymentInfo = null
                  ) {
  const effectiveInfo = paymentInfo || {
    paymentMethod,
    paymentStatus: "PAID",
    paidAmount: grandTotal,
    dueAmount: 0,
    paidMethod: paymentMethod,
  };

  const commitSale = () => {
    db.run("COMMIT", (err) => {
      if (err) {
        db.run("ROLLBACK");
        return reject(err);
      }

      resolve({
        sale_id: saleId,
        grand_total: grandTotal,
        payment_method: paymentMethod,
        payment_status: effectiveInfo.paymentStatus,
        paid_amount: effectiveInfo.paidAmount,
        due_amount: effectiveInfo.dueAmount,
        total_items: totalItems,
        message: "Sale created successfully.",
      });
    });
  };

  const afterCashbook = () => {
    if (paymentMethod === "CREDIT") {
      applyCreditBorrowed(
        customerId,
        saleId,
        effectiveInfo.dueAmount,
        effectiveInfo.paidAmount,
        effectiveInfo.paidMethod,
        (err) => {
          if (err) {
            db.run("ROLLBACK");
            return reject(err);
          }
          commitSale();
        }
      );
    } else {
      commitSale();
    }
  };

  if (effectiveInfo.paidAmount <= 0) {
    afterCashbook();
    return;
  }

  const description =
    paymentMethod === "CREDIT"
      ? `Sale #${saleId} (Udhari - Abhi Jama via ${effectiveInfo.paidMethod}, Bakaya ₹${effectiveInfo.dueAmount})`
      : `Sale #${saleId} (${paymentMethod})`;

  // Create cashbook entry for actual money received
  db.run(
    `
    INSERT INTO cashbook
    (
      transaction_type,
      amount,
      description,
      reference_type,
      reference_id
    )
    VALUES (?, ?, ?, ?, ?)
    `,
    [
      "INCOME",
      effectiveInfo.paidAmount,
      description,
      "sales",
      saleId,
    ],
    (err) => {
      if (err) {
        db.run("ROLLBACK");
        return reject(err);
      }

      afterCashbook();
    }
  );
}

function finishSaleUpdate(
  saleId,
  grandTotal,
  paymentMethod,
  totalItems,
  resolve,
  reject,
  customerId = null,
  paymentInfo = null
) {
  const effectiveInfo = paymentInfo || {
    paymentMethod,
    paymentStatus: "PAID",
    paidAmount: grandTotal,
    dueAmount: 0,
    paidMethod: paymentMethod,
  };

  const afterCashbook = () => {
    if (paymentMethod === "CREDIT") {
      applyCreditBorrowed(
        customerId,
        saleId,
        effectiveInfo.dueAmount,
        effectiveInfo.paidAmount,
        effectiveInfo.paidMethod,
        (err) => {
          if (err) {
            db.run("ROLLBACK");
            return reject(err);
          }
          commitUpdatedSale(
            saleId,
            grandTotal,
            paymentMethod,
            totalItems,
            resolve,
            reject,
            effectiveInfo
          );
        }
      );
    } else {
      commitUpdatedSale(
        saleId,
        grandTotal,
        paymentMethod,
        totalItems,
        resolve,
        reject,
        effectiveInfo
      );
    }
  };

  if (effectiveInfo.paidAmount <= 0) {
    db.run(
      `
      DELETE FROM cashbook
      WHERE reference_type = 'sales'
      AND reference_id = ?
      `,
      [saleId],
      (err) => {
        if (err) {
          db.run("ROLLBACK");
          return reject(err);
        }
        afterCashbook();
      }
    );
    return;
  }

  const description =
    paymentMethod === "CREDIT"
      ? `Sale #${saleId} (Udhari - Abhi Jama via ${effectiveInfo.paidMethod}, Bakaya ₹${effectiveInfo.dueAmount})`
      : `Sale #${saleId} (${paymentMethod})`;

  db.run(
    `
    UPDATE cashbook
    SET
      transaction_type = 'INCOME',
      amount = ?,
      description = ?
    WHERE
      reference_type = 'sales'
      AND reference_id = ?
    `,
    [
      effectiveInfo.paidAmount,
      description,
      saleId,
    ],
    function (err) {

      if (err) {
        db.run("ROLLBACK");
        return reject(err);
      }

      if (this.changes === 0) {

        db.run(
          `
          INSERT INTO cashbook
          (
            transaction_type,
            amount,
            description,
            reference_type,
            reference_id
          )
          VALUES (?, ?, ?, ?, ?)
          `,
          [
            "INCOME",
            effectiveInfo.paidAmount,
            description,
            "sales",
            saleId,
          ],
          (err) => {

            if (err) {
              db.run("ROLLBACK");
              return reject(err);
            }

            afterCashbook();

          }
        );

        return;
      }

      afterCashbook();

    }
  );

}

function commitUpdatedSale(
  saleId,
  grandTotal,
  paymentMethod,
  totalItems,
  resolve,
  reject,
  effectiveInfo = null
) {

  db.run("COMMIT", (err) => {

    if (err) {
      db.run("ROLLBACK");
      return reject(err);
    }

    resolve({
      sale_id: saleId,
      grand_total: grandTotal,
      payment_method: paymentMethod,
      payment_status:
        effectiveInfo && effectiveInfo.paymentStatus
          ? effectiveInfo.paymentStatus
          : "PAID",
      paid_amount:
        effectiveInfo && effectiveInfo.paidAmount != null
          ? effectiveInfo.paidAmount
          : grandTotal,
      due_amount:
        effectiveInfo && effectiveInfo.dueAmount != null
          ? effectiveInfo.dueAmount
          : 0,
      total_items: totalItems,
      message: "Sale updated successfully.",
    });

  });

}

// List all sales
function getAllSales() {
  return new Promise((resolve, reject) => {
    db.all(
  `
  SELECT
    s.*,
    c.name AS customer_name,
    COALESCE(ct.amount, 0) AS due_amount,
    (s.grand_total - COALESCE(ct.amount, 0)) AS paid_amount,
    ct.payment_method AS paid_method

  FROM sales s

  LEFT JOIN customers c
    ON s.customer_id = c.id

  LEFT JOIN credit_transactions ct
    ON ct.sale_id = s.id
    AND ct.type = 'BORROWED'

  ORDER BY s.created_at DESC
  `,
  [],
  (err, rows) => {
    if (err) return reject(err);
    resolve(rows);
  }
);
  });
}

function getSaleItems(saleId) {
  

  return new Promise((resolve, reject) => {
    db.all(
      `
      SELECT
        si.id AS sale_item_id,
        si.sale_id,
        si.inventory_id,
        si.quantity,
        si.selling_price,
        si.discount,
        si.total,

        i.item_name,
        i.brand,
        i.size,
        i.color,
        i.purchase_price,

        COALESCE(r.returned_qty, 0) AS already_returned,

        (
          si.quantity -
          COALESCE(r.returned_qty, 0)
        ) AS remaining_quantity

      FROM sale_items si

      LEFT JOIN inventory i
        ON si.inventory_id = i.id

      LEFT JOIN (
        SELECT
          sale_item_id,
          SUM(quantity) AS returned_qty
        FROM customer_return_items
        GROUP BY sale_item_id
      ) r
        ON si.id = r.sale_item_id

      WHERE si.sale_id = ?

      ORDER BY si.id
      `,
      [saleId],
      (err, rows) => {
        if (err) return reject(err);

      

        resolve(rows);
      }
    );
  });
}

function getSaleById(saleId) {
  return new Promise((resolve, reject) => {

    db.get(
  `
  SELECT
    s.*,
    c.name AS customer_name,
    COALESCE(ct.amount, 0) AS due_amount,
    (s.grand_total - COALESCE(ct.amount, 0)) AS paid_amount,
    ct.payment_method AS paid_method

  FROM sales s

  LEFT JOIN customers c
    ON s.customer_id = c.id

  LEFT JOIN credit_transactions ct
    ON ct.sale_id = s.id
    AND ct.type = 'BORROWED'

  WHERE s.id = ?
  `,
  [saleId],
  async (err, sale) => {

    if (err) {
      return reject(err);
    }

    if (!sale) {
      return reject(
        new Error("Sale not found.")
      );
    }

    // remaining code same...

        try {

          const items =
            await getSaleItems(saleId);

          resolve({
            sale,
            items,
          });

        } catch (err) {
          reject(err);
        }

      }
    );

  });

  

}

function updateSale(saleId, saleData) {
  let paymentInfo;
  try {
    paymentInfo = normalizeSalePayment(saleData);
  } catch (err) {
    return Promise.reject(err);
  }

  const enrichedSaleData = {
    ...saleData,
    paymentInfo,
  };

  return new Promise((resolve, reject) => {
    const startTransaction = () => {
      db.serialize(() => {
        db.run("BEGIN TRANSACTION");

        reverseCreditForSale(saleId, (err) => {
          if (err) {
            db.run("ROLLBACK");
            return reject(err);
          }

          restoreSaleStock(
            saleId,
            enrichedSaleData,
            resolve,
            reject
          );
        });
      });
    };

    if (paymentInfo.paymentMethod === "CREDIT") {
      db.get(
        `SELECT id FROM customers WHERE id = ?`,
        [saleData.customer_id],
        (err, customer) => {
          if (err) return reject(err);
          if (!customer) {
            return reject(
              makeBadRequest("Selected customer record me nahi mila.")
            );
          }
          startTransaction();
        }
      );
    } else {
      startTransaction();
    }
  });
}

function restoreSaleStock(
  saleId,
  saleData,
  resolve,
  reject
) {

  db.all(
    `
    SELECT
      inventory_id,
      quantity
    FROM sale_items
    WHERE sale_id = ?
    `,
    [saleId],
    (err, items) => {

      if (err) {
        db.run("ROLLBACK");
        return reject(err);
      }

      if (!items.length) {
        db.run("ROLLBACK");
        return reject(
          new Error("Sale not found.")
        );
      }

      let restored = 0;

      items.forEach((item) => {

        db.run(
          `
          UPDATE inventory
          SET stock = stock + ?
          WHERE id = ?
          `,
          [
            item.quantity,
            item.inventory_id,
          ],
          (err) => {

            if (err) {
              db.run("ROLLBACK");
              return reject(err);
            }

            restored++;

            if (restored === items.length) {

              removeOldSaleItems(
                saleId,
                saleData,
                resolve,
                reject
              );

            }

          }
        );

      });

    }
  );

}

function removeOldSaleItems(
  saleId,
  saleData,
  resolve,
  reject
) {

  db.run(
    `
    DELETE FROM sale_items
    WHERE sale_id = ?
    `,
    [saleId],
    (err) => {

      if (err) {
        db.run("ROLLBACK");
        return reject(err);
      }

      updateSaleHeader(
        saleId,
        saleData,
        resolve,
        reject
      );

    }
  );

}

function updateSaleHeader(
  saleId,
  saleData,
  resolve,
  reject
) {

  const {
    customer_id,
    subtotal,
    discount,
    tax,
    items,
    paymentInfo,
  } = saleData;

  const {
    paymentMethod,
    paymentStatus,
    grandTotal,
  } = paymentInfo;

  db.run(
    `
    UPDATE sales
    SET
      customer_id = ?,
      subtotal = ?,
      discount = ?,
      tax = ?,
      grand_total = ?,
      payment_method = ?,
      payment_status = ?
    WHERE id = ?
    `,
    [
      customer_id || null,
      subtotal,
      discount,
      tax,
      grandTotal,
      paymentMethod,
      paymentStatus,
      saleId,
    ],
    function (err) {

      if (err) {
        db.run("ROLLBACK");
        return reject(err);
      }

      if (this.changes === 0) {
        db.run("ROLLBACK");
        return reject(
          new Error("Sale not found.")
        );
      }

      processItems(
        saleId,
        items,
        grandTotal,
        paymentMethod,
        resolve,
        reject,
        true,
        customer_id || null,
        paymentInfo
      );

    }
  );

}




function deleteSale(saleId) {
  return new Promise((resolve, reject) => {

    db.serialize(() => {

      db.run("BEGIN TRANSACTION");

      db.all(
        `
        SELECT inventory_id, quantity
        FROM sale_items
        WHERE sale_id = ?
        `,
        [saleId],
        (err, items) => {

          if (err) {
            db.run("ROLLBACK");
            return reject(err);
          }

          if (items.length === 0) {
            db.run("ROLLBACK");
            return reject(new Error("Sale not found."));
          }

          let restored = 0;

          items.forEach((item) => {

            db.run(
              `
              UPDATE inventory
              SET stock = stock + ?
              WHERE id = ?
              `,
              [
                item.quantity,
                item.inventory_id,
              ],
              (err) => {

                if (err) {
                  db.run("ROLLBACK");
                  return reject(err);
                }

                // Inventory movement
                db.run(
                  `
                  INSERT INTO inventory_transactions
                  (
                    inventory_id,
                    movement_type,
                    quantity,
                    reference_type,
                    reference_id,
                    remarks
                  )
                  VALUES (?, ?, ?, ?, ?, ?)
                  `,
                  [
                    item.inventory_id,
                    "SALE_DELETE",
                    item.quantity,
                    "sales",
                    saleId,
                    "Sale deleted - stock restored",
                  ],
                  (err) => {

                    if (err) {
                      db.run("ROLLBACK");
                      return reject(err);
                    }

                    restored++;

                    if (restored === items.length) {

                      deleteSaleRecords(
                        saleId,
                        resolve,
                        reject
                      );

                    }

                  }
                );

              }
            );

          });

        }
      );

    });

  });
}

function deleteSaleRecords(
  saleId,
  resolve,
  reject
) {

  reverseCreditForSale(saleId, (err) => {
    if (err) {
      db.run("ROLLBACK");
      return reject(err);
    }

    db.run(
      `
      DELETE FROM sale_items
      WHERE sale_id = ?
      `,
      [saleId],
      (err) => {

        if (err) {
          db.run("ROLLBACK");
          return reject(err);
        }

        db.run(
          `
          DELETE FROM cashbook
          WHERE reference_type='sales'
          AND reference_id=?
          `,
          [saleId],
          (err) => {

            if (err) {
              db.run("ROLLBACK");
              return reject(err);
            }

            db.run(
              `
              DELETE FROM sales
              WHERE id=?
              `,
              [saleId],
              (err) => {

                if (err) {
                  db.run("ROLLBACK");
                  return reject(err);
                }

                db.run("COMMIT", (err) => {

                  if (err) {
                    db.run("ROLLBACK");
                    return reject(err);
                  }

                  resolve({
                    message:
                      "Sale deleted successfully."
                  });

                });

              }
            );

          }
        );

      }
    );
  });

}

module.exports = {
  createSale,
  getAllSales,
  getSaleItems,
  getSaleById,
  updateSale,
  deleteSale,
};