import HRMDesignation from "../models/HRMDesignation.js";

// Get all designations (optionally filter by department)
export const getHRMDesignations = async (req, res) => {
  try {
    const { department } = req.query;
    const filter = {};
    if (department) filter.department = department;
    const designations = await HRMDesignation.find(filter).sort({ department: 1, name: 1 });
    res.json(designations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Create a new HRM Designation
export const createHRMDesignation = async (req, res) => {
  try {
    const { name, department } = req.body;
    if (!name || !department) {
      return res.status(400).json({ message: "Name and department are required" });
    }

    // Check for duplicate within the same department
    const existing = await HRMDesignation.findOne({
      name: { $regex: new RegExp(`^${name}$`, "i") },
      department,
    });
    if (existing) {
      return res.status(400).json({ message: "Designation already exists in this department" });
    }

    const designation = new HRMDesignation({ name, department });
    await designation.save();
    res.status(201).json(designation);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Toggle HRM Designation Status
export const toggleHRMDesignationStatus = async (req, res) => {
  try {
    const designation = await HRMDesignation.findById(req.params.id);
    if (!designation) {
      return res.status(404).json({ message: "HRM Designation not found" });
    }
    designation.status = designation.status === "Active" ? "Inactive" : "Active";
    await designation.save();
    res.json({ success: true, status: designation.status });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Delete HRM Designation
export const deleteHRMDesignation = async (req, res) => {
  try {
    const designation = await HRMDesignation.findByIdAndDelete(req.params.id);
    if (!designation) {
      return res.status(404).json({ message: "HRM Designation not found" });
    }
    res.json({ success: true, message: "Designation deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
