import LabRequest from "../models/LabRequest.js";
import IPRecord from "../models/IPRecord.js";

export const getLabRequests = async (req, res) => {
  try {
    const requests = await LabRequest.find().sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: "Error fetching lab requests", error: err.message });
  }
};

export const createLabRequest = async (req, res) => {
  try {
    const newRequest = new LabRequest(req.body);
    const savedRequest = await newRequest.save();
    res.status(201).json(savedRequest);
  } catch (err) {
    res.status(500).json({ message: "Error creating lab request", error: err.message });
  }
};

export const updateLabRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await LabRequest.findByIdAndUpdate(id, req.body, { new: true });

    // Sync back to IPRecord if it's an IP lab request
    if (updated && updated.importedId && updated.importedId.startsWith("IPREC-")) {
      const parts = updated.importedId.split("-");
      // Format: IPREC - IP - 1001 - <testId> (if ipNumber has a hyphen like IP-1001)
      // Actually split might be problematic if ipNumber has hyphens.
      // Better to extract testId which is the last part.
      const testId = parts.pop();
      const ipNumber = parts.slice(1).join("-");

      try {
        await IPRecord.updateOne(
          { ipNumber, "labRequests._id": testId },
          { 
            $set: { 
              "labRequests.$.status": updated.status === "Resulted" || updated.status === "Completed" ? "Completed" : updated.status,
              "labRequests.$.results": updated.resultValue || updated.results || "Done"
            } 
          }
        );
      } catch (err) {
        console.error("Error syncing lab result to IPRecord", err);
      }
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: "Error updating lab request", error: err.message });
  }
};

export const updateLabTestResult = async (req, res) => {
  try {
    const { id, testId } = req.params;
    const { status, results } = req.body; // updated test data

    const labReq = await LabRequest.findById(id);
    if (!labReq) {
      return res.status(404).json({ message: "Lab request not found" });
    }

    const testIndex = labReq.tests.findIndex(t => t._id.toString() === testId);
    if (testIndex !== -1) {
      if (status) labReq.tests[testIndex].status = status;
      if (results) labReq.tests[testIndex].results = results;
      
      // Update overall status if all tests are completed
      const allCompleted = labReq.tests.every(t => t.status === "Completed");
      if (allCompleted) {
        labReq.status = "Completed";
      } else {
        labReq.status = "Results Entered";
      }

      await labReq.save();
      res.json(labReq);
    } else {
      res.status(404).json({ message: "Test not found in this request" });
    }
  } catch (err) {
    res.status(500).json({ message: "Error updating lab test results", error: err.message });
  }
};

export const deleteLabRequest = async (req, res) => {
  try {
    const deleted = await LabRequest.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Lab request not found" });
    res.status(200).json({ message: "Lab request deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting lab request", error: err.message });
  }
};
