import express from "express";
import {
  getHRMDesignations,
  createHRMDesignation,
  toggleHRMDesignationStatus,
  deleteHRMDesignation,
} from "../controllers/hrmDesignationController.js";

const router = express.Router();

router.get("/", getHRMDesignations);
router.post("/", createHRMDesignation);
router.put("/:id/toggle", toggleHRMDesignationStatus);
router.delete("/:id", deleteHRMDesignation);

export default router;
