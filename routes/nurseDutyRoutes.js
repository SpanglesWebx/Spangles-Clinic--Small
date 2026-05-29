import express from "express";
import { getNurseDutyStore, syncNurseDutyStore } from "../controllers/nurseDutyController.js";

const router = express.Router();

router.get("/", getNurseDutyStore);
router.post("/sync", syncNurseDutyStore);

export default router;
