import express from "express";
import {
  getPettyCashbook,
  getBankbook,
  getPatientBalances,
  getIncomeDetails,
  getPaymentDetails,
  getContraDetails,
  getAccountsReport,
  addPayment,
  addReceipt,
  addContra,
  getBankAccounts,
  addBankAccount,
  getLedgerMasters,
  addLedgerMaster,
  deleteLedgerMaster,
  getSupplierBalances,
  getBalanceSheet
} from "../controllers/ledgerController.js";

const router = express.Router();

router.get("/petty-cash", getPettyCashbook);
router.get("/bankbook", getBankbook);
router.get("/patient-balances", getPatientBalances);
router.get("/supplier-balances", getSupplierBalances);
router.get("/income", getIncomeDetails);
router.get("/payment", getPaymentDetails);
router.get("/contra", getContraDetails);
router.get("/report", getAccountsReport);
router.get("/balance-sheet", getBalanceSheet);

router.post("/payment", addPayment);
router.post("/receipt", addReceipt);
router.post("/contra", addContra);

// Bank Accounts
router.get("/banks", getBankAccounts);
router.post("/banks", addBankAccount);

// Ledger Masters
router.get("/masters", getLedgerMasters);
router.post("/masters", addLedgerMaster);
router.delete("/masters/:id", deleteLedgerMaster);

export default router;
