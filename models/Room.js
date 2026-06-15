import mongoose from "mongoose";

const roomSchema = new mongoose.Schema({
  roomNumber: { type: String, required: true, unique: true },
  roomType: { type: String, required: true, enum: ['General', 'Private', 'ICU', 'Semi-Private'] },
  price: { type: Number, required: true },
  status: { type: String, default: 'Available', enum: ['Available', 'Occupied', 'Maintenance'] }
}, { timestamps: true });

export default mongoose.model('Room', roomSchema);
