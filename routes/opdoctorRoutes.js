import express from "express";
import Appointment from "../models/Appointment.js";

const router = express.Router();
router.get("/ping", (req, res) => res.json({ ok: true, msg: "OP Doctor route is working" }));

// 1️⃣ MUST BE FIRST
router.get("/patient/:patientId", async (req, res) => {
  try {
    const { patientId } = req.params;

    const list = await Appointment.find({
      "patient.patientId": patientId
    }).sort({ appointmentDate: -1 });

    res.json(list);
  } catch (err) {
    console.error("opdoctor/patient error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});


// 2️⃣ PUT THIS AFTER
router.get("/:doctorId", async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;

    if (!doctorId || !date) {
      return res.status(400).json({ message: "doctorId and date required" });
    }

    const start = new Date(date + "T00:00:00.000Z");
    const end = new Date(date + "T23:59:59.999Z");

    const query = {
      appointmentDate: { $gte: start, $lte: end }
    };

    if (doctorId !== "all") {
      query["doctor.doctorId"] = doctorId;
    }

    const list = await Appointment.find(query).sort({ tokenNo: 1 });

    res.json(list);
  } catch (err) {
    console.error("opdoctor/day error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

export default router;
