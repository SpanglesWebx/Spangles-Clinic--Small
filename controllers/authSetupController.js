import nodemailer from "nodemailer";
import Otp from "../models/Otp.js";
import Doctor from "../models/Doctor.js";
import Nurse from "../models/Nurse.js";
import OtherStaff from "../models/OtherStaff.js";
import Staff from "../models/Staff.js";
import bcrypt from "bcryptjs";
import { isEmailUnique } from "../utils/emailValidation.js";

// Helper to configure email transporter
const getTransporter = async () => {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      let transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_SECURE === "true", // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER.trim(),
          pass: process.env.SMTP_PASS.trim(),
        },
      });
      // Test the credentials to make sure they work
      await transporter.verify();
      return { transporter, isTest: false };
    } catch (err) {
      console.log(`[SMTP Warning] Invalid real credentials, falling back to Ethereal Test Account...`);
    }
  }
  
  // Fallback to Ethereal account for testing
  let testAccount = await nodemailer.createTestAccount();
  return {
    transporter: nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    }),
    isTest: true
  };
};

export const checkEmail = async (req, res) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ message: "Email is required" });
  try {
    const unique = await isEmailUnique(email);
    res.json({ unique });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 1. Send OTP
export const sendOtp = async (req, res) => {
  const { email, flowType } = req.body;

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  try {
    // Check if the email belongs to a valid registered user across all staff collections
    let user = await Doctor.findOne({ email });
    if (!user) user = await Nurse.findOne({ email });
    if (!user) user = await OtherStaff.findOne({ email });
    if (!user) user = await Staff.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "No account found with this email. Please contact the administrator." });
    }

    // Check if user has already set up their account
    if (flowType === "setup") {
      const isAlreadySetup = user.password && user.password.startsWith("$2");
      if (isAlreadySetup) {
        return res.status(400).json({ message: "This email address is already registered. Please use a different email address." });
      }
    }

    // Generate a 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Save to OTP collection (upsert based on email)
    await Otp.findOneAndUpdate(
      { email },
      { otp, createdAt: Date.now() },
      { upsert: true, new: true }
    );

    const config = await getTransporter();
    
    if (config && config.transporter) {
      let info = await config.transporter.sendMail({
        from: config.isTest ? '"Test Sender" <test@example.com>' : `"Clinic Management System" <${process.env.SMTP_USER}>`,
        to: email,
        subject: "Your Account Activation OTP",
        text: `Hello, your OTP for account activation is: ${otp}. It will expire in 5 minutes.`,
        html: `<h3>Hello,</h3><p>Your OTP for account activation is: <strong>${otp}</strong>.</p><p>It will expire in 5 minutes.</p>`,
      });

      console.log(`[AUTH] Sent real OTP to ${email}`);
      
      if (config.isTest) {
        console.log(`\n================================`);
        console.log(`[AUTH DEVELOPMENT] OTP for ${email} is: ${otp}`);
        console.log(`[TEST EMAIL URL]: ${nodemailer.getTestMessageUrl(info)}`);
        console.log(`Click the link above to view the email in your browser.`);
        console.log(`================================\n`);
      }
    }

    res.status(200).json({ message: "OTP sent successfully" });
  } catch (error) {
    console.error("Send OTP Error:", error);
    res.status(500).json({ message: "Failed to send OTP" });
  }
};

// 2. Verify OTP
export const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ message: "Email and OTP are required" });
  }

  try {
    const record = await Otp.findOne({ email });

    if (!record) {
      return res.status(400).json({ message: "OTP expired or not found" });
    }

    if (record.otp !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    res.status(200).json({ message: "OTP verified successfully" });
  } catch (error) {
    console.error("Verify OTP Error:", error);
    res.status(500).json({ message: "Failed to verify OTP" });
  }
};

// 3. Setup Account
export const setupAccount = async (req, res) => {
  const { email, newUsername, newPassword } = req.body;

  if (!email || !newUsername || !newPassword) {
    return res.status(400).json({ message: "Email, new username, and new password are required" });
  }

  try {
    // Verify that the username isn't already taken by SOMEONE ELSE
    const userExists = async (username, email) => {
      const doc = await Doctor.findOne({ username, email: { $ne: email } });
      if (doc) return true;
      const nur = await Nurse.findOne({ username, email: { $ne: email } });
      if (nur) return true;
      const os = await OtherStaff.findOne({ username, email: { $ne: email } });
      if (os) return true;
      const stf = await Staff.findOne({ username, email: { $ne: email } });
      if (stf) return true;
      return false;
    };

    const usernameExists = await userExists(newUsername, email);
    if (usernameExists) {
      return res.status(400).json({ message: "Username is already taken" });
    }

    // Find the user by email and update credentials
    let user = await Doctor.findOne({ email });
    let roleType = "Doctor";
    let model = Doctor;

    if (!user) {
      user = await Nurse.findOne({ email });
      roleType = "Nurse";
      model = Nurse;
    }
    if (!user) {
      user = await OtherStaff.findOne({ email });
      roleType = "OtherStaff";
      model = OtherStaff;
    }
    if (!user) {
      user = await Staff.findOne({ email });
      roleType = "Staff";
      model = Staff;
    }

    if (!user) {
      return res.status(404).json({ message: "Account not found for setup" });
    }

    // Hash the password securely
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update the credentials
    await model.findOneAndUpdate(
      { email },
      { username: newUsername, password: hashedPassword }, 
      { new: true }
    );

    // Delete the OTP record so it can't be reused
    await Otp.deleteOne({ email });

    res.status(200).json({ message: "Account setup successful! You can now log in." });
  } catch (error) {
    console.error("Setup Account Error:", error);
    res.status(500).json({ message: "Failed to setup account" });
  }
};

// 4. Reset Password
export const resetPassword = async (req, res) => {
  const { email, newPassword } = req.body;

  if (!email || !newPassword) {
    return res.status(400).json({ message: "Email and new password are required" });
  }

  try {
    // Find the user by email
    let user = await Doctor.findOne({ email });
    let model = Doctor;

    if (!user) {
      user = await Nurse.findOne({ email });
      model = Nurse;
    }
    if (!user) {
      user = await OtherStaff.findOne({ email });
      model = OtherStaff;
    }
    if (!user) {
      user = await Staff.findOne({ email });
      model = Staff;
    }

    if (!user) {
      return res.status(404).json({ message: "Account not found for password reset" });
    }

    // Hash the password securely
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update the credentials
    await model.findOneAndUpdate(
      { email },
      { password: hashedPassword }, 
      { new: true }
    );

    // Delete the OTP record so it can't be reused
    await Otp.deleteOne({ email });

    res.status(200).json({ message: "Password reset successful! You can now log in with your new password." });
  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({ message: "Failed to reset password" });
  }
};
