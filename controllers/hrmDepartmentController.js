import HRMDepartment from "../models/HRMDepartment.js";

// Create a new HRM Department
export const createHRMDepartment = async (req, res) => {
  try {
    const { name, description } = req.body;
    
    // Check if exists
    const existing = await HRMDepartment.findOne({ name: { $regex: new RegExp(`^${name}$`, "i") } });
    if (existing) {
      return res.status(400).json({ message: "HRM Department already exists" });
    }

    const dept = new HRMDepartment({ name, description });
    await dept.save();
    res.status(201).json(dept);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get all HRM Departments
export const getHRMDepartments = async (req, res) => {
  try {
    const depts = await HRMDepartment.find().sort({ createdAt: -1 });
    res.json(depts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Toggle HRM Department Status (Lock/Unlock)
export const toggleHRMDepartmentStatus = async (req, res) => {
  try {
    const dept = await HRMDepartment.findById(req.params.id);
    if (!dept) {
      return res.status(404).json({ message: "HRM Department not found" });
    }
    dept.status = dept.status === "Active" ? "Inactive" : "Active";
    await dept.save();
    res.json({ success: true, status: dept.status, message: "Status updated successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
