import StockCategory from "../models/StockCategory.js";
import StockStrength from "../models/StockStrength.js";
import StockUnit from "../models/StockUnit.js";
import StockGst from "../models/StockGst.js";

/* CATEGORY */
export const listCategories = async (_, res) =>
  res.json(await StockCategory.find().sort({ name: 1 }));

export const addCategory = async (req, res) =>
  res.status(201).json(await StockCategory.create({ name: req.body.name }));

export const deleteCategory = async (req, res) =>
  res.json(await StockCategory.findByIdAndDelete(req.params.id));

/* STRENGTH */
export const listStrengths = async (_, res) =>
  res.json(await StockStrength.find());

export const addStrength = async (req, res) =>
  res.status(201).json(await StockStrength.create({ value: req.body.value }));

export const deleteStrength = async (req, res) =>
  res.json(await StockStrength.findByIdAndDelete(req.params.id));

/* UNIT */
export const listUnits = async (_, res) =>
  res.json(await StockUnit.find().sort({ name: 1 }));

export const addUnit = async (req, res) =>
  res.status(201).json(await StockUnit.create({ name: req.body.name }));

export const deleteUnit = async (req, res) =>
  res.json(await StockUnit.findByIdAndDelete(req.params.id));

/* GST */
export const listGst = async (_, res) =>
  res.json(await StockGst.find().sort({ percent: 1 }));

export const addGst = async (req, res) =>
  res.status(201).json(await StockGst.create({ percent: req.body.percent }));

export const deleteGst = async (req, res) =>
  res.json(await StockGst.findByIdAndDelete(req.params.id));
