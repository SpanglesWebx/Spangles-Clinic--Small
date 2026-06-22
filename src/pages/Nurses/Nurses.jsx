import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaEllipsisV } from "react-icons/fa";
import { IoChevronDownOutline } from "react-icons/io5";
import { TbSquareRoundedPlus, TbSortDescending2 } from "react-icons/tb";
import { FiEye, FiEdit, FiFilter, FiList, FiGrid } from "react-icons/fi";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";

const API = import.meta.env.VITE_API_URL;

export default function Nurses() {
  const [sort, setSort] = useState("newest");
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [openRow, setOpenRow] = useState(null);
  const [openSort, setOpenSort] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [viewMode, setViewMode] = useState("list");
  const sortRef = useRef();
  const exportRef = useRef();
  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const filteredRows = rows.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.nurseId.toLowerCase().includes(q) ||
      r.nurseName.toLowerCase().includes(q)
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
      if (!e.target.closest(".action-menu-wrapper")) setOpenRow(null);
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const load = async () => {
    try {
      const [list, c] = await Promise.all([
        fetch(`${API}/api/nurses?sort=${sort}`).then((r) => r.json()),
        fetch(`${API}/api/nurses/count`).then((r) => r.json()),
      ]);
      setRows(list);
      setCount(c.count || list.length);
    } catch (err) {
      console.error("Error loading nurses:", err);
    }
  };

  useEffect(() => {
    load();
  }, [sort]);

  const handleDelete = async (id) => {
    if (!confirm("Delete this nurse?")) return;
    await fetch(`${API}/api/nurses/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className={theme.pageContainer}>
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3">
          <h1 className={theme.pageTitle}>Nurses</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Nurses : {filteredRows.length}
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

          <div className="flex items-center border border-gray-200 rounded overflow-hidden bg-white h-[35px]">
            <button type="button" onClick={() => setViewMode("list")} className={`h-full px-[10px] flex items-center justify-center transition-colors ${viewMode === "list" ? "bg-gray-100 text-gray-700" : "text-gray-500 hover:bg-gray-100"}`}>
              <FiList size={16} />
            </button>
            <button type="button" onClick={() => setViewMode("grid")} className={`h-full px-[10px] flex items-center justify-center border-l border-gray-200 transition-colors ${viewMode === "grid" ? "bg-gray-100 text-gray-700" : "text-gray-400 hover:bg-gray-50"}`}>
              <FiGrid size={16} />
            </button>
          </div>

          <Link to="/nurses/new" className={theme.btnPrimary}>
            <TbSquareRoundedPlus className="text-lg" /> New Nurse
          </Link>
        </div>
      </div>

      <div className={theme.filterSection}>
        <input type="text" placeholder="Search Nurse ID / Name..." value={search} onChange={(e) => setSearch(e.target.value)} className={theme.searchInput} />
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
        <div className={`${theme.tableWrapper} [&::-webkit-scrollbar]:hidden`} style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Nurse ID</th>
                <th className={theme.th}>Nurse Name</th>
                <th className={theme.th}>Gender</th>
                <th className={theme.th}>Role</th>
                <th className={theme.th}>Qualification</th>
                <th className={theme.th}>Joining Date</th>
                <th className={theme.th}>Status</th>
                <th className={theme.th}></th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {paginatedRows.map((r) => (
                <tr key={r._id} className={theme.tr}>
                  <td className={`${theme.td} font-mono`}>#{r.nurseId}</td>
                  <td className={theme.td}><span className={theme.tdBold}>{r.nurseName}</span></td>
                  <td className={theme.td}>{r.gender || '-'}</td>
                  <td className={theme.td}>{r.role || '-'}</td>
                  <td className={theme.td}>{r.education && r.education.length > 0 ? r.education[0].qualification : '-'}</td>
                  <td className={theme.td}>{r.joiningDate ? new Date(r.joiningDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}</td>
                  <td className={theme.td}><span className={r.status === 'Active' ? theme.badgeGreen : theme.badgeRed}>{r.status || '-'}</span></td>
                  <td className={theme.td}>
                    <div className="flex items-center gap-2 relative action-menu-wrapper">
                      {/* Three-dot & Hover Menu */}
                      <div className="relative group">
                        <button className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] group-hover:border-gray-800 group-hover:text-[#2e37a4] transition-colors">
                          <FaEllipsisV className="text-[11px]" />
                        </button>
                        <div className="absolute hidden group-hover:block left-1/2 -translate-x-1/2 top-7 w-36 rounded-md border border-gray-200 bg-white shadow-md z-30">
                          <Link to={`/nurses/${r._id}`} className="flex items-center gap-3 px-4 py-2 hover:bg-[#f0f6ff] text-gray-700 text-[13px] whitespace-nowrap">
                            <FiEye className="text-gray-600 text-[15px]" />
                            <span>View Details</span>
                          </Link>
                          {r.status === 'Active' && (
                            <Link to={`/nurses/${r._id}/edit`} className="flex items-center gap-3 px-4 py-2 hover:bg-[#f0f6ff] text-gray-700 text-[13px] whitespace-nowrap">
                              <FiEdit className="text-gray-600 text-[15px]" />
                              <span>Edit</span>
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={10} className="px-6 py-8 text-center text-gray-500">
                    No nurses found.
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
