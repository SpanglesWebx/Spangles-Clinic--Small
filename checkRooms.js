import mongoose from 'mongoose';
import Room from './models/Room.js';
import dotenv from 'dotenv';
dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://santhoshaslin_db_user:yemdBK6IJLHCIALv@ac-j8fgddm-shard-00-00.cldxjm4.mongodb.net:27017,ac-j8fgddm-shard-00-01.cldxjm4.mongodb.net:27017,ac-j8fgddm-shard-00-02.cldxjm4.mongodb.net:27017/Clinic?ssl=true&authSource=admin";

mongoose.connect(MONGO_URI).then(async () => {
    const rooms = await Room.find();
    console.log("Total Rooms:", rooms.length);
    console.log("Available Rooms:", rooms.filter(r => r.status === 'Available').length);
    console.log("Occupied Rooms:", rooms.filter(r => r.status === 'Occupied').length);
    const available = rooms.filter(r => r.status === 'Available');
    if (available.length > 0) {
        console.log("First Available Room:", available[0]);
    }
    process.exit(0);
}).catch(console.error);
