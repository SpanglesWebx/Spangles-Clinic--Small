import Appointment from "../models/Appointment.js";
import Counter from "../models/Counter.js";
import SaleBill from "../models/SaleBill.js";
import LabRequest from "../models/LabRequest.js";

import Purchase from "../models/Purchase.js";
import Payment from "../models/Payment.js";
import Receipt from "../models/Receipt.js";
import Contra from "../models/Contra.js";
import BankAccount from "../models/BankAccount.js";
import Patient from "../models/Patient.js";
import LedgerMaster from "../models/LedgerMaster.js";
import IPAdmission from "../models/IPAdmission.js";
import Stock, { NonBillStock } from "../models/Stock.js";

// Helper function to build date filter
const buildDateFilter = (startDate, endDate, dateField = "createdAt") => {
  const filter = {};
  if (startDate && endDate) {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    filter[dateField] = {
      $gte: start,
      $lte: end,
    };
  } else if (startDate) {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    filter[dateField] = { $gte: start };
  } else if (endDate) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    filter[dateField] = { $lte: end };
  }
  return filter;
};

// Map distinct models into a uniform Transaction format for the Ledger
export const getAggregatedTransactions = async (startDate, endDate, restrictPaymentMethod = null) => {
  let transactions = [];

  // 1. Appointments (Income)
  const appointments = await Appointment.find({
    ...buildDateFilter(startDate, endDate),
    paymentStatus: "Paid"
  });
  appointments.forEach(appt => {
    const paymentMethod = appt.paymentMode || "Cash";
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(paymentMethod) : restrictPaymentMethod !== paymentMethod)) return;

    if (appt.consultationFee > 0) {
      transactions.push({
        id: `APP-CONS-${appt._id}`,
        date: appt.appointmentDate || appt.createdAt,
        type: "Income",
        category: "Appointment",
        description: `Consultation - ${appt.patient?.patientName || "Unknown"}`,
        amount: Number(appt.consultationFee),
        paymentMethod,
        bankAccountId: appt.bankAccountId?._id?.toString() || appt.bankAccountId?.toString() || null,
        referenceNo: appt.payId || appt.appointmentId || "",
        receiptId: appt.payId || appt.appointmentId || "",
        source: "Appointment",
      });
    }

    if (appt.services && appt.services.length > 0) {
      appt.services.forEach(svc => {
        if (Number(svc.fee) > 0) {
          transactions.push({
            id: `APP-SVC-${svc._id}`,
            date: appt.appointmentDate || appt.createdAt,
            type: "Income",
            category: "OP Billing",
            description: `Service (${svc.serviceName}) - ${appt.patient?.patientName || "Unknown"}`,
            amount: Number(svc.fee),
            paymentMethod,
            bankAccountId: appt.bankAccountId?._id?.toString() || appt.bankAccountId?.toString() || null,
            referenceNo: appt.payId || appt.appointmentId || "",
            receiptId: appt.payId || appt.appointmentId || "",
            source: "Appointment",
          });
        }
      });
    }
  });

  // 2. Pharmacy Sales (Income)
  const saleBills = await SaleBill.find({
    ...buildDateFilter(startDate, endDate, "billDate"),
    status: "Saved",
    paymentStatus: "Paid"
  });
  saleBills.forEach(bill => {
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(bill.paymentMode) : restrictPaymentMethod !== bill.paymentMode)) return;

    transactions.push({
      id: `PHARM-${bill._id}`,
      date: bill.billDate || bill.createdAt,
      type: "Income",
      category: "Pharmacy",
      description: `Pharmacy Bill - ${bill.patientName || "Walk-in"}`,
      amount: Number(bill.amountPaid || bill.grandTotal), // Actual paid
      paymentMethod: bill.paymentMode || "Cash",
      bankAccountId: bill.bankAccountId?._id?.toString() || bill.bankAccountId?.toString() || null,
      referenceNo: bill.payId || bill.billNo,
      receiptId: bill.payId || bill.billNo,
      source: "Pharmacy",
    });
  });

  // 3. Lab Requests (Income)
  const labRequests = await LabRequest.find({
    ...buildDateFilter(startDate, endDate, "requestedDate"),
    payId: { $exists: true, $ne: null }
  });
  labRequests.forEach(req => {
    const paymentMethod = req.paymentMode || "Cash";
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(paymentMethod) : restrictPaymentMethod !== paymentMethod)) return;

    transactions.push({
      id: `LAB-${req._id}`,
      date: req.requestedDate || req.createdAt,
      type: "Income",
      category: req.sample ? req.sample : "Lab Fees",
      description: `Lab Test (${req.testName}) - ${req.patientName || "Unknown"} [Sample: ${req.sample || "N/A"}]`,
      amount: Number(req.price),
      paymentMethod,
      bankAccountId: req.bankAccountId?._id?.toString() || req.bankAccountId?.toString() || null,
      referenceNo: req.payId || req._id.toString(),
      receiptId: req.payId || req._id.toString(),
      source: "Lab",
    });
  });




  // 4. IP Admissions (Income)
  const ipAdmissions = await IPAdmission.find({
    ...buildDateFilter(startDate, endDate, "updatedAt"),
    "billing.paymentStatus": "Paid"
  }).populate("patient");
  ipAdmissions.forEach(ip => {
    const paymentMethod = ip.billing.paymentMode || "Cash";
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(paymentMethod) : restrictPaymentMethod !== paymentMethod)) return;

    if (Number(ip.billing.totalAmount) > 0) {
      transactions.push({
        id: `IP-${ip._id}`,
        date: ip.updatedAt || ip.createdAt,
        type: "Income",
        category: "IP Billing",
        description: `IP Admission - ${ip.patient?.patientName || "Unknown"}`,
        amount: Number(ip.billing.totalAmount),
        paymentMethod,
        bankAccountId: ip.billing.bankAccountId?._id?.toString() || ip.billing.bankAccountId?.toString() || null,
        referenceNo: ip.billing.payId || ip._id.toString(),
        receiptId: ip.billing.payId || ip._id.toString(),
        source: "IPAdmission",
      });
    }
  });

  // 8. Inventory Purchases (Expense)
  const purchases = await Purchase.find({
    ...buildDateFilter(startDate, endDate, "invoiceDate"),
    status: "Received"
  });
  purchases.forEach(pur => {
    const paymentMethod = pur.paymentMode || "Bank Transfer";
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(paymentMethod) : restrictPaymentMethod !== paymentMethod)) return;

    if (Number(pur.paidAmount) > 0) {
      const categoryTotals = {};
      let totalItemAmount = 0;

      if (pur.items && pur.items.length > 0) {
        pur.items.forEach(item => {
          const cat = item.category || "Inventory";
          const amt = Number(item.totalAmount) || 0;
          categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
          totalItemAmount += amt;
        });
      }

      if (totalItemAmount === 0 || Object.keys(categoryTotals).length === 0) {
        transactions.push({
          id: `PUR-${pur._id}`,
          date: pur.invoiceDate || pur.createdAt,
          type: "Expense",
          category: "Inventory",
          description: `Purchase from ${pur.supplierName}`,
          amount: Number(pur.paidAmount),
          paymentMethod,
          bankAccountId: pur.bankAccountId?._id?.toString() || pur.bankAccountId?.toString() || null,
          referenceNo: pur.purchaseOrderNo || pur.invoiceNumber || "",
          source: "Purchase",
        });
      } else {
        const totalPaid = Number(pur.paidAmount);
        let accumulatedPaid = 0;
        const categories = Object.keys(categoryTotals);

        categories.forEach((cat, index) => {
          let allocatedAmount;
          if (index === categories.length - 1) {
            allocatedAmount = totalPaid - accumulatedPaid;
          } else {
            const ratio = categoryTotals[cat] / totalItemAmount;
            allocatedAmount = Math.round(ratio * totalPaid);
            accumulatedPaid += allocatedAmount;
          }

          if (allocatedAmount > 0) {
            transactions.push({
              id: `PUR-${pur._id}-${index}`,
              date: pur.invoiceDate || pur.createdAt,
              type: "Expense",
              category: cat, // e.g., "Tablet", "Syrup", "Injection"
              description: `Purchase from ${pur.supplierName} (${cat})`,
              amount: allocatedAmount,
              paymentMethod,
              bankAccountId: pur.bankAccountId?._id?.toString() || pur.bankAccountId?.toString() || null,
              referenceNo: pur.purchaseOrderNo || pur.invoiceNumber || "",
              source: "Purchase",
            });
          }
        });
      }
    }
  });

  // 9. Manual Ledger Transactions (Payments, Receipts, Contras)
  const dateFilter = buildDateFilter(startDate, endDate, "date");
  dateFilter.isAutoGenerated = { $ne: true };
  const [payments, receipts, contras] = await Promise.all([
    Payment.find(dateFilter).populate("bankAccountId"),
    Receipt.find(dateFilter).populate("bankAccountId"),
    Contra.find(dateFilter).populate("fromBankAccountId toBankAccountId")
  ]);

  payments.forEach(trans => {
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(trans.paymentMethod) : restrictPaymentMethod !== trans.paymentMethod)) return;
    transactions.push({
      id: `PAY-${trans._id}`,
      date: trans.date,
      type: 'Expense',
      category: `Manual: ${trans.category}`,
      description: trans.description || "",
      amount: Number(trans.amount),
      paymentMethod: trans.paymentMethod,
      referenceNo: trans.referenceNo || "",
      paymentRefNo: trans.paymentRefNo || "",
      receiptId: trans.receiptId || "",
      source: "Manual",
      bankAccountId: trans.bankAccountId?._id?.toString() || null,
      bankName: trans.bankAccountId ? `${trans.bankAccountId.bankName} (${trans.bankAccountId.accountNumber.slice(-4)})` : null,
    });
  });

  receipts.forEach(trans => {
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(trans.paymentMethod) : restrictPaymentMethod !== trans.paymentMethod)) return;
    transactions.push({
      id: `REC-${trans._id}`,
      date: trans.date,
      type: 'Income',
      category: `Manual: ${trans.category}`,
      description: trans.description || "",
      amount: Number(trans.amount),
      paymentMethod: trans.paymentMethod,
      referenceNo: trans.referenceNo || "",
      receiptRefNo: trans.receiptRefNo || "",
      receiptId: trans.receiptId || "",
      source: "Manual",
      bankAccountId: trans.bankAccountId?._id?.toString() || null,
      bankName: trans.bankAccountId ? `${trans.bankAccountId.bankName} (${trans.bankAccountId.accountNumber.slice(-4)})` : null,
    });
  });

  contras.forEach(trans => {
    // Withdrawal side (Expense)
    if (!restrictPaymentMethod || (Array.isArray(restrictPaymentMethod) ? restrictPaymentMethod.includes(trans.transferFrom) : restrictPaymentMethod === trans.transferFrom)) {
      transactions.push({
        id: `CON-W-${trans._id}`,
        date: trans.date,
        type: 'Expense',
        category: `Manual: Transfer to ${trans.transferTo}`,
        description: trans.description || "",
        amount: Number(trans.amount),
        paymentMethod: trans.transferFrom,
        referenceNo: trans.referenceNo || "",
        source: "Manual",
        bankAccountId: trans.fromBankAccountId?._id?.toString() || null,
        bankName: trans.fromBankAccountId ? `${trans.fromBankAccountId.bankName} (${trans.fromBankAccountId.accountNumber.slice(-4)})` : null,
      });
    }

    // Deposit side (Income)
    if (!restrictPaymentMethod || (Array.isArray(restrictPaymentMethod) ? restrictPaymentMethod.includes(trans.transferTo) : restrictPaymentMethod === trans.transferTo)) {
      transactions.push({
        id: `CON-D-${trans._id}`,
        date: trans.date,
        type: 'Income',
        category: `Manual: Transfer from ${trans.transferFrom}`,
        description: trans.description || "",
        amount: Number(trans.amount),
        paymentMethod: trans.transferTo,
        referenceNo: trans.referenceNo || "",
        source: "Manual",
        bankAccountId: trans.toBankAccountId?._id?.toString() || null,
        bankName: trans.toBankAccountId ? `${trans.toBankAccountId.bankName} (${trans.toBankAccountId.accountNumber.slice(-4)})` : null,
      });
    }
  });

  const ledgerMasters = await LedgerMaster.find();

  transactions.forEach(t => {
    let matchCode = "";
    let matchName = "";
    let matchSubCategory = "";
    let matchMasterCategory = "";
    for (const m of ledgerMasters) {
      if (t.source !== 'Manual') {
        if (t.type === 'Income' && !m.category.includes('Income')) continue;
        if (t.type === 'Expense' && !m.category.includes('Expense')) continue;
      }

      let targetCategory = t.category;
      let cleanCategory = targetCategory.replace('Expense: ', '').replace('Manual: ', '');
      targetCategory = cleanCategory;

      let lMatch = m.ledgers.find(l => l.ledgerName === (t.type === 'Expense' ? t.description : targetCategory) || l.ledgerName === cleanCategory);

      // Fallback for Staff Payroll - match common ledger names like "Staff Payment", "Payroll", "Salary"
      if (!lMatch && t.source === 'Payroll') {
        lMatch = m.ledgers.find(l => {
          const lowerName = l.ledgerName.toLowerCase();
          return lowerName.includes('staff payment') || lowerName.includes('payroll') || lowerName.includes('salary');
        });
      }

      // Fallback for Appointments - handle pluralization like "Appointments"
      if (!lMatch && t.source === 'Appointment') {
        lMatch = m.ledgers.find(l => {
          const lowerName = l.ledgerName.toLowerCase();
          return lowerName.includes('appointment');
        });
      }

      if (lMatch && lMatch.ledgerCode) {
        matchCode = lMatch.ledgerCode;
        matchName = lMatch.ledgerName;
        matchSubCategory = m.subcategory;
        matchMasterCategory = m.category;
        break;
      }

      if (m.subcategory === cleanCategory || m.subcategory === t.source) {
        if (m.ledgers.length > 0 && m.ledgers[0].ledgerCode) {
          matchCode = m.ledgers[0].ledgerCode;
          matchName = m.ledgers[0].ledgerName;
          matchSubCategory = m.subcategory;
          matchMasterCategory = m.category;
          break;
        }
      }
    }
    t.ledgerCode = matchCode;
    t.ledgerName = matchName;
    t.subCategory = matchSubCategory || "";
    t.masterCategory = matchMasterCategory || "";
  });

  // Sort chronologically (newest first). If date is same, fallback to _id timestamp.
  transactions.sort((a, b) => {
    const timeA = new Date(a.date).getTime() || 0;
    const timeB = new Date(b.date).getTime() || 0;
    const dateDiff = timeB - timeA;
    if (dateDiff !== 0) return dateDiff;

    const aId = a.id ? String(a.id).split('-').pop() : "";
    const bId = b.id ? String(b.id).split('-').pop() : "";
    return bId.localeCompare(aId);
  });

  return transactions;
};

