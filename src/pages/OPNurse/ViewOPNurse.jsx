// D:\WebX-Clinic-Management\frontend\src\pages\OPNurse\ViewOPNurse.jsx
import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { IoChevronDown, IoChevronUp } from "react-icons/io5";
import { motion, AnimatePresence } from "framer-motion";
import { theme } from "../../styles/theme";

const API = import.meta.env.VITE_API_URL;

export default function ViewOPNurse() {
  const { id } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [openSection, setOpenSection] = useState(null);

  useEffect(() => {
    fetch(`${API}/api/opnurses/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setAppointment({
          ...data,
          appointmentDate: data.appointmentDate?.split("T")[0],
        });
      });
  }, [id]);

  const fmt = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "-";

  if (!appointment) return <div className="p-8 text-gray-600">Loading...</div>;

  const toggle = (section) => {
    setOpenSection((prev) => (prev === section ? null : section));
    setTimeout(() => {
      document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 250);
  };

  return (
    <div className={theme.pageContainerScroll}>
      <div className="flex items-center justify-between mb-3">
        <h1 className="text-2xl font-semibold text-gray-800">OP Nurse Entry</h1>
        <BackLink to="/opnurse">Back to OPNurse</BackLink>
      </div>

      <div className="flex flex-col xl:flex-row gap-6">
        <div className="w-full xl:w-1/3 bg-white border border-[#d6e4ff] shadow-sm rounded-sm">
          <div className="px-6 py-5 border-b border-[#d6e4ff]">
            <p className="text-sm text-[#2e37a4] font-medium">#{appointment.appointmentId}</p>
            <h2 className="text-xl font-semibold text-gray-800 mt-1">{fmt(appointment.appointmentDate)}</h2>
            <p className="text-gray-600 mt-1 text-sm">Time: {appointment.timeSlot}</p>
            <div className="mt-3">
              <span className={appointment.status === "Register" ? theme.badgeRed : appointment.status === "Yet to Consult" ? theme.badgeYellow : appointment.status === "On Consultation" ? theme.badgeBlue : theme.badgeGreen}>{appointment.status}</span>
            </div>
          </div>

          <div className="px-6 py-5">
            <h3 className="text-md font-semibold text-gray-800 mb-2">Summary</h3>
            <p className="text-gray-700 text-sm mb-2"><span className="font-medium">Reason:</span> {appointment.reason || "-"}</p>
            <p className="text-gray-700 text-sm"><span className="font-medium">Notes:</span> {appointment.notes || "-"}</p>
          </div>
        </div>

        <div className="w-full xl:w-2/3 flex flex-col gap-4">
          <div id="patient" className="border border-[#d6e4ff] bg-white rounded-sm shadow-sm overflow-hidden">
            <button type="button" onClick={() => toggle("patient")} className="w-full flex justify-between items-center px-6 py-4 border-b border-[#d6e4ff] font-semibold text-gray-800 hover:bg-[#f8fbff] transition-colors">
              <span>Patient Information</span>
              {openSection === "patient" ? <IoChevronUp className="text-gray-600 rotate-180" /> : <IoChevronDown className="text-gray-600" />}
            </button>

            <AnimatePresence initial={false}>
              {openSection === "patient" && (
                <motion.div key="patient-content" initial={{ opacity: 0, maxHeight: 0 }} animate={{ opacity: 1, maxHeight: 800 }} exit={{ opacity: 0, maxHeight: 0 }} transition={{ duration: 0.5 }} className="overflow-hidden p-6 space-y-2 text-sm text-gray-700 border-t border-[#d6e4ff]">
                  <div className="flex"><span className="w-40 font-medium text-gray-600">Patient ID:</span><span>#{appointment.patient.patientId}</span></div>
                  <div className="flex"><span className="w-40 font-medium text-gray-600">Name:</span><span>{appointment.patient.patientName}</span></div>
                  <div className="flex"><span className="w-40 font-medium text-gray-600">Mobile:</span><span>{appointment.patient.mobile}</span></div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div id="doctor" className="border border-[#d6e4ff] bg-white rounded-sm shadow-sm overflow-hidden">
            <button type="button" onClick={() => toggle("doctor")} className="w-full flex justify-between items-center px-6 py-4 border-b border-[#d6e4ff] font-semibold text-gray-800 hover:bg-[#f8fbff]">
              <span>Doctor Information</span>
              {openSection === "doctor" ? <IoChevronUp className="text-gray-600 rotate-180" /> : <IoChevronDown className="text-gray-600" />}
            </button>

            <AnimatePresence initial={false}>
              {openSection === "doctor" && (
                <motion.div key="doctor-content" initial={{ opacity: 0, maxHeight: 0 }} animate={{ opacity: 1, maxHeight: 800 }} exit={{ opacity: 0, maxHeight: 0 }} transition={{ duration: 0.5 }} className="overflow-hidden p-6 space-y-2 text-sm text-gray-700 border-t border-[#d6e4ff]">
                  <div className="flex"><span className="w-40 font-medium text-gray-600">Doctor ID:</span><span>#{appointment.doctor.doctorId}</span></div>
                  <div className="flex"><span className="w-40 font-medium text-gray-600">Name:</span><span>{appointment.doctor.doctorName}</span></div>
                  <div className="flex"><span className="w-40 font-medium text-gray-600">Department:</span><span>{appointment.doctor.department}</span></div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div id="appointment" className="border border-[#d6e4ff] bg-white rounded-sm shadow-sm overflow-hidden">
            <button type="button" onClick={() => toggle("appointment")} className="w-full flex justify-between items-center px-6 py-4 border-b border-[#d6e4ff] font-semibold text-gray-800 hover:bg-[#f8fbff]">
              <span>Appointment Details</span>
              {openSection === "appointment" ? <IoChevronUp className="text-gray-600 rotate-180" /> : <IoChevronDown className="text-gray-600" />}
            </button>

            <AnimatePresence initial={false}>
              {openSection === "appointment" && (
                <motion.div key="appointment-content" initial={{ opacity: 0, maxHeight: 0 }} animate={{ opacity: 1, maxHeight: 800 }} exit={{ opacity: 0, maxHeight: 0 }} transition={{ duration: 0.5 }} className="overflow-hidden p-6 space-y-2 text-sm text-gray-700 border-t border-[#d6e4ff]">
                  <div className="flex"><span className="w-40 font-medium text-gray-600">Date:</span><span>{fmt(appointment.appointmentDate)}</span></div>
                  <div className="flex"><span className="w-40 font-medium text-gray-600">Time Slot:</span><span>{appointment.timeSlot}</span></div>
                  <div className="flex"><span className="w-40 font-medium text-gray-600">Reason:</span><span>{appointment.reason || "-"}</span></div>
                  <div className="flex"><span className="w-40 font-medium text-gray-600">Notes:</span><span>{appointment.notes || "-"}</span></div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
