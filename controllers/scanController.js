import { ScanCatalog, ScanBill } from "../models/Scan.js";
import IPRecord from "../models/IPRecord.js";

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

// --- SCAN BILLS ---

export const createScanBill = async (req, res) => {
  try {
    const newBill = new ScanBill(req.body);
    const savedBill = await newBill.save();
    res.status(201).json(savedBill);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getScanBills = async (req, res) => {
  try {
    const bills = await ScanBill.find().sort({ requestedDate: -1 });
    res.status(200).json(bills);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateScanBill = async (req, res) => {
  try {
    const updated = await ScanBill.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: "Scan Bill not found" });

    // Sync back to IPRecord if it's an IP scan request
    if (updated.importedId && updated.importedId.startsWith("IPREC-")) {
      const parts = updated.importedId.split("-");
      const testId = parts.pop();
      const ipNumber = parts.slice(1).join("-");

      try {
        await IPRecord.updateOne(
          { ipNumber, "labRequests._id": testId },
          { 
            $set: { 
              "labRequests.$.status": updated.status === "Report Generated" ? "Completed" : updated.status,
              "labRequests.$.results": updated.reportUrl || updated.reportNotes || "Done"
            } 
          }
        );
      } catch (err) {
        console.error("Error syncing scan result to IPRecord", err);
      }
    }

    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteScanBill = async (req, res) => {
  try {
    const deleted = await ScanBill.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Scan Bill not found" });
    res.status(200).json({ message: "Scan Bill deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
