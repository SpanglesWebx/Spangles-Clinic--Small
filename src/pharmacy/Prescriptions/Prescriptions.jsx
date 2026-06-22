import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HiArrowLeft } from "react-icons/hi";
import { LuPlus, LuUser, LuPill, LuFileText } from "react-icons/lu";
import { TbSortDescending2, TbClipboardList } from "react-icons/tb";
import { IoChevronDownOutline } from "react-icons/io5";
import { FaChevronLeft, FaChevronRight, FaRegCalendarAlt, FaEllipsisV } from "react-icons/fa";
import { FiFilter, FiList, FiGrid } from "react-icons/fi";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";

const API = import.meta.env.VITE_API_URL;

const Prescriptions = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("oldest");
  const [openSort, setOpenSort] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const sortRef = useRef();
  const exportRef = useRef();

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const todayIST = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const [selectedDate, setSelectedDate] = useState(todayIST);
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const navigate = useNavigate();

  const loadPrescriptions = async () => {
    try {
      setLoading(true);
      const url = `${API}/api/appointments?sort=${sort}` + (selectedDate ? `&date=${selectedDate}` : "");
      const res = await fetch(url);
      const data = await res.json();
      
      // Filter for appointments that HAVE pending prescriptions
      const activePresc = (data || [])
        .map(a => {
          if (!a.prescriptions) return a;
          // Keep only prescriptions that haven't been dispensed/administered
          const pendingPrescriptions = a.prescriptions.filter(p => p.status !== "Dispensed" && p.status !== "Administered");
          return { ...a, prescriptions: pendingPrescriptions };
        })
        .filter(a => a.prescriptions && a.prescriptions.length > 0);
        
      setAppointments(activePresc);
    } catch (err) {
      console.error("Load prescriptions error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrescriptions();
  }, [sort, selectedDate]);

  useEffect(() => {
    const handleClick = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setOpenSort(false);
      if (exportRef.current && !exportRef.current.contains(e.target)) setOpenExport(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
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

  const filtered = appointments.filter(a => {
    const q = search.toLowerCase();
    return (
      (a.tokenNo || "").toLowerCase().includes(q) ||
      (a.patient?.patientId || "").toLowerCase().includes(q) ||
      (a.patient?.patientName || "").toLowerCase().includes(q) ||
      (a.doctor?.doctorName || "").toLowerCase().includes(q)
    );
  });

  const paginatedRows = filtered.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage
  );

  const formatDosage = (p) => {
    if (p.custom) {
      const { morning, afternoon, evening, night } = p.custom;
      const parts = [morning || "0", afternoon || "0"];
      if (p.routine === "Four Times Daily") {
        parts.push(evening || "0");
      }
      parts.push(night || "0");
      return parts.join("-");
    }
    
    if (p.routine === "Once Daily") return "1-0-0";
    if (p.routine === "Twice Daily") return "1-0-1";
    if (p.routine === "Thrice Daily") return "1-1-1";
    if (p.routine === "Four Times Daily") return "1-1-1-1";
    return p.routine || "-";
  };

  const calculateTotalQty = (p) => {
    const days = parseInt(p.duration?.days) || 0;
    let daily = 0;

    if (p.custom) {
      const { morning, afternoon, evening, night } = p.custom;
      daily = (parseFloat(morning) || 0) + 
              (parseFloat(afternoon) || 0) + 
              (parseFloat(evening) || 0) + 
              (parseFloat(night) || 0);
    } else {
      const routineMap = {
        "Once Daily": 1,
        "Twice Daily": 2,
        "Thrice Daily": 3,
        "Four Times Daily": 4,
        "As Needed": 1
      };
      daily = routineMap[p.routine] || 1;
    }

    return Math.ceil(daily * days);
  };

  const handleDispense = () => {
    if (!selectedAppt) return;

    const billingData = {
      patient: {
        patientName: selectedAppt.patient?.patientName,
        patientAge: selectedAppt.patient?.age,
        patientMobile: selectedAppt.patient?.mobile,
        patientId: selectedAppt.patient?.patientId,
        appointmentId: selectedAppt._id,
        ipNumber: selectedAppt.ipNumber
      },
      prescriptions: selectedAppt.prescriptions.map(p => ({
        medicineName: p.medicineName,
        quantity: calculateTotalQty(p),
        dosage: formatDosage(p),
        category: p.category
      }))
    };

    navigate("/pharmacy/sales-bill", { state: billingData });
    setIsModalOpen(false);
  };

  return (
    <div className={theme.pageContainer}>
      {!(isModalOpen && selectedAppt) ? (
        <>
          {/* Header Section */}
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3">
          <h1 className={theme.pageTitle}>Prescriptions</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Pending : {filtered.length}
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
            <button className="h-full px-[10px] bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors flex items-center justify-center">
              <FiList size={16} />
            </button>
            <button className="h-full px-[10px] text-gray-400 hover:bg-gray-50 transition-colors border-l border-gray-200 flex items-center justify-center">
              <FiGrid size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Filter Section */}
      <div className={theme.filterSection}>
        <div className="flex items-center gap-4">
          <input
            type="text"
            placeholder="Search Token / Patient ID / Name..."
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
                  onClick={(e) => e.target.showPicker && e.target.showPicker()}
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
                <th className={theme.th}>Visit ID</th>
                <th className={theme.th}>Patient ID</th>
                <th className={theme.th}>Patient Name</th>
                <th className={theme.th}>Consultant</th>
                <th className={theme.th}>Status</th>
                <th className={theme.th}>Action</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                    Loading prescriptions...
                  </td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                    No prescriptions found for {formatDMY(selectedDate)}.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((a) => (
                  <tr key={a._id} className={theme.tr}>
                    <td className={theme.td}>
                      {a.visitId ? (
                        <span className="font-bold text-gray-800">
                          {a.visitId}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className={`${theme.td} font-mono`}>#{a.patient?.patientId || "N/A"}</td>
                    <td className={theme.td}>
                      <span className={theme.tdBold}>{a.patient?.patientName || "Unknown"}</span>
                    </td>
                    <td className={theme.td}>
                      <b>Dr. {a.doctor?.doctorName || "Staff"}</b>
                    </td>
                    <td className={theme.td}>
                      <span className={
                        a.status === "Consulted" 
                          ? theme.badgeGreen 
                          : theme.badgeBlue
                      }>
                        {a.status || "Consulted"}
                      </span>
                    </td>
                    <td className={theme.td}>
                      <div className="flex items-center gap-2 relative action-menu-wrapper">
                        <button
                          onClick={() => {
                            setSelectedAppt(a);
                            setIsModalOpen(true);
                          }}
                          className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-[#2e37a4] hover:text-[#2e37a4] transition-colors"
                          title="View Prescription"
                        >
                          <TbClipboardList className="text-[14px]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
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

        </>
      ) : (
        /* Full Page Prescription Details View */
        <div className="flex flex-col h-full bg-white rounded-lg border border-gray-200 overflow-hidden animate-in fade-in zoom-in duration-200">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50/50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#f0f4ff] border border-[#d6e4ff] flex items-center justify-center text-[#2e37a4] text-xl">
                  <LuUser />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 leading-tight">
                    {selectedAppt.patient?.patientName || "Unknown Patient"}
                  </h3>
                  <div className="flex items-center gap-2 mt-1 text-[13px] text-gray-500 font-medium">
                    <span className="text-[#2e37a4] font-semibold">#{selectedAppt.patient?.patientId}</span>
                    <span className="w-1 h-1 rounded-full bg-gray-300" />
                    <span>Out Patient</span>
                    <span className="w-1 h-1 rounded-full bg-gray-300" />
                    <span className="flex items-center gap-1"><LuFileText className="text-gray-400"/> Dr. {selectedAppt.doctor?.doctorName || "Staff"}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className={theme.btnOutline}
                title="Go Back"
              >
                <HiArrowLeft className="text-lg" /> Back to Prescriptions
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
              <div className="bg-white rounded-md border border-gray-200 overflow-hidden">
                <div className="px-5 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50/50">
                  <h5 className="font-bold text-gray-800 flex items-center gap-2">
                    <TbClipboardList className="text-[#2e37a4] text-lg" />
                    Prescribed Medications
                  </h5>
                  <span className={theme.badgeGreen}>Verified by Doctor</span>
                </div>

                <div className="overflow-x-auto">
                  <table className={theme.table}>
                    <thead className={theme.thead}>
                      <tr>
                        <th className={`${theme.th} w-12 text-center`}>#</th>
                        <th className={theme.th}>Medicine Name</th>
                        <th className={`${theme.th} text-center`}>Dosage</th>
                        <th className={`${theme.th} text-center`}>Duration</th>
                        <th className={`${theme.th} text-center`}>Timing</th>
                        <th className={`${theme.th} text-center`}>Total Qty</th>
                      </tr>
                    </thead>
                    <tbody className={theme.tbody}>
                      {(selectedAppt.prescriptions || []).map((p, i) => (
                        <tr key={i} className={theme.tr}>
                          <td className={`${theme.td} text-center font-medium text-gray-500`}>{i + 1}</td>
                          <td className={theme.td}>
                            <div className="flex flex-col">
                              <span className="font-bold text-gray-900">{p.medicineName}</span>
                              <span className="text-[11px] text-gray-500 font-medium uppercase mt-0.5">{p.category || "Tab"}</span>
                            </div>
                          </td>
                          <td className={`${theme.td} text-center`}>
                            <span className="px-2 py-1 bg-[#f0f4ff] text-[#2e37a4] rounded font-semibold text-[12px] border border-[#d6e4ff]">
                              {formatDosage(p)}
                            </span>
                          </td>
                          <td className={`${theme.td} text-center`}>
                            <span className="font-medium text-gray-700">{p.duration?.days} Days</span>
                          </td>
                          <td className={`${theme.td} text-center`}>
                            <span className="text-[12px] font-semibold text-gray-600 bg-gray-100 px-2 py-1 rounded">
                              {p.duration?.timing || "A/M"}
                            </span>
                          </td>
                          <td className={`${theme.td} text-center`}>
                            <span className="text-[13px] font-bold text-[#2e37a4]">
                              {calculateTotalQty(p)}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {(!selectedAppt.prescriptions || selectedAppt.prescriptions.length === 0) && (
                        <tr>
                          <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                            No medications prescribed.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-200 bg-white flex justify-end gap-3">
              <button 
                onClick={() => setIsModalOpen(false)}
                className={theme.btnCancel}
              >
                Cancel
              </button>
              <button 
                onClick={handleDispense}
                className={`${theme.btnPrimary} px-6 py-2 text-[14px]`}
              >
                Dispense Medications
              </button>
            </div>
          </div>
      )}
    </div>
  );
};

export default Prescriptions;
