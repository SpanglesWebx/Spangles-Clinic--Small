import Appointment from "../models/Appointment.js";
import SaleBill from "../models/SaleBill.js";
import LabRequest from "../models/LabRequest.js";
import { ScanBill } from "../models/Scan.js";
import IPRecord from "../models/IPRecord.js";
import Expense from "../models/Expense.js";
import StaffPayroll from "../models/StaffPayroll.js";
import NursePayroll from "../models/NursePayroll.js";
import DoctorPayroll from "../models/DoctorPayroll.js";
import Purchase from "../models/Purchase.js";
import ManualTransaction from "../models/ManualTransaction.js";
import BankAccount from "../models/BankAccount.js";
import Patient from "../models/Patient.js";
import LedgerMaster from "../models/LedgerMaster.js";

// Helper function to build date filter
const buildDateFilter = (startDate, endDate, dateField = "createdAt") => {
  const filter = {};
  if (startDate && endDate) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    filter[dateField] = {
      $gte: new Date(startDate),
      $lte: end,
    };
  } else if (startDate) {
    filter[dateField] = { $gte: new Date(startDate) };
  } else if (endDate) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    filter[dateField] = { $lte: end };
  }
  return filter;
};

// Map distinct models into a uniform Transaction format for the Ledger
const getAggregatedTransactions = async (startDate, endDate, restrictPaymentMethod = null) => {
  let transactions = [];

  // 1. Appointments (Income)
  const appointments = await Appointment.find(buildDateFilter(startDate, endDate));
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
        referenceNo: appt.appointmentId || "",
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
            referenceNo: appt.appointmentId || "",
            source: "Appointment",
          });
        }
      });
    }
  });

  // 2. Pharmacy Sales (Income)
  const saleBills = await SaleBill.find({
    ...buildDateFilter(startDate, endDate, "billDate"),
    status: "Saved"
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
      referenceNo: bill.billNo,
      source: "Pharmacy",
    });
  });

  // 3. Lab Requests (Income)
  const labRequests = await LabRequest.find({
    ...buildDateFilter(startDate, endDate, "requestedDate"),
    payId: { $exists: true, $ne: null }
  });
  labRequests.forEach(lab => {
    const paymentMethod = lab.paymentMode || "Cash"; 
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(paymentMethod) : restrictPaymentMethod !== paymentMethod)) return;

    transactions.push({
      id: `LAB-${lab._id}`,
      date: lab.requestedDate || lab.createdAt,
      type: "Income",
      category: lab.sample ? lab.sample : "Lab Fees",
      description: `Lab Test (${lab.testName}) - ${lab.patientName || "Unknown"} [Sample: ${lab.sample || "N/A"}]`,
      amount: Number(lab.price),
      paymentMethod,
      bankAccountId: lab.bankAccountId?._id?.toString() || lab.bankAccountId?.toString() || null,
      referenceNo: lab.payId || "",
      source: "Lab",
    });
  });

  // 4. Scan Requests (Income)
  const scanBills = await ScanBill.find({
    ...buildDateFilter(startDate, endDate, "requestedDate"),
    payId: { $exists: true, $ne: null }
  });
  scanBills.forEach(scan => {
    const paymentMethod = scan.paymentMode || "Cash";
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(paymentMethod) : restrictPaymentMethod !== paymentMethod)) return;

    transactions.push({
      id: `SCAN-${scan._id}`,
      date: scan.requestedDate || scan.createdAt,
      type: "Income",
      category: scan.department ? scan.department : "Scan Fees",
      description: `Scan (${scan.scanName || scan.testName}) - ${scan.patientName || "Unknown"}`,
      amount: Number(scan.price),
      paymentMethod,
      bankAccountId: scan.bankAccountId?._id?.toString() || scan.bankAccountId?.toString() || null,
      referenceNo: scan.payId || "",
      source: "Scan",
    });
  });

  // 5. In-Patient Discharges (Income)
  const ipRecords = await IPRecord.find({
    ...buildDateFilter(startDate, endDate, "discharge.date"),
    status: "Discharged"
  });
  ipRecords.forEach(ip => {
    const paymentMethod = ip.discharge?.paymentMode || "Cash"; 
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(paymentMethod) : restrictPaymentMethod !== paymentMethod)) return;
    
    const cost = Number(ip.discharge?.totalCost) || 0;
    const discount = Number(ip.discharge?.discount) || 0;
    const netAmount = cost - discount;

    if (netAmount > 0) {
      transactions.push({
        id: `IP-${ip._id}`,
        date: ip.discharge?.date || ip.updatedAt,
        type: "Income",
        category: "IP Billing",
        description: `IP Discharge - ${ip.patient?.patientName || "Unknown"}`,
        amount: netAmount,
        paymentMethod,
        bankAccountId: ip.discharge?.bankAccountId?._id?.toString() || ip.discharge?.bankAccountId?.toString() || null,
        referenceNo: ip.ipNumber || "",
        source: "InPatient",
      });
    }
  });

  // 6. Manual Expenses (Expense)
  const expenses = await Expense.find(buildDateFilter(startDate, endDate, "date"));
  expenses.forEach(exp => {
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(exp.paymentMethod) : restrictPaymentMethod !== exp.paymentMethod)) return;

    transactions.push({
      id: `EXP-${exp._id}`,
      date: exp.date || exp.createdAt,
      type: "Expense",
      category: `Expense: ${exp.category}`,
      description: exp.title || exp.remarks || "",
      amount: Number(exp.amount),
      paymentMethod: exp.paymentMethod || "Cash",
      referenceNo: exp.expenseId || "",
      source: "Expense",
    });
  });

  // 7. Staff Payroll (Expense)
  const payrolls = await StaffPayroll.find({
    ...buildDateFilter(startDate, endDate, "paidOn"),
    status: "Paid"
  });
  payrolls.forEach(pay => {
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(pay.paymentMode) : restrictPaymentMethod !== pay.paymentMode)) return;

    transactions.push({
      id: `PAY-${pay._id}`,
      date: pay.paidOn || pay.createdAt,
      type: "Expense",
      category: "Staff Payment",
      description: `Payroll for ${pay.staffName || pay.staffId}`,
      amount: Number(pay.netPay),
      paymentMethod: pay.paymentMode || "Bank Transfer",
      referenceNo: pay.transactionId || "",
      source: "Staff Payroll",
    });
  });

  // 7a. Nurse Payroll (Expense)
  const nursePayrolls = await NursePayroll.find({
    ...buildDateFilter(startDate, endDate, "paidOn"),
    status: "Paid"
  });
  nursePayrolls.forEach(pay => {
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(pay.paymentMode) : restrictPaymentMethod !== pay.paymentMode)) return;

    transactions.push({
      id: `NPAY-${pay._id}`,
      date: pay.paidOn || pay.createdAt,
      type: "Expense",
      category: "Nurse Payment",
      description: `Payroll for Nurse ${pay.nurseName || pay.nurseId}`,
      amount: Number(pay.netPay),
      paymentMethod: pay.paymentMode || "Bank Transfer",
      referenceNo: pay.transactionId || "",
      source: "Nurse Payroll",
    });
  });

  // 7b. Doctor Payroll (Expense)
  const doctorPayrolls = await DoctorPayroll.find({
    ...buildDateFilter(startDate, endDate, "paidOn"),
    status: "Paid"
  });
  doctorPayrolls.forEach(pay => {
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(pay.paymentMode) : restrictPaymentMethod !== pay.paymentMode)) return;

    transactions.push({
      id: `DPAY-${pay._id}`,
      date: pay.paidOn || pay.createdAt,
      type: "Expense",
      category: "Doctors Payment",
      description: `Payroll for Doctor ${pay.doctorName || pay.doctorId}`,
      amount: Number(pay.netPay),
      paymentMethod: pay.paymentMode || "Bank Transfer",
      referenceNo: pay.transactionId || "",
      source: "Doctor Payroll",
    });
  });

  // 8. Inventory Purchases (Expense)
  const purchases = await Purchase.find(buildDateFilter(startDate, endDate, "invoiceDate"));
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

  // 9. Manual Ledger Transactions
  const manualTrans = await ManualTransaction.find(buildDateFilter(startDate, endDate, "date")).populate("bankAccountId");
  manualTrans.forEach(trans => {
    if (restrictPaymentMethod && (Array.isArray(restrictPaymentMethod) ? !restrictPaymentMethod.includes(trans.paymentMethod) : restrictPaymentMethod !== trans.paymentMethod)) return;

    transactions.push({
      id: `MAN-${trans._id}`,
      date: trans.date,
      type: trans.type, // Income, Expense, Transfer
      category: `Manual: ${trans.category}`,
      description: trans.description || "",
      amount: Number(trans.amount),
      paymentMethod: trans.paymentMethod,
      referenceNo: trans.referenceNo || "",
      source: "Manual",
      bankAccountId: trans.bankAccountId?._id?.toString() || null,
      bankName: trans.bankAccountId ? `${trans.bankAccountId.bankName} (${trans.bankAccountId.accountNumber.slice(-4)})` : null,
    });
  });

  const ledgerMasters = await LedgerMaster.find();
  
  transactions.forEach(t => {
    let matchCode = "";
    for (const m of ledgerMasters) {
      if (t.type === 'Income' && !m.category.includes('Income')) continue;
      if (t.type === 'Expense' && !m.category.includes('Expense')) continue;

      let targetCategory = t.category;
      let cleanCategory = targetCategory;
      if (t.type === 'Expense') {
        cleanCategory = targetCategory.replace('Expense: ', '').replace('Manual: ', '');
        targetCategory = cleanCategory;
      }

      let lMatch = m.ledgers.find(l => l.ledgerName === (t.type === 'Expense' ? t.description : targetCategory) || l.ledgerName === cleanCategory);
      
      // Fallback for Staff Payroll - match common ledger names like "Staff Payment", "Payroll", "Salary"
      if (!lMatch && t.source === 'Payroll') {
        lMatch = m.ledgers.find(l => {
          const lowerName = l.ledgerName.toLowerCase();
          return lowerName.includes('staff payment') || lowerName.includes('payroll') || lowerName.includes('salary');
        });
      }

      if (lMatch && lMatch.ledgerCode) { matchCode = lMatch.ledgerCode; break; }

      if (m.subcategory === cleanCategory || m.subcategory === t.source) {
        if (m.ledgers.length > 0 && m.ledgers[0].ledgerCode) {
          matchCode = m.ledgers[0].ledgerCode;
          break;
        }
      }
    }
    t.ledgerCode = matchCode;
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
       const pastCashTransactions = await getAggregatedTransactions(null, new Date(new Date(startDate).getTime() - 1), targetAccount);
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
       const pastTransactions = await getAggregatedTransactions(null, new Date(new Date(startDate).getTime() - 1));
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

export const getIncomeDetails = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const transactions = await getAggregatedTransactions(startDate, endDate);
    
    const incomeTransactions = transactions.filter(t => t.type === 'Income');
    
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

export const getPaymentDetails = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const transactions = await getAggregatedTransactions(startDate, endDate);
    
    const paymentTransactions = transactions.filter(t => t.type === 'Expense');
    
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
        opening: b.openingBalance || 0,
        closing: b.openingBalance || 0
      };
    });

    let openingCash = 0, openingPettyCash = 0, openingUncategorizedBank = 0;

    // Calculate Opening Balances (prior to startDate)
    if (startDate) {
      const pastTransactions = await getAggregatedTransactions(null, new Date(new Date(startDate).getTime() - 1));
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
      });
    }

    const transactions = await getAggregatedTransactions(startDate, endDate);
    
    const accounts = {};
    let cashChange = 0, pettyCashChange = 0, uncategorizedBankChange = 0;
    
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
        accounts[t.category] = { debit: 0, credit: 0, balance: 0, type: t.type };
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
      } else if (t.paymentMethod === 'Petty Cash') {
        pettyCashChange += amt;
      } else {
        if (t.bankAccountId && bankBalances[t.bankAccountId]) {
          bankBalances[t.bankAccountId].closing += amt;
        } else {
          uncategorizedBankChange += amt;
        }
      }
    });

    res.status(200).json({
      accounts,
      transactionsCount: transactions.length,
      balances: {
        cash: { opening: openingCash, closing: openingCash + cashChange },
        pettyCash: { opening: openingPettyCash, closing: openingPettyCash + pettyCashChange },
        uncategorizedBank: { opening: openingUncategorizedBank, closing: openingUncategorizedBank + uncategorizedBankChange },
        banks: Object.values(bankBalances)
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching Accounts Report", error: error.message });
  }
};

export const addManualTransaction = async (req, res) => {
  try {
    const { date, type, category, amount, paymentMethod, referenceNo, description, bankAccountId, transferFrom, transferTo, fromBankAccountId, toBankAccountId } = req.body;
    
    // Handle Dual-Entry Transfers (e.g. Bank to Petty Cash)
    if (type === 'Transfer' && transferFrom && transferTo) {
      const withdrawal = new ManualTransaction({
        date, type: "Expense", category: `Transfer to ${transferTo}`, amount, 
        paymentMethod: transferFrom, referenceNo, description,
        bankAccountId: fromBankAccountId || null
      });
      const deposit = new ManualTransaction({
        date, type: "Income", category: `Transfer from ${transferFrom}`, amount,
        paymentMethod: transferTo, referenceNo, description,
        bankAccountId: toBankAccountId || null
      });
      
      await withdrawal.save();
      await deposit.save();
      return res.status(201).json({ message: "Transfer successful", transactions: [withdrawal, deposit] });
    }

    // Normal Single-Entry
    const transaction = new ManualTransaction({
      date, type, category, amount, paymentMethod, referenceNo, description, 
      bankAccountId: bankAccountId || null
    });
    await transaction.save();
    res.status(201).json({ message: "Transaction added successfully", transaction });
  } catch (error) {
    res.status(500).json({ message: "Error adding transaction", error: error.message });
  }
};

// Bank Accounts Controllers
export const getBankAccounts = async (req, res) => {
  try {
    const banks = await BankAccount.find();
    res.status(200).json(banks);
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
