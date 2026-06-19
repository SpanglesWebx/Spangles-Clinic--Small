import Staff from "../models/Staff.js";
import Doctor from "../models/Doctor.js";
import OtherStaff from "../models/OtherStaff.js";
import Nurse from "../models/Nurse.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const login = async (req, res) => {
  const { username, password } = req.body;

  try {
    // Basic validation
    if (!username || !password) {
      return res.status(400).json({ message: "Username and password are required" });
    }

    // Check Staff collection
    let user = await Staff.findOne({ username });
    let roleType = "Staff";

    // If not found in Staff, check Doctor collection
    if (!user) {
      user = await Doctor.findOne({ username });
      roleType = "Doctor";
    }

    // If not found in Doctor, check Nurse collection
    if (!user) {
      user = await Nurse.findOne({ username });
      roleType = "Nurse";
    }

    // If not found in Nurse, check OtherStaff collection
    if (!user) {
      user = await OtherStaff.findOne({ username });
      roleType = user && user.designation ? user.designation : "OtherStaff";
      
      // Normalize variations so they perfectly match the strict Role Permissions group names
      if (roleType) {
        const lowerRole = roleType.toLowerCase();
        if (lowerRole.includes("nurse")) roleType = "Nurse";
        else if (lowerRole.includes("human resource") || lowerRole === "hr" || lowerRole.includes("hrm")) roleType = "HRM";
        else if (lowerRole.includes("account")) roleType = "Account";
        else if (lowerRole.includes("pharmac")) roleType = "Pharmacy";
        else if (lowerRole.includes("reception")) roleType = "Receptionist";
        else if (lowerRole.includes("billing")) roleType = "Billing Staff";
        else if (lowerRole.includes("medical officer")) roleType = "Medical Officer";
      }
    }

    // If still not found
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials. User not found." });
    }

    // Check password using bcrypt (with fallback to plaintext for old accounts)
    let isMatch = false;

    // Check if the stored password looks like a bcrypt hash (starts with $2a$, $2b$, or $2y$)
    const isHashed = user.password && user.password.startsWith("$2");

    if (isHashed) {
      isMatch = await bcrypt.compare(password, user.password);
    } else {
      // Fallback for older accounts that still have plaintext passwords
      isMatch = (user.password === password);
    }

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials. Incorrect password." });
    }

    // Force the roles array to use our perfectly normalized roleType
    // instead of whatever messy un-normalized string might be saved in the database
    let roles = [roleType];
    if (roles.length === 1 && roles[0] === "other-staff" && user.designation) {
       roles = [user.designation];
    }

    // Remove password from response
    const userObject = user.toObject();
    delete userObject.password;

    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, role: roles[0] },
      process.env.JWT_SECRET || "fallbacksecret123",
      { expiresIn: "1d" }
    );

    res.status(200).json({
      message: "Login successful",
      token, // Send token to frontend
      user: {
        ...userObject,
        name: userObject.name || userObject.doctorName || userObject.nurseName, // Handle Staff, Doctor, and Nurse name fields
        roles: roles
      }
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ message: "Internal server error during login" });
  }
};

export const getEmailByUsername = async (req, res) => {
  const { username } = req.params;

  if (!username) {
    return res.status(400).json({ message: "Username is required" });
  }

  try {
    let user = await Doctor.findOne({ $or: [{ username }, { doctorId: username }] });
    if (!user) user = await Nurse.findOne({ $or: [{ username }, { nurseId: username }] });
    if (!user) user = await OtherStaff.findOne({ $or: [{ username }, { staffId: username }] });
    if (!user) user = await Staff.findOne({ $or: [{ username }, { staffId: username }] });

    if (!user || !user.email) {
      return res.status(404).json({ message: "No email associated with this username" });
    }

    res.status(200).json({ email: user.email });
  } catch (error) {
    console.error("Get Email by Username Error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
