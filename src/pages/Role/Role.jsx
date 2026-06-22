import React, { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiEdit, FiFilter, FiList, FiGrid } from "react-icons/fi";
import { TbSortDescending2 } from "react-icons/tb";
import { FaTimes } from "react-icons/fa";
import { IoChevronDownOutline } from "react-icons/io5";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";
import { useRole } from "../../components/RoleContext";

const API = import.meta.env.VITE_API_URL;

export default function Role() {
  const nav = useNavigate();
  const [sort, setSort] = useState("newest");
  const [rows, setRows] = useState([]);
  const [openSort, setOpenSort] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const sortRef = useRef();
  const exportRef = useRef();
  const [search, setSearch] = useState("");
  const { refreshRoles } = useRole();

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editRole, setEditRole] = useState(null); // null = add, object = edit
  const [roleName, setRoleName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const hardcodedNames = [
    "Admin",
    "Doctor",
    "Nurse",
    "OP Doctor",
    "OP Nurse",
    "Pharmacy",
    "pharmacy Manager",
    "Laboratory",
    "Receptionlist",
    "Finance Manager"
  ];

  const filteredRows = rows.filter((r) => {
    if (r.name.toLowerCase() === "patient") return false;
    const q = search.toLowerCase();
    // Do not filter out custom roles. Show everything in the DB except patient.
    return (
      (r.roleId || "").toLowerCase().includes(q) ||
      (r.name || "").toLowerCase().includes(q)
    );
  });

  const paginatedRows = filteredRows.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage
  );

  useEffect(() => {
    const handleOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setOpenSort(false);
      if (exportRef.current && !exportRef.current.contains(e.target)) setOpenExport(false);
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const load = async () => {
    try {
      const list = await fetch(`${API}/api/roles`).then((r) => r.json());
      if (sort === "newest") {
        list.reverse();
      }
      setRows(list);
      refreshRoles();
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    load();
  }, [sort]);

  const openAddModal = () => {
    setEditRole(null);
    setRoleName("");
    setError("");
    setShowModal(true);
  };

  const openEditModal = (role) => {
    nav('/role/permissions', { state: { roleId: role._id } });
  };

  const closeModal = () => {
    setShowModal(false);
    setRoleName("");
    setError("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!roleName.trim()) {
      setError("Please enter a role name.");
      return;
    }
    setSaving(true);
    setError("");

    try {
      const url = editRole ? `${API}/api/roles/${editRole._id}` : `${API}/api/roles`;
      const method = editRole ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: roleName.trim() }),
      });

      if (res.ok) {
        closeModal();
        load();
      } else {
        const data = await res.json().catch(() => null);
        setError(data?.message || "Error saving role.");
      }
    } catch (err) {
      console.error(err);
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={theme.pageContainer}>
      {/* Header Section */}
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3">
          <h1 className={theme.pageTitle}>Role List</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Roles : {rows.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative" ref={exportRef}>
            <button onClick={() => setOpenExport(!openExport)} className={theme.btnOutline}>
              Export <IoChevronDownOutline />
            </button>
            {openExport && (
              <div className="absolute left-0 mt-1 min-w-[155px] bg-white border border-gray-200 rounded shadow-lg z-10 py-1">
                <button onClick={() => setOpenExport(false)} className="block w-full text-left px-4 py-1.5 text-[13px] hover:bg-[#f0f6ff] text-gray-700">
                  Download as PDF
                </button>
                <button onClick={() => setOpenExport(false)} className="block w-full text-left px-4 py-1.5 text-[13px] hover:bg-[#f0f6ff] text-gray-700">
                  Download as Excel
                </button>
              </div>
            )}
          </div>

          <Link to="/role/permissions" className={theme.btnPrimary}>
            Select Module
          </Link>
        </div>
      </div>

      {/* Filter Section */}
      <div className={theme.filterSection}>
        <input 
          type="text" 
          placeholder="Search Role ID / Name..." 
          value={search} 
          onChange={(e) => setSearch(e.target.value)} 
          className={theme.searchInput} 
        />
        <div className="flex items-center gap-3">
          <button className={theme.btnOutline} type="button">
            <FiFilter /> Filters
          </button>
          <div className="relative" ref={sortRef}>
            <button onClick={() => setOpenSort(!openSort)} className={theme.btnOutline}>
              <TbSortDescending2 className="text-black text-lg" />
              <span className="font-medium">Sort By : {sort === "newest" ? "Newest" : "Oldest"}</span>
              <IoChevronDownOutline className="text-gray-500" />
            </button>
            {openSort && (
              <div className={theme.dropdownMenu}>
                {['newest', 'oldest'].map((s) => (
                  <button key={s} onClick={() => { setSort(s); setOpenSort(false); }} className={`${theme.dropdownItem} ${sort === s ? theme.dropdownItemActive : theme.dropdownItemInactive}`}>
                    {s === 'newest' ? 'Newest' : 'Oldest'}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Sl.No</th>
                <th className={theme.th}>Role ID</th>
                <th className={theme.th}>Role Name</th>
                <th className={theme.th}>Permissions</th>
                <th className={theme.th}>Action</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {paginatedRows.map((role, idx) => (
                <tr key={role._id} className={theme.tr}>
                  <td className={theme.td}>{(page - 1) * rowsPerPage + idx + 1}</td>
                  <td className={`${theme.td} font-mono text-[#2e37a4]`}>{role.roleId}</td>
                  <td className={theme.td}><span className={theme.tdBold}>{role.name}</span></td>
                  <td className={theme.td}>
                    {role.permissions && role.permissions.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 max-w-[900px]">
                        {role.permissions.map(p => (
                          <span key={p} className="px-2 py-0.5 bg-gray-50 text-gray-600 text-[11px] rounded border border-gray-200">
                            {p}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-gray-400 text-xs italic">No permissions assigned</span>
                    )}
                  </td>
                  <td className={theme.td}>
                    <button
                      onClick={() => openEditModal(role)}
                      className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-[#2e37a4] hover:text-[#2e37a4] transition-colors"
                      title="Edit Role"
                    >
                      <FiEdit className="text-[14px]" />
                    </button>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                    No roles found.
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
