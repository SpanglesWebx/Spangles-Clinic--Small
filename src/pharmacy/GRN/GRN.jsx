import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { TbSquareRoundedPlus, TbSortDescending2 } from "react-icons/tb";
import { FiEye, FiEdit, FiFilter, FiList, FiGrid } from "react-icons/fi";
import { IoChevronDownOutline } from "react-icons/io5";
import { FaEllipsisV, FaChevronLeft, FaChevronRight, FaRegCalendarAlt } from "react-icons/fa";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";


export default function GRN() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  
  const [sort, setSort] = useState("newest");
  const [openSort, setOpenSort] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [openRow, setOpenRow] = useState(null);

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const todayIST = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const [selectedDate, setSelectedDate] = useState(todayIST);

  const sortRef = useRef(null);
  const exportRef = useRef(null);

  const [statusModal, setStatusModal] = useState(false);
  const [selectedGRN, setSelectedGRN] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchGRNs();
  }, [selectedDate]);

  const fetchGRNs = async () => {
    try {
      const API = import.meta.env.VITE_API_URL;
      const url = `${API}/api/purchases` + (selectedDate ? `?date=${selectedDate}` : "");
      const res = await fetch(url);
      const purchases = await res.json();
      
      // Map Purchases to GRN table structure
      const grns = purchases.map(p => {
        const poBase = p.purchaseOrderNo ? p.purchaseOrderNo.split('-')[1] : Math.floor(Math.random() * 10000);
        return {
          _id: p._id,
          grnNumber: `GRN-${poBase}`,
          referencePO: p.purchaseOrderNo,
          supplier: p.supplierName || "Unknown",
          receivedDate: p.deliveryDate || p.createdAt,
          totalAmount: p.billAmount || 0,
          // Map Purchase status to GRN status
          status: p.status === "Received" ? "Verified" : p.status === "Sent" ? "Pending" : "Draft",
          items: p.items || []
        };
      });
      
      setRows(grns);
    } catch (err) {
      console.error("Failed to fetch purchases for GRN:", err);
      setRows([]);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setOpenSort(false);
      if (exportRef.current && !exportRef.current.contains(e.target)) setOpenExport(false);
      if (!e.target.closest(".action-menu-wrapper")) setOpenRow(null);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredRows = rows.filter((r) => {
    const q = search.toLowerCase();
    const grnNo = (r.grnNumber || "").toLowerCase();
    const poNo = (r.referencePO || "").toLowerCase();
    const supp = (r.supplier || "").toLowerCase();

    return grnNo.includes(q) || poNo.includes(q) || supp.includes(q);
  });

  const paginatedRows = filteredRows.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage
  );

  const changeDateBy = (days) => {
    const d = new Date(selectedDate + "T00:00:00");
    d.setDate(d.getDate() + days);
    const newDate = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    setSelectedDate(newDate);
  };

  const formatDMY = (dateStr) => {
    if (!dateStr) return "";
    const dateObj = new Date(dateStr);
    if (isNaN(dateObj.getTime())) return "-";
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${d}-${m}-${y}`;
  };

  const handleStatusUpdate = async (newStatus) => {
    if (!selectedGRN || !selectedGRN._id) return;
    setUpdating(true);

    const statusLabel = newStatus === "verified" ? "Received" : newStatus === "disputed" ? "Draft" : "Sent";

    try {
      const API = import.meta.env.VITE_API_URL;
      
      // Update Backend Purchase API (Since GRN maps to Purchase)
      await fetch(`${API}/api/purchases/po/${selectedGRN.referencePO}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statusLabel }),
      });

      // If Verified (Received), Add Stock
      if (newStatus === "verified" && selectedGRN.items && selectedGRN.items.length > 0) {
        await fetch(`${API}/api/stocks/add-grn-stock`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            items: selectedGRN.items,
            receivedDate: new Date().toLocaleDateString("en-CA")
          }),
        });
      }

      await fetchGRNs(); // Refresh the table
      setStatusModal(false);
      setUpdating(false);
    } catch (err) {
      alert(`Status Update Failed: ${err.message}`);
      setUpdating(false);
    }
  };

  return (
    <div className={theme.pageContainer}>
      {/* Header Section */}
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3">
          <h1 className={theme.pageTitle}>Goods Received Note (GRN)</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Records : {filteredRows.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Export Dropdown */}
          <div className="relative" ref={exportRef}>
            <button
              onClick={() => setOpenExport(!openExport)}
              className={theme.btnOutline}
            >
              Export <IoChevronDownOutline />
            </button>
            {openExport && (
              <div className="absolute left-0 mt-1 min-w-[155px] bg-white border border-gray-200 rounded shadow-lg z-10 py-1">
                <button
                  onClick={() => setOpenExport(false)}
                  className="block w-full text-left px-4 py-1.5 text-[13px] hover:bg-[#f0f6ff] text-gray-700"
                >
                  Download as PDF
                </button>
                <button
                  onClick={() => setOpenExport(false)}
                  className="block w-full text-left px-4 py-1.5 text-[13px] hover:bg-[#f0f6ff] text-gray-700"
                >
                  Download as Excel
                </button>
              </div>
            )}
          </div>
          <div className="flex items-center border border-gray-200 rounded overflow-hidden bg-white h-[35px]">
            <button className="h-full px-[10px] bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors flex items-center justify-center">
              <FiList size={16} />
            </button>
            <button className="h-full px-[10px] text-gray-400 hover:bg-gray-50 transition-colors border-l border-gray-200 flex items-center justify-center">
              <FiGrid size={16} />
            </button>
          </div>
          <Link
            to="/pharmacy/grn/add"
            className={theme.btnPrimary}
          >
            <TbSquareRoundedPlus className="text-lg" /> Create GRN
          </Link>
        </div>
      </div>

      {/* Filter Section */}
      <div className={theme.filterSection}>
        <div className="flex items-center gap-4">
          {/* SEARCH BOX */}
          <input
            type="text"
            placeholder="Search GRN No / PO / Supplier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={theme.searchInput}
          />

          {/* Date Navigator Box */}
          <div className="flex items-center gap-2 border border-gray-200 bg-white text-gray-800 text-[13px] px-2 py-1.5 rounded shadow-sm">
            <button onClick={() => changeDateBy(-1)} className="flex items-center justify-center w-5 h-5 hover:bg-gray-100 rounded">
              <FaChevronLeft className="text-gray-500 text-xs" />
            </button>
            <div className="flex items-center gap-2 px-2 border-x border-gray-100">
              <span className="font-medium text-gray-700">{formatDMY(selectedDate)}</span>
              <div className="relative">
                <FaRegCalendarAlt className="text-gray-500 text-[14px] cursor-pointer hover:text-[#2e37a4] transition-colors" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  onClick={(e) => e.target.showPicker && e.target.showPicker()}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </div>
            </div>
            <button onClick={() => changeDateBy(1)} className="flex items-center justify-center w-5 h-5 hover:bg-gray-100 rounded">
              <FaChevronRight className="text-gray-500 text-xs" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className={theme.btnOutline}>
            <FiFilter /> Filters
          </button>

          {/* Sort Dropdown */}
          <div className="relative" ref={sortRef}>
            <button
              onClick={() => setOpenSort(!openSort)}
              className={theme.btnOutline}
            >
              <TbSortDescending2 className="text-black text-lg" />
              <span className="font-medium">Sort By : {sort === "newest" ? "Newest" : "Oldest"}</span>
              <IoChevronDownOutline className="text-gray-500" />
            </button>

            {openSort && (
              <div className={theme.dropdownMenu}>
                <button
                  onClick={() => {
                    setSort("newest");
                    setOpenSort(false);
                  }}
                  className={`${theme.dropdownItem} ${
                    sort === "newest" ? theme.dropdownItemActive : theme.dropdownItemInactive
                  }`}
                >
                  Newest
                </button>
                <button
                  onClick={() => {
                    setSort("oldest");
                    setOpenSort(false);
                  }}
                  className={`${theme.dropdownItem} ${
                    sort === "oldest" ? theme.dropdownItemActive : theme.dropdownItemInactive
                  }`}
                >
                  Oldest
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>GRN Number</th>
                <th className={theme.th}>Reference PO</th>
                <th className={theme.th}>Supplier</th>
                <th className={theme.th}>Received Date</th>
                <th className={theme.th}>Total Amount (₹)</th>
                <th className={theme.th}>Status</th>
                <th className={theme.th}></th>
              </tr>
            </thead>

            <tbody className={theme.tbody}>
              {paginatedRows.map((r) => (
                <tr key={r._id} className={theme.tr}>
                  <td className={`${theme.td} font-mono`}>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(r.grnNumber);
                      }}
                      title="Click to copy GRN Number"
                      className="hover:text-[#2e37a4] hover:bg-[#f0f4ff] px-2 py-1 rounded transition-all font-medium"
                    >
                      {r.grnNumber}
                    </button>
                  </td>
                  <td className={theme.td}><span className={theme.tdBold}>{r.referencePO}</span></td>
                  <td className={theme.td}>{r.supplier}</td>
                  <td className={theme.td}>{formatDMY(r.receivedDate)}</td>
                  <td className={`${theme.td} font-semibold`}>
                    {r.totalAmount.toFixed(2)}
                  </td>
                  <td className={theme.td}>
                    <button
                      onClick={() => {
                        setSelectedGRN(r);
                        setStatusModal(true);
                      }}
                      className={`${
                        r.status === "Verified" ? theme.badgeGreen 
                        : r.status === "Pending" ? theme.badgeYellow 
                        : theme.badgeRed
                      } transition-all hover:scale-105 cursor-pointer`}
                    >
                      {r.status}
                    </button>
                  </td>
                  <td className={theme.td}>
                    <div className="flex items-center gap-1.5 relative action-menu-wrapper">
                      {/* View Icon & Hover Menu */}
                      <div className="relative group">
                        <Link
                          to={`/pharmacy/grn/${r._id}`}
                          className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] group-hover:border-gray-800 group-hover:text-[#2e37a4] transition-colors"
                        >
                          <FiEye className="text-[14px]" />
                        </Link>
                        <div className="absolute hidden group-hover:block right-0 top-7 w-32 rounded-md border border-gray-200 bg-white shadow-md z-30">
                          <Link
                            to={`/pharmacy/grn/${r._id}`}
                            className="flex items-center gap-2 px-3 py-1.5 hover:bg-[#f0f6ff] text-gray-700 text-[12px] font-medium whitespace-nowrap"
                          >
                            <FiEye className="text-gray-600 text-[12px]" />
                            <span>View Details</span>
                          </Link>
                        </div>
                      </div>

                      {/* Three-dot & Hover Menu */}
                      <div className="relative group">
                        <button
                          className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] group-hover:border-gray-800 group-hover:text-[#2e37a4] transition-colors"
                        >
                          <FaEllipsisV className="text-[11px]" />
                        </button>
                        <div className="absolute hidden group-hover:block right-0 top-7 w-32 rounded-md border border-gray-200 bg-white shadow-md z-30">
                          <Link
                            to={`/pharmacy/grn/edit/${r._id}`}
                            className="flex items-center gap-2 px-3 py-1.5 hover:bg-[#f0f6ff] text-gray-700 text-[12px] font-medium whitespace-nowrap"
                          >
                            <FiEdit className="text-gray-600 text-[12px]" />
                            <span>Edit GRN</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}

              {!rows.length && (
                <tr>
                  <td
                    className="px-6 py-8 text-center text-gray-500"
                    colSpan={7}
                  >
                    No Goods Received Notes found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        totalEntries={filteredRows.length}
      />

      {/* STATUS MODAL */}
      {statusModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-[100]">
          <div className="bg-white w-[380px] rounded-2xl p-6 shadow-2xl transform transition-all">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Change Status</h3>
              <button onClick={() => setStatusModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            <div className="text-sm text-gray-600 mb-6">
              Select a new status for <span className="font-bold text-gray-800">{selectedGRN?.grnNumber}</span>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => handleStatusUpdate("verified")}
                disabled={updating}
                className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                  selectedGRN?.status === "Verified" 
                    ? "border-green-500 bg-green-50 text-green-700" 
                    : "border-gray-100 hover:border-green-200 text-gray-700"
                }`}
              >
                <span className="font-semibold">Verified</span>
                {selectedGRN?.status === "Verified" && <span className="text-green-500 font-bold">✓</span>}
              </button>

              <button
                onClick={() => handleStatusUpdate("pending")}
                disabled={updating}
                className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                  selectedGRN?.status === "Pending"
                    ? "border-yellow-500 bg-yellow-50 text-yellow-700" 
                    : "border-gray-100 hover:border-yellow-200 text-gray-700"
                }`}
              >
                <span className="font-semibold">Pending</span>
                {selectedGRN?.status === "Pending" && <span className="text-yellow-500 font-bold">✓</span>}
              </button>
              
              <button
                onClick={() => handleStatusUpdate("disputed")}
                disabled={updating}
                className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                  selectedGRN?.status === "Disputed"
                    ? "border-red-500 bg-red-50 text-red-700" 
                    : "border-gray-100 hover:border-red-200 text-gray-700"
                }`}
              >
                <span className="font-semibold">Disputed</span>
                {selectedGRN?.status === "Disputed" && <span className="text-red-500 font-bold">✓</span>}
              </button>
            </div>

            <div className="mt-8 flex justify-center">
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
