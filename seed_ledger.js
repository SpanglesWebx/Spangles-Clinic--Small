import mongoose from "mongoose";
import dotenv from "dotenv";
import ManualTransaction from "./models/ManualTransaction.js";
import Expense from "./models/Expense.js";
import SaleBill from "./models/SaleBill.js";
import Patient from "./models/Patient.js";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://santhoshaslin_db_user:yemdBK6IJLHCIALv@ac-j8fgddm-shard-00-00.cldxjm4.mongodb.net:27017,ac-j8fgddm-shard-00-01.cldxjm4.mongodb.net:27017,ac-j8fgddm-shard-00-02.cldxjm4.mongodb.net:27017/Clinic?ssl=true&authSource=admin";

async function seedData() {
  try {
    console.log("Connecting to Database...");
    await mongoose.connect(MONGO_URI);
    console.log("Connected.");

    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const twoDaysAgo = new Date(today);
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    console.log("Adding Manual Transactions...");
    await ManualTransaction.insertMany([
      {
        date: twoDaysAgo,
        type: "Income",
        category: "Owner Equity",
        amount: 500000,
        paymentMethod: "Bank Transfer",
        referenceNo: "NEFT-123456",
        description: "Initial investment from owner"
      },
      {
        date: yesterday,
        type: "Transfer",
        category: "Petty Cash",
        amount: 20000,
        paymentMethod: "Cash",
        referenceNo: "ATM-WDL",
        description: "Cash withdrawn for petty expenses"
      },
      {
        date: today,
        type: "Income",
        category: "Miscellaneous Income",
        amount: 1500,
        paymentMethod: "UPI",
        referenceNo: "UPI-987654321",
        description: "Scrap sale"
      }
    ]);

    console.log("Adding Expenses...");
    await Expense.insertMany([
      {
        expenseId: "EXP-001",
        title: "Clinic Rent",
        category: "Rent",
        amount: 15000,
        paymentMethod: "Bank Transfer",
        date: yesterday,
        remarks: "Rent for current month",
        status: "Paid"
      },
      {
        expenseId: "EXP-002",
        title: "Electricity Bill",
        category: "Utilities",
        amount: 3200,
        paymentMethod: "Cash",
        date: today,
        remarks: "Paid via petty cash",
        status: "Paid"
      },
      {
        expenseId: "EXP-003",
        title: "Printer Ink",
        category: "Miscellaneous",
        amount: 850,
        paymentMethod: "Cash",
        date: today,
        remarks: "Stationery",
        status: "Paid"
      }
    ]);

    console.log("Adding Dummy Sale Bills (with balances)...");
    await SaleBill.insertMany([
      {
        billNo: "SB-1001",
        billDate: yesterday,
        patientName: "John Doe",
        patientMobile: "9876543210",
        items: [],
        subTotal: 1500,
        totalDiscount: 100,
        totalGst: 0,
        grandTotal: 1400,
        paymentMode: "Cash",
        amountPaid: 1000,
        balanceAmt: 400,
        status: "Saved"
      },
      {
        billNo: "SB-1002",
        billDate: today,
        patientName: "Alice Smith",
        patientMobile: "9123456789",
        items: [],
        subTotal: 2500,
        totalDiscount: 0,
        totalGst: 0,
        grandTotal: 2500,
        paymentMode: "Cash",
        amountPaid: 2000,
        balanceAmt: 500,
        status: "Saved"
      },
      {
        billNo: "SB-1003",
        billDate: today,
        patientName: "Walk-in Customer",
        patientMobile: "9998887776",
        items: [],
        subTotal: 450,
        totalDiscount: 0,
        totalGst: 0,
        grandTotal: 450,
        paymentMode: "UPI",
        amountPaid: 450,
        balanceAmt: 0,
        status: "Saved"
      }
    ]);

    console.log("Hard core data successfully seeded!");
    process.exit(0);
  } catch (error) {
    console.error("Error seeding data:", error);
    process.exit(1);
  }
}

seedData();
