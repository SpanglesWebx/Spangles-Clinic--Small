import DoctorDesignation from "../models/DoctorDesignation.js";

export const getDesignations = async (req, res) => {
    try {
        const desigs = await DoctorDesignation.find().sort({ createdAt: -1 });
        res.json(desigs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const createDesignation = async (req, res) => {
    try {
        const { name } = req.body;
        const desig = await DoctorDesignation.create({ name });
        res.status(201).json(desig);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

export const toggleDesignationStatus = async (req, res) => {
    try {
        const desig = await DoctorDesignation.findById(req.params.id);
        if (!desig) return res.status(404).json({ message: "Not found" });
        
        desig.status = desig.status === "Active" ? "Inactive" : "Active";
        await desig.save();
        res.json(desig);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
