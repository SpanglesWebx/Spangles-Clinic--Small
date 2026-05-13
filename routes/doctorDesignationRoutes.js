import express from "express";
import { 
    getDesignations, 
    createDesignation, 
    toggleDesignationStatus 
} from "../controllers/doctorDesignationController.js";

const router = express.Router();

router.get("/", getDesignations);
router.post("/", createDesignation);
router.put("/:id/toggle", toggleDesignationStatus);

export default router;
