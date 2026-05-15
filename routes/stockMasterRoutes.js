import express from "express";
import {
  listCategories, addCategory, deleteCategory,
  listStrengths, addStrength, deleteStrength,
  listUnits, addUnit, deleteUnit,
  listGst, addGst, deleteGst,
  listGenericNames, addGenericName, deleteGenericName,
  listHsnCodes, addHsnCode, deleteHsnCode,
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

router.get("/gst", listGst);
router.post("/gst", addGst);
router.delete("/gst/:id", deleteGst);

router.get("/generic-names", listGenericNames);
router.post("/generic-names", addGenericName);
router.delete("/generic-names/:id", deleteGenericName);

router.get("/hsn-codes", listHsnCodes);
router.post("/hsn-codes", addHsnCode);
router.delete("/hsn-codes/:id", deleteHsnCode);

export default router;
