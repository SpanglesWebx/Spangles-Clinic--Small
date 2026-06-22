import React, { useState } from "react";
import {
  FiSearch,
  FiPlusCircle,
  FiActivity,
  FiClock,
  FiUser,
  FiThermometer,
  FiDroplet,
  FiSettings,
  FiAlertTriangle,
  FiFolder,
  FiChevronRight,
  FiCheck,
  FiArrowLeft,
  FiPrinter,
  FiEdit
} from "react-icons/fi";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination.jsx";

const getInitials = (name) => {
  const parts = (name || "").split(" ");
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (name ? name.slice(0, 2) : "PT").toUpperCase();
};

const getAvatarBg = (isStat) => {
  if (isStat) {
    return "bg-[#ef4444] text-white";
  }
  return `${theme.activeBg} text-white`;
};

const getPriority = (testName) => {
  const name = (testName || "").toLowerCase();
  if (name.includes("stat")) {
    return { label: "STAT", color: theme.badgeRed };
  }
  return { label: "Routine", color: theme.badgeBlue };
};

export default function PatientRequests({
  pendingRequests,
  filteredRequests,
  searchQuery,
  setSearchQuery,
  setShowRequestModal,
  handleOpenResultModal,
  handleCollectSample,
  formatDate,
  setActivePrintRequest
}) {
  const [filterTab, setFilterTab] = useState("all");
  const [confirmingReq, setConfirmingReq] = useState(null);
  const [viewingPatientGroup, setViewingPatientGroup] = useState(null);

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Filter logic based on tab
  const getFilteredRequestsByTab = () => {
    const basePending = filteredRequests.filter(r => r.status === "Pending" || r.status === "Sample Collected");
    if (filterTab === "stat") {
      return basePending.filter(r => getPriority(r.testName).label === "STAT");
    }
    if (filterTab === "blood") {
      return basePending.filter(r => (r.sample || "").toLowerCase().includes("blood"));
    }
    if (filterTab === "urine") {
      return basePending.filter(r => (r.sample || "").toLowerCase().includes("urine"));
    }
    return basePending;
  };

  const currentRequests = getFilteredRequestsByTab();

  // Group the currentRequests by patientId
  const getPatientGroups = (requestsList) => {
    const groups = [];
    requestsList.forEach(r => {
      let group = groups.find(g => g.patientId === r.patientId);
      if (!group) {
        group = {
          patientId: r.patientId,
          patientName: r.patientName,
          age: r.age,
          gender: r.gender,
          requests: []
        };
        groups.push(group);
      }
      group.requests.push(r);
    });
    return groups;
  };

  const patientGroups = getPatientGroups(currentRequests);

  const paginatedGroups = patientGroups.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  const freshViewingGroup = viewingPatientGroup
    ? {
      ...viewingPatientGroup,
      requests: filteredRequests.filter(r => r.patientId === viewingPatientGroup.patientId && r.status !== "Pending Billing")
    }
    : null;

  // Statistics calculation
  const totalPending = pendingRequests.length;
  const statCount = pendingRequests.filter(r => getPriority(r.testName).label === "STAT").length;
  const bloodCount = pendingRequests.filter(r => (r.sample || "").toLowerCase().includes("blood")).length;
  const urineCount = pendingRequests.filter(r => (r.sample || "").toLowerCase().includes("urine")).length;

  // Specimen distribution statistics
  const specimenCounts = pendingRequests.reduce((acc, curr) => {
    const s = curr.sample || "Other";
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});

  if (freshViewingGroup) {
    const pendingOrCollectedCount = freshViewingGroup.requests.filter(
      r => r.status === "Pending" || r.status === "Sample Collected"
    ).length;

    return (
      <div className="space-y-6 flex flex-col animate-in fade-in duration-200">
        {/* Back navigation */}
        <div className="flex items-center justify-between pb-2">
          <button
            onClick={() => setViewingPatientGroup(null)}
            className={theme.btnOutline}
          >
            <FiArrowLeft size={14} /> Back to Patients
          </button>

          <h2 className="text-lg font-bold text-gray-800 uppercase tracking-wide">
            Patient Lab Requisitions
          </h2>
        </div>

        {/* Patient Details Header Card */}
        <div className={theme.infoCard}>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg flex-shrink-0 ${theme.activeBg} text-white`}>
                {getInitials(freshViewingGroup.patientName)}
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-gray-900 leading-snug">
                  {freshViewingGroup.patientName}
                </h3>
                <div className="text-xs text-gray-500 font-semibold mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>Patient ID: <b className="text-gray-700 font-mono">{freshViewingGroup.patientId}</b></span>
                  <span className="text-gray-300">|</span>
                  <span>Age/Gender: <b className="text-gray-700">{freshViewingGroup.age !== "-" ? `${freshViewingGroup.age} Y` : "Age N/A"} / {freshViewingGroup.gender}</b></span>
                </div>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wide">Total Tests Requested</div>
              <div className={`text-xl font-black ${theme.activeText} mt-0.5`}>{freshViewingGroup.requests.length} Tests</div>
            </div>
          </div>
        </div>

        {pendingOrCollectedCount === 0 && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded p-4 text-xs font-semibold flex items-center gap-3 shadow-sm animate-in slide-in-from-top-4 duration-200">
            <FiCheck className="text-emerald-500 text-lg flex-shrink-0" />
            <div>
              <p className="font-extrabold uppercase tracking-wide text-emerald-950">All Tests Completed!</p>
              <p className="text-[11px] text-emerald-700 mt-0.5 font-medium">All diagnostic requisitions for this patient have been processed, analyzed, and approved.</p>
            </div>
          </div>
        )}

        {/* Tests Table Container */}
        <div className={theme.tableCard}>
          <div className={theme.tableWrapper}>
            {freshViewingGroup.requests.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <FiCheck className="mx-auto text-green-500 mb-3" size={40} />
                <p className="text-sm font-extrabold text-gray-600">No test requisitions found for this patient.</p>
                <button
                  onClick={() => setViewingPatientGroup(null)}
                  className={theme.btnPrimary}
                >
                  Back to Patient List
                </button>
              </div>
            ) : (
              <table className={theme.table}>
                  <thead className={theme.thead}>
                    <tr>
                      <th className={theme.th}>Test Requisition</th>
                      <th className={theme.th}>Order ID</th>
                      <th className={theme.th}>Pay ID</th>
                      <th className={theme.th}>Priority</th>
                      <th className={theme.th}>Status</th>
                      <th className={theme.th}>Referrer / Time</th>
                      <th className={theme.th}>Action</th>
                    </tr>
                  </thead>
                  <tbody className={theme.tbody}>
                    {freshViewingGroup.requests.map((r) => {
                    const priority = getPriority(r.testName);
                    const isStat = priority.label === "STAT";
                    return (
                      <tr
                        key={r.id}
                        className={`${theme.tr} ${isStat ? "bg-rose-50/20" : ""}`}
                      >
                        <td className={theme.td}>
                          <div className="font-bold text-gray-800 text-sm">{r.testName}</div>
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            <span className={theme.badgeBlue}>
                              {r.testCode}
                            </span>
                            <span className={theme.badgeGray}>
                              {r.sample}
                            </span>
                          </div>
                        </td>
                        <td className={theme.td}>
                          <div className="font-semibold text-[#252c80] text-xs">
                            {r.orderId || "-"}
                          </div>
                        </td>
                        <td className={theme.td}>
                          {r.payId ? (
                            <div className="font-semibold text-[#252c80] text-xs">
                              {r.payId}
                            </div>
                          ) : (
                            <div className="font-semibold text-gray-400 text-xs">
                              -
                            </div>
                          )}
                        </td>
                        <td className={theme.td}>
                          <span className="text-sm font-semibold text-gray-700">
                            {priority.label}
                          </span>
                        </td>
                        <td className={theme.td}>
                          {r.status === "Sample Collected" ? (
                            <span className={theme.badgeGray}>
                              Sample Collected
                            </span>
                          ) : r.status === "Resulted" || r.status === "Completed" ? (
                            <span className={theme.badgeGreen}>
                              Resulted
                            </span>
                          ) : (
                            <span className={theme.badgeBlue}>
                              Pending
                            </span>
                          )}
                        </td>
                        <td className={theme.td}>
                          <div className="font-semibold text-gray-800">Dr. {r.doctorName}</div>
                          <div className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                            <FiClock size={11} className={isStat ? "text-rose-500 animate-pulse" : ""} />
                            <span>Ordered {formatDate(r.requestedDate)}</span>
                          </div>
                        </td>
                        <td className={theme.td}>
                          {r.status === "Sample Collected" ? (
                            <button
                              onClick={() => handleOpenResultModal(r)}
                              className={theme.btnPrimary}
                            >
                              Enter Results <FiChevronRight />
                            </button>
                          ) : r.status === "Resulted" || r.status === "Completed" ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => setActivePrintRequest(r)}
                                className={theme.btnOutline}
                                title="Print Report"
                              >
                                <FiPrinter size={12} /> Print
                              </button>
                              <button
                                onClick={() => handleOpenResultModal(r)}
                                className={theme.btnOutline}
                                title="Edit Result"
                              >
                                <FiEdit size={12} /> Edit
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmingReq(r)}
                              className={theme.btnPrimary}
                            >
                              Collect Sample
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
            </table>
            )}
          </div>
        </div>

        {/* Confirmation Modal for Specimen Collection */}
        {confirmingReq && (
          <div className={theme.modalOverlay}>
            <div className={theme.modalContent}>
              {/* Header */}
              <div className={theme.thead}>
                <span className={`p-1.5 ${theme.activeBg} text-white rounded-full`}>
                  <FiActivity size={16} />
                </span>
                <h3 className="font-extrabold text-sm text-gray-800 uppercase tracking-wide">Confirm Specimen Collection</h3>
              </div>

              {/* Body */}
              <div className="p-5 space-y-4">
                <p className="text-xs text-gray-500 font-medium">
                  Are you sure you want to mark the specimen as collected for this patient request?
                </p>

                <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-semibold">Patient:</span>
                    <span className="text-gray-800 font-bold">{confirmingReq.patientName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-semibold">Patient ID:</span>
                    <span className="text-gray-600 font-mono font-bold">{confirmingReq.patientId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-semibold">Test Name:</span>
                    <span className="text-gray-800 font-bold">{confirmingReq.testName}</span>
                  </div>
                  <div className="flex justify-between items-center border-t border-slate-200/60 pt-2 mt-1">
                    <span className="text-gray-400 font-semibold">Specimen Required:</span>
                    <span className="bg-slate-100 text-slate-700 border border-slate-300 px-2 py-0.5 rounded font-black uppercase text-[10px]">
                      {confirmingReq.sample || "Whole Blood"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="bg-slate-50 px-5 py-3.5 border-t border-slate-200 flex justify-end gap-2 text-xs">
                <button
                  onClick={() => setConfirmingReq(null)}
                  className={theme.btnCancel}
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    handleCollectSample(confirmingReq.id);
                    setConfirmingReq(null);
                  }}
                  className={theme.btnPrimary}
                >
                  Confirm Collection
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 flex flex-col animate-in fade-in duration-300">

      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
          Pending Lab Orders
          <span className={`${theme.activeBg} text-white text-xs px-2.5 py-0.5 rounded-full font-bold`}>
            {totalPending}
          </span>
        </h2>
        <button
          onClick={() => setShowRequestModal(true)}
          className={theme.btnPrimary}
        >
          <FiPlusCircle size={14} /> Order New Lab Test
        </button>
      </div>

      {/* Filters & Search Toolbar Card */}
      <div className="bg-white rounded border border-gray-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">

        {/* Quick Filter Tabs */}
        <div className={`${theme.segmentedTabContainer} self-start md:self-auto`}>
          <button
            onClick={() => setFilterTab("all")}
            className={`${theme.segmentedTabBase} ${filterTab === "all"
                ? theme.segmentedTabActive
                : theme.segmentedTabInactive
              }`}
          >
            All Orders ({totalPending})
          </button>
          <button
            onClick={() => setFilterTab("stat")}
            className={`${theme.segmentedTabBase} ${filterTab === "stat"
                ? "bg-rose-600 text-white"
                : theme.segmentedTabInactive
              }`}
          >
            STAT ({statCount})
          </button>
          <button
            onClick={() => setFilterTab("blood")}
            className={`${theme.segmentedTabBase} ${filterTab === "blood"
                ? theme.segmentedTabActive
                : theme.segmentedTabInactive
              }`}
          >
            Blood ({bloodCount})
          </button>
          <button
            onClick={() => setFilterTab("urine")}
            className={`${theme.segmentedTabBase} ${filterTab === "urine"
                ? theme.segmentedTabActive
                : theme.segmentedTabInactive
              }`}
          >
            Urine ({urineCount})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search patient, ID, test..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${theme.searchInput} w-full pl-9`}
          />
        </div>

      </div>

      {/* High-Density Interactive Table Card */}
      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Patient info</th>
                <th className={theme.th}>Age/Gender</th>
                <th className={theme.th}>Referrer / Time</th>
                <th className={theme.th}>Priority</th>
                <th className={theme.th}>Status</th>
                <th className={theme.th}>Action</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {paginatedGroups.map((g) => {
                const hasStat = g.requests.some(r => getPriority(r.testName).label === "STAT");
                const priorityLabel = hasStat ? "STAT" : "Routine";
                const priorityColor = hasStat ? theme.badgeRed : theme.badgeBlue;

                const pendingCount = g.requests.filter(r => r.status === "Pending").length;
                const collectedCount = g.requests.filter(r => r.status === "Sample Collected").length;

                return (
                  <tr
                    key={g.patientId}
                    className={`${theme.tr} ${hasStat ? "bg-rose-50/20 hover:bg-rose-50/30" : ""}`}
                  >
                    {/* Patient info with avatar */}
                    <td className={theme.td}>
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${getAvatarBg(hasStat)}`}>
                          {getInitials(g.patientName)}
                        </div>
                        <div>
                          <div className="font-bold text-gray-900 text-sm">{g.patientName}</div>
                          <div className="text-[10px] text-gray-400 font-semibold mt-0.5">
                            <span>ID: <b className="text-gray-600">{g.patientId}</b></span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Age / Gender */}
                    <td className={`${theme.td} font-semibold`}>
                      {g.age !== "-" ? `${g.age} Y` : "Age N/A"} / {g.gender}
                    </td>

                    {/* Referrer / Time */}
                    <td className={theme.td}>
                      <div className="font-semibold text-gray-800">
                        {Array.from(new Set(g.requests.map(r => r.doctorName))).map(doc => `Dr. ${doc}`).join(", ")}
                      </div>
                      <div className="text-[10px] text-gray-400 mt-0.5 flex items-center gap-1 font-semibold">
                        <FiClock size={11} className={hasStat ? "text-rose-500 animate-pulse" : ""} />
                        <span>Ordered {formatDate(g.requests[0]?.requestedDate)}</span>
                      </div>
                    </td>

                    {/* Priority badge */}
                    <td className={theme.td}>
                      <span className={priorityColor}>
                        {priorityLabel}
                      </span>
                    </td>

                    {/* Status counts */}
                    <td className={theme.td}>
                      <div className="flex flex-row flex-wrap justify-start gap-1.5 items-center">
                        {pendingCount > 0 && (
                          <span className={theme.badgeBlue}>
                            {pendingCount} Pending
                          </span>
                        )}
                        {collectedCount > 0 && (
                          <span className={theme.badgeGray}>
                            {collectedCount} Collected
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Action button */}
                    <td className={theme.td}>
                      <button
                        onClick={() => setViewingPatientGroup(g)}
                        className={theme.btnPrimary}
                      >
                        View ({g.requests.length}) <FiChevronRight />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {patientGroups.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-5 py-12 text-center text-gray-400">
                    <FiFolder className="mx-auto text-gray-300 mb-2" size={32} />
                    <p className="text-sm font-semibold text-gray-500">No pending requests matching the filter.</p>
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
        totalEntries={patientGroups.length}
      />
      
      {/* Confirmation Modal for Specimen Collection */}
      {confirmingReq && (
        <div className={theme.modalOverlay}>
          <div className={theme.modalContent}>
            {/* Header */}
            <div className={theme.thead}>
              <span className={`p-1.5 ${theme.activeBg} text-white rounded-full`}>
                <FiActivity size={16} />
              </span>
              <h3 className="font-extrabold text-sm text-gray-800 uppercase tracking-wide">Confirm Specimen Collection</h3>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              <p className="text-xs text-gray-500 font-medium">
                Are you sure you want to mark the specimen as collected for this patient request?
              </p>

              <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400 font-semibold">Patient:</span>
                  <span className="text-gray-800 font-bold">{confirmingReq.patientName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 font-semibold">Patient ID:</span>
                  <span className="text-gray-600 font-mono font-bold">{confirmingReq.patientId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 font-semibold">Test Name:</span>
                  <span className="text-gray-800 font-bold">{confirmingReq.testName}</span>
                </div>
                <div className="flex justify-between items-center border-t border-slate-200/60 pt-2 mt-1">
                  <span className="text-gray-400 font-semibold">Specimen Required:</span>
                  <span className="bg-slate-100 text-slate-700 border border-slate-300 px-2 py-0.5 rounded font-black uppercase text-[10px]">
                    {confirmingReq.sample || "Whole Blood"}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="bg-slate-50 px-5 py-3.5 border-t border-slate-200 flex justify-end gap-2 text-xs">
              <button
                onClick={() => setConfirmingReq(null)}
                className={theme.btnCancel}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleCollectSample(confirmingReq.id);
                  setConfirmingReq(null);
                }}
                className={theme.btnPrimary}
              >
                Confirm Collection
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
