import express from "express";
import {
  getLabRequests,
  createLabRequest,
  updateLabRequest,
  updateLabTestResult,
  deleteLabRequest
} from "../controllers/labRequestController.js";

const router = express.Router();

router.route("/")
  .get(getLabRequests)
  .post(createLabRequest);

router.route("/:id")
  .put(updateLabRequest)
  .delete(deleteLabRequest);

router.route("/:id/tests/:testId")
  .put(updateLabTestResult);

export default router;
