import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

async function checkIndexes() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    
    for (const coll of collections) {
      if (coll.name === "nonbillstocks") {
        const indexes = await db.collection(coll.name).indexes();
        console.log("Indexes for nonbillstocks:", JSON.stringify(indexes, null, 2));
      }
    }
    
    await mongoose.disconnect();
  } catch (e) {
    console.error(e);
  }
}

checkIndexes();
