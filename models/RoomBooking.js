import mongoose from "mongoose";

const roomBookingSchema = new mongoose.Schema(
  {
    patientId: { type: String, required: true },
    roomId: { type: String, required: true },
    checkIn: { type: Date, required: true },
    checkOut: { type: Date },
    status: { type: String, enum: ['Active', 'Completed', 'Cancelled'], default: 'Active' },
    category: { type: String }
  },
  { timestamps: true }
);

export default mongoose.model("RoomBooking", roomBookingSchema);
