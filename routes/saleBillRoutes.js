import express from "express";
import {
  createSaleBill,
  listSaleBills,
  getSaleBill,
  todaySummary,
} from "../controllers/saleBillController.js";

const router = express.Router();

router.get("/",             listSaleBills);
router.get("/today-summary", todaySummary);
router.get("/:id",          getSaleBill);
router.post("/",            createSaleBill);

export default router;
