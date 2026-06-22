import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { TbSquareRoundedPlus, TbSortDescending2 } from "react-icons/tb";
import { FiEye, FiEdit, FiFilter, FiList, FiGrid } from "react-icons/fi";
import { IoChevronDownOutline } from "react-icons/io5";
import { FaEllipsisV } from "react-icons/fa";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";
import ViewSupplier from "./ViewSupplier";

const API = import.meta.env.VITE_API_URL;

export default function Suppliers() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  
  const [sort, setSort] = useState("newest");
  const [openSort, setOpenSort] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [openRow, setOpenRow] = useState(null);
  const [viewSupplierId, setViewSupplierId] = useState(null);

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const sortRef = useRef(null);
  const exportRef = useRef(null);

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const res = await fetch(`${API}/api/suppliers`);
        const data = await res.json();
        setRows(data);
      } catch (err) {
        console.error("Failed to load suppliers", err);
      }
    };

    fetchSuppliers();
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

  const filteredRows = rows.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.supplierName?.toLowerCase().includes(q) ||
      r.supplierCode?.toLowerCase().includes(q)
    );
  });

  // Basic client-side sort
  const sortedRows = [...filteredRows].sort((a, b) => {
    const dateA = new Date(a.createdAt || 0);
    const dateB = new Date(b.createdAt || 0);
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
          <h1 className={theme.pageTitle}>Suppliers</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Suppliers : {filteredRows.length}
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
            to="/pharmacy/suppliers/add"
            className={theme.btnPrimary}
          >
            <TbSquareRoundedPlus className="text-lg" /> Add Supplier
          </Link>
        </div>
      </div>

      {/* Filter Section */}
      <div className={theme.filterSection}>
        <div className="flex items-center gap-4">
          {/* SEARCH BOX */}
          <input
            type="text"
            placeholder="Search Supplier ID / Name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={theme.searchInput}
          />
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
                <th className={theme.th}>ID</th>
                <th className={theme.th}>Name</th>
                <th className={theme.th}>Mobile No.</th>
                <th className={theme.th}>Adhaar No.</th>
                <th className={theme.th}>Address</th>
                <th className={theme.th}>Company</th>
                <th className={theme.th}>Company No.</th>
                <th className={theme.th}>Company Address</th>
                <th className={theme.th}></th>
              </tr>
            </thead>

            <tbody className={theme.tbody}>
              {paginatedRows.map((r) => (
                <tr key={r._id} className={theme.tr}>
                  <td className={`${theme.td} font-mono font-medium`}>
                    {r.supplierCode}
                  </td>
                  <td className={theme.td}><span className={theme.tdBold}>{r.supplierName}</span></td>
                  <td className={theme.td}>
                    {r.phone || "-"}
                  </td>
                  <td className={theme.td}>
                    {r.adhaarNumber || "-"}
                  </td>
                  <td className={`${theme.td} truncate max-w-[120px]`}>
                    {r.address || "-"}
                  </td>
                  <td className={`${theme.td} font-semibold text-[#2e37a4]`}>
                    {r.companyName || "-"}
                  </td>
                  <td className={theme.td}>
                    {r.companyNumber || "-"}
                  </td>
                  <td className={`${theme.td} truncate max-w-[120px] text-xs`}>
                    {r.companyAddress || "-"}
                  </td>

                  <td className={theme.td}>
                    <div className="flex items-center gap-1.5 relative action-menu-wrapper">
                      {/* View Icon */}
                      <button
                        type="button"
                        onClick={() => {
                          setViewSupplierId(r._id);
                          setOpenRow(null);
                        }}
                        className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-[#2e37a4] hover:text-[#2e37a4] transition-colors"
                        title="View Details"
                      >
                        <FiEye className="text-[14px]" />
                      </button>

                      {/* Three-dot Menu */}
                      <button
                        onClick={() =>
                          setOpenRow(openRow === r._id ? null : r._id)
                        }
                        className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-[#2e37a4] hover:text-[#2e37a4] transition-colors"
                      >
                        <FaEllipsisV className="text-[11px]" />
                      </button>

                      {openRow === r._id && (
                        <div className="absolute right-0 top-8 w-36 rounded-md border border-gray-200 bg-white shadow-md z-10">
                          <button
                            type="button"
                            onClick={() => {
                              setViewSupplierId(r._id);
                              setOpenRow(null);
                            }}
                            className="flex w-full items-center gap-3 px-4 py-2 hover:bg-[#f0f6ff] text-gray-700 text-[13px]"
                          >
                            <FiEye className="text-gray-600 text-[13px]" />
                            <span>View Details</span>
                          </button>
                          <Link
                            to={`/pharmacy/suppliers/edit/${r._id}`}
                            className="flex items-center gap-3 px-4 py-2 hover:bg-[#f0f6ff] text-gray-700 text-[13px]"
                          >
                            <FiEdit className="text-gray-600 text-[13px]" />
                            <span>Edit Supplier</span>
                          </Link>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {!paginatedRows.length && (
                <tr>
                  <td
                    className="px-6 py-8 text-center text-gray-500"
                    colSpan={9}
                  >
                    No suppliers found.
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

      {viewSupplierId && (
        <ViewSupplier
          supplierId={viewSupplierId}
          onClose={() => setViewSupplierId(null)}
        />
      )}
    </div>
  );
}
