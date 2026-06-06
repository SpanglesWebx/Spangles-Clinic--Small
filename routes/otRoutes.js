import express from "express";
import {
  getOTRecords,
  getOTRecordById,
  createOTRecord,
  updateOTRecord,
  deleteOTRecord,
} from "../controllers/otController.js";

const router = express.Router();

router.get("/", getOTRecords);
router.get("/:id", getOTRecordById);
router.post("/", createOTRecord);
router.put("/:id", updateOTRecord);
router.delete("/:id", deleteOTRecord);

export default router;
