import SaleBill from "../models/SaleBill.js";
import Stock, { NonBillStock } from "../models/Stock.js";
import Counter from "../models/Counter.js";

import Appointment from "../models/Appointment.js";
import Receipt from "../models/Receipt.js";

const pad4 = (n) => n.toString().padStart(4, "0");

// ── Auto-generate bill number ──────────────────────────────
async function nextBillNo() {
  const c = await Counter.findOneAndUpdate(
    { key: "saleBill" },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  return `BL${pad4(c.seq)}`;
}

// ── Create Sale Bill ───────────────────────────────────────
export const createSaleBill = async (req, res) => {
  try {
    const billNo = await nextBillNo();
    const { items = [], amountPaid = 0, ...rest } = req.body;

    // Deduct stock quantity for each item
    for (const item of items) {
      if (!item.productId) continue;
      
      if (item.stockType === "non-billable") {
        const nbStock = await NonBillStock.findById(item.productId);
        if (nbStock) {
          // find the batch and deduct
          let remaining = Number(item.quantity);
          for (const batch of nbStock.batches) {
            if (remaining <= 0) break;
            if (batch.batchNumber === item.batchNumber) {
              const deduct = Math.min(batch.quantity, remaining);
              batch.quantity -= deduct;
              remaining -= deduct;
            }
          }
          await nbStock.save();
        }
      } else {

        const stock = await Stock.findById(item.productId);
        if (stock) {
          // find the batch and deduct
          let remaining = Number(item.quantity);
          for (const batch of stock.batches) {
            if (remaining <= 0) break;
            if (batch.batchNumber === item.batchNumber) {
              const deduct = Math.min(batch.quantity, remaining);
              batch.quantity -= deduct;
              remaining -= deduct;
            }
          }
          await stock.save();
        }
      }
    }

    // Recalculate totals server-side
    let subTotal = 0, totalDiscount = 0, totalGst = 0, grandTotal = 0;
    const enrichedItems = items.map((it) => {
      const qty        = Number(it.quantity) || 0;
      const price      = Number(it.salesPrice) || 0;
      const disc       = Number(it.discount) || 0;
      const gstPct     = Number(it.gstPercent) || 0;

      const grossAmt   = qty * price;
      const discAmt    = (grossAmt * disc) / 100;
      const taxableAmt = grossAmt - discAmt;
      const gstAmt     = (taxableAmt * gstPct) / 100;
      const totalAmt   = taxableAmt + gstAmt;

      subTotal      += grossAmt;
      totalDiscount += discAmt;
      totalGst      += gstAmt;
      grandTotal    += totalAmt;

      return { ...it, taxableAmt, gstAmt, totalAmt };
    });

    // Payment is transferred to Unified Billing
    const paid    = 0;
    const balance = grandTotal;

    const bill = await SaleBill.create({
      billNo,
      items: enrichedItems,
      subTotal,
      totalDiscount,
      totalGst,
      grandTotal,
      amountPaid: paid,
      balanceAmt: balance,
      paymentStatus: "Pending",
      ...rest,
    });

    // Update Prescription status if appointmentId was provided
    if (rest.appointmentId) {
      try {
        const billedMedicineNames = items.map(item => item.productName);

        await Appointment.updateOne(
          { _id: rest.appointmentId },
          { $set: { "prescriptions.$[elem].status": "Dispensed" } },
          { arrayFilters: [{ "elem.status": "Pending", "elem.medicineName": { $in: billedMedicineNames } }] }
        );
      } catch (err) {
        console.error("Error updating prescription statuses after sale:", err);
      }
    }

    res.status(201).json(bill);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ── List Bills ─────────────────────────────────────────────
export const listSaleBills = async (req, res) => {
  try {
    const filter = {};
    if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
    if (req.query.date) {
      const startOfDay = new Date(req.query.date);
      const endOfDay = new Date(req.query.date);
      endOfDay.setUTCHours(23, 59, 59, 999);
      filter.createdAt = { $gte: startOfDay, $lte: endOfDay };
    }
    const bills = await SaleBill.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json(bills);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

// ── Get Single Bill ────────────────────────────────────────
export const getSaleBill = async (req, res) => {
  try {
    const bill = await SaleBill.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: "Bill not found" });
    res.json(bill);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ── Update Payment Status ──────────────────────────────────
export const updatePaymentStatus = async (req, res) => {
  try {
    const { paymentStatus, payId, paymentMode, bankAccountId } = req.body;
    const bill = await SaleBill.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: "Bill not found" });

    bill.paymentStatus = paymentStatus || bill.paymentStatus;
    if (paymentStatus === "Paid" && bill.amountPaid !== bill.grandTotal) {
      bill.amountPaid = bill.grandTotal;
      bill.balanceAmt = 0;
      bill.payId = payId;
      bill.paymentMode = paymentMode || bill.paymentMode;
      bill.bankAccountId = bankAccountId || bill.bankAccountId;
      
      // Auto-generate Receipt
      await Receipt.create({
        date: new Date(),
        category: `Pharmacy Sale - ${bill.patientName || "Walk-in"}`,
        amount: Number(bill.grandTotal),
        paymentMethod: paymentMode || 'Cash',
        referenceNo: bill.billNo,
        description: `Auto-generated from Sale Bill ${bill.billNo}`,
        bankAccountId: bankAccountId || null,
        isAutoGenerated: true
      });
    }
    
    await bill.save();
    res.json(bill);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ── Today's summary ────────────────────────────────────────
export const todaySummary = async (_req, res) => {
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end   = new Date();
    end.setHours(23, 59, 59, 999);

    const bills = await SaleBill.find({
      createdAt: { $gte: start, $lte: end },
      status: { $ne: "Cancelled" },
    });

    const totalRevenue  = bills.reduce((s, b) => s + (b.grandTotal || 0), 0);
    const billsCount    = bills.length;

    res.json({ totalRevenue, billsCount });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
