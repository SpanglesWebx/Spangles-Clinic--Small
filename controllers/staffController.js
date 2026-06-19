import Staff, { STAFF_DEPARTMENTS, STAFF_DESIGNATIONS } from "../models/Staff.js";
import { isEmailUnique } from "../utils/emailValidation.js";

// Get all staff (optionally filter by department)
export const getAllStaff = async (req, res) => {
  try {
    const { department, status } = req.query;
    const filter = {};
    if (department) filter.department = department;
    if (status) filter.status = status;
    const staff = await Staff.find(filter).sort({ createdAt: -1 });
    res.json(staff);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get single staff
export const getStaffById = async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id);
    if (!staff) return res.status(404).json({ message: "Staff not found" });
    res.json(staff);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Add new staff
export const addStaff = async (req, res) => {
  try {
    if (req.body.email) {
      const unique = await isEmailUnique(req.body.email);
      if (!unique) {
        return res.status(400).json({ message: "This email address is already registered. Please use a different email address." });
      }
    }

    const staff = new Staff(req.body);
    await staff.save();
    res.status(201).json(staff);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Update staff
export const updateStaff = async (req, res) => {
  try {
    if (req.body.email) {
      const unique = await isEmailUnique(req.body.email, req.params.id);
      if (!unique) {
        return res.status(400).json({ message: "This email address is already registered. Please use a different email address." });
      }
    }

    const staff = await Staff.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!staff) return res.status(404).json({ message: "Staff not found" });
    res.json(staff);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Delete staff
export const deleteStaff = async (req, res) => {
  try {
    const staff = await Staff.findByIdAndDelete(req.params.id);
    if (!staff) return res.status(404).json({ message: "Staff not found" });
    res.json({ success: true, message: "Staff deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get departments + designations config
export const getDepartmentsConfig = async (req, res) => {
  try {
    res.json({ departments: STAFF_DEPARTMENTS, designations: STAFF_DESIGNATIONS });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
