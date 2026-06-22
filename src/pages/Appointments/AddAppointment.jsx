// D:\WebX-Clinic-Management\frontend\src\pages\Appointments\AddAppointment.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { theme } from "../../styles/theme";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

export default function AddAppointment() {
  const nav = useNavigate();

  const [form, setForm] = useState({
    patient: {
      patientId: "",
      patientName: "",
      patientType: "",
      mobile: "",
      age: "",
      gender: "",
      bloodGroup: "",
    },
    doctor: {
      doctorId: "",
      doctorName: "",
      department: "",
    },
    appointmentDate: "",
    timeSlot: "",
    reason: [],
    notes: "",
    status: "Register",
    consultationFee: 0,
    paymentMode: "Pending",
    bankAccountId: "",
  });

  const [openSelect, setOpenSelect] = useState(null);
  const [errors, setErrors] = useState({});

  const [patientOptions, setPatientOptions] = useState([]);
  const [doctorOptions, setDoctorOptions] = useState([]);
  const [banks, setBanks] = useState([]);

  const [slots, setSlots] = useState([]);
  const [slotError, setSlotError] = useState("");

  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState('success');

  // Token preview for selected appointmentDate
  const [tokenPreview, setTokenPreview] = useState("");

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".relative")) setOpenSelect(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    fetch(`${API}/api/patients`)
      .then((r) => r.json())
      .then((data) => {
        const activePatients = data.filter((p) => p.status === "Active");
        setPatientOptions(activePatients);
      });
    fetch(`${API}/api/doctors`)
      .then((r) => r.json())
      .then((data) => {
        const activeDoctors = data.filter((d) => d.status === "Active");
        setDoctorOptions(activeDoctors);
      });
    fetch(`${API}/api/ledger/banks`)
      .then((r) => r.json())
      .then(setBanks)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const close = (e) => {
      if (!e.target.closest(".autocomplete-box")) setOpenSelect(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const validate = () => {
    const e = {};

    if (!form.patient.patientName) e.patient = "Select patient";
    if (!form.doctor.doctorName) e.doctor = "Select doctor";
    if (!form.appointmentDate) e.appointmentDate = "Required";

    // Today in IST
    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });

    // Require timeSlot only for FUTURE dates
    if (form.appointmentDate !== today && !form.timeSlot) {
      e.timeSlot = "Required";
    }

    return e;
  };


  const filter = (list, key, text) => {
    const v = text.toLowerCase().trim();
    return list.filter((o) => (o[key] || "").toLowerCase().includes(v)).slice(0, 10);
  };

  const filterPatients = (text) => {
    const v = text.toLowerCase().trim();
    if (!v) return [];
    return patientOptions
      .filter(
        (p) =>
          (p.patientName || "").toLowerCase().includes(v) ||
          (p.mobile || "").toLowerCase().includes(v) ||
          (p.patientId || "").toLowerCase().includes(v)
      )
      .slice(0, 10);
  };

  const autofillPatient = (p) => {
    let age = p.age || "";
    if (p.dob) {
      const birth = new Date(p.dob);
      const today = new Date();
      let calculatedAge = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) calculatedAge--;
      
      let months = today.getMonth() - birth.getMonth();
      let days = today.getDate() - birth.getDate();
      if (days < 0) {
        months--;
        const lastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
        days += lastMonth.getDate();
      }
      if (months < 0) months += 12;

      if (calculatedAge >= 1) age = calculatedAge;
      else if (months > 0) age = `${months}M ${days}D`;
      else age = `${days}D`;
    }

    setForm({
      ...form,
      patient: {
        patientId: p.patientId,
        patientName: p.patientName,
        mobile: p.mobile,
        age: age,
        gender: p.gender || "",
        bloodGroup: p.bloodGroup || "",
        patientType: p.patientType || "",
      },
    });
    setOpenSelect(null);
  };


  const autofillDoctor = (d) => {
    setForm({
      ...form,
      doctor: {
        _id: d._id,
        doctorId: d.doctorId,
        doctorName: d.doctorName,
        department: Array.isArray(d.department) ? (d.department.length === 1 ? d.department[0] : "") : d.department,
      },
    });
    setOpenSelect(null);
  };

  const handleTagKeyDown = (e) => {
    if ((e.key === "Enter" || e.key === "Tab") && tagInput.trim()) {
      e.preventDefault();
      const newTag = tagInput.trim();
      if (!tags.includes(newTag)) {
        const updated = [...tags, newTag];
        setTags(updated);
        setForm((f) => ({ ...f, reason: updated })); // ⭐ important
      }
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove) => {
    const updated = tags.filter((t) => t !== tagToRemove);
    setTags(updated);
    setForm((f) => ({ ...f, reason: updated })); // ⭐ keep form synced
  };

  const toIST = (timeStr) => {
    const [h, m] = timeStr.split(":").map(Number);

    // Assume slot times are stored in local time (24h)
    const date = new Date();
    date.setHours(h, m, 0, 0);

    // Convert to IST
    const ist = new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }).format(date);

    return ist;
  };


  function normalizeSlot(slotStr) {
    if (!slotStr) return "";
    const [fromRaw, toRaw] = slotStr.split("-");
    return `${convertTo24(fromRaw.trim())}-${convertTo24(toRaw.trim())}`;
  }

  function convertTo24(time) {
    const d = new Date(`2000-01-01 ${time}`);
    const hh = d.getHours().toString().padStart(2, "0");
    const mm = d.getMinutes().toString().padStart(2, "0");
    return `${hh}:${mm}`;
  }


  // When appointmentDate changes: fetch slots (if doctor selected) and fetch token preview
  const handleDateChange = async (selected) => {
    setForm({ ...form, appointmentDate: selected, timeSlot: "" });
    setSlotError("");
    setSlots([]);
    setTokenPreview("");

    if (!selected) return;

    // Token preview
    try {
      const resCount = await fetch(`${API}/api/appointments/count?date=${selected}`);
      if (resCount.ok) {
        const { count } = await resCount.json();
        const pad4 = (n) => n.toString().padStart(4, "0");
        setTokenPreview(`TK${pad4(count + 1)}`);
      }
    } catch { }

    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });

    // Doctor not selected yet
    if (!form.doctor._id) return;

    // FETCH appointments for same patient same doc same date
    const existing = await checkExistingBooking(
      form.patient.patientId,
      form.doctor.doctorId,
      selected
    );

    // Fetch doctor timings
    const res = await fetch(`${API}/api/doctors/${form.doctor._id}`);
    const doctorFull = await res.json();

    const dayName = new Date(selected).toLocaleDateString("en-US", {
      weekday: "long",
    });

    const timing = doctorFull.workingTimings.find((t) => t.day === dayName);

    if (!timing || timing.status === "Off" || !timing.slots?.length) {
      if (selected === today) {
        setSlotError("Doctor is Off today. You cannot book appointment today.");
      }
      return;
    }

    // ---------- TODAY LOGIC ----------
    if (selected === today) {
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes();

      const toMins = (t) => {
        const [h, m] = t.split(":").map(Number);
        return h * 60 + m;
      };

      const upcoming = timing.slots.filter((s) => toMins(s.to) > nowMins);

      if (upcoming.length === 0) {
        setSlotError("Doctor's today's slots are over.");
        return;
      }

      // If patient ALREADY booked any slot today → auto-select next slot
      if (existing.length > 0) {
        const usedSlot = existing[0].timeSlot;

        // Find index of used slot
        const normalizedUsed = normalizeSlot(usedSlot);

        const index = upcoming.findIndex(
          (s) => `${s.from}-${s.to}` === normalizedUsed
        );


        // Use next slot if available
        if (index !== -1 && upcoming[index + 1]) {
          const next = upcoming[index + 1];
          const auto = `${toIST(next.from)}-${toIST(next.to)}`;

          setForm((f) => ({ ...f, timeSlot: auto }));
          setSlotError(`You already booked ${usedSlot}. Auto-selected ${auto}`);
          return;
        }

        // No more slots
        setSlotError("You already booked today's available slot. No more slots left.");
        return;
      }

      // Patient has NOT booked → assign FIRST upcoming slot
      const next = upcoming[0];
      const auto = `${toIST(next.from)}-${toIST(next.to)}`;

      setForm((f) => ({ ...f, timeSlot: auto }));
      setSlotError(`An appointment can be booked at ${auto}.`);
      return;
    }

    // ---------- FUTURE LOGIC ----------
    try {
      const res = await fetch(
        `${API}/api/doctors/${form.doctor._id}/slots?date=${selected}`
      );
      const data = await res.json();

      if (!data.available) {
        setSlotError(data.message || "No slots available for this date");
      } else {
        setSlots(data.slots);
        setSlotError("");
      }
    } catch {
      setSlotError("Failed to load slots");
    }
  };

  async function checkExistingBooking(patientId, doctorId, date) {
    const res = await fetch(`${API}/api/appointments?date=${date}`);
    const list = await res.json();

    return list.filter(a =>
      a.patient?.patientId === patientId &&
      a.doctor?.doctorId === doctorId
    );
  }


  const handleSubmit = async (e) => {
    e.preventDefault();
    const eObj = validate();
    setErrors(eObj);
    if (Object.keys(eObj).length) return;

    const payload = { ...form };

    // Ensure reason is an array (we already sync it) and appointmentDate is sent as YYYY-MM-DD
    // Server will generate tokenNo and appointmentId
    const res = await fetch(`${API}/api/appointments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        bankAccountId: form.bankAccountId || null,
        patient: {
          ...form.patient,
          age: parseInt(form.patient.age) || 0,
        },
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => null);
      setToastType('error');
      setToastMsg("Failed to create appointment" + (err?.message ? `: ${err.message}` : ""));
      return;
    }

    setToastType('success');
    setToastMsg("Appointment created successfully!");
    setTimeout(() => {
      nav("/appointments");
    }, 1500);
  };

  return (
    <div className={theme.pageContainerScroll}>
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      <div className={theme.pageHeader}>
        <h1 className={theme.pageTitle}>New Appointment</h1>
        <BackLink to="/appointments">Back to Appointments</BackLink>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-gray-200 p-6 rounded-sm space-y-6">

        {/* Appointment ID */}
        <div>
          <label className={theme.formLabel}>
            Appointment ID <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            disabled
            value={tokenPreview || "AP234354"}
            className={`${theme.formInputGray} bg-gray-50`}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Patient */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className={`${theme.formLabel} !mb-0`}>
                Patient <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                className="text-[#2e37a4] text-[13px] flex items-center gap-1 hover:underline"
              >
                <span>⊕</span> Add New
              </button>
            </div>
            <select
              value={form.patient.patientId || ""}
              onChange={(e) => {
                const p = patientOptions.find((opt) => opt.patientId === e.target.value);
                if (p) autofillPatient(p);
              }}
              className={theme.formInputGray}
            >
              <option value="">Select</option>
              {patientOptions.map((p) => (
                <option key={p._id} value={p.patientId}>
                  {p.patientName}
                </option>
              ))}
            </select>
          </div>

          {/* Department */}
          <div>
            <label className={theme.formLabel}>
              Department <span className="text-red-500">*</span>
            </label>
            <select
              value={form.doctor.department || ""}
              onChange={(e) => {
                const dept = e.target.value;
                setForm({
                  ...form,
                  doctor: { ...form.doctor, department: dept, doctorName: "", doctorId: "", _id: "" },
                  appointmentDate: "",
                  timeSlot: "",
                });
                setSlots([]);
                setSlotError("");
              }}
              className={theme.formInputGray}
            >
              <option value="">Select</option>
              {[...new Set(doctorOptions.flatMap((d) => (Array.isArray(d.department) ? d.department : [d.department])).filter(Boolean))].map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Doctor */}
          <div>
            <label className={theme.formLabel}>
              Doctor <span className="text-red-500">*</span>
            </label>
            <select
              value={form.doctor.doctorId || ""}
              onChange={(e) => {
                const docId = e.target.value;
                const d = doctorOptions.find((opt) => opt.doctorId === docId);
                if (d) {
                  autofillDoctor(d);
                } else {
                  setForm({ ...form, doctor: { ...form.doctor, doctorId: "", doctorName: "", _id: "" } });
                }
              }}
              className={theme.formInputGray}
            >
              <option value="">Select</option>
              {doctorOptions
                .filter((d) => !form.doctor.department || (Array.isArray(d.department) ? d.department.includes(form.doctor.department) : d.department === form.doctor.department))
                .map((d) => (
                  <option key={d._id} value={d.doctorId}>
                    {d.doctorName}
                  </option>
                ))}
            </select>
            {errors.doctor && <p className="text-xs text-red-500 mt-1">{errors.doctor}</p>}
          </div>

          {/* Appointment Type */}
          <div>
            <label className={theme.formLabel}>
              Appointment Type <span className="text-red-500">*</span>
            </label>
            <select className={theme.formInputGray}>
              <option value="">Select</option>
              <option value="Consultation">Consultation</option>
              <option value="Follow-up">Follow-up</option>
            </select>
          </div>

          {/* Consultation Fee */}
          <div>
            <label className={theme.formLabel}>
              Consultation Fee
            </label>
            <input
              type="number"
              value={form.consultationFee}
              onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
              className={theme.formInputGray}
              placeholder="e.g. 500"
            />
          </div>

          {/* Bank Account */}

          {/* Date of Appointment */}
          <div>
            <label className={theme.formLabel}>
              Date of Appointment <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={form.appointmentDate}
              onChange={async (e) => {
                await handleDateChange(e.target.value);
              }}
              className={theme.formInputGray}
            />
            {errors.appointmentDate && <p className="text-xs text-red-500 mt-1">{errors.appointmentDate}</p>}
          </div>

          {/* Time */}
          <div>
            <label className={theme.formLabel}>
              Time <span className="text-red-500">*</span>
            </label>
            <select
              value={form.timeSlot}
              onChange={async (e) => {
                const selectedSlot = e.target.value;
                setForm({ ...form, timeSlot: selectedSlot });
              }}
              className={theme.formInputGray}
            >
              <option value="">Select</option>
              {slots.map((s, i) => (
                <option key={i} value={`${s.from}-${s.to}`}>
                  {s.from} - {s.to}
                </option>
              ))}
            </select>
            {slotError && <p className="text-xs text-red-500 mt-1">{slotError}</p>}
          </div>
        </div>

        {/* Appointment Reason */}
        <div>
          <label className={theme.formLabel}>
            Appointment Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            value={typeof form.reason === 'string' ? form.reason : form.reason.join("\n")}
            onChange={(e) => setForm({ ...form, reason: [e.target.value] })}
            className={theme.formTextarea}
            rows={4}
          ></textarea>
        </div>

        {/* Status */}
        <div>
          <label className={theme.formLabel}>
            Status <span className="text-red-500">*</span>
          </label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className={theme.formInputGray}
          >
            <option value="Register">Register</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {/* ---------------- BUTTONS ---------------- */}
        <div className="flex justify-end gap-3 mt-4">
          <button
            type="button"
            onClick={() => nav("/appointments")}
            className={theme.btnCancel}
          >
            Cancel
          </button>

          <button type="submit" className={theme.btnPrimary}>
            Create Appointment
          </button>
        </div>
      </form>
    </div>
  );
}



















