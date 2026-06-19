import OtherStaff from "../models/OtherStaff.js";
import { isEmailUnique } from "../utils/emailValidation.js";

// Get all other staff
export const getOtherStaff = async (req, res) => {
  try {
    const staff = await OtherStaff.find().sort({ createdAt: -1 });
    res.json(staff);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single other staff
export const getOtherStaffById = async (req, res) => {
  try {
    const staff = await OtherStaff.findById(req.params.id);
    if (!staff) return res.status(404).json({ message: "Staff not found" });
    res.json(staff);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create other staff
export const createOtherStaff = async (req, res) => {
  try {
    const { username } = req.body;
    const existing = await OtherStaff.findOne({ username });
    if (existing) {
      return res.status(400).json({ message: "Username already exists" });
    }
    
    if (req.body.email) {
      const unique = await isEmailUnique(req.body.email);
      if (!unique) {
        return res.status(400).json({ message: "This email address is already registered. Please use a different email address." });
      }
    }
    const newStaff = new OtherStaff(req.body);
    await newStaff.save();
    res.status(201).json(newStaff);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Update other staff
export const updateOtherStaff = async (req, res) => {
  try {
    if (req.body.email) {
      const unique = await isEmailUnique(req.body.email, req.params.id);
      if (!unique) {
        return res.status(400).json({ message: "This email address is already registered. Please use a different email address." });
      }
    }

    const updatedStaff = await OtherStaff.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updatedStaff) return res.status(404).json({ message: "Staff not found" });
    res.json(updatedStaff);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete other staff
export const deleteOtherStaff = async (req, res) => {
  try {
    const staff = await OtherStaff.findByIdAndDelete(req.params.id);
    if (!staff) return res.status(404).json({ message: "Staff not found" });
    res.json({ message: "Staff deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
