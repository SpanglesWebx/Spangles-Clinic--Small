import FeeMaster from "../models/FeeMaster.js";

// @desc    Get all fees
// @route   GET /api/fees
export const getFees = async (req, res) => {
  try {
    const fees = await FeeMaster.find().sort({ createdAt: -1 });
    res.status(200).json(fees);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Create a fee
// @route   POST /api/fees
export const createFee = async (req, res) => {
  try {
    const { name, type, amount, status } = req.body;

    // Check if exists
    const exists = await FeeMaster.findOne({ name });
    if (exists) {
      return res.status(400).json({ message: "Fee with this name already exists" });
    }

    const newFee = new FeeMaster({
      name,
      type,
      amount,
      status
    });

    const savedFee = await newFee.save();
    res.status(201).json(savedFee);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Update a fee
// @route   PUT /api/fees/:id
export const updateFee = async (req, res) => {
  try {
    const { name, type, amount, status } = req.body;

    const fee = await FeeMaster.findById(req.params.id);
    if (!fee) {
      return res.status(404).json({ message: "Fee not found" });
    }

    fee.name = name || fee.name;
    fee.type = type || fee.type;
    fee.amount = amount !== undefined ? amount : fee.amount;
    fee.status = status || fee.status;

    const updatedFee = await fee.save();
    res.status(200).json(updatedFee);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Delete a fee
// @route   DELETE /api/fees/:id
export const deleteFee = async (req, res) => {
  try {
    const fee = await FeeMaster.findByIdAndDelete(req.params.id);
    if (!fee) {
      return res.status(404).json({ message: "Fee not found" });
    }
    res.status(200).json({ message: "Fee removed" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
