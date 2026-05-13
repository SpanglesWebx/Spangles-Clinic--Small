import mongoose from "mongoose";

const supplierSchema = new mongoose.Schema(
  {
    supplierCode: {
      type: String,
      unique: true,
      required: true,
    },

    supplierName: {
      type: String,
      required: true,
    },

    dlNumber: String,
    tinNumber: String,
    gstNumber: String,
    panNumber: String,

    phone: {
      type: String,
      required: true,
    },
    adhaarNumber: String,
    email: String,
    address: String,

    companyName: String,
    companyNumber: String,
    companyAddress: String,
  },
  { timestamps: true }
);

export default mongoose.model("Supplier", supplierSchema);
