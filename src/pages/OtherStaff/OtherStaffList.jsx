import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaEllipsisV } from "react-icons/fa";
import { TbSquareRoundedPlus } from "react-icons/tb";
import { FiEye, FiEdit, FiTrash2, FiSearch, FiUsers } from "react-icons/fi";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";

const API = import.meta.env.VITE_API_URL;

export default function OtherStaffList() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [openDropdown, setOpenDropdown] = useState(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".dropdown-container")) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const load = async () => {
    try {
      setLoading(true);
      const url = `${API}/api/other-staff`;
      const res = await fetch(url);
      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load other staff:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this staff member?")) return;
    try {
      await fetch(`${API}/api/other-staff/${id}`, { method: "DELETE" });
      load();
    } catch (err) {
      alert("Failed to delete staff.");
    }
  };

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase();
    const matchSearch =
      (r.staffId || "").toLowerCase().includes(q) ||
      (r.name || "").toLowerCase().includes(q) ||
      (r.designation || "").toLowerCase().includes(q) ||
      (r.phone || "").toLowerCase().includes(q);
    const matchStatus = statusFilter === "All" || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <div className={theme.pageContainer}>
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3">
          <h1 className={theme.pageTitle}>Other Staff</h1>
          <span className="border text-sm px-3 py-0.5 rounded-md font-medium bg-blue-100 text-blue-700 border-blue-200">
            {filtered.length} Staff
          </span>
          <span className={`border text-sm px-3 py-0.5 rounded-md font-medium ${theme.badgeGreen}`}>
            Active: {rows.filter(r => r.status === "Active").length}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/other-staff/add"
            className={theme.btnPrimary}
          >
            <TbSquareRoundedPlus className="text-lg" /> Add Staff
          </Link>
        </div>
      </div>

      <div className={theme.filterSection}>
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by ID, name, designation..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className={`${theme.searchInput} pl-9 w-72`}
          />
        </div>
        <div className="flex items-center gap-2">
          {["All", "Active", "Inactive"].map((s) => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`px-3 py-1.5 rounded-sm text-sm font-medium border transition-colors ${
                statusFilter === s
                  ? "bg-[#2e37a4] text-white border-[#2e37a4]"
                  : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Staff ID</th>
                <th className={theme.th}>Name</th>
                <th className={theme.th}>Designation</th>
                <th className={theme.th}>Phone</th>
                <th className={theme.th}>Joining Date</th>
                <th className={theme.th}>Status</th>
                <th className={theme.th}></th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {loading && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-gray-400">Loading...</td>
                </tr>
              )}
              {!loading && paginated.map((r) => (
                <tr key={r._id} className={theme.tr}>
                  <td className={`${theme.td} font-mono font-bold text-[#2e37a4]`}>{r.staffId}</td>
                  <td className={theme.td}>
                    <p className="font-semibold text-gray-800">{r.name}</p>
                    <p className="text-xs text-gray-400">{r.email || ""}</p>
                  </td>
                  <td className={theme.td}>{r.designation}</td>
                  <td className={theme.td}>{r.phone || "-"}</td>
                  <td className={theme.td}>
                    {r.joiningDate
                      ? new Date(r.joiningDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
                      : "-"}
                  </td>
                  <td className={theme.td}>
                    <span className={r.status === "Active" ? theme.badgeGreen : theme.badgeRed}>
                      {r.status}
                    </span>
                  </td>
                  <td className={theme.td}>
                    <div className="relative dropdown-container">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenDropdown(openDropdown === r._id ? null : r._id);
                        }}
                        className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-[#2e37a4] hover:text-[#2e37a4] transition-colors"
                      >
                        <FaEllipsisV className="text-[11px]" />
                      </button>
                      {openDropdown === r._id && (
                        <div className="absolute right-0 top-8 w-38 rounded-md border border-gray-200 bg-white shadow-lg z-50 py-1">
                          <Link
                            to={`/other-staff/edit/${r._id}`}
                            onClick={() => setOpenDropdown(null)}
                            className="flex items-center gap-2 px-4 py-2 hover:bg-[#f0f6ff] text-gray-700 text-[13px]"
                          >
                            <FiEdit /> Edit
                          </Link>
                          <button
                            onClick={() => {
                              setOpenDropdown(null);
                              handleDelete(r._id);
                            }}
                            className="flex items-center gap-2 px-4 py-2 hover:bg-red-50 text-red-600 text-[13px] w-full text-left"
                          >
                            <FiTrash2 /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <FiUsers className="mx-auto text-4xl text-gray-300 mb-3" />
                    <p className="text-gray-500 font-medium">No other staff found.</p>
                    <Link to="/other-staff/add" className="mt-3 inline-block text-[#2e37a4] font-semibold text-sm hover:underline">
                      + Add First Staff Member
                    </Link>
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
        totalEntries={filtered.length}
      />
    </div>
  );
}
