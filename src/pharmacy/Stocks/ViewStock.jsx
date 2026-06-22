import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { HiArrowLeft } from "react-icons/hi";
import { FiBox, FiLayers, FiAlertCircle } from "react-icons/fi";
import { theme } from "../../styles/theme";

const API = import.meta.env.VITE_API_URL;

const getTotalQuantity = (batches = []) =>
  batches.reduce((sum, b) => sum + (Number(b.quantity) || 0), 0);

export default function ViewStock() {
  const { id } = useParams();
  const [stock, setStock] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/stocks/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setStock(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  const fmt = (d) =>
    d
      ? new Date(d).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "-";

  if (loading) return <div className="p-8 text-gray-600">Loading...</div>;
  if (!stock) return <div className="p-8 text-red-500">Stock not found</div>;

  return (
    <div className={theme.pageContainerScroll}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className={theme.pageTitle}>View Stock</h1>
        <Link to="/pharmacy/stocks" className="inline-flex items-center text-sm font-semibold text-gray-600 hover:text-[#2e37a4] transition-colors bg-white px-3 py-1.5 rounded border border-gray-200">
          <HiArrowLeft className="mr-2 text-lg" /> Back to Stocks
        </Link>
      </div>

      {/* Combined Hero & Details Card */}
      <div className={`${theme.patientHeroCard} mb-6`}>
        <div className="absolute right-0 top-0 h-full w-[40%] bg-gradient-to-l from-[#e6f0fa] to-transparent opacity-60 pointer-events-none transform -skew-x-12 translate-x-10"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center w-full p-6">
          <div className="w-full md:w-[30%] flex items-center gap-6 mb-6 md:mb-0">
            <div className="w-20 h-20 rounded-md bg-white flex items-center justify-center overflow-hidden border border-gray-200 shrink-0 text-gray-400">
              <FiBox className="w-10 h-10" />
            </div>
            
            <div>
              <div className="flex items-center gap-3 mb-1">
                <p className="text-sm font-medium text-[#2e37a4]">#{stock.productCode}</p>
                <span className={stock.category ? theme.badgeBlue : theme.badgeGray}>
                  {stock.category || "Uncategorized"}
                </span>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">{stock.productName}</h2>
              <p className="text-gray-600 text-sm font-medium">
                {stock.genericName || "No generic name specified"}
              </p>
            </div>
          </div>

          <div className="w-full md:w-[70%] grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 md:border-l md:border-gray-200 md:pl-8">
            <div>
              <p className="text-xs text-gray-400 mb-1">Total Quantity</p>
              <p className="text-[16px] font-bold text-[#2e37a4]">
                {getTotalQuantity(stock.batches)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Units Per Strip</p>
              <p className="text-[14px] font-medium text-gray-800">{stock.unitsPerStrip || "-"}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">HSN Code</p>
              <p className="text-[14px] font-medium text-gray-800">{stock.hsnCode || "-"}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiAlertCircle className="text-orange-500" /> Low Stock Alert</p>
              <p className="text-[14px] font-medium text-gray-800">{stock.lowStock || "-"}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Batch Table */}
      <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
        Batch Tracking
      </h3>
      
      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Sl.No.</th>
                <th className={theme.th}>Batch No.</th>
                <th className={theme.th}>Expiry Date</th>
                <th className={theme.th}>Qty</th>
                <th className={theme.th}>GST</th>
                <th className={theme.th}>Purchase Rate</th>
                <th className={theme.th}>MRP</th>
                <th className={theme.th}>Sale / Strip</th>
                <th className={`${theme.th} text-[#2e37a4]`}>Tablet Price</th>
                <th className={theme.th}>Status</th>
              </tr>
            </thead>

            <tbody className={theme.tbody}>
              {stock.batches && stock.batches.filter(b => b && b.batchNumber).length > 0 ? (
                stock.batches
                  .filter(b => b && b.batchNumber)
                  .map((b, idx) => {
                    
                    return (
                      <tr key={idx} className={theme.tr}>
                        <td className={theme.td}>{idx + 1}</td>
                        <td className={`${theme.td} ${theme.tdBold}`}>{b.batchNumber}</td>
                        <td className={theme.td}>{fmt(b.expiryDate)}</td>
                        <td className={`${theme.td} ${theme.tdBold}`}>{b.quantity}</td>
                        <td className={theme.td}>{b.gstPercent}%</td>
                        <td className={theme.td}>₹ {Number(b.purchasePrice || 0).toFixed(2)}</td>
                        <td className={theme.td}>₹ {Number(b.mrp || 0).toFixed(2)}</td>
                        <td className={theme.td}>₹ {Number(b.salesPrice || 0).toFixed(2)}</td>
                        <td className={`${theme.td} font-bold text-[#2e37a4]`}>₹ {Number(b.tabletRate || 0).toFixed(2)}</td>
                        <td className={theme.td}>
                          <span className={b.status === "Active" ? theme.badgeGreen : theme.badgeRed}>
                            {b.status || "Active"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
              ) : (
                <tr>
                  <td colSpan="10" className="px-4 py-8 text-center text-gray-500">
                    No active batches found for this product.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
