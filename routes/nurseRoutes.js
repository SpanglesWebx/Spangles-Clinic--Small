import express from "express";
import Nurse from "../models/Nurse.js";
import {
  getNextNurseId,
  createNurse,
  listNurses,
  getCounts,
  getNurse,
  updateNurse,
  deleteNurse,
} from "../controllers/nurseController.js";
import upload from "../middleware/uploadNurseImage.js";

const router = express.Router();

router.get("/next-id", getNextNurseId);
router.get("/", listNurses);
router.get("/count", getCounts);

router.get("/names", async (_req, res) => {
  try {
    const rows = await Nurse.find({ status: "Active" }, "nurseName designation workingTimings status");
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/:id", getNurse);
router.post("/", upload.single("profileImage"), createNurse);
router.put("/:id", upload.single("profileImage"), updateNurse);
router.delete("/:id", deleteNurse);

export default router;
