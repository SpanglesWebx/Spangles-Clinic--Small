const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGO_URI;

const collectionsToCopy = [
  'appointments', 'bankaccounts', 'categories', 'counters', 'departments', 'designations', 
  'doctors', 'feemasters', 'genericnames', 'gsts', 'hsncodes', 'labcatalogs', 'labrequests', 
  'ledgermasters', 'manualtransactions', 'nonbillstocks', 'nurses', 'nursedesignations', 
  'otherstaffs', 'patients', 'prescriptions', 'purchaseorders', 'purchases', 'roles', 
  'salebills', 'staffs', 'stocks', 'suppliers'
];

async function migrate() {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    console.log("Connected to MongoDB.");

    const sourceDb = client.db('test');
    const targetDb = client.db('Smallclinic');

    for (const collName of collectionsToCopy) {
      console.log(`Copying collection: ${collName}...`);
      const sourceDocs = await sourceDb.collection(collName).find({}).toArray();
      
      if (sourceDocs.length > 0) {
        // Drop target collection if it exists to replace completely
        try {
          await targetDb.collection(collName).drop();
        } catch (e) {
          // Ignore if it doesn't exist
        }
        await targetDb.collection(collName).insertMany(sourceDocs);
        console.log(`Copied ${sourceDocs.length} documents for ${collName}.`);
      } else {
        console.log(`No documents found in ${collName}.`);
      }
    }
    
    console.log("Migration complete.");
  } catch (err) {
    console.error("Migration failed:", err);
  } finally {
    await client.close();
  }
}

migrate();
