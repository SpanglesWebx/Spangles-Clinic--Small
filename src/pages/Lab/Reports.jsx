import { theme } from "../../styles/theme";
import React, { useState } from "react";
import { FiSearch, FiPrinter, FiEdit } from "react-icons/fi";
import Pagination from "../../components/Pagination.jsx";

export default function ReportsHistory({
  completedRequests,
  filteredRequests,
  searchQuery,
  setSearchQuery,
  catalog,
  formatDate,
  setActivePrintRequest,
  handleOpenResultModal
}) {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  const completedList = filteredRequests.filter(r => r.status === "Completed" || r.status === "Resulted");
  const paginatedList = completedList.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <div className="space-y-4 flex flex-col animate-in fade-in duration-300">
      <div className={theme.tableCard}>
      <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-lg font-bold text-gray-800">Lab Analysis Reports & History</h2>
        <div className="relative w-full md:w-64">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search Completed Reports..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${theme.searchInput} w-full pl-9`}
          />
        </div>
      </div>

      <div className={theme.tableWrapper}>
        <table className={theme.table}>
          <thead className={theme.thead}>
            <tr>
              <th className={theme.th}>Request ID</th>
              <th className={theme.th}>Patient Details</th>
              <th className={theme.th}>Test Details</th>
              <th className={theme.th}>Observed Value</th>
              <th className={theme.th}>Reference Interval</th>
              <th className={theme.th}>Status</th>
              <th className={theme.th}>Price</th>
              <th className={theme.th}>Completed On</th>
              <th className={theme.th}>Action</th>
            </tr>
          </thead>
          <tbody className={theme.tbody}>
            {paginatedList.map((r) => {
              const testDetails = catalog.find(c => c.code === r.testCode) || { refRange: "-", unit: "", category: "General" };
              return (
                <tr key={r.id} className={theme.tr}>
                  <td className={theme.td}>
                    <span className="font-bold text-gray-600">{r.id}</span>
                  </td>
                  <td className={theme.td}>
                    <div className="font-bold text-gray-800">{r.patientName}</div>
                    <div className="text-[10px] text-gray-500 font-semibold mt-0.5">
                      {r.age !== "-" ? `${r.age} Y` : "Age N/A"} / {r.gender}
                    </div>
                    <div className="text-[10px] text-gray-400 mt-0.5">ID: {r.patientId || "WALK-IN"}</div>
                    <div className="text-[10px] text-gray-400 mt-0.5">Referrer: {r.doctorName}</div>
                  </td>
                  <td className={theme.td}>
                    <div className="font-bold text-gray-800">{r.testName}</div>
                    <div className="text-[10px] text-gray-500 font-semibold">{r.testCode}</div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      <span className={theme.badgeBlue}>
                        {testDetails.category || "General"}
                      </span>
                      <span className={theme.badgeGray}>
                        {r.sample || "Whole Blood"}
                      </span>
                    </div>
                  </td>
                  <td className={theme.td}>
                    {r.subResults && r.subResults.length > 0 ? (
                      <div className="flex flex-col gap-1">
                        {r.subResults.map((sub, i) => (
                          <div key={i} className="flex items-center gap-2 text-[10px]">
                            <span className="truncate w-24 text-gray-500 text-left" title={sub.name}>{sub.name}:</span>
                            <span className={`px-1.5 py-0.5 rounded font-bold ${
                              sub.flag === 'High' ? 'text-red-600 bg-red-50 border border-red-200' :
                              sub.flag === 'Low' ? 'text-blue-600 bg-blue-50 border border-blue-200' :
                              'text-slate-600 bg-slate-50 border border-slate-200'
                            }`}>
                              {sub.value || "-"} {sub.unit !== "-" ? sub.unit : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className={
                        r.resultFlag === "High" ? "text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded" :
                        r.resultFlag === "Low" ? `${theme.activeText} bg-blue-50 border border-blue-200 px-2 py-0.5 rounded` :
                        "text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded"
                      }>
                        {r.resultValue} {testDetails.unit !== "-" ? testDetails.unit : ""}
                      </span>
                    )}
                  </td>
                  <td className={theme.td}>
                    {r.subResults && r.subResults.length > 0 ? (
                      <div className="flex flex-col gap-1">
                        {r.subResults.map((sub, i) => (
                          <div key={i} className="flex items-center text-[10px] py-[3px]">
                            <span className="text-gray-600">
                              {sub.refRange || "-"} {sub.unit !== "-" ? sub.unit : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <>{testDetails.refRange} {testDetails.unit !== "-" ? testDetails.unit : ""}</>
                    )}
                  </td>
                  <td className={theme.td}>
                    <span className={theme.badgeBlue}>
                      {r.status || "Resulted"}
                    </span>
                  </td>
                  <td className={theme.td}>
                    <span className="font-bold text-gray-800">₹{r.price || 0}</span>
                  </td>
                  <td className={theme.td}>{formatDate(r.completedDate)}</td>
                  <td className={theme.td}>
                    <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setActivePrintRequest(r)}
                      className="flex items-center gap-1 bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-600 font-semibold px-3 py-1.5 rounded transition-all text-[11px]"
                    >
                      <FiPrinter /> View/Print
                    </button>
                    <button
                      onClick={() => handleOpenResultModal(r)}
                      className="flex items-center gap-1 bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-600 font-semibold px-3 py-1.5 rounded transition-all text-[11px]"
                    >
                      <FiEdit /> Edit
                    </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {completedList.length === 0 && (
              <tr>
                <td colSpan="9" className="px-6 py-8 text-center text-gray-400">No completed analysis reports found.</td>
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
        totalEntries={completedList.length}
      />
    </div>
  );
}
