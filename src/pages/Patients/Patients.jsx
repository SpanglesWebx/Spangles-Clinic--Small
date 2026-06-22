import React, { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { FaEllipsisV } from "react-icons/fa";
import { TbSquareRoundedPlus, TbSortDescending2, TbCalendarCog } from "react-icons/tb";
import { IoChevronDownOutline } from "react-icons/io5";
import { FiEye, FiEdit, FiFilter, FiList, FiGrid } from "react-icons/fi";
import { FaRegTrashAlt } from "react-icons/fa";
import { theme } from "../../styles/theme";

import Pagination from "../../components/Pagination";

const API = import.meta.env.VITE_API_URL;

export default function Patients() {
  const [sort, setSort] = useState("newest");
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [openSort, setOpenSort] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [openRow, setOpenRow] = useState(null);
  
  // Pagination State
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const sortRef = useRef();
  const exportRef = useRef();

  const [search, setSearch] = useState("");

  const filteredRows = rows.filter((r) => {
  const q = search.toLowerCase();

  return (
    r.patientId.toLowerCase().includes(q) ||
    r.patientName.toLowerCase().includes(q)
  );
});

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) {
        setOpenSort(false);
      }
      if (exportRef.current && !exportRef.current.contains(e.target)) {
        setOpenExport(false);
      }
      if (!e.target.closest(".action-menu-wrapper")) {
        setOpenRow(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const paginatedRows = filteredRows.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage
  );

  const load = async () => {
    const [listRes, countRes] = await Promise.all([
      fetch(`${API}/api/patients?sort=${sort}`).then((r) => r.json()),
      fetch(`${API}/api/patients/count`).then((r) => r.json()),
    ]);
    setRows(listRes);
    setCount(countRes.count || listRes.length);
  };

  useEffect(() => {
    load();
  }, [sort]);

   {/* SEARCH BOX */}
  useEffect(() => {
  const saved = localStorage.getItem("patientSearch");
  if (saved) setSearch(saved);
}, []);

  const handleDelete = async (id) => {
    if (!confirm("Delete this patient?")) return;
    await fetch(`${API}/api/patients/${id}`, { method: "DELETE" });
    load();
  };

  const fmt = (d) => (d ? new Date(d).toLocaleDateString("en-GB") : "-");

  const calculateAge = (dob) => {
    if (!dob) return "-";
    const birth = new Date(dob);
    const today = new Date();
    let years = today.getFullYear() - birth.getFullYear();
    let months = today.getMonth() - birth.getMonth();
    let days = today.getDate() - birth.getDate();
    if (days < 0) {
      months--;
      const lastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
      days += lastMonth.getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }
    if (years >= 1) return years;
    if (months > 0) return `${months}M ${days}D`;
    return `${days}D`;
  };

  return (
    <div className={theme.pageContainer}>
      {/* Header Section */}
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3">
          <h1 className={theme.pageTitle}>Patients List</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Patients : {filteredRows.length}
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
            to="/patients/new"
            className={theme.btnPrimary}
          >
            + New Patient
          </Link>
        </div>
      </div>

      {/* Filter Section */}
      <div className={theme.filterSection}>
        {/* SEARCH BOX */}
        <input
          type="text"
          placeholder="Search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            localStorage.setItem("patientSearch", e.target.value);
          }}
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

      {/* Table Card */}
      <div className={theme.tableCard}>
        {/* Table ////////////////////////////////////////////////////// */}
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Patient ID</th>
                <th className={theme.th}>Patient Name</th>
                <th className={theme.th}>Gender</th>
                <th className={theme.th}>Age</th>
                <th className={theme.th}>Mobile Num</th>
                {/* <th className={theme.th}>Department</th>
                <th className={theme.th}>Doctor Name</th>
                <th className={theme.th}>Last Visit</th> */}
                <th className={theme.th}>Status</th>
                <th className={theme.th}>Action</th>
              </tr>
            </thead>

            <tbody className={theme.tbody}>
              {paginatedRows.map((r) => (
                <tr key={r._id} className={theme.tr}>
                  <td className={theme.td}>
                    #{r.patientId}
                  </td>
                  <td className={theme.td}><span className={theme.tdBold}>{r.patientName}</span></td>
                  <td className={theme.td}>{r.gender}</td>
                  <td className={theme.td}>{calculateAge(r.dob)}</td>
                  <td className={theme.td}>{r.mobile}</td>

                  {/* <td className={theme.td}>{r.department}</td>
                  <td className={theme.td}><span><b>{r.doctorName}</b></span></td>
                  <td className={theme.td}>{fmt(r.lastVisit)}</td> */}

<td className={theme.td}>
  <span
    className={
      r.patientType === "In Patient" || r.patientType === "Inpatient"
        ? theme.badgeRed
        : theme.badgeGreen
    }
  >
    {r.patientType || "Out Patient"}
  </span>
</td>

                  <td className={theme.td}>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/patients/${r._id}`}
                        className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] transition-colors"
                        title="View Patient"
                      >
                        <FiEye className="text-[14px]" />
                      </Link>

                      {r.status === "Active" && (
                        <Link
                          to={`/patients/${r._id}/edit`}
                          className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] transition-colors"
                          title="Edit Patient"
                        >
                          <FiEdit className="text-[14px]" />
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {!rows.length && (
                <tr>
                  <td
                    className="px-6 py-8 text-center text-gray-500"
                    colSpan={8}
                  >
                    No patients found.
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









