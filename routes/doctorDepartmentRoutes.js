import express from "express";
import { list, create, toggle } from "../controllers/doctorDepartmentController.js";

const r = express.Router();
r.get("/", list);
r.post("/", create);
r.put("/:id/toggle", toggle);

export default r;
