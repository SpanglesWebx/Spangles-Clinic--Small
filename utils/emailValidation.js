import Doctor from "../models/Doctor.js";
import Nurse from "../models/Nurse.js";
import OtherStaff from "../models/OtherStaff.js";
import Staff from "../models/Staff.js";

/**
 * Checks if the given email is completely unique across all staff collections.
 * @param {string} email - The email to check
 * @param {string} currentUserId - (Optional) The database _id of the user being updated, to ignore their own email.
 * @returns {Promise<boolean>} True if unique, false otherwise.
 */
export const isEmailUnique = async (email, currentUserId = null) => {
  if (!email) return true; // If no email is provided, nothing to validate for uniqueness

  const emailRegex = new RegExp(`^${email}$`, 'i');

  const query = { email: emailRegex };
  if (currentUserId) {
    query._id = { $ne: currentUserId };
  }

  const doctor = await Doctor.findOne(query);
  if (doctor) return false;

  const nurse = await Nurse.findOne(query);
  if (nurse) return false;

  const otherStaff = await OtherStaff.findOne(query);
  if (otherStaff) return false;

  const staff = await Staff.findOne(query);
  if (staff) return false;

  return true;
};
