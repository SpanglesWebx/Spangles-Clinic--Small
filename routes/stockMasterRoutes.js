import express from "express";
import {
  listCategories, addCategory, deleteCategory,
  listStrengths, addStrength, deleteStrength,
  listUnits, addUnit, deleteUnit,
  listGst, addGst, deleteGst
} from "../controllers/stockMasterController.js";

const router = express.Router();

router.get("/categories", listCategories);
router.post("/categories", addCategory);
router.delete("/categories/:id", deleteCategory);

router.get("/strengths", listStrengths);
router.post("/strengths", addStrength);
router.delete("/strengths/:id", deleteStrength);

router.get("/units", listUnits);
router.post("/units", addUnit);
router.delete("/units/:id", deleteUnit);

router.get("/gst", listGst);
router.post("/gst", addGst);
router.delete("/gst/:id", deleteGst);

export default router;
