import express from "express";
import { list, create, toggle, update } from "../controllers/roleController.js";

const router = express.Router();

router.get("/", list);
router.post("/", create);
router.put("/:id/toggle", toggle);
router.put("/:id", update);

export default router;
