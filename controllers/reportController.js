import Purchase from "../models/Purchase.js";
import SaleBill from "../models/SaleBill.js";
import Stock from "../models/Stock.js";
import Supplier from "../models/Supplier.js";
import Payment from "../models/Payment.js";
import Receipt from "../models/Receipt.js";
import ManualTransaction from "../models/ManualTransaction.js";

export const getProductReport = async (req, res) => {
  try {
    const transactions = [];
    const currentBalances = {};

    // 0. Load current stock balances as the starting point for backward calculation
    const stocks = await Stock.find().lean();
    stocks.forEach((stock) => {
      stock.batches.forEach((batch) => {
        const batchNum = batch.batchNumber || "-";
        const key = `${stock.productCode}_${batchNum}`;
        currentBalances[key] = batch.quantity || 0;
      });
    });

    // 1. Process Purchases (Inwards)
    const purchases = await Purchase.find({ status: "Received" }).populate("supplier").lean();
    purchases.forEach((p) => {
      p.items.forEach((item) => {
        if (item.productName && item.productName.toLowerCase().includes("office table")) return;

        let units = item.unitsPerStrip || 1;
        const itemQty = item.qty || 0;
        const itemFree = item.free || 0;
        let inwardQty = itemQty + itemFree;

        if (inwardQty === 0 && item.totalQty) {
          inwardQty = item.totalQty;
        }

        if (inwardQty > 0) {
          const key = `${item.productCode}_${item.batchNumber || "-"}`;
          transactions.push({
            type: "Purchase",
            key: key,
            date: p.invoiceDate || p.updatedAt || p.createdAt || new Date(),
            productName: item.productName,
            category: item.category || "-",
            genericName: item.genericName || "-",
            batchNumber: item.batchNumber || "-",
            expiryDate: item.expiryDate,
            entityName: p.supplier?.name || p.supplierName || "-", // Supplier Name
            inwardQty: inwardQty,
            outwardQty: 0,
            freeQty: itemFree, // For display info
            rate: item.purchasePrice ? (item.purchasePrice / units) : 0,
            gstAmt: item.gstValue || 0,
            value: item.totalAmount || (inwardQty * (item.purchasePrice ? (item.purchasePrice / units) : 0)),
          });
        }
      });
    });

    // 2. Process Sales (Outwards)
    const sales = await SaleBill.find({ paymentStatus: "Paid", status: { $ne: "Cancelled" } }).lean();
    sales.forEach((sb) => {
      sb.items.forEach((item) => {
        if (item.productName && item.productName.toLowerCase().includes("office table")) return;

        const outwardQty = item.quantity || 0;

        if (outwardQty > 0) {
          const key = `${item.productCode}_${item.batchNumber || "-"}`;
          transactions.push({
            type: "Sale",
            key: key,
            date: sb.billDate || sb.updatedAt || sb.createdAt || new Date(),
            productName: item.productName,
            category: "-",
            genericName: "-",
            batchNumber: item.batchNumber || "-",
            expiryDate: item.expiryDate,
            entityName: sb.patientName || "Walk-in", // Patient Name
            inwardQty: 0,
            outwardQty: outwardQty,
            freeQty: 0,
            rate: item.salesPrice || 0,
            gstAmt: item.gstAmt || 0,
            value: item.totalAmt || (outwardQty * (item.salesPrice || 0)),
          });
        }
      });
    });

    // 3. Sort by date (newest first)
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    // 4. Calculate running balance backwards from current DB state
    transactions.forEach((t) => {
      // The currentBalance in the map represents the balance AFTER this transaction
      t.balanceStock = currentBalances[t.key] || 0;

      // Update the map to reflect the balance BEFORE this transaction
      if (t.type === "Purchase") {
        currentBalances[t.key] = (currentBalances[t.key] || 0) - t.inwardQty;
      } else if (t.type === "Sale") {
        currentBalances[t.key] = (currentBalances[t.key] || 0) + t.outwardQty;
      }

      // The balance BEFORE this transaction is now stored in the map
      t.openingStock = currentBalances[t.key] || 0;
    });

    res.status(200).json(transactions);
  } catch (error) {
    console.error("Product Report Error:", error);
    res.status(500).json({ message: "Failed to generate product report" });
  }
};

