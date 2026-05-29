import Dept from "../models/Department.js";
import Counter from "../models/Counter.js";

const getNextSequence = async (name) => {
  const counter = await Counter.findOneAndUpdate(
    { key: name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
};

export const list = async (req, res) => {
  const depts = await Dept.find().sort({ createdAt: 1 });
  
  // Auto-backfill missing departmentIds
  for (let d of depts) {
    if (!d.departmentId) {
      const seq = await getNextSequence("department");
      const newId = `D${seq.toString().padStart(3, "0")}`;
      d.departmentId = newId;
      await Dept.updateOne({ _id: d._id }, { departmentId: newId });
    }
  }
  
  res.json(depts);
};

export const create = async (req, res) => {
  try {
    const seq = await getNextSequence("department");
    const deptId = `D${seq.toString().padStart(3, "0")}`;
    const d = await Dept.create({ departmentId: deptId, name: req.body.name });
    res.json(d);
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: "Department already exists" });
    res.status(500).json({ message: "Server error" });
  }
};

export const toggle = async (req, res) => {
  const d = await Dept.findById(req.params.id);
  if (!d) return res.status(404).json({ message: "Department not found" });
  d.status = d.status === "Active" ? "InActive" : "Active";
  await d.save();
  res.json(d);
};
