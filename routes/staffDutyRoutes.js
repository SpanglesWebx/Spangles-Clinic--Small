import express from "express";
import { getStaffDutyStore, syncStaffDutyStore } from "../controllers/staffDutyController.js";

const router = express.Router();

router.get("/", getStaffDutyStore);
router.post("/sync", syncStaffDutyStore);

export default router;