export const getSalesReport = async (req, res) => {
  try {
    const sales = await SaleBill.find({ status: { $ne: "Cancelled" } })
      .select("billNo billDate patientName paymentMode paymentStatus items")
      .sort({ billDate: -1 })
      .lean();

    const flattenedSales = [];
    sales.forEach(s => {
      if (s.items && s.items.length > 0) {
        s.items.forEach(item => {
          flattenedSales.push({
            billDate: s.billDate,
            billNo: s.billNo,
            patientName: s.patientName || "Walk-in",
            productName: item.productName || "-",
            batchNumber: item.batchNumber || "-",
            quantity: item.quantity || 0,
            paymentMode: s.paymentMode,
            paymentStatus: s.paymentStatus,
            value: item.totalAmt || 0
          });
        });
      } else {
        flattenedSales.push({
          billDate: s.billDate,
          billNo: s.billNo,
          patientName: s.patientName || "Walk-in",
          productName: "-",
          batchNumber: "-",
          quantity: 0,
          paymentMode: s.paymentMode,
          paymentStatus: s.paymentStatus,
          value: 0
        });
      }
    });

    res.status(200).json(flattenedSales);
  } catch (error) {
    console.error("Sales Report Error:", error);
    res.status(500).json({ message: "Failed to generate sales report" });
  }
};

export const getPurchaseReport = async (req, res) => {
  try {
    const purchases = await Purchase.find()
      .populate("supplier", "supplierName companyName")
      .select("invoiceNumber invoiceDate supplier supplierName paymentMode billAmount paidAmount paymentStatus items")
      .sort({ invoiceDate: -1 })
      .lean();

    const flattenedPurchases = [];
    purchases.forEach(p => {
      const supplierName = p.supplier?.supplierName || p.supplierName || "-";
      const companyName = p.supplier?.companyName || "-";
      const balanceAmount = (p.billAmount || 0) - (p.paidAmount || 0);

      if (p.items && p.items.length > 0) {
        p.items.forEach(item => {
          let inwardQty = (item.qty || 0) + (item.free || 0);
          if (inwardQty === 0 && item.totalQty) inwardQty = item.totalQty;

          flattenedPurchases.push({
            invoiceDate: p.invoiceDate,
            invoiceNumber: p.invoiceNumber,
            supplierName: supplierName,
            companyName: companyName,
            productName: item.productName || "-",
            batchNumber: item.batchNumber || "-",
            quantity: inwardQty,
            paymentMode: p.paymentMode,
            paymentStatus: p.paymentStatus,
            value: item.totalAmount || 0,
            billAmount: p.billAmount || 0,
            balanceAmount: balanceAmount
          });
        });
      } else {
        flattenedPurchases.push({
          invoiceDate: p.invoiceDate,
          invoiceNumber: p.invoiceNumber,
          supplierName: supplierName,
          companyName: companyName,
          productName: "-",
          batchNumber: "-",
          quantity: 0,
          paymentMode: p.paymentMode,
          paymentStatus: p.paymentStatus,
          value: 0,
          billAmount: p.billAmount || 0,
          balanceAmount: balanceAmount
        });
      }
    });

    res.status(200).json(flattenedPurchases);
  } catch (error) {
    console.error("Purchase Report Error:", error);
    res.status(500).json({ message: "Failed to generate purchase report" });
  }
};

// ─────────────────────────────────────────────
// SUPPLIER REPORT
// ─────────────────────────────────────────────
export const getSupplierReport = async (req, res) => {
  try {
    const suppliers = await Supplier.find().lean();

    const purchaseStats = await Purchase.aggregate([
      {
        $group: {
          _id: "$supplier",
          totalBill: { $sum: "$billAmount" },
          totalPaid: { $sum: "$paidAmount" }
        }
      }
    ]);

    const statsMap = {};
    purchaseStats.forEach(stat => {
      if (stat._id) statsMap[stat._id.toString()] = stat;
    });

    const report = suppliers.map(sup => {
      const stats = statsMap[sup._id.toString()] || { totalBill: 0, totalPaid: 0 };
      const balance = stats.totalBill - stats.totalPaid;

      return {
        _id: sup._id,
        supplierCode: sup.supplierCode || "-",
        supplierName: sup.supplierName || "-",
        companyName: sup.companyName || "-",
        phone: sup.phone || "-",
        email: sup.email || "-",
        totalBillAmount: stats.totalBill,
        totalPaidAmount: stats.totalPaid,
        balanceAmount: balance
      };
    });

    // Sort by balance descending
    report.sort((a, b) => b.balanceAmount - a.balanceAmount);

    res.status(200).json(report);
  } catch (error) {
    console.error("Supplier Report Error:", error);
    res.status(500).json({ message: "Failed to generate supplier report" });
  }
};

