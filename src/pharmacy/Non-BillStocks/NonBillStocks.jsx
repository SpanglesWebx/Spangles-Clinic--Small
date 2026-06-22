import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { TbSquareRoundedPlus, TbSortDescending2, TbCalendarCog } from "react-icons/tb";
import { FiEye, FiEdit, FiFilter, FiList, FiGrid } from "react-icons/fi";
import { IoChevronDownOutline } from "react-icons/io5";
import { FaEllipsisV, FaChevronLeft, FaChevronRight, FaRegCalendarAlt } from "react-icons/fa";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";

const API = import.meta.env.VITE_API_URL;

export default function NonBillStocks() {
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
  const [selectedStock, setSelectedStock] = useState(null);
  const [updating, setUpdating] = useState(false);

  // 🔹 FETCH STOCKS (grouped backend)
  useEffect(() => {
    const fetchStocks = async () => {
      try {
        const url = `${API}/api/non-bill-stocks` + (selectedDate ? `?date=${selectedDate}` : "");
        const res = await fetch(url);
        const data = await res.json();

        // Data is now already grouped by product at the backend level
        const formatted = data.map((item) => {
          const totalQty = (item.batches || []).reduce((acc, b) => acc + Number(b.quantity || 0), 0);
          const batchCount = (item.batches || []).length;

          return {
            _id: item._id,
            productCode: item.productCode,
            productName: item.productName,
            genericName: item.genericName,
            hsnCode: item.hsnCode,
            category: item.category,
            unit: item.unit,
            lowStock: item.lowStock,
            inStock: totalQty,
            batchCount: batchCount,
            unitsPerStrip: item.unitsPerStrip,
            status: item.status || "Active",
            batches: item.batches || [],
            createdAt: item.createdAt // Added for sorting if available
          };
        });

        setRows(formatted);
      } catch (err) {
        console.error("Failed to load non-bill stocks", err);
      }
    };

    fetchStocks();
  }, [selectedDate]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setOpenSort(false);
      if (exportRef.current && !exportRef.current.contains(e.target)) setOpenExport(false);
      if (!e.target.closest(".action-menu-wrapper")) setOpenRow(null);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const changeDateBy = (days) => {
    const d = new Date(selectedDate + "T00:00:00");
    d.setDate(d.getDate() + days);
    const newDate = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    setSelectedDate(newDate);
  };

  const formatDMY = (dateStr) => {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-");
    return `${d}-${m}-${y}`;
  };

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

  const filteredRows = rows.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.productName?.toLowerCase().includes(q) ||
      r.productCode?.toLowerCase().includes(q) ||
      (r.batchNumber && r.batchNumber.toLowerCase().includes(q)) ||
      (r.purchasePrice && r.purchasePrice.toString().includes(q)) ||
      (r.salesPrice && r.salesPrice.toString().includes(q))
    );
  });

  const sortedRows = [...filteredRows].sort((a, b) => {
    const dateA = new Date(a.createdAt || 0);
    const dateB = new Date(b.createdAt || 0);
    return sort === "newest" ? dateB - dateA : dateA - dateB;
  });

  const paginatedRows = sortedRows.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage
  );

  const handleStatusUpdate = async (newStatus) => {
    if (!selectedStock || !selectedStock._id) return;
    setUpdating(true);
    const statusLabel = newStatus === "active" ? "Active" : "Inactive";

    try {
      const res = await fetch(`${API}/api/non-bill-stocks/${selectedStock._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...selectedStock,
          status: statusLabel
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || `Update failed`);
      }

      const updated = await res.json();

      setRows((prev) => prev.map((r) => r._id === selectedStock._id ? { ...r, status: updated.status } : r));
      setStatusModal(false);
    } catch (err) {
      alert(`Status Update Failed: ${err.message}`);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className={theme.pageContainer}>
      {/* Header Section */}
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3">
          <h1 className={theme.pageTitle}>Non-Bill Stocks</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Products : {filteredRows.length}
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
            to="/pharmacy/non-bill-stocks/add"
            className={theme.btnPrimary}
          >
            <TbSquareRoundedPlus className="text-lg" /> Add Non-Bill Stock
          </Link>
        </div>
      </div>

      {/* Filter Section */}
      <div className={theme.filterSection}>
        <div className="flex items-center gap-4">
          {/* SEARCH BOX */}
          <input
            type="text"
            placeholder="Search Product Code / Name..."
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
                <th className={theme.th}>Product Code</th>
                <th className={theme.th}>Product Name</th>
                <th className={theme.th}>Generic Name</th>
                <th className={theme.th}>HSN Code</th>
                <th className={theme.th}>Category</th>
                <th className={theme.th}>Unit</th>
                <th className={theme.th}>Low Stock</th>
                <th className={theme.th}>Total In Stock</th>
                <th className={theme.th}>Batches</th>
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
                        navigator.clipboard.writeText(r.productCode);
                      }}
                      title="Click to copy Product Code"
                      className="hover:text-[#2e37a4] hover:bg-[#f0f4ff] px-2 py-1 rounded transition-all font-medium"
                    >
                      {r.productCode}
                    </button>
                  </td>
                  <td className={theme.td}><span className={theme.tdBold}>{r.productName}</span></td>
                  <td className={theme.td}>{r.genericName}</td>
                  <td className={theme.td}>{r.hsnCode}</td>
                  <td className={theme.td}>{r.category}</td>
                  <td className={theme.td}>{r.unit}</td>
                  <td className={`${theme.td} text-red-600 font-semibold`}>
                    {r.lowStock}
                  </td>
                  <td className={`${theme.td} font-semibold text-[#2e37a4]`}>
                    {formatQty(r.inStock, r.unitsPerStrip)}
                  </td>
                  <td className={`${theme.td} font-medium text-gray-600`}>
                    {r.batchCount} {r.batchCount > 1 ? "Batches" : "Batch"}
                  </td>

                  <td className={theme.td}>
                    <button
                      onClick={() => {
                        setSelectedStock(r);
                        setStatusModal(true);
                      }}
                      className={`transition-all hover:scale-105 ${
                        r.status === "Active"
                          ? theme.badgeGreen
                          : theme.badgeRed
                      }`}
                    >
                      {r.status}
                    </button>
                  </td>

                  <td className={theme.td}>
                    <div className="flex items-center gap-1.5 relative action-menu-wrapper">
                      {/* View Icon & Hover Menu */}
                      <div className="relative group">
                        <Link
                          to={`/pharmacy/non-bill-stocks/view/${r._id}`}
                          className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] group-hover:border-gray-800 group-hover:text-[#2e37a4] transition-colors"
                        >
                          <FiEye className="text-[14px]" />
                        </Link>
                        <div className="absolute hidden group-hover:block left-1/2 -translate-x-1/2 top-7 w-32 rounded-md border border-gray-200 bg-white shadow-md z-30">
                          <Link
                            to={`/pharmacy/non-bill-stocks/view/${r._id}`}
                            className="flex items-center gap-2 px-3 py-1.5 hover:bg-[#f0f6ff] text-gray-700 text-[12px] font-medium whitespace-nowrap"
                          >
                            <FiEye className="text-gray-600 text-[12px]" />
                            <span>View Stock</span>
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
                        <div className="absolute hidden group-hover:block left-1/2 -translate-x-1/2 top-7 w-32 rounded-md border border-gray-200 bg-white shadow-md z-30">
                          <Link
                            to={`/pharmacy/non-bill-stocks/edit/${r._id}`}
                            className="flex items-center gap-2 px-3 py-1.5 hover:bg-[#f0f6ff] text-gray-700 text-[12px] font-medium whitespace-nowrap"
                          >
                            <FiEdit className="text-gray-600 text-[12px]" />
                            <span>Edit Stock</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}

              {!paginatedRows.length && (
                <tr>
                  <td
                    className="px-6 py-8 text-center text-gray-500"
                    colSpan={11}
                  >
                    No non-bill stock items found.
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
              Select a new status for <span className="font-bold text-gray-800">{selectedStock?.productName}</span>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => handleStatusUpdate("active")}
                disabled={updating}
                className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                  selectedStock?.status === "Active" 
                    ? "border-green-500 bg-green-50 text-green-700" 
                    : "border-gray-100 hover:border-green-200 text-gray-700"
                }`}
              >
                <span className="font-semibold">Active</span>
                {selectedStock?.status === "Active" && <span className="text-green-500 font-bold">✓</span>}
              </button>

              <button
                onClick={() => handleStatusUpdate("inactive")}
                disabled={updating}
                className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                  selectedStock?.status === "Inactive" || selectedStock?.status === "inactive"
                    ? "border-red-500 bg-red-50 text-red-700" 
                    : "border-gray-100 hover:border-red-200 text-gray-700"
                }`}
              >
                <span className="font-semibold">Inactive</span>
                {(selectedStock?.status === "Inactive" || selectedStock?.status === "inactive") && <span className="text-red-500 font-bold">✓</span>}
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
