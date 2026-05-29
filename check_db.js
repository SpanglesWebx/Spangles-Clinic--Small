import mongoose from "mongoose";
import Nurse from "./models/Nurse.js";
import Role from "./models/Role.js";
import dotenv from "dotenv";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://santhoshaslin_db_user:yemdBK6IJLHCIALv@ac-j8fgddm-shard-00-00.cldxjm4.mongodb.net:27017,ac-j8fgddm-shard-00-01.cldxjm4.mongodb.net:27017,ac-j8fgddm-shard-00-02.cldxjm4.mongodb.net:27017/Clinic?ssl=true&authSource=admin";

async function run() {
  try {
    await mongoose.connect(MONGO_URI);
    const nurses = await Nurse.find({}, 'nurseName role roleId department departmentId');
    console.log("Nurses:", nurses);
    
    const roles = await Role.find({});
    console.log("Roles:", roles);
    
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}
run();
