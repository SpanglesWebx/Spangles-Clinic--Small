import LabCatalog from "../models/LabCatalog.js";

export const getCatalog = async (req, res) => {
  try {
    const catalog = await LabCatalog.find().sort({ createdAt: -1 });
    res.json(catalog);
  } catch (err) {
    res.status(500).json({ message: "Error fetching lab catalog", error: err.message });
  }
};

export const addTestToCatalog = async (req, res) => {
  try {
    const { code, name, price, category, sample, unit, refRange, subTests } = req.body;
    const existingTest = await LabCatalog.findOne({ code });
    if (existingTest) {
      return res.status(400).json({ message: "Test with this code already exists" });
    }
    const newTest = new LabCatalog({
      code,
      name,
      price,
      category,
      sample,
      unit,
      refRange,
      subTests
    });
    const savedTest = await newTest.save();
    res.status(201).json(savedTest);
  } catch (err) {
    res.status(500).json({ message: "Error adding test", error: err.message });
  }
};

export const updateTestInCatalog = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await LabCatalog.findByIdAndUpdate(id, req.body, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: "Error updating test", error: err.message });
  }
};

export const deleteTestFromCatalog = async (req, res) => {
  try {
    const { id } = req.params;
    await LabCatalog.findByIdAndDelete(id);
    res.json({ message: "Test deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting test", error: err.message });
  }
};
