import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;
const FALLBACK_URI = "mongodb://santhoshaslin_db_user:yemdBK6IJLHCIALv@ac-j8fgddm-shard-00-00.cldxjm4.mongodb.net:27017,ac-j8fgddm-shard-00-01.cldxjm4.mongodb.net:27017,ac-j8fgddm-shard-00-02.cldxjm4.mongodb.net:27017/Clinic?ssl=true&authSource=admin";

async function dropLegacyIndex() {
  try {
    console.log("Connecting to MongoDB...");
    try {
        await mongoose.connect(MONGO_URI);
    } catch (e) {
        console.warn("SRV failed, trying fallback...");
        await mongoose.connect(FALLBACK_URI);
    }
    console.log("Connected.");

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    
    // Check nonbillstocks collection
    const collectionName = "nonbillstocks";
    if (collections.find(c => c.name === collectionName)) {
      const col = db.collection(collectionName);
      const indexes = await col.indexes();
      console.log("Current indexes for", collectionName, ":", indexes.map(i => i.name));
      
      const legacyIndex = indexes.find(i => i.name === "productCode_1");
      if (legacyIndex) {
        console.log("Dropping index productCode_1...");
        await col.dropIndex("productCode_1");
        console.log("Successfully dropped legacy unique index: productCode_1");
      } else {
        console.log("Legacy index productCode_1 not found.");
      }
    } else {
      console.log("Collection nonbillstocks not found.");
    }

    process.exit(0);
  } catch (err) {
    console.error("Error dropping index:", err);
    process.exit(1);
  }
}

dropLegacyIndex();
