import mongoose from 'mongoose';
import dotenv from 'dotenv';
import ManualTransaction from './models/ManualTransaction.js';
import Payment from './models/Payment.js';
import Receipt from './models/Receipt.js';
import Contra from './models/Contra.js';

dotenv.config();

const MONGODB_URI = process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/smallclinic";

async function migrate() {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(MONGODB_URI);
    console.log("Connected successfully!");

    const transactions = await ManualTransaction.find();
    console.log(`Found ${transactions.length} ManualTransactions to migrate.`);

    let paymentsCount = 0;
    let receiptsCount = 0;
    let contrasCount = 0;

    // To handle dual-entry transfers, we need to pair withdrawals and deposits
    // We can group them by date, amount, and referenceNo, or process them sequentially
    // Since manual transactions were saved one by one or dual, let's look for type="Transfer"
    // Wait! In the old system, dual-entry transfers were saved with type="Expense" and type="Income"
    // but their category started with "Transfer to" or "Transfer from".
    // Let's identify transfers first.
    
    const transfers = transactions.filter(t => t.category && (t.category.startsWith('Transfer to ') || t.category.startsWith('Transfer from ')));
    const normalTransactions = transactions.filter(t => !t.category || (!t.category.startsWith('Transfer to ') && !t.category.startsWith('Transfer from ')));

    // Process normal payments and receipts
    for (const t of normalTransactions) {
      if (t.type === 'Expense') {
        const p = new Payment({
          date: t.date,
          category: t.category,
          amount: t.amount,
          paymentMethod: t.paymentMethod,
          referenceNo: t.referenceNo,
          description: t.description,
          bankAccountId: t.bankAccountId
        });
        await p.save();
        paymentsCount++;
      } else if (t.type === 'Income') {
        const r = new Receipt({
          date: t.date,
          category: t.category,
          amount: t.amount,
          paymentMethod: t.paymentMethod,
          referenceNo: t.referenceNo,
          description: t.description,
          bankAccountId: t.bankAccountId
        });
        await r.save();
        receiptsCount++;
      }
    }

    // Process transfers
    // We need to pair them up. Usually, they were saved at the exact same timestamp with the exact same amount.
    const paired = new Set();
    
    for (const t1 of transfers) {
      if (paired.has(t1._id.toString())) continue;

      if (t1.type === 'Expense' && t1.category.startsWith('Transfer to ')) {
        const transferToAccount = t1.category.replace('Transfer to ', '');
        const transferFromAccount = t1.paymentMethod;
        
        // Find the matching deposit
        const t2 = transfers.find(t => 
          !paired.has(t._id.toString()) &&
          t.type === 'Income' && 
          t.category === `Transfer from ${transferFromAccount}` && 
          t.paymentMethod === transferToAccount &&
          t.amount === t1.amount &&
          new Date(t.date).getTime() === new Date(t1.date).getTime()
        );

        if (t2) {
          paired.add(t1._id.toString());
          paired.add(t2._id.toString());

          const c = new Contra({
            date: t1.date,
            amount: t1.amount,
            transferFrom: transferFromAccount,
            fromBankAccountId: t1.bankAccountId,
            transferTo: transferToAccount,
            toBankAccountId: t2.bankAccountId,
            referenceNo: t1.referenceNo,
            description: t1.description
          });
          await c.save();
          contrasCount++;
        } else {
          // Orphaned transfer expense, just save it as Payment
          const p = new Payment({
            date: t1.date,
            category: t1.category,
            amount: t1.amount,
            paymentMethod: t1.paymentMethod,
            referenceNo: t1.referenceNo,
            description: t1.description,
            bankAccountId: t1.bankAccountId
          });
          await p.save();
          paymentsCount++;
        }
      } else if (t1.type === 'Income' && t1.category.startsWith('Transfer from ')) {
        // Orphaned transfer income
        const r = new Receipt({
          date: t1.date,
          category: t1.category,
          amount: t1.amount,
          paymentMethod: t1.paymentMethod,
          referenceNo: t1.referenceNo,
          description: t1.description,
          bankAccountId: t1.bankAccountId
        });
        await r.save();
        receiptsCount++;
      }
    }

    console.log(`Migration Complete!`);
    console.log(`- Created ${paymentsCount} Payments`);
    console.log(`- Created ${receiptsCount} Receipts`);
    console.log(`- Created ${contrasCount} Contras (paired from dual-entries)`);
    
    console.log("\nNOTE: The 'manualtransactions' collection was not dropped. Please review the new collections first.");
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

migrate();
