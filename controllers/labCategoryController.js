import LabCategory from "../models/LabCategory.js";

export const getCategories = async (req, res) => {
  try {
    const categories = await LabCategory.find().sort({ name: 1 });
    res.json(categories);
  } catch (err) {
    res.status(500).json({ message: "Error fetching lab categories", error: err.message });
  }
};

export const addCategory = async (req, res) => {
  try {
    const { name, description, status } = req.body;
    const existingCategory = await LabCategory.findOne({ name: { $regex: new RegExp(`^${name}$`, "i") } });
    if (existingCategory) {
      return res.status(400).json({ message: "Category with this name already exists" });
    }
    const newCategory = new LabCategory({ name, description, status });
    const savedCategory = await newCategory.save();
    res.status(201).json(savedCategory);
  } catch (err) {
    res.status(500).json({ message: "Error adding category", error: err.message });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await LabCategory.findByIdAndUpdate(id, req.body, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: "Error updating category", error: err.message });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    await LabCategory.findByIdAndDelete(id);
    res.json({ message: "Category deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting category", error: err.message });
  }
};
