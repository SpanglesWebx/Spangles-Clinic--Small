import express from "express";
import { list, create, toggle } from "../controllers/wardController.js";

const router = express.Router();

router.get("/", list);
router.post("/", create);
router.put("/:id/toggle", toggle);

export default router;
