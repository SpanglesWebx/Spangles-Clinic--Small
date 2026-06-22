import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { FaLock, FaLockOpen, FaPlus, FaTimes } from "react-icons/fa";
import { IoChevronDownOutline } from "react-icons/io5";
import { FiFilter, FiList, FiGrid } from "react-icons/fi";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

export default function Department() {
  const [rows, setRows] = useState([]);
  const [lockId, setLockId] = useState(null);
  const [unlockId, setUnlockId] = useState(null);

  // Add modal state
  const [showModal, setShowModal] = useState(false);
  const [deptName, setDeptName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");

  const [sort, setSort] = useState("newest");
  const [openSort, setOpenSort] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const sortRef = useRef();
  const exportRef = useRef();
  const [search, setSearch] = useState("");

  // Pagination State
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) {
        setOpenSort(false);
      }
      if (exportRef.current && !exportRef.current.contains(e.target)) {
        setOpenExport(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredRows = rows.filter(d => d.name.toLowerCase().includes(search.toLowerCase()));

  const paginatedRows = filteredRows.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage
  );

  const load = async () => {
    try {
      const r = await fetch(`${API}/api/departments`);
      setRows(await r.json());
    } catch {
      setRows([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openModal = () => {
    setDeptName("");
    setDescription("");
    setToastMsg(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setDeptName("");
    setDescription("");
  };

  const handleAdd = async () => {
    if (!deptName.trim()) {
      setToastType("error");
      setToastMsg("Please enter a department name.");
      return;
    }
    setSaving(true);
    setToastMsg(null);
    try {
      const res = await fetch(`${API}/api/departments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: deptName.trim() }),
      });
      if (res.ok) {
        closeModal();
        load();
        setToastType("success");
        setToastMsg("Department added successfully!");
      } else {
        const data = await res.json().catch(() => null);
        setToastType("error");
        setToastMsg(data?.message || "Department already exists or could not be created.");
      }
    } catch (err) {
      console.error(err);
      setToastType("error");
      setToastMsg("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (id) => {
    await fetch(`${API}/api/departments/${id}/toggle`, {
      method: "PUT",
    });
    load();
  };

  return (
    <div className={theme.pageContainer}>
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      {/* Header Section */}
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3">
          <h1 className={theme.pageTitle}>Department List</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Departments : {rows.length}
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
          <button
            onClick={openModal}
            className={theme.btnPrimary}
          >
            + New Department
          </button>
        </div>
      </div>

      {/* Filter Section */}
      <div className={theme.filterSection}>
        {/* SEARCH BOX */}
        <input
          type="text"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={theme.searchInput}
        />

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
              <span>Sort By : {sort === "newest" ? "Recent" : "Oldest"}</span>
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
                  Recent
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

      {/* Wrapper */}
      <div className={theme.tableCard}>

        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={`${theme.th} text-center w-16`}>S.No</th>
                <th className={theme.th}>Department ID</th>
                <th className={theme.th}>Department Name</th>
                <th className={`${theme.th} text-center w-24`}>Status</th>
                <th className={`${theme.th} text-center w-24`}>Action</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {paginatedRows.map((d, i) => (
                <tr key={d._id} className={theme.tr}>
                  <td className={`${theme.td} text-center`}>{(page - 1) * rowsPerPage + i + 1}</td>
                  <td className={`${theme.td} font-mono text-[#2e37a4]`}>{d.departmentId || "-"}</td>
                  <td className={`${theme.td} font-medium`}>{d.name}</td>
                  <td className={`${theme.td} text-center`}>
                    <span
                      className={
                        d.status === "Active"
                          ? theme.badgeGreen
                          : theme.badgeRed
                      }
                    >
                      {d.status}
                    </span>
                  </td>
                  <td className={`${theme.td} text-center`}>
                    <button
                      onClick={() => {
                        if (d.status === "Active") {
                          setLockId(d._id);
                        } else {
                          setUnlockId(d._id);
                        }
                      }}
                      className="p-1.5 rounded-md hover:bg-gray-100 cursor-pointer"
                      title={d.status === "Active" ? "Lock Department" : "Unlock Department"}
                    >
                      {d.status === "Active" ? (
                        <FaLockOpen className="text-[#059669]" />
                      ) : (
                        <FaLock className="text-[#dc2626]" />
                      )}
                    </button>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                    No Departments Added Yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ── Add Department Modal ── */}
        {showModal && (
          <div className={theme.modalOverlay}>
            <div className={`${theme.modalContent} w-[500px]`}>
              {/* Modal Header */}
              <div className={theme.modalHeader}>
                <h2 className={theme.pageTitle}>Add New Department</h2>
                <button
                  onClick={closeModal}
                  className={theme.modalCloseBtn}
                >
                  <FaTimes size={18} />
                </button>
              </div>

              {/* Modal Body */}
              <div className={`${theme.modalBody} space-y-4`}>
                <div>
                  <label className={theme.formLabel}>
                    Department Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={deptName}
                    onChange={(e) => { setDeptName(e.target.value); setToastMsg(null); }}
                    onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                    className={theme.formInputGray}
                  />
                </div>

                <div>
                  <label className={theme.formLabel}>Description</label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className={theme.formTextarea}
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className={theme.modalFooter}>
                <button
                  onClick={closeModal}
                  className={theme.btnCancel}
                >
                  Cancel
                </button>
                <button
                  onClick={handleAdd}
                  disabled={saving}
                  className={theme.btnPrimary}
                >
                  {saving ? "Saving..." : "Add Department"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Lock Confirm Modal */}
        {lockId && (
          <div className={theme.modalOverlay}>
            <div className={`${theme.modalContent} w-[400px]`}>
              <div className={theme.modalHeader}>
                <h2 className={theme.modalTitle}>Confirm Lock</h2>
                <button className={theme.modalCloseBtn} onClick={() => setLockId(null)}>
                  <FaTimes />
                </button>
              </div>
              <div className={theme.modalBody}>
                <p className="text-[14px] text-gray-700">
                  Are you sure you want to lock this department? This will restrict access for users until it is unlocked again.
                </p>
              </div>
              <div className={theme.modalFooter}>
                <button className={theme.btnCancel} onClick={() => setLockId(null)}>
                  Cancel
                </button>
                <button
                  className={theme.btnPrimary}
                  onClick={async () => {
                    await toggleStatus(lockId);
                    setLockId(null);
                  }}
                >
                  Yes, Lock Department
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Unlock Confirm Modal */}
        {unlockId && (
          <div className={theme.modalOverlay}>
            <div className={`${theme.modalContent} w-[400px]`}>
              <div className={theme.modalHeader}>
                <h2 className={theme.modalTitle}>Confirm Unlock</h2>
                <button className={theme.modalCloseBtn} onClick={() => setUnlockId(null)}>
                  <FaTimes />
                </button>
              </div>
              <div className={theme.modalBody}>
                <p className="text-[14px] text-gray-700">
                  Are you sure you want to unlock this department? Normal operations will resume.
                </p>
              </div>
              <div className={theme.modalFooter}>
                <button className={theme.btnCancel} onClick={() => setUnlockId(null)}>
                  Cancel
                </button>
                <button
                  className={theme.btnPrimary}
                  onClick={async () => {
                    await toggleStatus(unlockId);
                    setUnlockId(null);
                  }}
                >
                  Yes, Unlock Department
                </button>
              </div>
            </div>
          </div>
        )}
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
