import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { TbSquareRoundedPlus, TbSortDescending2 } from "react-icons/tb";
import { FiEye, FiEdit, FiFilter, FiList, FiGrid } from "react-icons/fi";
import { IoChevronDownOutline } from "react-icons/io5";
import { FaEllipsisV, FaChevronLeft, FaChevronRight, FaRegCalendarAlt } from "react-icons/fa";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";

const API = import.meta.env.VITE_API_URL;

export default function Purchase() {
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

  useEffect(() => {
    fetch(`${API}/api/purchases`)
      .then((res) => res.json())
      .then((data) => {
        setRows(data);
      })
      .catch((err) => {
        console.error("Failed to load purchases:", err);
      });
  }, []);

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

  const filteredRows = rows.filter((r) => {
    const q = search.toLowerCase();

    const matchesSearch =
      (r.purchaseOrderNo || "").toLowerCase().includes(q) ||
      (r.invoiceNumber || "").toLowerCase().includes(q) ||
      (r.supplierName || "").toLowerCase().includes(q) ||
      (r.items || []).some((item) =>
        (item.productName || "").toLowerCase().includes(q) ||
        (item.productCode || "").toLowerCase().includes(q)
      );

    return matchesSearch;
  });

  // Sort logic (optional client-side sorting since API might not handle it)
  const sortedRows = [...filteredRows].sort((a, b) => {
    const dateA = new Date(a.createdAt || a.invoiceDate || 0);
    const dateB = new Date(b.createdAt || b.invoiceDate || 0);
    return sort === "newest" ? dateB - dateA : dateA - dateB;
  });

  const paginatedRows = sortedRows.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage
  );

  return (
    <div className={theme.pageContainer}>
      {/* Header Section */}
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3">
          <h1 className={theme.pageTitle}>Purchase</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Purchases : {filteredRows.length}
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
            to="/pharmacy/purchase/add"
            className={theme.btnPrimary}
          >
            <TbSquareRoundedPlus className="text-lg" /> Add Purchase
          </Link>
        </div>
      </div>

      {/* Filter Section */}
      <div className={theme.filterSection}>
        <div className="flex items-center gap-4">
          {/* SEARCH BOX */}
          <input
            type="text"
            placeholder="Search Order / Invoice / Supplier..."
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
                <th className={theme.th}>Order No.</th>
                <th className={theme.th}>Invoice No.</th>
                <th className={theme.th}>Invoice Date</th>
                <th className={theme.th}>Supplier Name</th>
                <th className={theme.th}>Medicines</th>
                <th className={theme.th}>Items</th>
                <th className={`${theme.th} text-right`}>Bill Amount</th>
                <th className={theme.th}></th>
              </tr>
            </thead>

            <tbody className={theme.tbody}>
              {paginatedRows.map((r) => (
                <tr key={r._id} className={theme.tr}>
                  <td className={`${theme.td} font-mono`}>
                    {r.purchaseOrderNo}
                  </td>
                  <td className={theme.td}>
                    {r.invoiceNumber || "-"}
                  </td>
                  <td className={theme.td}>
                    {r.invoiceDate
                      ? new Date(r.invoiceDate).toLocaleDateString("en-IN")
                      : "-"}
                  </td>
                  <td className={theme.td}><span className={theme.tdBold}>{r.supplierName}</span></td>
                  <td className={`${theme.td} text-xs text-gray-500 max-w-[200px] truncate`}>
                    {r.items?.map(i => i.productName).join(", ") || "No items"}
                  </td>
                  <td className={theme.td}>
                    {r.items?.length || 0}
                  </td>
                  <td className={`${theme.td} text-right font-semibold`}>
                    ₹ {r.billAmount || 0}
                  </td>

                  <td className={theme.td}>
                    <div className="flex items-center gap-1.5 relative action-menu-wrapper">
                      {/* View Icon & Hover Menu */}
                      <div className="relative group">
                        <Link
                          to={`/pharmacy/purchase/${r._id}`}
                          className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] group-hover:border-gray-800 group-hover:text-[#2e37a4] transition-colors"
                        >
                          <FiEye className="text-[14px]" />
                        </Link>
                        <div className="absolute hidden group-hover:block left-1/2 -translate-x-1/2 top-7 w-32 rounded-md border border-gray-200 bg-white shadow-md z-30">
                          <Link
                            to={`/pharmacy/purchase/${r._id}`}
                            className="flex items-center px-3 py-1.5 hover:bg-[#f0f6ff] text-gray-700 text-[12px] font-medium whitespace-nowrap"
                          >
                            <span>View Purchase</span>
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
                        <div className="absolute hidden group-hover:block left-1/2 -translate-x-1/2 top-7 w-36 rounded-md border border-gray-200 bg-white shadow-md z-30">
                          <Link
                            to={`/pharmacy/purchase/edit/${r._id}`}
                            className="flex items-center px-4 py-2 hover:bg-[#f0f6ff] text-gray-700 text-[13px] whitespace-nowrap"
                          >
                            <span>Edit Purchase</span>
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
                    colSpan={8}
                  >
                    No purchase records found.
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
    </div>
  );
}
