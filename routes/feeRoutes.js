import express from "express";
import { getFees, createFee, updateFee, deleteFee } from "../controllers/feeController.js";

const router = express.Router();

router.route("/").get(getFees).post(createFee);
router.route("/:id").put(updateFee).delete(deleteFee);

export default router;
