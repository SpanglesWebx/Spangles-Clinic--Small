import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaEllipsisV, FaRegTrashAlt } from "react-icons/fa";
import { IoChevronDownOutline } from "react-icons/io5";
import { TbSquareRoundedPlus, TbSortDescending2, TbCalendarCog } from "react-icons/tb";
import { FiEye, FiEdit, FiFilter, FiList, FiGrid } from "react-icons/fi";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";

const API = import.meta.env.VITE_API_URL;

export default function Doctors(){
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
    r.doctorId.toLowerCase().includes(q) ||
    r.doctorName.toLowerCase().includes(q)
  );
});

  const paginatedRows = filteredRows.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage
  );

  useEffect(()=>{
    const h = (e)=>{
      if (sortRef.current && !sortRef.current.contains(e.target)) setOpenSort(false);
      if (exportRef.current && !exportRef.current.contains(e.target)) setOpenExport(false);
      if (!e.target.closest(".action-menu-wrapper")) setOpenRow(null);
    };
    document.addEventListener("mousedown", h);
    return ()=>document.removeEventListener("mousedown", h);
  },[]);

  const load = async () => {
    const [list, c] = await Promise.all([
      fetch(`${API}/api/doctors?sort=${sort}`).then(r=>r.json()),
      fetch(`${API}/api/doctors/count`).then(r=>r.json()),
    ]);
    setRows(list);
    setCount(c.count || list.length);
  };
  useEffect(()=>{ load(); }, [sort]);

  const handleDelete = async (id) => {
    if(!confirm("Delete this doctor?")) return;
    await fetch(`${API}/api/doctors/${id}`, { method: "DELETE" });
    load();
  };

  const expYears = (exp=[]) => exp.reduce((t,e)=>t+(Number(e.years)||0),0);

  return (
    <div className={theme.pageContainer}>
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3">
          <h1 className={theme.pageTitle}>Doctors</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Doctors : {filteredRows.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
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
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`h-full px-[10px] flex items-center justify-center transition-colors ${viewMode === "list" ? "bg-gray-100 text-gray-700" : "text-gray-500 hover:bg-gray-100"}`}
            >
              <FiList size={16} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`h-full px-[10px] flex items-center justify-center border-l border-gray-200 transition-colors ${viewMode === "grid" ? "bg-gray-100 text-gray-700" : "text-gray-400 hover:bg-gray-50"}`}
            >
              <FiGrid size={16} />
            </button>
          </div>

          <Link to="/doctors/new" className={theme.btnPrimary}>
            <TbSquareRoundedPlus className="text-lg" /> New Doctor
          </Link>
        </div>
      </div>

      <div className={theme.filterSection}>
        <input
          type="text"
          placeholder="Search Doctor ID / Name..."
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
                  <button
                    key={s}
                    onClick={() => {
                      setSort(s);
                      setOpenSort(false);
                    }}
                    className={`${theme.dropdownItem} ${sort === s ? theme.dropdownItemActive : theme.dropdownItemInactive}`}
                  >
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
                <th className={theme.th}>Doctor ID</th>
                <th className={theme.th}>Doctor Name</th>
                <th className={theme.th}>Department</th>
                <th className={theme.th}>Qualification</th>
                <th className={theme.th}>Total Experience</th>
                <th className={theme.th}>Status</th>
                <th className={theme.th}></th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {paginatedRows.map((r) => (
                <tr key={r._id} className={theme.tr}>
                  <td className={theme.td}>#{r.doctorId}</td>
                  <td className={theme.td}>
                    <span className="font-semibold">{r.doctorName}</span>
                  </td>
                  <td className={theme.td}>{r.department}</td>
                  <td className={theme.td}>
                    {r.education && r.education.length > 0
                      ? r.education.map((e) => e?.qualification).filter(Boolean).join(", ")
                      : "-"}
                  </td>
                  <td className={theme.td}>{r.totalExperience || "-"}</td>
                  <td className={theme.td}>
                    <span className={r.status === "Active" ? theme.badgeGreen : theme.badgeRed}>
                      {r.status || "-"}
                    </span>
                  </td>
                  <td className={theme.td}>
                    <div className="flex items-center gap-2 relative action-menu-wrapper">
                      {/* Three-dot & Hover Menu */}
                      <div className="relative group">
                        <button
                          className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] group-hover:border-gray-800 group-hover:text-[#2e37a4] transition-colors"
                        >
                          <FaEllipsisV className="text-[11px]" />
                        </button>
                        <div className="absolute hidden group-hover:block left-1/2 -translate-x-1/2 top-7 w-36 rounded-md border border-gray-200 bg-white shadow-md z-30">
                          <Link
                            to={`/doctors/${r._id}`}
                            className="flex items-center gap-3 px-4 py-2 hover:bg-[#f0f6ff] text-gray-700 text-[13px] whitespace-nowrap"
                          >
                            <FiEye className="text-gray-600 text-[15px]" />
                            <span>View Details</span>
                          </Link>

                          {r.status === "Active" && (
                            <Link
                              to={`/doctors/${r._id}/edit`}
                              className="flex items-center gap-3 px-4 py-2 hover:bg-[#f0f6ff] text-gray-700 text-[13px] whitespace-nowrap"
                            >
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
                <tr><td colSpan={7} className="px-6 py-8 text-center text-gray-500">No doctors found.</td></tr>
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




























// import React, { useEffect, useState, useRef } from "react";
// import { Link } from "react-router-dom";
// import { FaEllipsisV, FaUserMd } from "react-icons/fa";
// import { TbSquareRoundedPlus } from "react-icons/hi";
// import { MdOutlineSort } from "react-icons/md";
// import { IoChevronDownOutline } from "react-icons/io5";

// const API = import.meta.env.VITE_API_URL;

// export default function Doctors() {
//   const [sort, setSort] = useState("newest");
//   const [rows, setRows] = useState([]);
//   const [count, setCount] = useState(0);
//   const [openSort, setOpenSort] = useState(false);
//   const [openRow, setOpenRow] = useState(null);
//   const sortRef = useRef();

//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (sortRef.current && !sortRef.current.contains(e.target)) {
//         setOpenSort(false);
//       }
//     };
//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, []);

//   const load = async () => {
//     const [listRes, countRes] = await Promise.all([
//       fetch(`${API}/api/doctors?sort=${sort}`).then((r) => r.json()),
//       fetch(`${API}/api/doctors/count`).then((r) => r.json()),
//     ]);
//     setRows(listRes);
//     setCount(countRes.count || listRes.length);
//   };

//   useEffect(() => {
//     load();
//   }, [sort]);

//   const handleDelete = async (id) => {
//     if (!confirm("Delete this doctor?")) return;
//     await fetch(`${API}/api/doctors/${id}`, { method: "DELETE" });
//     load();
//   };

//   const fmt = (d) => (d ? new Date(d).toLocaleDateString("en-GB") : "-");

//   return (
//     <div className={theme.pageContainerScroll}>
//       <div className="flex items-center justify-between mb-1">
//         <h1 className="text-2xl font-semibold text-gray-800">Doctors</h1>
//         <Link
//           to="/doctors/new"
//           className="flex items-center gap-2 bg-[#2e37a4] hover:bg-[#252c80] text-white text-sm px-4 py-2 rounded-md shadow-sm"
//         >
//           <TbSquareRoundedPlus className="text-lg" />
//           Add New Doctor
//         </Link>
//       </div>

//       <div className="text-sm text-gray-500 mb-6">
//         <Link to="/" className="hover:text-[#2e37a4]">Home</Link> »{" "}
//         <span className="text-gray-700 font-medium">Doctors</span>
//       </div>

//       <div className="bg-white shadow-sm border border-[#d6e4ff] p-5 min-h-[70vh]">
//         <div className="-mx-5 px-5 flex items-center justify-between border-b border-[#d6e4ff] pb-3 mb-4">
//           <h2 className="text-lg font-semibold text-gray-800">
//             Total Doctors{" "}
//             <span className="ml-2 bg-red-600 text-white text-xs px-2 py-0.5 rounded-full">
//               {count}
//             </span>
//           </h2>

//           <div className="relative" ref={sortRef}>
//             <button
//               onClick={() => setOpenSort(!openSort)}
//               className="flex items-center gap-2 border border-gray-300 bg-white text-gray-800 text-sm px-3 py-2 rounded-md hover:border-blue-400 transition-colors"
//             >
//               <MdOutlineSort className="text-blue-500 text-lg" />
//               <span className="font-medium">
//                 Sort By : {sort === "newest" ? "Newest" : "Oldest"}
//               </span>
//               <IoChevronDownOutline className="text-gray-500 text-sm" />
//             </button>

//             {openSort && (
//               <div className="absolute right-0 mt-1 w-40 bg-white border border-gray-200 rounded-md shadow-lg z-10">
//                 {["newest", "oldest"].map((type) => (
//                   <button
//                     key={type}
//                     onClick={() => {
//                       setSort(type);
//                       setOpenSort(false);
//                     }}
//                     className={`block w-full text-left px-4 py-2 text-gray-700 hover:bg-[#f0f6ff] ${
//                       sort === type ? "font-semibold text-[#2e37a4]" : ""
//                     }`}
//                   >
//                     {type === "newest" ? "Newest" : "Oldest"}
//                   </button>
//                 ))}
//               </div>
//             )}
//           </div>
//         </div>

//         {/* Table */}
//         <div className="overflow-x-auto">
//           <table className="min-w-full text-sm text-gray-700 border border-[#d6e4ff] border-collapse">
//             <thead className="bg-[#f0f6ff] text-gray-700 border-b border-[#d6e4ff]">
//               <tr>
//                 <th className="px-6 py-3 text-left font-semibold">Doctor ID</th>
//                 <th className="px-6 py-3 text-left font-semibold">Name</th>
//                 <th className="px-6 py-3 text-left font-semibold">Department</th>
//                 <th className="px-6 py-3 text-left font-semibold">Specialist</th>
//                 <th className="px-6 py-3 text-left font-semibold">Mobile</th>
//                 <th className="px-6 py-3 text-left font-semibold">Status</th>
//                 <th className="px-3 py-3 text-right"></th>
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-[#d6e4ff]">
//               {rows.map((r) => (
//                 <tr key={r._id} className="hover:bg-[#f9fbff] transition-all">
//                   <td className="px-6 py-3 font-mono text-gray-800">#{r.doctorId}</td>
//                   <td className="px-6 py-3 flex items-center gap-3">
//                     {r.image ? (
//                       <img src={`data:${r.image.contentType};base64,${r.image.data}`} alt="" className="w-9 h-9 rounded-full object-cover" />
//                     ) : (
//                       <FaUserMd className="text-gray-400 text-2xl" />
//                     )}
//                     <span className="font-semibold text-gray-800 capitalize">{r.name}</span>
//                   </td>
//                   <td className="px-6 py-3">{r.department}</td>
//                   <td className="px-6 py-3">{r.specialist}</td>
//                   <td className="px-6 py-3">{r.mobile}</td>
//                   <td className="px-6 py-3">
//                     <span className={`text-xs px-3 py-1 rounded-full font-medium ${
//                       r.status === "Working" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
//                     }`}>
//                       {r.status}
//                     </span>
//                   </td>
//                   <td className="px-3 py-3 text-right relative">
//                     <button
//                       onClick={() => setOpenRow(openRow === r._id ? null : r._id)}
//                       className="p-2 rounded hover:bg-gray-100 text-gray-600"
//                     >
//                       <FaEllipsisV />
//                     </button>
//                     {openRow === r._id && (
//                       <div className="absolute right-3 mt-2 w-40 rounded-md border border-gray-100 bg-white shadow-lg z-10">
//                         <Link to={`/doctors/${r._id}`} className="block px-4 py-2 text-center hover:bg-gray-50 text-gray-700">View Details</Link>
//                         <Link to={`/doctors/${r._id}/edit`} className="block px-4 py-2 text-center hover:bg-gray-50 text-gray-700">Edit</Link>
//                         <button onClick={() => handleDelete(r._id)} className="w-full px-4 py-2 text-center hover:bg-gray-50 text-gray-700">Delete</button>
//                       </div>
//                     )}
//                   </td>
//                 </tr>
//               ))}
//               {!rows.length && (
//                 <tr><td className="px-6 py-8 text-center text-gray-500" colSpan={8}>No doctors found.</td></tr>
//               )}
//             </tbody>
//           </table>
//         </div>
//       </div>
//     </div>
//   );
// }
