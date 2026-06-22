import React, { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { TbSortDescending2 } from "react-icons/tb";
import { IoChevronDownOutline } from "react-icons/io5";
import { FiEye } from "react-icons/fi";
import { useRole } from "../../components/RoleContext";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";

const API = import.meta.env.VITE_API_URL;

export default function OPDoctor() {
  const { activeRole, currentUser } = useRole();
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [openSort, setOpenSort] = useState(false);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const sortRef = useRef(null);

  // Today in IST (YYYY-MM-DD)
  const todayIST = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });

  const [selectedDate, setSelectedDate] = useState(todayIST);

  /* -------------------------------------------------------
      Close sort dropdown on outside click
  ------------------------------------------------------- */
  useEffect(() => {
    const handler = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) {
        setOpenSort(false);
      }
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  /* -------------------------------------------------------
      Load doctor names / Auto-select for Doctor Role
  ------------------------------------------------------- */
  const ALL_DOCTORS = { _id: "all", doctorId: "all", doctorName: "All Doctors" };

  useEffect(() => {
    if (activeRole === "Doctor" && currentUser) {
      setSelectedDoctor(currentUser);
      loadPatients(currentUser.doctorId, selectedDate);
    } else {
      fetch(`${API}/api/doctors/names`)
        .then((r) => r.json())
        .then((data) => {
          setDoctors(data);
          // Default to All Doctors when loaded
          if (!selectedDoctor) {
            selectDoctor(ALL_DOCTORS);
          }
        })
        .catch(() => { });
    }
  }, [activeRole, currentUser]);

  /* -------------------------------------------------------
      Navigation date helpers
  ------------------------------------------------------- */
  const changeDateBy = (days) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);

    const newDate = d.toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });

    setSelectedDate(newDate);
    if (selectedDoctor) loadPatients(selectedDoctor.doctorId, newDate);
  };

  const onDateSelect = (date) => {
    setSelectedDate(date);
    if (selectedDoctor) loadPatients(selectedDoctor.doctorId, date);
  };

  const formatDMY = (dateStr) => {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-");
    return `${d}-${m}-${y}`;
  };

  /* -------------------------------------------------------
      Load appointments for doctor
  ------------------------------------------------------- */
  const loadPatients = async (doctorId, date = selectedDate) => {
    if (!doctorId) return;

    setLoading(true);

    try {
      let url = `${API}/api/opdoctor/${doctorId}?date=${date}`;
      if (doctorId === "all") {
        url = `${API}/api/appointments?date=${date}`;
      }

      const res = await fetch(url);
      let list = await res.json();

      if (doctorId === "all") {
        // Filter out appointments that aren't assigned to any doctor
        list = list.filter((p) => p.doctor && p.doctor.doctorId);
      }

      setPatients(list);
    } catch (err) {
      console.error("LoadPatients Error:", err);
    } finally {
      setLoading(false);
    }
  };

  /* -------------------------------------------------------
      Select doctor
  ------------------------------------------------------- */
  const selectDoctor = (doc) => {
    setSelectedDoctor(doc);
    loadPatients(doc.doctorId);
  };

  /* -------------------------------------------------------
      Search + Sort
  ------------------------------------------------------- */
  const filteredPatients = patients
    .filter((p) => {
      const text =
        (p.tokenNo || "") +
        (p.patient?.patientId || "") +
        (p.patient?.patientName || "");
      return text.toLowerCase().includes(search.toLowerCase());
    })
    .sort((a, b) => {
      return sort === "newest"
        ? new Date(b.createdAt) - new Date(a.createdAt)
        : new Date(a.createdAt) - new Date(b.createdAt);
    });

  const paginatedRows = filteredPatients.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage
  );

  /* -------------------------------------------------------
      UI START
  ------------------------------------------------------- */
  return (
    <div className={theme.pageContainer}>
      {/* HEADER */}
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3">
          <h1 className={theme.pageTitle}>OP Doctor</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Entries : {filteredPatients.length}
          </span>
        </div>
      </div>

      {/* SELECT DOCTOR - Only show for non-doctor roles */}
      {activeRole !== "Doctor" && (
        <div className="mb-4 shrink-0">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => selectDoctor(ALL_DOCTORS)}
              className={selectedDoctor?._id === "all" ? theme.btnPrimary : theme.btnOutline}
            >
              All Doctors
            </button>
            {doctors.map((d) => (
              <button
                key={d._id}
                onClick={() => selectDoctor(d)}
                className={selectedDoctor?._id === d._id ? theme.btnPrimary : theme.btnOutline}
              >
                {d.doctorName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* PATIENT LIST */}
      {selectedDoctor && (
        <>
          <div className={theme.filterSection}>
            <div className="flex items-center gap-4">
              {/* SEARCH */}
              <input
                type="text"
                placeholder="Search Token / Patient ID / Name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={theme.searchInput}
              />

              {/* DATE PICKER */}
              <div className="flex items-center gap-2 border border-gray-200 bg-white text-gray-800 text-[13px] px-2 py-1.5 rounded shadow-sm">
                <button type="button" onClick={() => changeDateBy(-1)} className="flex items-center justify-center w-5 h-5 hover:bg-gray-100 rounded">
                  <FaChevronLeft className="text-gray-500 text-xs" />
                </button>

                <div className="flex items-center gap-2 px-2 border-x border-gray-100">
                  <span className="font-medium text-gray-700">{formatDMY(selectedDate)}</span>
                  <div className="relative">
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => onDateSelect(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </div>
                </div>

                <button type="button" onClick={() => changeDateBy(1)} className="flex items-center justify-center w-5 h-5 hover:bg-gray-100 rounded">
                  <FaChevronRight className="text-gray-500 text-xs" />
                </button>
              </div>
            </div>

            {/* RIGHT SIDE SORT */}
            <div className="flex items-center gap-3">
              <div className="relative" ref={sortRef}>
                <button
                  onClick={() => setOpenSort(!openSort)}
                  className={theme.btnOutline}
                >
                  <TbSortDescending2 className="text-black text-lg" />
                  <span className="font-medium">
                    Sort By : {sort === "newest" ? "Newest" : "Oldest"}
                  </span>
                  <IoChevronDownOutline className="text-gray-500" />
                </button>

                {openSort && (
                  <div className={theme.dropdownMenu}>
                    {["newest", "oldest"].map((s) => (
                      <button
                        key={s}
                        onClick={() => {
                          setSort(s);
                          setOpenSort(false);
                        }}
                        className={`${theme.dropdownItem} ${sort === s ? theme.dropdownItemActive : theme.dropdownItemInactive
                          }`}
                      >
                        {s === "newest" ? "Newest" : "Oldest"}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* TABLE */}
          <div className={theme.tableCard}>
            <div className={theme.tableWrapper}>
              <table className={theme.table}>
                <thead className={theme.thead}>
                  <tr>
                    <th className={theme.th}>
                      Token No
                    </th>
                    <th className={theme.th}>
                      Patient ID
                    </th>
                    <th className={theme.th}>
                      Patient Name
                    </th>
                    <th className={theme.th}>
                      Doctor
                    </th>
                    <th className={theme.th}>
                      Status
                    </th>
                    <th className={theme.th}>
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className={theme.tbody}>
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="text-center py-6 text-gray-500">
                        Loading...
                      </td>
                    </tr>
                  ) : paginatedRows.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-6 text-gray-500">
                        No patients found.
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.map((p) => (
                      <tr key={p._id} className={theme.tr}>
                        <td className={theme.td}>{p.tokenNo}</td>
                        <td className={`${theme.td} font-mono`}>
                          #{p.patient.patientId}
                        </td>
                        <td className={theme.td}>
                          <span className={theme.tdBold}>{p.patient.patientName}</span>
                        </td>
                        <td className={theme.td}>
                          <span className="text-gray-700 font-medium">Dr. {p.doctor?.doctorName || "N/A"}</span>
                        </td>
                        <td className={theme.td}>
                          <span
                            className={
                              p.status === "Register"
                                ? theme.badgeRed
                                : p.status === "Yet to Consult"
                                  ? theme.badgeYellow
                                  : p.status === "On Consultation"
                                    ? theme.badgeBlue
                                    : theme.badgeGreen
                            }
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className={theme.td}>
                          <Link 
                            to={`/opdoctor/${p.patient.patientId}?apptId=${p._id}`}
                            className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] transition-colors"
                            title="View Patient"
                          >
                            <FiEye className="text-[14px]" />
                          </Link>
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
            totalEntries={filteredPatients.length}
          />
        </>
      )}
    </div>
  );
}
