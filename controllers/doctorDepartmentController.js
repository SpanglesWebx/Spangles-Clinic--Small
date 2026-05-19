import Dept from "../models/DoctorDepartment.js";

export const list = async (req, res) => {
  res.json(await Dept.find().sort({ createdAt: 1 }));
};

export const create = async (req, res) => {
  const d = await Dept.create({ name: req.body.name });
  res.json(d);
};

export const toggle = async (req, res) => {
  const d = await Dept.findById(req.params.id);
  if (!d) return res.status(404).json({ message: "Department not found" });
  d.status = d.status === "Active" ? "InActive" : "Active";
  await d.save();
  res.json(d);
};
