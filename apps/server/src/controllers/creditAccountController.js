const service = require("../services/creditAccountService");

async function listAccounts(req, res) {
  try {
    const data = await service.getAllAccounts({
      search: req.query.search,
      status: req.query.status,
    });

    res.json({
      success: true,
      data,
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message,
    });
  }
}

async function getSummary(req, res) {
  try {
    const data = await service.getSummary();

    res.json({
      success: true,
      data,
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message,
    });
  }
}

async function getAccountDetails(req, res) {
  try {
    const data = await service.getAccountDetails(req.params.customerId);

    res.json({
      success: true,
      data,
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message,
    });
  }
}

async function receivePayment(req, res) {
  try {
    const data = await service.receivePayment(req.body);

    res.status(201).json({
      success: true,
      data,
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message,
    });
  }
}

async function addOpeningBalance(req, res) {
  try {
    const data = await service.addOpeningBalance(req.body);

    res.status(201).json({
      success: true,
      data,
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message,
    });
  }
}

module.exports = {
  listAccounts,
  getSummary,
  getAccountDetails,
  receivePayment,
  addOpeningBalance,
};
