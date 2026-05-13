// // backend/controllers/opdoctorController.js

// import Appointment from "../models/Appointment.js";

// export const listDoctorAppointments = async (req, res) => {
//   try {
//     const { doctorId } = req.params;
//     const { date } = req.query;

//     if (!doctorId)
//       return res.status(400).json({ message: "doctorId required" });

//     if (!date)
//       return res.status(400).json({ message: "date required" });

//     // Convert date to day range
//     const start = new Date(date + "T00:00:00.000Z");
//     const end = new Date(date + "T23:59:59.999Z");

//     const list = await Appointment.find({
//       "doctor.doctorId": doctorId,
//       appointmentDate: { $gte: start, $lte: end },
//     }).sort({ createdAt: -1 });

//     res.json(list);
//   } catch (e) {
//     res.status(500).json({ message: e.message });
//   }
// };
