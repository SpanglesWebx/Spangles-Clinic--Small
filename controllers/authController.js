import Staff from "../models/Staff.js";
import Doctor from "../models/Doctor.js";
import OtherStaff from "../models/OtherStaff.js";
import Nurse from "../models/Nurse.js";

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

    // Check password (Note: currently using plaintext, consider bcrypt for production)
    if (user.password !== password) {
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

    res.status(200).json({
      message: "Login successful",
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
