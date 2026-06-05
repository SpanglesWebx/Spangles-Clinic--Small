import express from "express";
import {
  getPettyCashbook,
  getBankbook,
  getPatientBalances,
  getIncomeDetails,
  getPaymentDetails,
  getAccountsReport,
  addManualTransaction,
  getBankAccounts,
  addBankAccount,
  getLedgerMasters,
  addLedgerMaster,
  deleteLedgerMaster
} from "../controllers/ledgerController.js";

const router = express.Router();

router.get("/petty-cash", getPettyCashbook);
router.get("/bankbook", getBankbook);
router.get("/patient-balances", getPatientBalances);
router.get("/income", getIncomeDetails);
router.get("/payment", getPaymentDetails);
router.get("/report", getAccountsReport);

router.post("/manual", addManualTransaction);

// Bank Accounts
router.get("/banks", getBankAccounts);
router.post("/banks", addBankAccount);

// Ledger Masters
router.get("/masters", getLedgerMasters);
router.post("/masters", addLedgerMaster);
router.delete("/masters/:id", deleteLedgerMaster);

export default router;
