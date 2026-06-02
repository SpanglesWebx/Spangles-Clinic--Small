import Appointment from "../models/Appointment.js";
import SaleBill from "../models/SaleBill.js";
import LabRequest from "../models/LabRequest.js";
import { ScanBill } from "../models/Scan.js";
import IPRecord from "../models/IPRecord.js";
import Expense from "../models/Expense.js";
import StaffPayroll from "../models/StaffPayroll.js";
import Purchase from "../models/Purchase.js";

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

export const getFinancialSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // --- INCOME ---
    
    // 1. Appointment Billing (Services fees & Consultation fees)
    const appointments = await Appointment.find(buildDateFilter(startDate, endDate));
    let appointmentIncome = 0;
    let consultationIncome = 0;
    appointments.forEach((appt) => {
      consultationIncome += Number(appt.consultationFee) || 0;
      if (appt.services && appt.services.length > 0) {
        appt.services.forEach((service) => {
          appointmentIncome += Number(service.fee) || 0;
        });
      }
    });

    // 2. Pharmacy Sales (SaleBill grandTotal)
    const saleBillFilter = buildDateFilter(startDate, endDate, "billDate");
    saleBillFilter.status = "Saved"; // Only include finalized bills
    const saleBills = await SaleBill.find(saleBillFilter);
    const pharmacyIncome = saleBills.reduce((acc, bill) => acc + (Number(bill.grandTotal) || 0), 0);

    // 3. Lab Requests
    const labFilter = buildDateFilter(startDate, endDate, "requestedDate");
    labFilter.payId = { $exists: true, $ne: null }; // Only paid ones
    const labRequests = await LabRequest.find(labFilter);
    const labIncome = labRequests.reduce((acc, lab) => acc + (Number(lab.price) || 0), 0);

    // 4. Scan Requests
    const scanFilter = buildDateFilter(startDate, endDate, "requestedDate");
    scanFilter.payId = { $exists: true, $ne: null }; // Only paid ones
    const scans = await ScanBill.find(scanFilter);
    const scanIncome = scans.reduce((acc, scan) => acc + (Number(scan.price) || 0), 0);

    // 5. In-Patient Discharge Billing
    const ipFilter = buildDateFilter(startDate, endDate, "discharge.date");
    ipFilter.status = "Discharged";
    const ipRecords = await IPRecord.find(ipFilter);
    const dischargeIncome = ipRecords.reduce((acc, record) => {
      const cost = Number(record.discharge?.totalCost) || 0;
      const discount = Number(record.discharge?.discount) || 0;
      return acc + (cost - discount);
    }, 0);

    const totalIncome = consultationIncome + appointmentIncome + pharmacyIncome + labIncome + scanIncome + dischargeIncome;

    const unifiedBillingIncome = labIncome + scanIncome;

    const incomeBreakdown = [
      { category: "Consultation Fees", amount: consultationIncome },
      { category: "Service Fees", amount: appointmentIncome },
      { category: "Pharmacy Sales", amount: pharmacyIncome },
      { category: "Unified Billing", amount: unifiedBillingIncome },
      { category: "In-Patient Discharge", amount: dischargeIncome },
    ];


    // --- EXPENSES ---

    // 1. Manual Expenses
    const manualExpenses = await Expense.find(buildDateFilter(startDate, endDate, "date"));
    const miscellaneousExpense = manualExpenses.reduce((acc, exp) => acc + (Number(exp.amount) || 0), 0);
    
    // Break down manual expenses by category
    const expenseCategories = {};
    manualExpenses.forEach((exp) => {
      if (!expenseCategories[exp.category]) {
        expenseCategories[exp.category] = 0;
      }
      expenseCategories[exp.category] += Number(exp.amount) || 0;
    });

    // 2. Staff Payroll (Paid)
    const payrollFilter = buildDateFilter(startDate, endDate, "paidOn");
    payrollFilter.status = "Paid";
    const payrolls = await StaffPayroll.find(payrollFilter);
    const salaryExpense = payrolls.reduce((acc, pay) => acc + (Number(pay.netPay) || 0), 0);

    // 3. Inventory Purchases (billAmount)
    const purchases = await Purchase.find(buildDateFilter(startDate, endDate, "invoiceDate"));
    const purchaseExpense = purchases.reduce((acc, pur) => acc + (Number(pur.billAmount) || 0), 0);

    const totalExpense = miscellaneousExpense + salaryExpense + purchaseExpense;

    const expenseBreakdown = [
      { category: "Salary / Payroll", amount: salaryExpense },
      { category: "Purchases (Inventory)", amount: purchaseExpense },
      ...Object.keys(expenseCategories).map((key) => ({
        category: `Manual: ${key}`,
        amount: expenseCategories[key],
      })),
    ];

    // --- RESULT ---
    const profitOrLoss = totalIncome - totalExpense;

    res.status(200).json({
      summary: {
        totalIncome,
        totalExpense,
        profitOrLoss,
      },
      incomeBreakdown,
      expenseBreakdown,
      // Sending raw lists for detailed tables
      details: {
        appointments,
        saleBills,
        labRequests,
        scans,
        ipRecords,
        manualExpenses,
        payrolls,
        purchases
      }
    });
  } catch (error) {
    console.error("Error generating financial summary:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
