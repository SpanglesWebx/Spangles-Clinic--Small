// frontend/src/pages/Appointments/ViewAppointment.jsx
import React, { useEffect, useState } from "react";
import { FiX } from "react-icons/fi";
import { theme } from "../../styles/theme";

const API = import.meta.env.VITE_API_URL;

export default function ViewAppointment({ appointmentId, onClose }) {
  const [appointment, setAppointment] = useState(null);

  useEffect(() => {
    if (!appointmentId) return;

    fetch(`${API}/api/appointments/${appointmentId}`)
      .then((r) => r.json())
      .then((data) => {
        setAppointment({
          ...data,
          appointmentDate: data.appointmentDate?.split("T")[0],
        });
      });
  }, [appointmentId]);

  const fmt = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "-";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-[#f7f8fa] rounded-lg shadow-xl border border-gray-200">
      {/* HEADER */}
      <div className="sticky top-0 z-10 flex items-center justify-between bg-white px-6 py-4 border-b border-gray-200">
        <h1 className="text-2xl font-semibold text-gray-800">
          Appointment Details
        </h1>
        <button
          type="button"
          onClick={onClose}
          className="h-8 w-8 flex items-center justify-center rounded border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors"
        >
          <FiX />
        </button>
      </div>

      {!appointment ? (
        <div className="p-8 text-gray-600">Loading...</div>
      ) : (
      <div className="p-6">
        <div className="bg-white border border-gray-200 rounded-sm shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-[#2e37a4] font-semibold">
                #{appointment.appointmentId}
              </p>
              <h2 className="text-xl font-semibold text-gray-800 mt-1">
                {fmt(appointment.appointmentDate)}
              </h2>
              <p className="text-gray-600 mt-1 text-sm">
                Time: {appointment.timeSlot}
              </p>
            </div>

            <span
              className={
                appointment.status === "Register"
                  ? theme.badgeRed
                  : appointment.status === "Yet to Consult"
                    ? theme.badgeYellow
                    : theme.badgeGreen
              }
            >
              {appointment.status}
            </span>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-6 text-sm">
            <div className="space-y-3">
              <h3 className="text-[13px] font-bold uppercase text-gray-800 border-b border-gray-200 pb-2">
                Patient Information
              </h3>
              <div>
                <p className="text-xs text-gray-500 font-medium">Patient ID</p>
                <p className="font-semibold text-gray-800">#{appointment.patient.patientId}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Name</p>
                <p className="font-semibold text-gray-800">{appointment.patient.patientName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Mobile</p>
                <p className="font-semibold text-gray-800">{appointment.patient.mobile}</p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-[13px] font-bold uppercase text-gray-800 border-b border-gray-200 pb-2">
                Doctor Information
              </h3>
              <div>
                <p className="text-xs text-gray-500 font-medium">Doctor ID</p>
                <p className="font-semibold text-gray-800">#{appointment.doctor.doctorId}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Name</p>
                <p className="font-semibold text-gray-800">{appointment.doctor.doctorName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Department</p>
                <p className="font-semibold text-gray-800">{appointment.doctor.department}</p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-[13px] font-bold uppercase text-gray-800 border-b border-gray-200 pb-2">
                Appointment Details
              </h3>
              <div>
                <p className="text-xs text-gray-500 font-medium">Date</p>
                <p className="font-semibold text-gray-800">{fmt(appointment.appointmentDate)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Time Slot</p>
                <p className="font-semibold text-gray-800">{appointment.timeSlot}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Reason</p>
                <p className="font-semibold text-gray-800">{appointment.reason || "-"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Notes</p>
                <p className="font-semibold text-gray-800">{appointment.notes || "-"}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}
      </div>
    </div>
  );
}
