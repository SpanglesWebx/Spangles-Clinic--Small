// frontend/src/pages/Appointments/EditAppointment.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { theme } from "../../styles/theme";

const API = import.meta.env.VITE_API_URL;

export default function EditAppointment() {
  const { id } = useParams();
  const nav = useNavigate();

  const [loading, setLoading] = useState(true);

  const [patientOptions, setPatientOptions] = useState([]);
  const [doctorOptions, setDoctorOptions] = useState([]);

  const [openSelect, setOpenSelect] = useState(null);

  const [errors, setErrors] = useState({});
  const [slots, setSlots] = useState([]);
  const [slotError, setSlotError] = useState("");

  const [form, setForm] = useState({
    patient: {
      patientId: "",
      patientName: "",
      mobile: "",
    },
    doctor: {
      _id: "",
      doctorId: "",
      doctorName: "",
      department: "",
    },
    appointmentDate: "",
    timeSlot: "",
    reason: "",
    status: "",
    consultationFee: 0,
    paymentMode: "Cash",
    bankAccountId: "",
  });

  const [banks, setBanks] = useState([]);


        // Close dropdowns when clicking outside
      useEffect(() => {
        const handleClickOutside = (e) => {
          if (!e.target.closest(".relative")) setOpenSelect(null);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
      }, []);
  // ---------------- FETCH INITIAL DATA ----------------
  useEffect(() => {
    (async () => {
      try {
        const [patients, doctors, appt] = await Promise.all([
          fetch(`${API}/api/patients`).then((r) => r.json()),
          fetch(`${API}/api/doctors`).then((r) => r.json()),
          fetch(`${API}/api/appointments/${id}`).then((r) => r.json()),
        ]);

        setPatientOptions(patients);
        setDoctorOptions(doctors);

        // Normalize appointment
        const doc = doctors.find((d) => d._id === appt.doctor?._id);
        const dept = Array.isArray(doc?.department)
          ? doc.department.length === 1
            ? doc.department[0]
            : ""
          : doc?.department || "";

        setForm({
          patient: {
            patientId: appt.patient.patientId,
            patientName: appt.patient.patientName,
            mobile: appt.patient.mobile,
          },
          doctor: {
            _id: appt.doctor._id,
            doctorId: appt.doctor.doctorId,
            doctorName: appt.doctor.doctorName,
            department: dept,
          },
          appointmentDate: appt.appointmentDate?.split("T")[0] || "",
          timeSlot: appt.timeSlot,
          reason: appt.reason || "",
          notes: appt.notes || "",
          status: appt.status || "Upcoming",
          consultationFee: appt.consultationFee || 0,
          paymentMode: appt.paymentMode || "Cash",
          bankAccountId: appt.bankAccountId || "",
        });

        const bankRes = await fetch(`${API}/api/ledger/banks`);
        if (bankRes.ok) {
          const bankData = await bankRes.json();
          setBanks(bankData);
        }

        setLoading(false);
      } catch (err) {
        console.error("Failed to load appointment", err);
      }
    })();
  }, [id]);

  // ---------------- GENERAL HELPERS ----------------
  const filter = (list, key, text) => {
    const v = text.toLowerCase().trim();
    return list.filter((o) => (o[key] || "").toLowerCase().includes(v)).slice(0, 10);
  };

  const validate = () => {
    const e = {};
    if (!form.patient.patientName) e.patient = "Select patient";
    if (!form.doctor.doctorName) e.doctor = "Select doctor";
    if (!form.appointmentDate) e.appointmentDate = "Required";
    if (!form.timeSlot) e.timeSlot = "Required";
    return e;
  };

  // ---------------- AUTOFILL PATIENT ----------------
  const autofillPatient = (p) => {
    setForm({
      ...form,
      patient: {
        patientId: p.patientId,
        patientName: p.patientName,
        mobile: p.mobile,
      },
    });
    setOpenSelect(null);
  };

  // ---------------- AUTOFILL DOCTOR ----------------
  const autofillDoctor = (d) => {
    let dept = "";
    if (Array.isArray(d.department)) {
      dept = d.department.length === 1 ? d.department[0] : "";
    } else {
      dept = d.department || "";
    }

    setForm({
      ...form,
      doctor: {
        _id: d._id,
        doctorId: d.doctorId,
        doctorName: d.doctorName,
        department: dept,
      },
      appointmentDate: "",
      timeSlot: "",
    });

    setSlots([]);
    setSlotError("");
    setOpenSelect(null);
  };

  // ---------------- LOAD SLOTS WHEN DATE CHANGES ----------------
  const handleDateChange = async (date) => {
    setForm({ ...form, appointmentDate: date, timeSlot: "" });

    if (!form.doctor._id) return;

    const res = await fetch(
      `${API}/api/doctors/${form.doctor._id}/slots?date=${date}`
    );
    const data = await res.json();

    if (!data.available) {
      setSlots([]);
      setSlotError(data.message);
    } else {
      setSlots(data.slots);
      setSlotError("");
    }
  };

  // ---------------- SUBMIT UPDATE ----------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    const eObj = validate();
    setErrors(eObj);
    if (Object.keys(eObj).length) return;

    const res = await fetch(`${API}/api/appointments/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, bankAccountId: form.bankAccountId || null }),
    });

    if (!res.ok) return alert("Failed to update appointment");
    nav("/appointments");
  };

  if (loading)
    return <div className="p-8 text-gray-600">Loading appointment...</div>;

  // --------------------------------------------------------------------
  // ------------------------------ RETURN ------------------------------
  // --------------------------------------------------------------------

  return (
    <div className={theme.pageContainerScroll}>
      <h1 className="text-2xl font-semibold mb-4">Edit Appointment</h1>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#d6e4ff] p-6 rounded-sm space-y-6"
      >
        {/* ---------------- PATIENT SECTION ---------------- */}
        <h2 className="font-semibold text-lg text-gray-800">Patient Information</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* PATIENT ID */}
          <div className="autocomplete-box relative">
            <label className="text-sm mb-1 block font-medium">Patient ID *</label>
            <input
              type="text"
              value={form.patient.patientId}
              onChange={(e) => {
                setForm({
                  ...form,
                  patient: { ...form.patient, patientId: e.target.value },
                });
                setOpenSelect("pId");
              }}
              onFocus={() => setOpenSelect("pId")}
              className="w-full border border-[#d6e4ff] px-3 py-2 rounded-sm"
            />

            {openSelect === "pId" && form.patient.patientId && (
              <ul className="absolute w-full bg-white border border-[#d6e4ff] rounded-sm max-h-52 overflow-y-auto z-20">
                {filter(patientOptions, "patientId", form.patient.patientId).map(
                  (p) => (
                    <li
                      key={p._id}
                      className="px-3 py-2 hover:bg-[#f0f6ff] cursor-pointer"
                      onClick={() => autofillPatient(p)}
                    >
                      {p.patientId} — {p.patientName}
                    </li>
                  )
                )}
              </ul>
            )}
          </div>

          {/* PATIENT NAME */}
          <div className="autocomplete-box relative">
            <label className="text-sm mb-1 block font-medium">Patient Name *</label>
            <input
              type="text"
              value={form.patient.patientName}
              onChange={(e) => {
                setForm({
                  ...form,
                  patient: { ...form.patient, patientName: e.target.value },
                });
                setOpenSelect("pName");
              }}
              onFocus={() => setOpenSelect("pName")}
              className="w-full border border-[#d6e4ff] px-3 py-2 rounded-sm"
            />

            {openSelect === "pName" && form.patient.patientName && (
              <ul className="absolute w-full bg-white border border-[#d6e4ff] rounded-sm max-h-52 overflow-y-auto z-20">
                {filter(
                  patientOptions,
                  "patientName",
                  form.patient.patientName
                ).map((p) => (
                  <li
                    key={p._id}
                    className="px-3 py-2 hover:bg-[#f0f6ff] cursor-pointer"
                    onClick={() => autofillPatient(p)}
                  >
                    {p.patientName} — {p.patientId}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* MOBILE */}
          <div className="autocomplete-box relative">
            <label className="text-sm mb-1 block font-medium">Mobile *</label>
            <input
              type="text"
              value={form.patient.mobile}
              onChange={(e) => {
                const num = e.target.value.replace(/\D/g, "");
                setForm({
                  ...form,
                  patient: { ...form.patient, mobile: num },
                });
                setOpenSelect("pMobile");
              }}
              onFocus={() => setOpenSelect("pMobile")}
              className="w-full border border-[#d6e4ff] px-3 py-2 rounded-sm"
            />

            {openSelect === "pMobile" && form.patient.mobile && (
              <ul className="absolute w-full bg-white border border-[#d6e4ff] rounded-sm max-h-52 overflow-y-auto z-20">
                {filter(patientOptions, "mobile", form.patient.mobile).map((p) => (
                  <li
                    key={p._id}
                    className="px-3 py-2 hover:bg-[#f0f6ff] cursor-pointer"
                    onClick={() => autofillPatient(p)}
                  >
                    {p.mobile} — {p.patientName}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ---------------- DOCTOR SECTION ---------------- */}
        <h2 className="font-semibold text-lg text-gray-800 mt-6">Doctor Information</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* DOCTOR ID */}
          <div className="relative autocomplete-box">
            <label className="block text-sm mb-1 font-medium">
              Doctor ID <span className="text-red-500">*</span>
            </label>

            <input
              type="text"
              value={form.doctor.doctorId}
              onChange={(e) => {
                const text = e.target.value;

                setForm({
                  ...form,
                  doctor: {
                    doctorId: text,
                    doctorName: "",
                    department: "",
                  },
                  appointmentDate: "",
                  timeSlot: "",
                });

                setSlots([]);
                setOpenSelect("doctorId");
              }}
              onFocus={() => setOpenSelect("doctorId")}
              className={theme.formInput}
            />

            {openSelect === "doctorId" && form.doctor.doctorId && (
              <div className="absolute w-full mt-1 bg-white border border-[#d6e4ff] rounded-sm shadow-md z-20 max-h-52 overflow-y-auto">
                {doctorOptions
                  .filter((d) =>
                    d.doctorId
                      ?.toLowerCase()
                      .includes(form.doctor.doctorId.toLowerCase())
                  )
                  .map((d) => (
                    <div
                      key={d._id}
                      className="px-3 py-2 hover:bg-[#f0f6ff] cursor-pointer"
                      onClick={() => autofillDoctor(d)}
                    >
                      <div className="font-medium">{d.doctorId}</div>
                      <div className="text-xs text-gray-500">{d.doctorName}</div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* DOCTOR NAME */}
          <div className="relative autocomplete-box">
            <label className="block text-sm mb-1 font-medium">
              Doctor Name <span className="text-red-500">*</span>
            </label>

            <input
              type="text"
              value={form.doctor.doctorName}
              onChange={(e) => {
                const text = e.target.value;
                setForm({
                  ...form,
                  doctor: {
                    doctorName: text,
                    doctorId: "",
                    department: "",
                  },
                  appointmentDate: "",
                  timeSlot: "",
                });

                setSlots([]);
                setOpenSelect("doctor");
              }}
              onFocus={() => setOpenSelect("doctor")}
              className={theme.formInput}
            />

            {openSelect === "doctor" && (
              <div className="absolute w-full mt-1 bg-white border border-[#d6e4ff] rounded-sm shadow-md z-20 max-h-52 overflow-y-auto">
                {doctorOptions
                  .filter((d) =>
                    d.doctorName
                      .toLowerCase()
                      .includes(form.doctor.doctorName.toLowerCase())
                  )
                  .map((d) => (
                    <div
                      key={d._id}
                      className="px-3 py-2 hover:bg-[#f0f6ff] cursor-pointer"
                      onClick={() => autofillDoctor(d)}
                    >
                      <div className="font-medium">{d.doctorName}</div>
                      <div className="text-xs text-gray-500">{d.department}</div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* DEPARTMENT */}
          <div>
            <label className="block text-sm mb-1 font-medium">Department *</label>
            <select
              value={form.doctor.department || ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  doctor: { ...form.doctor, department: e.target.value },
                })
              }
              className={theme.formInput}
            >
              <option value="">Select</option>

              {form.doctor.doctorId
                ? (Array.isArray(
                    doctorOptions.find((d) => d.doctorId === form.doctor.doctorId)
                      ?.department
                  )
                    ? doctorOptions.find(
                        (d) => d.doctorId === form.doctor.doctorId
                      )?.department
                    : [
                        doctorOptions.find(
                          (d) => d.doctorId === form.doctor.doctorId
                        )?.department,
                      ]
                  )
                    .filter(Boolean)
                    .map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))
                : [
                    ...new Set(
                      doctorOptions
                        .flatMap((d) =>
                          Array.isArray(d.department)
                            ? d.department
                            : [d.department]
                        )
                        .filter(Boolean)
                    ),
                  ].map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
            </select>
          </div>
        </div>

        {/* ---------------- APPOINTMENT DETAILS ---------------- */}
        <h2 className="font-semibold text-lg text-gray-800 mt-6">
          Appointment Details
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* DATE */}
          <div>
            <label className="block text-sm mb-1 font-medium">
              Appointment Date *
            </label>

            <input
              type="date"
              value={form.appointmentDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className={theme.formInput}
            />

            {errors.appointmentDate && (
              <p className="text-xs text-red-500 mt-1">{errors.appointmentDate}</p>
            )}
            {slotError && (
              <p className="text-xs text-red-500 mt-1">{slotError}</p>
            )}
          </div>

          {/* TIME SLOT */}
          {slots.length > 0 && (
            <div>
              <label className="block text-sm mb-1 font-medium">Time Slot *</label>
              <select
                value={form.timeSlot}
                onChange={(e) =>
                  setForm({ ...form, timeSlot: e.target.value })
                }
                className={theme.formInput}
              >
                <option value="">Select</option>

                {slots.map((s, i) => (
                  <option key={i} value={`${s.from}-${s.to}`}>
                    {s.from} - {s.to}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* REASON + NOTES */}
        <div>
          <label className="text-sm mb-1 block font-medium">Reason</label>
          <textarea
            rows={3}
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            className="w-full border px-3 py-2 rounded-sm"
          />
        </div>

        {/* CONSULTATION FEE */}
        <div>
          <label className="block text-sm mb-1 font-medium">Consultation Fee</label>
          <input
            type="number"
            value={form.consultationFee}
            onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
            className={theme.formInput}
            placeholder="e.g. 500"
          />
        </div>



        {/* STATUS */}
        <div>
          <label className="block text-sm mb-1 font-medium">Status</label>
          <select
            value={form.status}
            onChange={(e) =>
              setForm({
                ...form,
                status: e.target.value,
              })
            }
            className={theme.formInput}
          >
            <option value="Upcoming">Upcoming</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {/* BUTTONS */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => nav("/appointments")}
            className={theme.btnCancel}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="px-4 py-2 bg-[#2e37a4] text-white rounded-sm"
          >
            Update Appointment
          </button>
        </div>
      </form>
    </div>
  );
}
