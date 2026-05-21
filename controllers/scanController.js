import { ScanCatalog, ScanRequest } from "../models/Scan.js";

// --- SCAN CATALOG ---

export const createScanCatalog = async (req, res) => {
  try {
    const newCatalog = new ScanCatalog(req.body);
    const savedCatalog = await newCatalog.save();
    res.status(201).json(savedCatalog);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getScanCatalogs = async (req, res) => {
  try {
    const catalogs = await ScanCatalog.find().sort({ createdAt: -1 });
    res.status(200).json(catalogs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateScanCatalog = async (req, res) => {
  try {
    const updated = await ScanCatalog.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: "Scan Catalog not found" });
    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteScanCatalog = async (req, res) => {
  try {
    const deleted = await ScanCatalog.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Scan Catalog not found" });
    res.status(200).json({ message: "Scan Catalog deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- SCAN REQUESTS ---

export const createScanRequest = async (req, res) => {
  try {
    const newRequest = new ScanRequest(req.body);
    const savedRequest = await newRequest.save();
    res.status(201).json(savedRequest);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getScanRequests = async (req, res) => {
  try {
    const requests = await ScanRequest.find().sort({ requestedDate: -1 });
    res.status(200).json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateScanRequest = async (req, res) => {
  try {
    const updated = await ScanRequest.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: "Scan Request not found" });
    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteScanRequest = async (req, res) => {
  try {
    const deleted = await ScanRequest.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Scan Request not found" });
    res.status(200).json({ message: "Scan Request deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
