import mongoose from "mongoose";
import dotenv from "dotenv";
import { NonBillStock } from "../models/Stock.js";

dotenv.config();

async function migrate() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to DB...");

    const rawStocks = await NonBillStock.find({}).lean();
    console.log(`Found ${rawStocks.length} documents to check.`);

    for (const rawStock of rawStocks) {
      let changed = false;
      const stock = await NonBillStock.findById(rawStock._id);

      // If raw document has flat batch fields but no items in batches array
      if (rawStock.batchNumber && (!rawStock.batches || rawStock.batches.length === 0)) {
        console.log(`Migrating ${rawStock.productCode} / ${rawStock.batchNumber}`);
        
        const batch = {
          batchNumber:   rawStock.batchNumber,
          expiryDate:    rawStock.expiryDate,
          stockedDate:   rawStock.stockedDate,
          purchasePrice: rawStock.purchasePrice,
          salesPrice:    rawStock.salesPrice,
          mrp:           rawStock.mrp,
          gstPercent:    rawStock.gstPercent,
          quantity:      rawStock.quantity,
          stripCount:    rawStock.stripCount,
          status:        rawStock.status || "Active",
        };

        stock.batches = [batch];
        changed = true;
      }


      // Check for duplicate products and merge them
      const duplicates = await NonBillStock.find({ 
        productCode: stock.productCode, 
        _id: { $ne: stock._id } 
      });

      if (duplicates.length > 0) {
        console.log(`Found ${duplicates.length} duplicates for ${stock.productCode}. Merging...`);
        for (const dup of duplicates) {
          // If duplicate also has batches, merge them
          if (dup.batches && dup.batches.length > 0) {
            stock.batches.push(...dup.batches);
          } else if (dup.batchNumber) {
            // Migrating flat duplicate
            stock.batches.push({
              batchNumber:   dup.batchNumber,
              expiryDate:    dup.expiryDate,
              stockedDate:   dup.stockedDate,
              purchasePrice: dup.purchasePrice,
              salesPrice:    dup.salesPrice,
              mrp:           dup.mrp,
              gstPercent:    dup.gstPercent,
              quantity:      dup.quantity,
              stripCount:    dup.stripCount,
              status:        dup.status || "Active",
            });
          }
          await NonBillStock.deleteOne({ _id: dup._id });
        }
        changed = true;
      }

      if (changed) {
        await stock.save();
        console.log(`Saved ${stock.productCode}`);
      }
    }

    console.log("Migration complete.");
    await mongoose.disconnect();
  } catch (e) {
    console.error("Migration failed:", e);
  }
}

migrate();
