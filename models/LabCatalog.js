import mongoose from "mongoose";

const subtestSchema = new mongoose.Schema({
  name: { type: String, required: true },
  refRange: { type: String, default: "" },
  unit: { type: String, default: "" },
});

const labCatalogSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, required: true }, // E.g., Department name
  sample: { type: String, default: "Whole Blood" },
  unit: { type: String, default: "" }, // For single test
  refRange: { type: String, default: "" }, // For single test
  subTests: [subtestSchema], // Populated if it's a group test
}, { timestamps: true });

const LabCatalog = mongoose.model("LabCatalog", labCatalogSchema);
export default LabCatalog;