// ─────────────────────────────────────────────
// LEDGER REPORT
// ─────────────────────────────────────────────
export const getLedgerReport = async (req, res) => {
  try {
    const transactions = [];

    // 1. Sales (Income -> Credit)
    const sales = await SaleBill.find({ status: { $ne: "Cancelled" } }).lean();
    sales.forEach(s => {
      transactions.push({
        date: s.billDate,
        referenceNo: s.billNo,
        type: "Sale",
        accountGroup: "Direct Income",
        category: s.patientName || "Walk-in",
        paymentMode: s.paymentMode || "Cash",
        debit: 0,
        credit: s.grandTotal || 0
      });
    });

    // 2. Purchases (Expense -> Debit)
    const purchases = await Purchase.find().populate("supplier", "supplierName").lean();
    purchases.forEach(p => {
      transactions.push({
        date: p.invoiceDate || p.createdAt,
        referenceNo: p.invoiceNumber || p.purchaseOrderNo,
        type: "Purchase",
        accountGroup: "Direct Expense",
        category: p.supplier?.supplierName || p.supplierName || "-",
        paymentMode: p.paymentMode || "Cash",
        debit: p.billAmount || 0,
        credit: 0
      });
    });

    // 3. Payments (Expense -> Debit)
    const payments = await Payment.find().lean();
    payments.forEach(p => {
      // Exclude auto-generated payments from Purchases, as they are already logged as Purchases
      if (p.isAutoGenerated) return;

      transactions.push({
        date: p.date || p.createdAt,
        referenceNo: p.receiptId || p.paymentRefNo || p.referenceNo || "-",
        type: "Payment",
        accountGroup: "Indirect Expense",
        category: p.category || "General Payment",
        paymentMode: p.paymentMethod || "Cash",
        debit: p.amount || 0,
        credit: 0
      });
    });

    // 4. Receipts (Income -> Credit)
    const receipts = await Receipt.find().lean();

    // Deduplicate identical receipts (e.g. from spam clicking)
    const seenReceipts = new Set();

    receipts.forEach(r => {
      // Exclude auto-generated receipts from Sale Bills, as they are already logged as Sales
      if (r.isAutoGenerated && r.description && r.description.includes("Sale Bill")) return;

      const uniqueKey = `${r.receiptId || r.referenceNo}_${r.amount}`;
      if (seenReceipts.has(uniqueKey)) return;
      seenReceipts.add(uniqueKey);

      transactions.push({
        date: r.date || r.createdAt,
        referenceNo: r.receiptId || r.referenceNo || "-",
        type: "Receipt",
        accountGroup: "Direct Income",
        category: r.category || "General Receipt",
        paymentMode: r.paymentMethod || "Cash",
        debit: 0,
        credit: r.amount || 0
      });
    });

    // 5. Manual Transactions
    const manual = await ManualTransaction.find().lean();
    manual.forEach(m => {
      const isCredit = m.type === "Income" || m.type === "Receipt";
      let accGroup = isCredit ? "Direct Income" : "Indirect Expense";
      if (m.category && m.category.toLowerCase().includes("owner")) accGroup = "Capital Account";

      transactions.push({
        date: m.date || m.createdAt,
        referenceNo: m.referenceNo || "-",
        type: "Manual",
        accountGroup: accGroup,
        category: m.category || m.type,
        paymentMode: m.paymentMode || "Cash",
        debit: isCredit ? 0 : (m.amount || 0),
        credit: isCredit ? (m.amount || 0) : 0
      });
    });

    // Sort ascending to calculate running balance
    transactions.sort((a, b) => new Date(a.date) - new Date(b.date));

    let runningBalance = 0;
    const ledgerWithBalance = transactions.map(t => {
      runningBalance += t.credit - t.debit;
      return { ...t, balance: runningBalance };
    });

    // Reverse for UI (newest first)
    ledgerWithBalance.reverse();

    res.status(200).json(ledgerWithBalance);
  } catch (error) {
    console.error("Ledger Report Error:", error);
    res.status(500).json({ message: "Failed to generate ledger report" });
  }
};
