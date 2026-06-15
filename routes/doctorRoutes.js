import express from "express";
// import multer from "multer";
import Doctor from "../models/Doctor.js";
import {
  getNextDoctorId,
  createDoctor,
  listDoctors,
  getCounts,
  getDoctor,
  updateDoctor,
  deleteDoctor,
  photo,
} from "../controllers/doctorController.js";

const router = express.Router();
import upload from "../middleware/uploadDoctorImage.js";

// ✅ Route order matters!

router.get("/next-id", getNextDoctorId);
router.get("/", listDoctors);
router.get("/count", getCounts);

// ✅ keep custom routes BEFORE any "/:id" match
// router.get("/names", async (_req, res) => {
//   try {
//     const docs = await Doctor.find(
//       { status: "Active" }, // optional: only active doctors
//       "doctorName department workingTimings status"
//     );
//     res.json(docs);
//   } catch (err) {
//     console.error("Error fetching doctor names:", err);
//     res.status(500).json({ message: err.message });
//   }
// });

router.get("/names", async (_req, res) => {
  try {
    const docs = await Doctor.find(
      { status: "Active" },
      "doctorId doctorName department workingTimings status consultationFee surgeryFeePerCase anesthesiaFeePerCase"
    );
    res.json(docs);
  } catch (err) {
    console.error("Error fetching doctor names:", err);
    res.status(500).json({ message: err.message });
  }
});



router.get("/:id/slots", async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: "Date required" });

    const d = await Doctor.findById(req.params.id).lean();
    if (!d) return res.status(404).json({ message: "Doctor not found" });

    const target = new Date(date);
    const dayName = target.toLocaleDateString("en-US", { weekday: "long" });

    const dayTiming = d.workingTimings.find((t) => t.day === dayName);
    if (!dayTiming || dayTiming.status !== "Working" || !dayTiming.slots?.length)
      return res.json({ available: false, message: "Doctor not available on this day" });

    // filter expired slots for today
    const today = new Date();
    let slots = [...dayTiming.slots];
    if (target.toDateString() === today.toDateString()) {
      const nowMins = today.getHours() * 60 + today.getMinutes();
      slots = slots.filter((s) => {
        const [h, m] = s.to.split(":").map(Number);
        return h * 60 + m > nowMins;
      });
      if (!slots.length)
        return res.json({ available: false, message: "Today's slots are over" });
    }

    res.json({ available: true, slots });
  } catch (err) {
    console.error("Error fetching doctor slots:", err);
    res.status(500).json({ message: err.message });
  }
});

// ✅ keep dynamic routes LAST
router.get("/:id", getDoctor);

router.post("/", upload.single("profileImage"), createDoctor);
router.put("/:id", upload.single("profileImage"), updateDoctor);
router.delete("/:id", deleteDoctor);

export default router;