// Controller Methods



export const getPettyCashbook = async (req, res) => {
  try {
    const { startDate, endDate, account } = req.query;
    let targetAccount;
    if (account === "All") {
      targetAccount = ["Cash on Hands", "Petty Cash", "Cash"];
    } else if (account === "Cash on Hands") {
      targetAccount = ["Cash on Hands", "Cash"];
    } else {
      targetAccount = account || "Petty Cash";
    }

    let openingBalance = 0;
    if (startDate) {
      const pastCashTransactions = await getAggregatedTransactions(null, new Date(new Date(startDate).setDate(new Date(startDate).getDate() - 1)), targetAccount);
      openingBalance = pastCashTransactions.reduce((sum, t) => {
        return t.type === 'Income' ? sum + t.amount : sum - t.amount;
      }, 0);
    }

    const cashTransactions = await getAggregatedTransactions(startDate, endDate, targetAccount);

    const totalCashIn = cashTransactions.filter(t => t.type === 'Income').reduce((sum, t) => sum + t.amount, 0);
    const totalCashOut = cashTransactions.filter(t => t.type === 'Expense').reduce((sum, t) => sum + t.amount, 0);

    const closingBalance = openingBalance + totalCashIn - totalCashOut;

    res.status(200).json({
      transactions: cashTransactions,
      summary: {
        openingBalance,
        totalCashIn,
        totalCashOut,
        closingBalance
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching Petty Cashbook", error: error.message });
  }
};

export const getBankbook = async (req, res) => {
  try {
    const { startDate, endDate, bankAccountId } = req.query;

    // For bank, we consider anything that is NOT Cash

    let openingBalance = 0;
    if (startDate) {
      const pastTransactions = await getAggregatedTransactions(null, new Date(new Date(startDate).setDate(new Date(startDate).getDate() - 1)));
      openingBalance = pastTransactions.reduce((sum, t) => {
        if (t.paymentMethod !== 'Cash') {
          // If filtering by a specific bank account, ONLY count manual transactions linked to that bank
          if (bankAccountId && t.bankAccountId !== bankAccountId) return sum;
          return t.type === 'Income' ? sum + t.amount : sum - t.amount;
        }
        return sum;
      }, 0);
    }

    const allTransactions = await getAggregatedTransactions(startDate, endDate);
    let bankTransactions = allTransactions.filter(t => t.paymentMethod !== 'Cash');

    if (bankAccountId) {
      bankTransactions = bankTransactions.filter(t => t.bankAccountId === bankAccountId);
    }

    const totalBankIn = bankTransactions.filter(t => t.type === 'Income').reduce((sum, t) => sum + t.amount, 0);
    const totalBankOut = bankTransactions.filter(t => t.type === 'Expense').reduce((sum, t) => sum + t.amount, 0);

    const closingBalance = openingBalance + totalBankIn - totalBankOut;

    res.status(200).json({
      transactions: bankTransactions,
      summary: {
        openingBalance,
        totalBankIn,
        totalBankOut,
        closingBalance
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching Bankbook", error: error.message });
  }
};

export const getPatientBalances = async (req, res) => {
  try {
    // To calculate patient balances, we need:
    // Billed amount (SaleBill grandTotal, Appointment fees) 
    // Paid amount (SaleBill amountPaid, Appointment fees paid)
    // For MVP, if SaleBill balanceAmt > 0, we track it.

    const saleBills = await SaleBill.find({ balanceAmt: { $gt: 0 }, status: "Saved" }).populate("patientId");

    const patientMap = {};

    saleBills.forEach(bill => {
      // Sometimes patientId might be string or ObjectId. Let's use name + mobile if ID missing
      const pKey = bill.patientId ? bill.patientId.toString() : `${bill.patientName}_${bill.patientMobile}`;

      if (!patientMap[pKey]) {
        patientMap[pKey] = {
          patientId: bill.patientId,
          name: bill.patientName || "Walk-in",
          mobile: bill.patientMobile || "N/A",
          totalBilled: 0,
          totalPaid: 0,
          totalDue: 0,
          bills: []
        };
      }

      patientMap[pKey].totalBilled += Number(bill.grandTotal) || 0;
      patientMap[pKey].totalPaid += Number(bill.amountPaid) || 0;
      patientMap[pKey].totalDue += Number(bill.balanceAmt) || 0;

      patientMap[pKey].bills.push({
        date: bill.billDate,
        billNo: bill.billNo,
        amount: bill.grandTotal,
        paid: bill.amountPaid,
        due: bill.balanceAmt,
        source: "Pharmacy"
      });
    });

    const balances = Object.values(patientMap).sort((a, b) => b.totalDue - a.totalDue);

    res.status(200).json(balances);
  } catch (error) {
    res.status(500).json({ message: "Error fetching Patient Balances", error: error.message });
  }
};

export const getSupplierBalances = async (req, res) => {
  try {
    const purchases = await Purchase.find({ status: "Received" }).populate("supplier");

    const supplierMap = {};

    purchases.forEach(pur => {
      const sKey = pur.supplier ? pur.supplier._id.toString() : pur.supplierName;

      const billAmt = Number(pur.billAmount) || 0;
      const paidAmt = Number(pur.paidAmount) || 0;
      const dueAmt = billAmt - paidAmt;

      if (dueAmt > 0) {
        if (!supplierMap[sKey]) {
          supplierMap[sKey] = {
            supplierId: pur.supplier ? pur.supplier._id : null,
            name: pur.supplierName || (pur.supplier && pur.supplier.supplierName ? pur.supplier.supplierName : "Unknown"),
            phone: pur.supplierPhone || (pur.supplier && pur.supplier.phone ? pur.supplier.phone : "N/A"),
            companyName: pur.supplier && pur.supplier.companyName ? pur.supplier.companyName : "",
            totalBilled: 0,
            totalPaid: 0,
            totalDue: 0,
            bills: []
          };
        }

        supplierMap[sKey].totalBilled += billAmt;
        supplierMap[sKey].totalPaid += paidAmt;
        supplierMap[sKey].totalDue += dueAmt;

        supplierMap[sKey].bills.push({
          date: pur.invoiceDate || pur.createdAt,
          billNo: pur.invoiceNumber || pur.purchaseOrderNo,
          amount: billAmt,
          paid: paidAmt,
          due: dueAmt,
          source: "Purchase",
          items: pur.items || []
        });
      }
    });

    const balances = Object.values(supplierMap).sort((a, b) => b.totalDue - a.totalDue);

    res.status(200).json(balances);
  } catch (error) {
    res.status(500).json({ message: "Error fetching Supplier Balances", error: error.message });
  }
};

export const getIncomeDetails = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const transactions = await getAggregatedTransactions(startDate, endDate);

    // Exclude Contra (Transfer) and Opening Balance entries from regular Income
    const incomeTransactions = transactions.filter(t => t.type === 'Income' && !(t.source === 'Manual' && (t.category.includes('Transfer') || t.category.includes('Opening Balance'))));

    const categoryTotals = {};
    incomeTransactions.forEach(t => {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

    res.status(200).json({
      transactions: incomeTransactions,
      categoryTotals
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching Income details", error: error.message });
  }
};

export const getContraDetails = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const transactions = await getAggregatedTransactions(startDate, endDate);

    // Contra entries are Manual transactions that are transfers. We filter by type='Expense' so each transfer only shows up once.
    const contraTransactions = transactions.filter(t => t.source === 'Manual' && t.category.includes('Transfer') && t.type === 'Expense');

    const categoryTotals = {};
    contraTransactions.forEach(t => {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

    res.status(200).json({
      transactions: contraTransactions,
      categoryTotals
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching Contra details", error: error.message });
  }
};

export const getPaymentDetails = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const transactions = await getAggregatedTransactions(startDate, endDate);

    // Exclude Contra (Transfer) and Opening Balance entries from regular Payments
    const paymentTransactions = transactions.filter(t => t.type === 'Expense' && !(t.source === 'Manual' && (t.category.includes('Transfer') || t.category.includes('Opening Balance'))));

    const categoryTotals = {};
    paymentTransactions.forEach(t => {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

    res.status(200).json({
      transactions: paymentTransactions,
      categoryTotals
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching Payment details", error: error.message });
  }
};

export const getAccountsReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // Fetch all bank accounts to track their balances individually
    const banks = await BankAccount.find();
    const bankBalances = {};
    banks.forEach(b => {
      bankBalances[b._id.toString()] = {
        name: `${b.bankName} - ${b.accountNumber}`,
        opening: b.openingBalance,
        closing: b.openingBalance,
        debit: 0,
        credit: 0
      };
    });

    let openingCash = 0, openingPettyCash = 0, openingUncategorizedBank = 0;
    const accounts = {};

    // Calculate Opening Balances (prior to startDate)
    if (startDate) {
      const pastTransactions = await getAggregatedTransactions(null, new Date(new Date(startDate).setDate(new Date(startDate).getDate() - 1)));
      pastTransactions.forEach(t => {
        const amt = t.type === 'Income' ? t.amount : t.type === 'Expense' ? -t.amount : 0;
        if (t.paymentMethod === 'Cash' || t.paymentMethod === 'Cash on Hands') {
          openingCash += amt;
        } else if (t.paymentMethod === 'Petty Cash') {
          openingPettyCash += amt;
        } else {
          if (t.bankAccountId && bankBalances[t.bankAccountId]) {
            bankBalances[t.bankAccountId].opening += amt;
            bankBalances[t.bankAccountId].closing += amt; // initial baseline for closing
          } else {
            openingUncategorizedBank += amt;
          }
        }

        // Accumulate opening balances for other accounts (Income/Expense/etc.)
        if (!accounts[t.category]) {
          accounts[t.category] = { opening: 0, debit: 0, credit: 0, balance: 0, type: t.type };
        }
        if (t.type === 'Income') {
          accounts[t.category].opening += t.amount;
          accounts[t.category].balance += t.amount;
        } else if (t.type === 'Expense') {
          accounts[t.category].opening += t.amount;
          accounts[t.category].balance += t.amount;
        }
      });
    }

    const transactions = await getAggregatedTransactions(startDate, endDate);
    let cashChange = 0, pettyCashChange = 0, uncategorizedBankChange = 0;
    let cashDebit = 0, cashCredit = 0;
    let pettyCashDebit = 0, pettyCashCredit = 0;
    let uncategorizedBankDebit = 0, uncategorizedBankCredit = 0;

    transactions.forEach(t => {
      const isOpeningBalEntry = (t.category === 'Opening Balance' || t.category === 'Manual: Opening Balance');
      const amt = t.type === 'Income' ? t.amount : t.type === 'Expense' ? -t.amount : 0;

      if (isOpeningBalEntry) {
        if (t.paymentMethod === 'Cash' || t.paymentMethod === 'Cash on Hands') {
          openingCash += amt;
        } else if (t.paymentMethod === 'Petty Cash') {
          openingPettyCash += amt;
        } else {
          if (t.bankAccountId && bankBalances[t.bankAccountId]) {
            bankBalances[t.bankAccountId].opening += amt;
            bankBalances[t.bankAccountId].closing += amt;
          } else {
            openingUncategorizedBank += amt;
          }
        }
        return;
      }

      if (!accounts[t.category]) {
        accounts[t.category] = { opening: 0, debit: 0, credit: 0, balance: 0, type: t.type };
      }
      if (t.type === 'Income') {
        accounts[t.category].credit += t.amount;
        accounts[t.category].balance += t.amount;
      } else if (t.type === 'Expense') {
        accounts[t.category].debit += t.amount;
        accounts[t.category].balance += t.amount;
      }

      if (t.paymentMethod === 'Cash' || t.paymentMethod === 'Cash on Hands') {
        cashChange += amt;
        if (t.type === 'Income') cashDebit += t.amount;
        if (t.type === 'Expense') cashCredit += t.amount;
      } else if (t.paymentMethod === 'Petty Cash') {
        pettyCashChange += amt;
        if (t.type === 'Income') pettyCashDebit += t.amount;
        if (t.type === 'Expense') pettyCashCredit += t.amount;
      } else {
        if (t.bankAccountId && bankBalances[t.bankAccountId]) {
          bankBalances[t.bankAccountId].closing += amt;
          if (t.type === 'Income') bankBalances[t.bankAccountId].debit += t.amount;
          if (t.type === 'Expense') bankBalances[t.bankAccountId].credit += t.amount;
        } else {
          uncategorizedBankChange += amt;
          if (t.type === 'Income') uncategorizedBankDebit += t.amount;
          if (t.type === 'Expense') uncategorizedBankCredit += t.amount;
        }
      }
    });

    res.status(200).json({
      accounts,
      transactionsCount: transactions.length,
      balances: {
        cash: { opening: openingCash, debit: cashDebit, credit: cashCredit, closing: openingCash + cashChange },
        pettyCash: { opening: openingPettyCash, debit: pettyCashDebit, credit: pettyCashCredit, closing: openingPettyCash + pettyCashChange },
        uncategorizedBank: { opening: openingUncategorizedBank, debit: uncategorizedBankDebit, credit: uncategorizedBankCredit, closing: openingUncategorizedBank + uncategorizedBankChange },
        banks: Object.values(bankBalances)
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching Accounts Report", error: error.message });
  }
};

export const checkSufficientBalance = async (method, bankId, amount) => {
  const allTransactions = await getAggregatedTransactions(null, null);
  let availableBalance = 0;

  if (['Bank Transfer', 'Cheque', 'UPI'].includes(method)) {
    if (!bankId) throw new Error("Bank account is required for this transaction.");
    const bank = await BankAccount.findById(bankId);
    if (bank) availableBalance += bank.openingBalance || 0;

    allTransactions.forEach(t => {
      if (t.bankAccountId === String(bankId)) {
        if (t.type === 'Income') availableBalance += t.amount;
        if (t.type === 'Expense') availableBalance -= t.amount;
      }
    });
  } else if (method === 'Cash on Hands' || method === 'Cash' || method === 'Petty Cash') {
    const isCash = method === 'Cash' || method === 'Cash on Hands';
    allTransactions.forEach(t => {
      const tMethod = t.paymentMethod;
      const match = isCash ? (tMethod === 'Cash' || tMethod === 'Cash on Hands') : (tMethod === method);
      if (match) {
        if (t.type === 'Income') availableBalance += t.amount;
        if (t.type === 'Expense') availableBalance -= t.amount;
      }
    });
  }

  if (Number(amount) > availableBalance) {
    throw new Error(`Insufficient Balance! Available balance in ${method} is ₹${availableBalance.toLocaleString()}. Cannot process ₹${Number(amount).toLocaleString()}.`);
  }
};

export const addPayment = async (req, res) => {
  try {
    const { date, category, amount, paymentMethod, referenceNo, description, bankAccountId, receiptId } = req.body;
    let paymentRefNo = req.body.paymentRefNo;

    if (!paymentRefNo) {
      let counter = await Counter.findOne({ key: "paymentRefNo" });
      if (!counter) counter = await Counter.create({ key: "paymentRefNo", seq: 1 });
      else counter = await Counter.findOneAndUpdate({ key: "paymentRefNo" }, { $inc: { seq: 1 } }, { new: true });
      paymentRefNo = `PR-${String(counter.seq).padStart(2, '0')}`;
    }

    try {
      await checkSufficientBalance(paymentMethod, bankAccountId, amount);
    } catch (balanceError) {
      return res.status(400).json({ message: balanceError.message });
    }

    const transaction = new Payment({
      date, category, amount, paymentMethod, referenceNo, description,
      bankAccountId: bankAccountId || null,
      paymentRefNo,
      receiptId: receiptId || ""
    });
    await transaction.save();
    res.status(201).json({ message: "Payment added successfully", transaction });
  } catch (error) {
    res.status(500).json({ message: "Error adding payment", error: error.message });
  }
};

export const addReceipt = async (req, res) => {
  try {
    const { date, category, amount, paymentMethod, referenceNo, description, bankAccountId, receiptId } = req.body;
    let receiptRefNo = req.body.receiptRefNo;

    if (!receiptRefNo) {
      let counter = await Counter.findOne({ key: "receiptRefNo" });
      if (!counter) counter = await Counter.create({ key: "receiptRefNo", seq: 1 });
      else counter = await Counter.findOneAndUpdate({ key: "receiptRefNo" }, { $inc: { seq: 1 } }, { new: true });
      receiptRefNo = `Rec-${String(counter.seq).padStart(2, '0')}`;
    }

    const transaction = new Receipt({
      date, category, amount, paymentMethod, referenceNo, description,
      bankAccountId: bankAccountId || null,
      receiptRefNo,
      receiptId: receiptId || ""
    });
    await transaction.save();
    res.status(201).json({ message: "Receipt added successfully", transaction });
  } catch (error) {
    res.status(500).json({ message: "Error adding receipt", error: error.message });
  }
};

export const addContra = async (req, res) => {
  try {
    const { date, amount, transferFrom, transferTo, fromBankAccountId, toBankAccountId, referenceNo, description } = req.body;

    // Validation
    if (transferFrom === transferTo) {
      return res.status(400).json({ message: "Cannot transfer to the same account" });
    }

    try {
      await checkSufficientBalance(transferFrom, fromBankAccountId, amount);
    } catch (balanceError) {
      return res.status(400).json({ message: balanceError.message });
    }

    const transaction = new Contra({
      date, amount, transferFrom, transferTo, referenceNo, description,
      fromBankAccountId: fromBankAccountId || null,
      toBankAccountId: toBankAccountId || null
    });
    await transaction.save();
    res.status(201).json({ message: "Transfer successful", transaction });
  } catch (error) {
    res.status(500).json({ message: "Error adding transfer", error: error.message });
  }
};

// Bank Accounts Controllers
export const getBankAccounts = async (req, res) => {
  try {
    const banks = await BankAccount.find();
    const allTransactions = await getAggregatedTransactions(null, null);

    const banksWithBalance = banks.map(b => {
      let closing = b.openingBalance || 0;
      const bankId = b._id.toString();

      allTransactions.forEach(t => {
        if (t.bankAccountId === bankId) {
          const amt = t.type === 'Income' ? t.amount : t.type === 'Expense' ? -t.amount : 0;
          closing += amt;
        }
      });
      return { ...b.toObject(), currentBalance: closing };
    });

    res.status(200).json(banksWithBalance);
  } catch (error) {
    res.status(500).json({ message: "Error fetching bank accounts", error: error.message });
  }
};

export const addBankAccount = async (req, res) => {
  try {
    const { bankName, accountName, accountNumber, ifscCode, openingBalance } = req.body;
    const newBank = new BankAccount({ bankName, accountName, accountNumber, ifscCode, openingBalance });
    await newBank.save();
    res.status(201).json({ message: "Bank account created", bank: newBank });
  } catch (error) {
    res.status(500).json({ message: "Error adding bank account", error: error.message });
  }
};

// Ledger Master Controllers
export const getLedgerMasters = async (req, res) => {
  try {
    const masters = await LedgerMaster.find();

    const flatMasters = [];
    masters.forEach(m => {
      flatMasters.push({
        _id: m._id,
        category: m.category,
        subcategory: m.subcategory,
        ledgerName: null,
        ledgerCode: null,
        status: "Active"
      });

      m.ledgers.forEach(l => {
        flatMasters.push({
          _id: l._id,
          category: m.category,
          subcategory: m.subcategory,
          ledgerName: l.ledgerName,
          ledgerCode: l.ledgerCode,
          status: l.status
        });
      });
    });

    res.status(200).json(flatMasters);
  } catch (error) {
    res.status(500).json({ message: "Error fetching ledger masters", error: error.message });
  }
};

export const addLedgerMaster = async (req, res) => {
  try {
    const { category, subcategory, ledgerName } = req.body;

    let ledgerCode = "";

    if (ledgerName && ledgerName.trim() !== "") {
      // Calculate global next number only if it is a Ledger
      const allMasters = await LedgerMaster.find();
      let maxNum = 0;
      for (const m of allMasters) {
        for (const l of m.ledgers) {
          if (l.ledgerCode) {
            const numMatch = l.ledgerCode.match(/\d+$/);
            if (numMatch) {
              const num = parseInt(numMatch[0], 10);
              if (num > maxNum) maxNum = num;
            }
          }
        }
      }
      const nextNum = maxNum + 1;
      // Format to minimum 4 digits (e.g., 0001, 0006)
      const numStr = String(nextNum).padStart(4, '0');

      // Determine Prefix
      let prefix = "L";
      switch (category) {
        case "Direct Incomes": prefix = "DI"; break;
        case "Indirect Incomes": prefix = "IN"; break;
        case "Direct Expenses": prefix = "DE"; break;
        case "Indirect Expenses": prefix = "IE"; break;
        case "Current Assets": prefix = "CA"; break;
        case "Current Liabilities": prefix = "CL"; break;
        case "Capital Account": prefix = "C"; break;
      }

      ledgerCode = `${prefix}${numStr}`;
    }

    if (!ledgerName || ledgerName.trim() === "") {
      let master = await LedgerMaster.findOne({ category, subcategory });
      if (master) {
        return res.status(400).json({ message: "Category already exists" });
      }
      master = new LedgerMaster({ category, subcategory, ledgers: [] });
      await master.save();
      return res.status(201).json({ message: "Category created", master });
    } else {
      let master = await LedgerMaster.findOne({ category, subcategory });
      if (!master) {
        master = new LedgerMaster({ category, subcategory, ledgers: [] });
      }
      master.ledgers.push({ ledgerName, ledgerCode });
      await master.save();
      return res.status(201).json({ message: "Ledger created", master });
    }
  } catch (error) {
    res.status(500).json({ message: "Error adding ledger master", error: error.message });
  }
};

export const deleteLedgerMaster = async (req, res) => {
  try {
    const { id } = req.params;
    let master = await LedgerMaster.findById(id);
    if (master) {
      await LedgerMaster.findByIdAndDelete(id);
      return res.status(200).json({ message: "Category deleted" });
    }

    master = await LedgerMaster.findOne({ "ledgers._id": id });
    if (master) {
      master.ledgers = master.ledgers.filter(l => l._id.toString() !== id);
      await master.save();
      return res.status(200).json({ message: "Ledger deleted" });
    }
    res.status(404).json({ message: "Not found" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting ledger master", error: error.message });
  }
};

export const getBalanceSheet = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // 1. Fetch Aggregated Transactions
    const transactions = await getAggregatedTransactions(startDate, endDate);

    // 2. Fetch Bank Accounts (Baseline)
    const bankAccounts = await BankAccount.find();

    // 3. Calculate Cash and Bank Balances
    let totalCash = 0;
    let totalPettyCash = 0;
    let totalBank = bankAccounts.reduce((sum, b) => sum + (Number(b.openingBalance) || 0), 0);

    transactions.forEach(t => {
      const amt = Number(t.amount) || 0;
      if (t.paymentMethod === "Cash" || t.paymentMethod === "Cash on Hands") {
        totalCash += (t.type === 'Income' ? amt : -amt);
      } else if (t.paymentMethod === "Petty Cash") {
        totalPettyCash += (t.type === 'Income' ? amt : -amt);
      } else {
        totalBank += (t.type === 'Income' ? amt : -amt);
      }
    });

    // 4. Accounts Receivable (Patient Dues)
    const SaleBill = (await import("../models/SaleBill.js")).default;
    const unpaidBills = await SaleBill.find({ status: "Saved" });
    const accountsReceivable = unpaidBills.reduce((sum, b) => sum + (Number(b.balanceAmt) || 0), 0);

    // 5. Accounts Payable (Supplier Dues)
    const Purchase = (await import("../models/Purchase.js")).default;
    const receivedPurchases = await Purchase.find({ status: "Received" });
    let accountsPayable = receivedPurchases.reduce((sum, p) => sum + ((Number(p.billAmount) || 0) - (Number(p.paidAmount) || 0)), 0);

    // 6. Pharmacy Stock
    const allStock = await Stock.find();
    let pharmacyStockValue = 0;
    allStock.forEach(item => {
      if (item.batches) {
        item.batches.forEach(batch => {
          pharmacyStockValue += (Number(batch.purchasePrice) || 0) * (Number(batch.quantity) || 0);
        });
      }
    });

    // 7. Lab Stock
    const allNonBillStock = await NonBillStock.find();
    let labStockValue = 0;
    allNonBillStock.forEach(item => {
      if (item.batches) {
        item.batches.forEach(batch => {
          labStockValue += (Number(batch.purchasePrice) || 0) * (Number(batch.quantity) || 0);
        });
      }
    });

    // 8. Fixed Assets & Other Current Assets/Liabilities (from manual entries)
    let fixedAssets = 0;
    let otherCurrentAssets = 0;
    let currentLiabilities = 0;
    let longTermLiabilities = 0;
    
    // Also track net profit for reference
    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach(t => {
      const amt = Number(t.amount) || 0;
      const cat = t.masterCategory || "";
      const subCat = t.subCategory || "";
      const name = t.ledgerName || "";
      
      // Calculate basic Income/Expense
      if (t.type === 'Income') totalIncome += amt;
      if (t.type === 'Expense') totalExpense += amt;

      const isSupplierLedger = name.toLowerCase() === "supplier balance" || subCat.toLowerCase() === "supplier balance";

      if (isSupplierLedger) {
        // Manual payment (Expense) reduces the liability. Receipt (Income) increases it.
        accountsPayable += (t.type === 'Income' ? amt : -amt);
      } else if (cat === "Fixed Assets") {
        fixedAssets += (t.type === 'Expense' ? amt : -amt); // Expense = Asset Increase
      } else if (cat === "Current Assets") {
        otherCurrentAssets += (t.type === 'Expense' ? amt : -amt);
      } else if (cat === "Current Liabilities") {
        currentLiabilities += (t.type === 'Income' ? amt : -amt); // Income = Liability Increase
      } else if (cat === "Long Term Liabilities") {
        longTermLiabilities += (t.type === 'Income' ? amt : -amt);
      }
    });

    // Calculate Total Assets
    const totalAssets = 
      totalCash + 
      totalPettyCash + 
      totalBank + 
      accountsReceivable + 
      pharmacyStockValue + 
      labStockValue + 
      fixedAssets + 
      otherCurrentAssets;

    // Calculate Total Liabilities
    const totalLiabilities = 
      accountsPayable + 
      currentLiabilities + 
      longTermLiabilities;

    // Calculate Capital Fund
    const capitalFund = totalAssets - totalLiabilities;

    res.status(200).json({
      assets: {
        "Cash in Hand": totalCash + totalPettyCash,
        "Bank Accounts": totalBank,
        "Patient Receivables": accountsReceivable,
        "Pharmacy Stock": pharmacyStockValue,
        "Lab Stock": labStockValue,
        "Fixed Assets": fixedAssets,
        "Other Current Assets": otherCurrentAssets,
        "Total Assets": totalAssets
      },
      liabilities: {
        "Supplier Balance": accountsPayable,
        "Current Liabilities": currentLiabilities,
        "Long Term Liabilities": longTermLiabilities,
        "Total Liabilities": totalLiabilities
      },
      capital: {
        "Capital Fund": capitalFund
      },
      reference: {
        "Net Profit (Cash Basis)": totalIncome - totalExpense
      }
    });

  } catch (error) {
    console.error("Error generating balance sheet:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
