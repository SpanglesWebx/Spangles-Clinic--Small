import express from "express";
import {
  getCatalog,
  addTestToCatalog,
  updateTestInCatalog,
  deleteTestFromCatalog
} from "../controllers/labCatalogController.js";

const router = express.Router();

router.route("/")
  .get(getCatalog)
  .post(addTestToCatalog);

router.route("/:id")
  .put(updateTestInCatalog)
  .delete(deleteTestFromCatalog);

export default router;
