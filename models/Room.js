import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    type: { type: String, required: true },
    feature: { type: String },
    status: { 
      type: String, 
      enum: ['Available', 'Occupied', 'Reserved', 'Cleaning', 'Maintenance'], 
      default: 'Available' 
    },
    block: { type: String },
    floor: { type: String },
    category: { type: String },
    price: { type: Number, default: 0 },
    patientId: { type: String, default: null },
    checkIn: { type: Date, default: null },
    cleaningUntil: { type: Date, default: null },
    plannedVacateTime: { type: Date, default: null },
    reservedBy: { type: String, default: null },
    reservationTime: { type: Date, default: null },
    statusReason: { type: String, default: null }
  },
  { timestamps: true }
);

export default mongoose.model("Room", roomSchema);
