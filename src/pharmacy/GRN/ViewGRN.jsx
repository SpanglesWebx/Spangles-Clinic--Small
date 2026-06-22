import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { HiArrowLeft } from "react-icons/hi";
import { FiFileText, FiCalendar, FiBox, FiDollarSign } from "react-icons/fi";
import { theme } from "../../styles/theme";
import BackLink from "../../components/BackLink";



export default function ViewGRN() {
  const { id } = useParams();
  const [grn, setGrn] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGRN = async () => {
      try {
        const API = import.meta.env.VITE_API_URL;
        // The GRN uses the Purchases API backend
        const res = await fetch(`${API}/api/purchases/${id}`);
        if (!res.ok) {
          setGrn(null);
          setLoading(false);
          return;
        }
        const p = await res.json();
        
        // Map Purchase to GRN structure
        const poBase = p.purchaseOrderNo ? p.purchaseOrderNo.split('-')[1] : Math.floor(Math.random() * 10000);
        const mappedGRN = {
          _id: p._id,
          grnNumber: `GRN-${poBase}`,
          referencePO: p.purchaseOrderNo,
          supplier: p.supplierName || "Unknown",
          receivedDate: p.deliveryDate || p.createdAt,
          totalAmount: p.billAmount || 0,
          status: p.status === "Received" ? "Verified" : p.status === "Sent" ? "Pending" : "Draft",
          items: p.items || [],
          notes: p.notes || ""
        };
        
        setGrn(mappedGRN);
      } catch (err) {
        console.error("Failed to load GRN:", err);
        setGrn(null);
      }
      setLoading(false);
    };

    fetchGRN();
  }, [id]);

  const fmt = (d) =>
    d
      ? new Date(d).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "-";

  if (loading) return <div className="p-8 text-gray-600">Loading GRN details...</div>;
  if (!grn) return <div className="p-8 text-red-500">GRN not found</div>;

  return (
    <div className={theme.pageContainerScroll}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className={theme.pageTitle}>View GRN</h1>
        <div className="flex items-center gap-3">
          <Link to={`/pharmacy/grn/edit/${id}`} className={theme.btnPrimary}>
            Edit GRN
          </Link>
          <BackLink to="/pharmacy/grn">Back to GRN List</BackLink>
        </div>
      </div>

      {/* Combined Hero & Details Card */}
      <div className={`${theme.patientHeroCard} mb-6`}>
        <div className="absolute right-0 top-0 h-full w-[40%] bg-gradient-to-l from-[#e6f0fa] to-transparent opacity-60 pointer-events-none transform -skew-x-12 translate-x-10"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center w-full p-6">
          <div className="w-full md:w-[30%] flex items-center gap-6 mb-6 md:mb-0">
            <div className="w-20 h-20 rounded-md bg-white flex items-center justify-center overflow-hidden border border-gray-200 shrink-0 text-gray-400">
              <FiFileText className="w-10 h-10 text-[#2e37a4]" />
            </div>
            
            <div>
              <div className="flex items-center gap-3 mb-1">
                <span className={
                  grn.status === "Verified" ? theme.badgeGreen : 
                  grn.status === "Pending" ? theme.badgeYellow : theme.badgeRed
                }>
                  {grn.status}
                </span>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">{grn.grnNumber}</h2>
              <p className="text-gray-600 text-sm font-medium">
                PO Ref: <span className="text-[#2e37a4] font-bold">{grn.referencePO}</span>
              </p>
            </div>
          </div>

          <div className="w-full md:w-[70%] grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 md:border-l md:border-gray-200 md:pl-8">
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiBox className="text-gray-500" /> Supplier</p>
              <p className="text-[15px] font-bold text-gray-800">
                {grn.supplier}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiCalendar className="text-gray-500" /> Received Date</p>
              <p className="text-[14px] font-medium text-gray-800">{fmt(grn.receivedDate)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiDollarSign className="text-gray-500" /> Total Amount</p>
              <p className="text-[16px] font-bold text-[#2e37a4]">₹ {Number(grn.totalAmount || 0).toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Remarks</p>
              <p className="text-[13px] text-gray-600 leading-tight italic truncate max-w-xs">{grn.notes}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
        Received Items
      </h3>
      
      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Sl.No.</th>
                <th className={theme.th}>Product Code</th>
                <th className={theme.th}>Product Name</th>
                <th className={theme.th}>Batch No.</th>
                <th className={theme.th}>Expiry</th>
                <th className={theme.th}>Qty</th>
                <th className={theme.th}>Rate (₹)</th>
                <th className={theme.th}>GST %</th>
                <th className={`${theme.th} text-[#2e37a4]`}>Total (₹)</th>
              </tr>
            </thead>

            <tbody className={theme.tbody}>
              {grn.items && grn.items.length > 0 ? (
                grn.items.map((item, idx) => (
                  <tr key={idx} className={theme.tr}>
                    <td className={theme.td}>{idx + 1}</td>
                    <td className={`${theme.td} font-mono`}>{item.productCode}</td>
                    <td className={`${theme.td} ${theme.tdBold}`}>{item.productName}</td>
                    <td className={theme.td}>{item.batchNumber || item.batch || "-"}</td>
                    <td className={theme.td}>{fmt(item.expiryDate || item.expiry)}</td>
                    <td className={`${theme.td} ${theme.tdBold}`}>{item.totalQty || item.quantity || 0}</td>
                    <td className={theme.td}>{Number(item.purchasePrice || item.rate || 0).toFixed(2)}</td>
                    <td className={theme.td}>{item.gstPercent || item.gst || 0}%</td>
                    <td className={`${theme.td} font-bold text-[#2e37a4]`}>{Number(item.totalAmount || item.total || 0).toFixed(2)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center text-gray-500">
                    No items found for this GRN.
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
