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
  if (d.status === "InActive") {
    return res.status(400).json({ message: "Cannot unlock once locked" });
    }
    d.status = "InActive";
  await d.save();
  res.json(d);
};
