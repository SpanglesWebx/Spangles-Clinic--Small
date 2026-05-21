import Designation from "../models/Designation.js";

export const list = async (req, res) => {
  res.json(await Designation.find().sort({ createdAt: 1 }));
};

export const create = async (req, res) => {
  try {
    const d = await Designation.create({ name: req.body.name });
    res.json(d);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "Designation already exists." });
    }
    res.status(500).json({ message: "Server error." });
  }
};

export const toggle = async (req, res) => {
  const d = await Designation.findById(req.params.id);
  if (!d) return res.status(404).json({ message: "Designation not found" });
  d.status = d.status === "Active" ? "InActive" : "Active";
  await d.save();
  res.json(d);
};
