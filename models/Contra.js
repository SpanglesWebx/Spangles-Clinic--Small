import mongoose from "mongoose";
import Counter from "./Counter.js";

const contraSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, default: Date.now },
    amount: { type: Number, required: true },
    
    // Withdrawal side
    transferFrom: { 
      type: String, 
      enum: ["Cash", "Cash on Hands", "Bank Transfer", "Petty Cash"],
      required: true 
    },
    fromBankAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "BankAccount", default: null },
    
    // Deposit side
    transferTo: { 
      type: String, 
      enum: ["Cash", "Cash on Hands", "Bank Transfer", "Petty Cash"],
      required: true 
    },
    toBankAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "BankAccount", default: null },
    
    referenceNo: { type: String, default: "" },
    description: { type: String, default: "" },
    contraId: { type: String, default: "" },
  },
  { timestamps: true }
);

contraSchema.pre("save", async function(next) {
  try {
    if (!this.contraId) {
      let counter = await Counter.findOne({ key: "contraId" });
      if (!counter) counter = await Counter.create({ key: "contraId", seq: 1 });
      else counter = await Counter.findOneAndUpdate({ key: "contraId" }, { $inc: { seq: 1 } }, { new: true });
      this.contraId = `Con-${String(counter.seq).padStart(2, '0')}`;
    }
    next();
  } catch (error) {
    next(error);
  }
});

export default mongoose.model("Contra", contraSchema);
