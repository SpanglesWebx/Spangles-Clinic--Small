import express from "express";
import {
  listCategories, addCategory, deleteCategory,
  listStrengths, addStrength, deleteStrength,
  listUnits, addUnit, deleteUnit,
} from "../controllers/stockController.js";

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

export default router;
