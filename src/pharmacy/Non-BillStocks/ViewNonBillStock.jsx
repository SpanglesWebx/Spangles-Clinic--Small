import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { HiPlus, HiArrowLeft } from "react-icons/hi";
import { FiBox, FiAlertCircle } from "react-icons/fi";
import { theme } from "../../styles/theme";

const API = import.meta.env.VITE_API_URL;

export default function ViewNonBillStock() {
  const { id } = useParams();
  const [stock, setStock] = useState(null);
  const [allBatches, setAllBatches] = useState([]);
  const [addModal, setAddModal] = useState(false);
  const [batchForm, setBatchForm] = useState({
    batchNumber: "",
    expiryDate: "",
    stockedDate: new Date().toISOString().split('T')[0],
    purchasePrice: "",
    salesPrice: "",
    gstPercent: "",
    stripCount: "",
    quantity: "",
    mrp: ""
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusModal, setStatusModal] = useState(false);
  const [selectedBatchIdx, setSelectedBatchIdx] = useState(null);

  // Helper to show latest created first using a stable sort
  const sortBatches = (batches) => {
    return [...(batches || [])].sort((a, b) => {
      if (!a._id || !b._id) return 0;
      return b._id.localeCompare(a._id);
    });
  };

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API}/api/non-bill-stocks/${id}`);
        const data = await res.json();
        if (res.ok) {
          setStock(data);
          // FALLBACK: If batches array is missing, treat the document itself as the first batch
          if (data.batches && data.batches.length > 0) {
            setAllBatches(sortBatches(data.batches));
          } else if (data.batchNumber) {
            setAllBatches([{
              batchNumber: data.batchNumber,
              expiryDate: data.expiryDate,
              stockedDate: data.stockedDate,
              purchasePrice: data.purchasePrice,
              salesPrice: data.salesPrice,
              gstPercent: data.gstPercent,
              quantity: data.quantity,
              stripCount: data.stripCount,
              status: data.status || "Active",
              updatedAt: data.updatedAt // preserve timestamp for sorting
            }]);
          } else {
            setAllBatches([]);
          }
        }
      } catch (err) {
        console.error("Error fetching stock:", err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchDetails();
  }, [id]);

  useEffect(() => {
    if (stock) {
      const ups = Number(stock.unitsPerStrip || 0);
      const sc = Number(batchForm.stripCount || 0);
      setBatchForm(prev => ({
        ...prev,
        quantity: ups > 0 && sc > 0 ? String(ups * sc) : ""
      }));
    }
  }, [batchForm.stripCount, stock]);

  const blockInvalidChar = (e) => {
    if (!/[0-9.]/.test(e.key)) {
      e.preventDefault();
    }
    if (e.key === "." && e.target.value.includes(".")) {
      e.preventDefault();
    }
  };

  const handleAddBatch = async () => {
    if (!batchForm.batchNumber) return alert("Enter Batch Number");
    setSaving(true);
    try {
      const payload = {
        ...stock,
        ...batchForm,
        quantity: Number(batchForm.quantity || 0),
        purchasePrice: Number(batchForm.purchasePrice || 0),
        salesPrice: Number(batchForm.salesPrice || 0),
        mrp: Number(batchForm.mrp || 0),
        gstPercent: Number(batchForm.gstPercent || 0),
        stripCount: Number(batchForm.stripCount || 0),
        expiryDate: batchForm.expiryDate ? new Date(batchForm.expiryDate) : null,
        stockedDate: batchForm.stockedDate ? new Date(batchForm.stockedDate) : null,
        status: "Active"
      };

      const res = await fetch(`${API}/api/non-bill-stocks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const updatedStock = await res.json();
        setStock(updatedStock);
        setAllBatches(sortBatches(updatedStock.batches));
        setAddModal(false);
        setBatchForm({
          batchNumber: "",
          expiryDate: "",
          stockedDate: new Date().toISOString().split('T')[0],
          purchasePrice: "",
          salesPrice: "",
          gstPercent: "",
          stripCount: "",
          quantity: "",
          mrp: ""
        });
      } else {
        const err = await res.json();
        alert(err.message || "Failed to add batch");
      }
    } catch (err) {
      alert("Network error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBatchStatus = (idx) => {
    setSelectedBatchIdx(idx);
    setStatusModal(true);
  };

  const confirmStatusUpdate = async (newStatus) => {
    if (selectedBatchIdx === null) return;
    try {
      setSaving(true);
      const newBatches = [...allBatches];
      const b = newBatches[selectedBatchIdx];
      newBatches[selectedBatchIdx] = { ...b, status: newStatus };

      const res = await fetch(`${API}/api/non-bill-stocks/${stock._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...stock, batches: newBatches }),
      });

      if (res.ok) {
        const updated = await res.json();
        setStock(updated);
        setAllBatches(sortBatches(updated.batches));
        setStatusModal(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };


  const fmt = (d) =>
    d
      ? new Date(d).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "-";

  const formatQty = (totalQty, ups) => {
    if (!totalQty) return "0";
    if (!ups || ups <= 1) return `${totalQty}`;
    
    const strips = Math.floor(totalQty / ups);
    const units = totalQty % ups;
    
    let parts = [];
    if (strips > 0) parts.push(`${strips} Strip${strips > 1 ? "s" : ""}`);
    if (units > 0) parts.push(`${units} Unit${units > 1 ? "s" : ""}`);
    
    return parts.length > 0 ? parts.join(" ") : "0";
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading stock details...</div>;
  if (!stock) return <div className="p-8 text-center text-red-500 font-medium">Stock record not found</div>;

  return (
    <div className={theme.pageContainerScroll}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className={theme.pageTitle}>View Non-Bill Stock</h1>
        <Link to="/pharmacy/non-bill-stocks" className="inline-flex items-center text-sm font-semibold text-gray-600 hover:text-[#2e37a4] transition-colors bg-white px-3 py-1.5 rounded border border-gray-200">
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
                {allBatches.reduce((acc, curr) => acc + Number(curr.quantity || 0), 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Unit</p>
              <p className="text-[14px] font-medium text-gray-800">{stock.unit || "-"}</p>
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

      {/* Batch Table Header */}
      <div className="flex items-center justify-between mt-8 mb-3">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          Batch Tracking
        </h3>
        <button 
          onClick={() => setAddModal(true)}
          className={theme.btnPrimary}
        >
          <HiPlus className="text-lg" /> Add New Batch
        </button>
      </div>

      {/* Batch Table Container */}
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
                <th className={theme.th}>Sales Price</th>
                <th className={`${theme.th} text-[#2e37a4]`}>Price Per Unit</th>
                <th className={theme.th}>Status</th>
              </tr>
            </thead>

            <tbody className={theme.tbody}>
              {allBatches.length > 0 ? (
                allBatches.map((b, idx) => (
                  <tr key={idx} className={theme.tr}>
                    <td className={theme.td}>{idx + 1}</td>
                    <td className={`${theme.td} ${theme.tdBold}`}>{b.batchNumber || ""}</td>
                    <td className={theme.td}>{fmt(b.expiryDate)}</td>
                    <td className={`${theme.td} ${theme.tdBold}`}>{formatQty(b.quantity, stock.unitsPerStrip)}</td>
                    <td className={theme.td}>{b.gstPercent != null ? `${b.gstPercent}%` : ""}</td>
                    <td className={theme.td}>₹ {b.purchasePrice ? Number(b.purchasePrice).toFixed(2) : ""}</td>
                    <td className={theme.td}>₹ {b.mrp ? Number(b.mrp).toFixed(2) : ""}</td>
                    <td className={theme.td}>₹ {b.salesPrice ? Number(b.salesPrice).toFixed(2) : ""}</td>
                    <td className={`${theme.td} font-bold text-[#2e37a4]`}>
                      {b.salesPrice && stock.unitsPerStrip > 0 
                        ? `₹ ${(Number(b.salesPrice) / Number(stock.unitsPerStrip)).toFixed(2)}` 
                        : "-"}
                    </td>
                    <td className={theme.td}>
                      <button
                        onClick={() => handleToggleBatchStatus(idx)}
                        title="Click to toggle status"
                        className={`${b.status === "Inactive" ? theme.badgeRed : theme.badgeGreen} cursor-pointer hover:opacity-80 transition-all`}
                      >
                        {b.status || "Active"}
                      </button>
                    </td>
                  </tr>
                ))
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
      {/* ADD BATCH MODAL */}
      {addModal && (
        <div className={theme.modalOverlay}>
          <div className={`${theme.modalContent} w-full max-w-2xl`}>
            <div className={theme.modalHeader}>
              <h3 className={theme.modalTitle}>Add New Batch for {stock.productName}</h3>
              <button onClick={() => setAddModal(false)} className={theme.modalCloseBtn}>✕</button>
            </div>
            
            <div className={`${theme.modalBody} grid grid-cols-1 md:grid-cols-2 gap-5`}>
              <div className={theme.formField}>
                <label className={theme.formLabel}>Batch Number</label>
                <input 
                  value={batchForm.batchNumber} 
                  onChange={e => setBatchForm({...batchForm, batchNumber: e.target.value})}
                  className={theme.formInputGray}
                  placeholder="Enter batch number"
                />
              </div>
              <div className={theme.formField}>
                <label className={theme.formLabel}>Expiry Date</label>
                <input 
                  type="date"
                  value={batchForm.expiryDate} 
                  onChange={e => setBatchForm({...batchForm, expiryDate: e.target.value})}
                  className={theme.formInputGray}
                />
              </div>
              <div className={theme.formField}>
                <label className={theme.formLabel}>Purchase Price</label>
                <input 
                  value={batchForm.purchasePrice} 
                  onChange={e => setBatchForm({...batchForm, purchasePrice: e.target.value})}
                  onKeyPress={blockInvalidChar}
                  className={theme.formInputGray}
                  placeholder="0.00"
                />
              </div>
              <div className={theme.formField}>
                <label className={theme.formLabel}>MRP</label>
                <input 
                  value={batchForm.mrp} 
                  onChange={e => setBatchForm({...batchForm, mrp: e.target.value})}
                  onKeyPress={blockInvalidChar}
                  className={theme.formInputGray}
                  placeholder="0.00"
                />
              </div>
              <div className={theme.formField}>
                <label className={theme.formLabel}>Sales Price</label>
                <input 
                  value={batchForm.salesPrice} 
                  onChange={e => setBatchForm({...batchForm, salesPrice: e.target.value})}
                  onKeyPress={blockInvalidChar}
                  className={theme.formInputGray}
                  placeholder="0.00"
                />
              </div>
              <div className={theme.formField}>
                <label className={theme.formLabel}>GST (%)</label>
                <input 
                  value={batchForm.gstPercent} 
                  onChange={e => setBatchForm({...batchForm, gstPercent: e.target.value})}
                  onKeyPress={blockInvalidChar}
                  className={theme.formInputGray}
                  placeholder="e.g. 18"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 md:col-span-2 lg:col-span-1">
                <div className={theme.formField}>
                  <label className={theme.formLabel}>Strip Count</label>
                  <input 
                    value={batchForm.stripCount} 
                    onChange={e => setBatchForm({...batchForm, stripCount: e.target.value})}
                    onKeyPress={blockInvalidChar}
                    className={theme.formInputGray}
                    placeholder="0"
                  />
                </div>
                <div className={theme.formField}>
                  <label className={theme.formLabel}>Total Qty</label>
                  <input 
                    value={batchForm.quantity} 
                    readOnly
                    className={`${theme.formInputGray} bg-gray-50 text-gray-800 font-bold cursor-not-allowed`}
                    placeholder="0"
                  />
                </div>
              </div>
            </div>

            <div className={theme.modalFooter}>
              <button 
                onClick={() => setAddModal(false)}
                className={theme.btnCancel}
              >
                Cancel
              </button>
              <button 
                onClick={handleAddBatch}
                disabled={saving}
                className={`${theme.btnPrimary} disabled:opacity-50`}
              >
                {saving ? "Saving..." : "Save Batch"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* STATUS UPDATE MODAL */}
      {statusModal && selectedBatchIdx !== null && (
        <div className={theme.modalOverlay}>
          <div className={`${theme.modalContent} w-full max-w-sm p-6`}>
            <h3 className={`${theme.modalTitle} mb-2 text-center`}>Update Status</h3>
            <p className="text-sm text-gray-600 mb-6 text-center">
              Update status for Batch: <span className="font-bold text-[#2e37a4]">{allBatches[selectedBatchIdx]?.batchNumber}</span>?
            </p>

            <div className="flex flex-col gap-3">
              <button
                onClick={() => confirmStatusUpdate("Active")}
                disabled={saving}
                className="w-full bg-green-600 text-white py-2.5 rounded-md font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
              >
                {saving ? "Updating..." : "Set as Active"}
              </button>
              <button
                onClick={() => confirmStatusUpdate("Inactive")}
                disabled={saving}
                className="w-full bg-red-600 text-white py-2.5 rounded-md font-semibold hover:bg-red-700 transition-colors"
              >
                {saving ? "Updating..." : "Set as Inactive"}
              </button>
              <button
                onClick={() => setStatusModal(false)}
                className={theme.btnCancel}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="flex">
      <span className="w-44 font-medium text-gray-600">
        {label}
      </span>
      <span className="text-gray-800 font-medium">
        {value || "-"}
      </span>
    </div>
  );
}

