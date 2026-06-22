import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { HiArrowLeft } from "react-icons/hi";
import { FaUserCircle } from "react-icons/fa";
import {
  FiPhone,
  FiMapPin,
  FiCalendar,
  FiDroplet,
  FiMail,
  FiActivity,
  FiClock,
  FiAlertCircle
} from "react-icons/fi";
import { BiMaleFemale } from "react-icons/bi";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";
import ViewAppointment from "../Appointments/ViewAppointment";

const API = import.meta.env.VITE_API_URL;

export default function ViewPatient() {
  const { id } = useParams();
  const [patient, setPatient] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("Appointments");
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(null);

  // Pagination for Appointments
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`${API}/api/patients/${id}`).then(res => res.json()),
      fetch(`${API}/api/opdoctor/patient/${id}`).then(res => res.json()).catch(() => [])
    ])
      .then(([patientData, apptData]) => {
        setPatient(patientData);
        setAppointments(apptData || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [id]);

  const fmt = (d) =>
    d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "-";

  const formatDateTime = (d) => {
    if (!d) return "-";
    return new Date(d).toLocaleString("en-US", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  };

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

  if (loading) return <div className="p-8 text-gray-500">Loading...</div>;
  if (!patient) return <div className="p-8 text-red-500">Patient not found</div>;

  // Extract latest vitals from the most recent appointment
  let latestVitals = {
    bloodPressure: "-",
    temperature: "-",
    heartRate: "-",
    respiratoryRate: "-",
    spo2: "-",
    weight: "-",
  };

  if (appointments.length > 0) {
    const latestAppt = appointments.find(a => a.vitals && (a.vitals.bloodPressure || a.vitals.temperatureValue || a.vitals.pulseRate || a.vitals.weightValue));
    if (latestAppt && latestAppt.vitals) {
      latestVitals = {
        bloodPressure: latestAppt.vitals.bloodPressure || "-",
        temperature: latestAppt.vitals.temperatureValue ? `${latestAppt.vitals.temperatureValue} ${latestAppt.vitals.temperatureUnit || 'C'}` : "-",
        heartRate: latestAppt.vitals.pulseRate ? `${latestAppt.vitals.pulseRate} bpm` : "-",
        respiratoryRate: "-",
        spo2: "-",
        weight: latestAppt.vitals.weightValue ? `${latestAppt.vitals.weightValue} ${latestAppt.vitals.weightUnit || 'kg'}` : "-",
      };
    }
  }

  const paginatedAppointments = appointments.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <div className={theme.pageContainerScroll}>
      {/* Header */}
      <div className="mb-4">
        <Link to="/patients" className="inline-flex items-center text-sm font-semibold text-gray-600 hover:text-[#2e37a4] transition-colors">
          <HiArrowLeft className="mr-2 text-lg" /> Patients
        </Link>
      </div>

      {/* Hero Card */}
      <div className={theme.patientHeroCard}>
        {/* Background Graphic Element */}
        <div className="absolute right-0 top-0 h-full w-[40%] bg-gradient-to-l from-[#e6f0fa] to-transparent opacity-60 pointer-events-none transform -skew-x-12 translate-x-10"></div>

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between p-6">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-md bg-gray-100 flex items-center justify-center overflow-hidden border border-gray-200 shrink-0 shadow-sm">
              <FaUserCircle className="text-gray-300 w-20 h-20" />
            </div>

            <div>
              <p className="text-sm font-medium text-[#2e37a4] mb-1">#{patient.patientId}</p>
              <h2 className="text-2xl font-bold text-gray-800 mb-3">{patient.patientName}</h2>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-gray-600">
                <span className="flex items-center gap-1.5"><FiMapPin className="text-gray-400" /> {patient.address || "-"}</span>
                <span className="flex items-center gap-1.5"><FiPhone className="text-gray-400" /> +91 {patient.mobile}</span>
                <span className="flex items-center gap-1.5"><FiCalendar className="text-gray-400" /> Last Visited : {fmt(patient.lastVisit)}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 md:mt-0 shrink-0">
            <Link to={`/appointments/new?patientId=${patient.patientId}`} className={theme.btnPrimary}>
              Book Appointment
            </Link>
          </div>
        </div>
      </div>

      {/* Twin Cards */}
      <div className="flex flex-col md:flex-row gap-4 mb-6 w-full">
        {/* About */}
        <div className={`${theme.infoCard} w-full md:w-1/2`}>
          <h3 className={theme.infoCardTitle}><FaUserCircle className="text-gray-400" /> About</h3>
          <div className="grid grid-cols-4 gap-y-6 gap-x-4 mt-2">
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiCalendar /> DOB</p>
              <p className="text-[13px] font-medium text-gray-800">{fmt(patient.dob)} ({calculateAge(patient.dob)})</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiDroplet /> Blood Group</p>
              <p className="text-[13px] font-medium text-gray-800">{patient.bloodGroup || "-"}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><BiMaleFemale /> Gender</p>
              <p className="text-[13px] font-medium text-gray-800">{patient.gender || "-"}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiMail /> Email</p>
              <p className="text-[13px] font-medium text-gray-800 break-all">{patient.email || "-"}</p>
            </div>
          </div>
        </div>

        {/* Vital Signs */}
        <div className={`${theme.infoCard} w-full md:w-1/2`}>
          <h3 className={theme.infoCardTitle}><FiActivity className="text-gray-400" /> Vital Signs</h3>
          <div className="grid grid-cols-6 gap-y-6 gap-x-4 mt-2">
            <div>
              <p className="text-xs text-gray-400 mb-1">Blood Pressure</p>
              <p className="text-[13px] font-medium text-gray-800 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> {latestVitals.bloodPressure}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Heart Rate</p>
              <p className="text-[13px] font-medium text-gray-800 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> {latestVitals.heartRate}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">SPO2</p>
              <p className="text-[13px] font-medium text-gray-800 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> {latestVitals.spo2}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Temperature</p>
              <p className="text-[13px] font-medium text-gray-800 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> {latestVitals.temperature}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Respiratory Rate</p>
              <p className="text-[13px] font-medium text-gray-800 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> {latestVitals.respiratoryRate}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Weight</p>
              <p className="text-[13px] font-medium text-gray-800 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> {latestVitals.weight}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={theme.tabsContainer}>
        <span
          className={activeTab === "Appointments" ? theme.tabActive : theme.tabInactive}
          onClick={() => setActiveTab("Appointments")}
        >
          Appointments
        </span>
        <span
          className={activeTab === "Transactions" ? theme.tabActive : theme.tabInactive}
          onClick={() => setActiveTab("Transactions")}
        >
          Transactions
        </span>
      </div>

      {/* Tabs Content */}
      {activeTab === "Appointments" && (
        <div className={theme.tableCard}>
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <input type="text" placeholder="Search" className={theme.searchInput} />
              <div className="border border-gray-200 text-gray-600 text-[13px] px-3 py-1.5 rounded bg-white flex items-center gap-2 shadow-sm">
                <FiCalendar className="text-gray-400" />
                <span>Date Range (All)</span>
              </div>
            </div>
            <button className={theme.btnOutline}>
              Filters
            </button>
          </div>

          <div className={theme.tableWrapper}>
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={theme.th}>Date & Time</th>
                  <th className={theme.th}>Doctor Name</th>
                  <th className={theme.th}>Mode</th>
                  <th className={theme.th}>Status</th>
                  <th className={theme.th}>Action</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {paginatedAppointments.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-8 text-gray-500">No appointments found.</td>
                  </tr>
                ) : (
                  paginatedAppointments.map(appt => (
                    <tr key={appt._id} className={theme.tr}>
                      <td className={theme.td}>{formatDateTime(appt.appointmentDate)}</td>
                      <td className={theme.td}>
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[#f0f4ff] flex items-center justify-center text-[10px] text-[#2e37a4] font-bold">
                            {appt.doctor?.doctorName?.charAt(0) || "D"}
                          </div>
                          <span className="font-medium text-gray-800">Dr. {appt.doctor?.doctorName || "Unknown"}</span>
                        </div>
                      </td>
                      <td className={theme.td}>In-Person</td>
                      <td className={theme.td}>
                        <span className={
                          appt.status === "Cancel" || appt.status === "Cancelled" ? theme.badgeRed :
                            appt.status === "Register" || appt.status === "Schedule" ? theme.badgeBlue :
                              appt.status === "Consulted" || appt.status === "Checked Out" ? theme.badgeGray :
                                theme.badgeGreen
                        }>
                          {appt.status}
                        </span>
                      </td>
                      <td className={theme.td}>
                        <button
                          type="button"
                          onClick={() => setSelectedAppointmentId(appt._id)}
                          className="text-gray-400 hover:text-[#2e37a4] focus:outline-none"
                        >
                          <FiAlertCircle size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "Appointments" && (
        <Pagination
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          totalEntries={appointments.length}
        />
      )}

      {activeTab === "Transactions" && (
        <div className={theme.tableCard}>
          <div className="p-8 text-center text-gray-500">
            Transactions view coming soon.
          </div>
        </div>
      )}

      {selectedAppointmentId && (
        <ViewAppointment
          appointmentId={selectedAppointmentId}
          onClose={() => setSelectedAppointmentId(null)}
        />
      )}
    </div>
  );
}
