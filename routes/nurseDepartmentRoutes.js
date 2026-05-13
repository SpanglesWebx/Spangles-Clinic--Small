import express from "express";
import { 
    getDepartments, 
    createDepartment, 
    toggleDepartmentStatus 
} from "../controllers/nurseController.js";

const router = express.Router();

router.get("/", getDepartments);
router.post("/", createDepartment);
router.put("/:id/toggle", toggleDepartmentStatus);

export default router;
