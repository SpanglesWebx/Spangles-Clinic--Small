import Purchase from "../models/Purchase.js";
import SaleBill from "../models/SaleBill.js";
import Stock from "../models/Stock.js";

export const getProductReport = async (req, res) => {
  try {
    const reportMap = new Map();

    // 1. Process Purchases
    const purchases = await Purchase.find({ status: "Received" });
    purchases.forEach((p) => {
      p.items.forEach((item) => {
        const key = `${item.productCode}_${item.batchNumber}`;
        if (!reportMap.has(key)) {
          let units = item.unitsPerStrip || 1;
          reportMap.set(key, {
            productName: item.productName,
            productCode: item.productCode,
            batchNumber: item.batchNumber,
            unit: item.unit || item.unitsPerStrip || "-",
            expiryDate: item.expiryDate,
            supplierName: p.supplierName || p.supplier?.name || "-",
            purchaseQty: 0,
            soldQty: 0,
            purchaseRate: item.purchasePrice ? (item.purchasePrice / units) : 0,
            salesRate: item.tabletRate || item.salePrice || 0,
          });
        }
        const row = reportMap.get(key);
        row.purchaseQty += (item.totalQty || item.qty || 0);
      });
    });

    // 2. Process Sales
    const sales = await SaleBill.find({ status: "Saved" });
    sales.forEach((sb) => {
      sb.items.forEach((item) => {
        const key = `${item.productCode}_${item.batchNumber}`;
        if (!reportMap.has(key)) {
          reportMap.set(key, {
            productName: item.productName,
            productCode: item.productCode,
            batchNumber: item.batchNumber,
            unit: item.unit || item.unitsPerStrip || "-",
            expiryDate: item.expiryDate,
            supplierName: "-",
            purchaseQty: 0,
            soldQty: 0,
            purchaseRate: 0,
            salesRate: item.salesPrice || 0,
          });
        }
        const row = reportMap.get(key);
        row.soldQty += (item.quantity || 0);
        if (!row.salesRate) row.salesRate = item.salesPrice || 0;
      });
    });

    // 3. Process Stock (to get closing balance and add any direct stocks)
    const stocks = await Stock.find();
    stocks.forEach((stock) => {
      stock.batches.forEach((batch) => {
        const key = `${stock.productCode}_${batch.batchNumber}`;
        if (!reportMap.has(key)) {
          let units = stock.unitsPerStrip || 1;
          reportMap.set(key, {
            productName: stock.productName,
            productCode: stock.productCode,
            batchNumber: batch.batchNumber,
            unit: stock.unit || stock.unitsPerStrip || "-",
            expiryDate: batch.expiryDate,
            supplierName: "Direct Entry",
            purchaseQty: 0,
            soldQty: 0,
            purchaseRate: batch.purchasePrice ? (batch.purchasePrice / units) : 0,
            salesRate: batch.tabletRate || batch.salesPrice || 0,
          });
        }
        const row = reportMap.get(key);
        row.closingStock = batch.quantity || 0;
      });
    });

    // 4. Calculate final numbers
    const reportData = Array.from(reportMap.values()).map((row) => {
      const closingStock = row.closingStock !== undefined ? row.closingStock : 0;
      // Derived opening stock
      const openingStock = closingStock + row.soldQty - row.purchaseQty;

      const purchaseValue = row.purchaseQty * row.purchaseRate;
      const salesValue = row.soldQty * row.salesRate;
      const profit = row.soldQty * (row.salesRate - row.purchaseRate);

      return {
        ...row,
        closingStock,
        openingStock: openingStock > 0 ? openingStock : 0, // Prevents negative opening stock anomalies
        purchaseValue,
        salesValue,
        profit,
      };
    });

    // Sort by product name
    reportData.sort((a, b) => a.productName.localeCompare(b.productName));

    res.status(200).json(reportData);
  } catch (error) {
    console.error("Product Report Error:", error);
    res.status(500).json({ message: "Failed to generate product report" });
  }
};
