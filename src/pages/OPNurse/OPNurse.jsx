import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import OPNurseModal from "./OPNurseModal.jsx";
import { TbSquareRoundedPlus, TbSortDescending2 } from "react-icons/tb";
import { FiList, FiGrid, FiFilter } from "react-icons/fi";
import { IoChevronDownOutline } from "react-icons/io5";
import { FaEllipsisV, FaSearch, FaChevronLeft, FaChevronRight, FaRegCalendarAlt, FaClipboardList } from "react-icons/fa";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

export default function OPNurse() {
  const [rows, setRows] = useState([]);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState('success');
  const [sort, setSort] = useState("newest");
  const [openSort, setOpenSort] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [search, setSearch] = useState("");
  
  const sortRef = useRef();
  const exportRef = useRef();

  const [doctors, setDoctors] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState("All");

  const [openVitals, setOpenVitals] = useState(false);
  const [activeRow, setActiveRow] = useState(null);

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const todayIST = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const [selectedDate, setSelectedDate] = useState(todayIST);

  const load = async () => {
    try {
      const url = `${API}/api/opnurses?sort=${sort}` + (selectedDate ? `&date=${selectedDate}` : "");
      const list = await fetch(url).then((r) => r.json());
      setRows(list);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    load();
  }, [sort, selectedDate]);

  useEffect(() => {
    fetch(`${API}/api/doctors`)
      .then((r) => r.json())
      .then((data) => {
        const active = data.filter((d) => d.status === "Active");
        setDoctors(active);
      })
      .catch((err) => console.error("Error fetching doctors:", err));
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setOpenSort(false);
      if (exportRef.current && !exportRef.current.contains(e.target)) setOpenExport(false);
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
    const matchesSearch = (
      (r.patient?.patientId || "").toLowerCase().includes(q) ||
      (r.patient?.patientName || "").toLowerCase().includes(q) ||
      (r.doctor?.doctorName || "").toLowerCase().includes(q) ||
      (r.doctor?.department || "").toLowerCase().includes(q)
    );

    const matchesDept = selectedDepartment === "All" || r.doctor?.department === selectedDepartment;

    return matchesSearch && matchesDept;
  });

  const paginatedRows = filteredRows.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage
  );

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
          <h1 className={theme.pageTitle}>OP Nurse</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Entries : {filteredRows.length}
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
        </div>
      </div>

      {/* Department Selection Tabs */}
      <div className="mb-4 shrink-0">
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => { setSelectedDepartment("All"); setPage(1); }}
            className={selectedDepartment === "All" ? theme.btnPrimary : theme.btnOutline}
          >
            All Departments
          </button>
          {[...new Set(rows.map(r => r.doctor?.department))]
            .filter(Boolean)
            .map((dept) => (
              <button
                key={dept}
                onClick={() => { setSelectedDepartment(dept); setPage(1); }}
                className={selectedDepartment === dept ? theme.btnPrimary : theme.btnOutline}
              >
                {dept}
              </button>
            ))}
        </div>
      </div>

      {/* Filter Section */}
      <div className={theme.filterSection}>
        <div className="flex items-center gap-4">
          {/* SEARCH BOX */}
          <input
            type="text"
            placeholder="Search Token / Patient ID / Name / Doctor..."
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
                <th className={theme.th}>Token No</th>
                <th className={theme.th}>Patient ID</th>
                <th className={theme.th}>Patient Name</th>
                <th className={theme.th}>Department</th>
                <th className={theme.th}>Consultant</th>
                <th className={theme.th}>Status</th>
                <th className={theme.th}>Action</th>
              </tr>
            </thead>

            <tbody className={theme.tbody}>
              {paginatedRows.map((r) => (
                <tr key={r._id} className={theme.tr}>
                  <td className={theme.td}>{r.tokenNo}</td>
                  <td className={`${theme.td} font-mono`}>#{r.patient?.patientId}</td>
                  <td className={theme.td}><span className={theme.tdBold}>{r.patient?.patientName}</span></td>
                  <td className={`${theme.td} text-gray-500`}>{r.doctor?.department || "-"}</td>
                  <td className={theme.td}>
                    <b>Dr. {r.doctor?.doctorName || "Staff"}</b>
                  </td>
                  <td className={theme.td}>
                    <span
                      className={
                        r.status === "Register"
                          ? theme.badgeRed
                          : r.status === "Yet to Consult"
                          ? theme.badgeYellow
                          : r.status === "On Consultation"
                          ? theme.badgeBlue
                          : theme.badgeGreen
                      }
                    >
                      {r.status}
                    </span>
                  </td>

                  <td className={theme.td}>
                    <div className="flex items-center gap-1.5 relative action-menu-wrapper">
                      {/* Vitals Icon */}
                      <button
                        onClick={() => {
                          setActiveRow(r);
                          setOpenVitals(true);
                        }}
                        className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-[#2e37a4] hover:text-[#2e37a4] transition-colors shadow-sm bg-white"
                        title="Record Vitals"
                      >
                        <FaClipboardList className="text-[14px]" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!paginatedRows.length && (
                <tr>
                  <td
                    className="px-6 py-8 text-center text-gray-500"
                    colSpan={7}
                  >
                    No OPNurse entries found for {formatDMY(selectedDate)}.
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

      <OPNurseModal
        open={openVitals}
        entry={activeRow}
        onClose={() => setOpenVitals(false)}
        onSaved={() => {
          setOpenVitals(false);
          setActiveRow(null);
          setToastType('success');
          setToastMsg('Vitals saved successfully!');
          load();
        }}
      />
    </div>
  );
}
