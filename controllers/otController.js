import OTRecord from "../models/OTRecord.js";

export const getOTRecords = async (req, res) => {
  try {
    const records = await OTRecord.find().sort({ surgeryDate: -1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getOTRecordById = async (req, res) => {
  try {
    const record = await OTRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ message: "Record not found" });
    res.json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createOTRecord = async (req, res) => {
  try {
    const record = new OTRecord(req.body);
    const saved = await record.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateOTRecord = async (req, res) => {
  try {
    const updated = await OTRecord.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: "Record not found" });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteOTRecord = async (req, res) => {
  try {
    const deleted = await OTRecord.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Record not found" });
    res.json({ message: "Deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
