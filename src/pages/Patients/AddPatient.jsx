import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { IoChevronDown, IoChevronUp } from "react-icons/io5"; // for dropdown arrows
import { theme } from "../../styles/theme";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

const DEPARTMENTS = [
  "Anaesthesiology",
  "Dental Surgery",
  "Dermatology",
  "ENT Surgery",
  "General Medicine",
];

const DOCTORS = ["DR.R.H.Reiks Herdith", "DR.R.H.Mobith"];

const todayISO = () => new Date().toISOString().split("T")[0];

export default function AddPatient() {
  const nav = useNavigate();
  const { id } = useParams();
  const [nextId, setNextId] = useState("PT0000");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [openSelect, setOpenSelect] = useState(null);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [profileImage, setProfileImage] = useState(null);
  const [profilePreview, setProfilePreview] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);
  const [slotError, setSlotError] = useState("");
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    patientName: "",
    dob: "",
    age: "",
    gender: "",
    bloodGroup: "",
    maritalStatus: "",
    status: "Active",
    patientType: "Out Patient",
    mobile: "",
    email: "",
    address1: "",
    address2: "",
    country: "",
    state: "",
    city: "",
    pincode: "",
    address: "",
    doctorName: "",
    department: "",
    appointmentDate: "",
    consultationFee: "",
    paymentMode: "Bank Transfer",
    bankAccountId: "",
  });

  const [banks, setBanks] = useState([]);

  useEffect(() => {
    if (id) {
      fetch(`${API}/api/patients/${id}`)
        .then((r) => r.json())
        .then((d) => {
          setForm((prev) => ({
            ...prev,
            ...d,
            dob: d.dob ? d.dob.split("T")[0] : "",
            appointmentDate: d.appointmentDate ? d.appointmentDate.split("T")[0] : "",
            status: d.status || "Active",
            patientType: d.patientType || "Out Patient"
          }));
          if (d.reason) setTags(d.reason);
        })
        .catch(console.error);
    } else {
      fetch(`${API}/api/patients/next-id`)
        .then((r) => r.json())
        .then((d) => setNextId(d.nextId || "PT0000"))
        .catch(() => {});
    }
  }, [id]);

  useEffect(() => {
    fetch(`${API}/api/doctors/names`)
      .then((r) => r.json())
      .then(setDoctors)
      .catch(() => {});
      
    fetch(`${API}/api/ledger/banks`)
      .then((r) => r.json())
      .then(setBanks)
      .catch(() => {});
  }, []);

  // Auto-calc age
  useEffect(() => {
    if (!form.dob) return;
    const birth = new Date(form.dob);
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

    let detailedAge = "";
    if (years >= 1) {
      detailedAge = years;
    } else if (months > 0) {
      detailedAge = `${months}M ${days}D`;
    } else {
      detailedAge = `${days}D`;
    }

    setForm((f) => ({ ...f, age: detailedAge }));
  }, [form.dob]);

const set = (key) => (e) => {
  const value = e.target.value;
  setForm({ ...form, [key]: value });

  if (errors[key]) {
    const updatedErrors = { ...errors };
    delete updatedErrors[key]; // clear the error for this field
    setErrors(updatedErrors);
  }
};


const validate = () => {
  const e = {};
  if (!form.firstName.trim()) e.firstName = "First name is required";
  if (!form.gender) e.gender = "Please select gender";
  if (!form.dob) e.dob = "Date of birth is required";
  if (!form.bloodGroup) e.bloodGroup = "Please select blood group";
  if (!form.maritalStatus) e.maritalStatus = "Please select marital status";
  if (!form.mobile.trim()) e.mobile = "Mobile number is required";
  else if (!/^\d{10}$/.test(form.mobile))
    e.mobile = "Enter a valid 10-digit mobile number";
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
    e.email = "Enter a valid email address";
  if (!form.address?.trim()) e.address = "Address is required";
  if (!form.doctorName) e.doctorName = "Select doctor name";
  if (!form.appointmentDate) e.appointmentDate = "Select appointment date";

  // ⭐ NEW: Time Slot required only when date is NOT today
  const today = todayISO();
  if (form.appointmentDate && form.appointmentDate !== today) {
    if (!form.slot) {
      e.slot = "Select time slot";
    }
  }

  return e;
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
  // Real-time & blur validation
  const handleBlur = async (field) => {
    const e = { ...errors };

    if (field === "mobile") {
      if (!form.mobile.trim()) e.mobile = "Mobile number is required";
      else if (!/^\d{10}$/.test(form.mobile))
        e.mobile = "Enter a valid 10-digit mobile number";
      else delete e.mobile;
    }

    if (field === "email") {
      if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
        e.email = "Enter a valid email address";
      else if (form.email.trim()) {
        try {
          const res = await fetch(`${API}/api/auth/check-email?email=${encodeURIComponent(form.email.trim())}`);
          if (res.ok) {
            const data = await res.json();
            if (!data.unique) e.email = "This email address is already registered.";
            else delete e.email;
          } else {
            delete e.email;
          }
        } catch (error) {
          delete e.email;
        }
      } else {
        delete e.email;
      }
    }

    setErrors(e);
  };

// Restrict mobile input to 10 digits
const handleMobileChange = async (e) => {
  const value = e.target.value.replace(/\D/g, ""); // only digits
  const eObj = { ...errors };

  if (value.length > 10) {
    eObj.mobile = "Mobile number cannot exceed 10 digits";
    setErrors(eObj);
    return;
  } else if (value.length < 10 && eObj.mobile === "Mobile number cannot exceed 10 digits") {
    delete eObj.mobile;
  }

  delete eObj.mobile; // remove if user is typing correctly
  setErrors(eObj);
  setForm((prev) => ({ ...prev, mobile: value }));

  if (value.length === 10) {
    try {
      const res = await fetch(`${API}/api/patients?mobile=${value}`);
      const data = await res.json();
      if (data && data.length > 0) {
        const patient = data[0];
        setForm((prev) => ({
          ...prev,
          address: prev.address || patient.address || "",
          address1: prev.address1 || patient.address1 || "",
          address2: prev.address2 || patient.address2 || "",
          country: prev.country || patient.country || "",
          state: prev.state || patient.state || "",
          city: prev.city || patient.city || "",
          pincode: prev.pincode || patient.pincode || "",
        }));
      }
    } catch (err) {
      console.error("Failed to autofill address by mobile number", err);
    }
  }
};

// Convert "HH:MM" → IST formatted "HH:MM AM/PM"
const toIST = (timeStr) => {
  const [h, m] = timeStr.split(":").map(Number);

  const date = new Date();
  date.setHours(h, m, 0, 0);

  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
};


// Add this function near the other helpers 
const handleAppointmentDateChange = async (date) => {
  // reset
  setForm((f) => ({ ...f, appointmentDate: date, slot: "" }));
  setSlotError("");
  setSlots([]);

  if (!date) return;

  const today = todayISO();

  // If doctor not selected yet — no further checks
  if (!form.doctorMongoId) return;


  // For FUTURE dates: load slots via backend endpoint
  if (date !== today) {
    try {
      const res = await fetch(`${API}/api/doctors/${form.doctorMongoId}/slots?date=${date}`);
      const data = await res.json();

      if (!data.available) {
        setSlots([]);
        setSlotError(data.message || "No slots available");
      } else {
        setSlots(data.slots || []);
        setSlotError("");
      }
    } catch (err) {
      console.error("Failed to load slots:", err);
      setSlots([]);
      setSlotError("Failed to load slots");
    }
    return;
  }

  // ---- TODAY LOGIC ----
  // fetch full doctor record to inspect workingTimings for the day
  try {
    const res = await fetch(`${API}/api/doctors/${form.doctorMongoId}`);
    if (!res.ok) {
      setSlotError("Failed to fetch doctor schedule");
      return;
    }
    const doctorFull = await res.json();

    const dayName = new Date(date).toLocaleDateString("en-US", { weekday: "long" });
    const timing = (doctorFull.workingTimings || []).find((t) => t.day === dayName);

    // If doctor OFF or no slots at all
    if (!timing || timing.status === "Off" || !timing.slots?.length) {
      setSlotError("Doctor is Off today. You cannot book appointment today.");
      return;
    }

    // Convert "HH:MM" -> minutes since midnight
    const toMins = (t) => {
      const [hh, mm] = (t || "").split(":").map(Number);
      return hh * 60 + mm;
    };

    // now in IST local time
    const now = new Date();
    // adjust to IST by using locale values (your app runs client-side in India but this method is robust)
    // compute current time in local (browser) — assuming server slots are in local "HH:MM".
    const nowMins = now.getHours() * 60 + now.getMinutes();

    // upcoming slots (slot.to > now)
    const upcoming = timing.slots.filter((s) => toMins(s.to) > nowMins);

    if (!upcoming.length) {
      setSlotError("Doctor's today's slots are over.");
      return;
    }

    // auto-select first upcoming slot
    const next = upcoming[0];
// Convert to IST
const fromIST = toIST(next.from);
const toISTTime = toIST(next.to);

// save slot in IST format
const auto = `${fromIST}-${toISTTime}`;
setForm((f) => ({ ...f, slot: auto }));

// show IST formatted message
setSlotError(`An appointment can be booked at ${fromIST} – ${toISTTime}.`);

  } catch (err) {
    console.error("Error fetching doctor for today logic:", err);
    setSlotError("Failed to determine doctor availability");
  }
};


  const handleProfileImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setProfileImage(file);
    setProfilePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const eObj = validate();
    setErrors(eObj);
    if (Object.keys(eObj).length) return;

    try {
      setSaving(true);

      const fullName = `${form.firstName} ${form.lastName}`.trim();
      const fullAddress = form.address || "";

const payload = {
  ...form,
  patientName: fullName,
  address: fullAddress,
  status: form.status || "Active",
  patientType: form.patientType,
  doctorId: form.doctorId || null,
  slot: form.slot || "",
  doctorPhoto: form.doctorPhoto || "",
  reason: tags,
};

const method = id ? "PUT" : "POST";
const url = id ? `${API}/api/patients/${id}` : `${API}/api/patients`;

const res = await fetch(url, {
  method: method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    ...payload,
    age: parseInt(form.age) || 0,
  }),
});
      if (!res.ok) throw new Error((await res.json()).message || "Failed");
      await res.json();
if (!id) {
try {
  await fetch(`${API}/api/appointments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      patient: {
        patientId: nextId,
        patientName: `${form.firstName} ${form.lastName}`.trim(),
        age: form.age,
        gender: form.gender,
        bloodGroup:  form.bloodGroup,
        mobile: form.mobile,
        patientType: form.patientType,
      },

      doctor: {
        doctorId: form.doctorId,          // doctorId must be string
        doctorName: form.doctorName,
        department: form.department,
      },

      appointmentDate: new Date(form.appointmentDate),   // FIXED
      timeSlot: form.slot || "",                         // FIXED NAME

      reason: tags,       // FIXED (you were sending [])
      notes: "",
      status: "Register",
      consultationFee: parseInt(form.consultationFee) || 0,
      paymentMode: form.paymentMode,
      bankAccountId: form.bankAccountId || null,
    }),
  });
} catch (err) {
  console.warn("Appointment auto-create failed:", err);
}
}

// ⭐ THEN CONTINUE AS NORMAL
setToastType("success");
setToastMsg(id ? "Patient updated successfully!" : "Patient added successfully!");
setTimeout(() => {
  nav("/patients");
}, 1500);
    } catch (err) {
      setToastType("error");
      setToastMsg(err.message || "Failed to save patient");
    } finally {
      setSaving(false);
    }
  };

  // Close dropdowns when clicking outside
useEffect(() => {
  const handleClickOutside = (e) => {
    if (!e.target.closest(".relative")) setOpenSelect(null);
  };
  document.addEventListener("mousedown", handleClickOutside);
  return () => document.removeEventListener("mousedown", handleClickOutside);
}, []);


  const renderSelect = (label, field, options, required = false) => (
    <div className="relative">
      <label className={theme.formLabel}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div
        className="relative"
        onClick={() => setOpenSelect(openSelect === field ? null : field)}
      >
        <div className={`${theme.formInputGray} flex justify-between items-center cursor-pointer`}>
          <span className="text-gray-700">
            {form[field] || "Select"}
          </span>
          {openSelect === field ? (
            <IoChevronUp className="text-gray-600" />
          ) : (
            <IoChevronDown className="text-gray-600" />
          )}
        </div>
        {openSelect === field && (
          <div className="absolute w-full mt-1 bg-white border border-gray-200 rounded-sm shadow-md z-10">
            {["Select", ...options].map((opt) => (
              <div
                key={opt}
                className={`px-3 py-2 hover:bg-gray-100 cursor-pointer ${
                  opt === form[field] ? "font-semibold text-gray-900" : ""
                }`}
onClick={() => {
  setForm({ ...form, [field]: opt === "Select" ? "" : opt });
  setOpenSelect(null);

  if (errors[field]) {
    const updatedErrors = { ...errors };
    delete updatedErrors[field];
    setErrors(updatedErrors); // remove error when new selection happens
  }
}}
              >
                {opt}
              </div>
            ))}
          </div>
        )}
      </div>
      {errors[field] && (
        <p className="text-xs text-red-500 mt-1">{errors[field]}</p>
      )}
    </div>
  );

  return (
    <div className="bg-[#f7f8fa] h-full min-h-full w-full px-8 py-6 overflow-auto">
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <h1 className={theme.pageTitle}>{id ? "Edit Patient" : "Add Patient"}</h1>
        <BackLink to="/patients">Back to Patients</BackLink>
      </div>

      <div className="text-sm text-gray-500 mb-6">
        Home &nbsp;»&nbsp; <span className="text-gray-700">{id ? "Edit Patient" : "Add Patient"}</span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Information */}
        <div className="border border-gray-200 bg-white">
          <div className="bg-gray-50 border-b border-gray-200 px-6 py-3">
            <h2 className="font-semibold text-gray-800">Patient Information</h2>
          </div>

          {/* Profile Image */}
          <div className="px-6 pt-5 pb-2">
            <label className={theme.formLabel}>Profile Image</label>
            <div className="flex items-center gap-4 mt-2">
              <div className="w-20 h-20 rounded-full border-2 border-gray-200 bg-gray-50 overflow-hidden flex items-center justify-center">
                {profilePreview ? (
                  <img src={profilePreview} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <svg className="w-8 h-8 text-gray-300" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
                  </svg>
                )}
              </div>
              <label className="cursor-pointer flex flex-col items-start gap-1">
                <span className="text-xs text-gray-700 font-medium border border-gray-300 px-3 py-1.5 rounded-sm hover:bg-gray-100 transition-colors">
                  Choose File
                </span>
                <span className="text-xs text-gray-400">JPG, PNG or GIF — Max 2MB</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleProfileImage} />
              </label>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Patient ID */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <label className={theme.formLabel} style={{marginBottom:0}}>Patient ID</label>
              </div>
              <input
                type="text"
                value={id ? `#${form.patientId || ""}` : `#${nextId}`}
                readOnly
                className={`${theme.formInputGray} bg-gray-100`}
              />
            </div>

            {/* First Name */}
            <div>
              <label className={theme.formLabel}>First Name <span className="text-red-500">*</span></label>
              <input
                value={form.firstName}
                onChange={set("firstName")}
                placeholder="Enter first name"
                className={theme.formInputGray}
              />
              {errors.firstName && <p className="text-xs text-red-500 mt-1">{errors.firstName}</p>}
            </div>

            {/* Last Name */}
            <div>
              <label className={theme.formLabel}>Last Name</label>
              <input
                value={form.lastName}
                onChange={set("lastName")}
                placeholder="Enter last name"
                className={theme.formInputGray}
              />
              {errors.lastName && <p className="text-xs text-red-500 mt-1">{errors.lastName}</p>}
            </div>

            {/* Date of Birth */}
            <div>
              <label className={theme.formLabel}>Date of Birth <span className="text-red-500">*</span></label>
              <input
                type="date"
                value={form.dob}
                onChange={set("dob")}
                className={theme.formInputGray}
              />
              {errors.dob && <p className="text-xs text-red-500 mt-1">{errors.dob}</p>}
            </div>

            {/* Age (auto) */}
            <div>
              <label className={theme.formLabel}>Age</label>
              <input
                type="text"
                value={form.age}
                readOnly
                className={`${theme.formInputGray} bg-gray-100`}
              />
            </div>

            {/* Gender */}
            {renderSelect("Gender", "gender", ["Male", "Female"], true)}

            {/* Blood Group */}
            {renderSelect("Blood Group", "bloodGroup", ["O+", "O-", "A+", "A-", "B+", "B-"], true)}

            {/* Marital Status */}
            {renderSelect("Marital Status", "maritalStatus", ["Married", "Unmarried"], true)}
          </div>

          {/* Address Fields */}
          <div className="border-t border-gray-200 px-6 py-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Mobile */}
            <div>
              <label className={theme.formLabel}>Mobile Number <span className="text-red-500">*</span></label>
              <input
                value={form.mobile}
                onChange={handleMobileChange}
                onBlur={() => handleBlur("mobile")}
                placeholder="Enter 10-digit mobile"
                className={theme.formInputGray}
              />
              {errors.mobile && <p className="text-xs text-red-500 mt-1">{errors.mobile}</p>}
            </div>

            {/* Email */}
            <div>
              <label className={theme.formLabel}>Email Address</label>
              <input
                value={form.email}
                onChange={set("email")}
                onBlur={() => handleBlur("email")}
                placeholder="Enter email address"
                className={theme.formInputGray}
              />
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
            </div>

            {/* Address */}
            <div className="col-span-1 md:col-span-2">
              <label className={theme.formLabel}>Address <span className="text-red-500">*</span></label>
              <textarea
                value={form.address}
                onChange={set("address")}
                placeholder="Enter full address"
                className={`${theme.formInputGray} resize-none min-h-[120px]`}
                rows={4}
              />
              {errors.address && <p className="text-xs text-red-500 mt-1">{errors.address}</p>}
            </div>
          </div>

          {/* Assign Doctor */}
          <div className="border-t border-gray-200 px-6 py-6 grid grid-cols-1 md:grid-cols-3 gap-5">

    {/* ========== Doctor Name ========== */}
    <div className="relative">
      <label className={theme.formLabel}>
        Doctor Name <span className="text-red-500">*</span>
      </label>

      <input
        type="text"
        value={form.doctorName}
        onChange={(e) => {
          const text = e.target.value;
          setForm({
            ...form,
            doctorName: text,
            doctorId: "",
            doctorPhoto: "",
          });

          if (errors.doctorName) {
            const updated = { ...errors };
            delete updated.doctorName;
            setErrors(updated);
          }

          if (form.department || text.trim()) setOpenSelect("doctor");
          else setOpenSelect(null);
        }}
        className={theme.formInputGray}
        placeholder="Type doctor name..."
      />

      {/* Dropdown */}
      {openSelect === "doctor" && (
        <div className="absolute w-full mt-1 bg-white border border-gray-200 rounded-sm shadow-md z-10 max-h-52 overflow-y-auto">
          {doctors
            .filter((d) =>
              !form.department ||
              (Array.isArray(d.department)
                ? d.department.includes(form.department)
                : d.department === form.department)
            )
            .filter((d) =>
              d.doctorName.toLowerCase().includes(form.doctorName.toLowerCase())
            )
            .map((d) => (
              <div
                key={d._id}
                className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                onClick={() => {
                  let dept = Array.isArray(d.department)
                    ? d.department.length === 1 ? d.department[0] : ""
                    : d.department;

                  // setForm({
                  //   ...form,
                  //   doctorId: d._id,
                  //   doctorName: d.doctorName,
                  //   doctorPhoto: d.profileImage || "",
                  //   department: dept,
                  //   appointmentDate: "",
                  //   slot: "",
                  // });
setForm({
  ...form,
  doctorId: d.doctorId,        // DR0001
  doctorMongoId: d._id,        // required ONLY for slot fetching
  doctorName: d.doctorName,
  doctorPhoto: d.profileImage || "",
  department: dept,
  appointmentDate: "",
  slot: "",
  consultationFee: d.consultationFee || "",
});


                  setSlots([]);
                  setSlotError("");
                  setOpenSelect(null);
                }}
              >
                <div className="font-medium">{d.doctorName}</div>
                <div className="text-xs text-gray-500">
                  {Array.isArray(d.department)
                    ? d.department.join(", ")
                    : d.department}
                </div>
              </div>
            ))}

          {/* No doctors */}
          {doctors
            .filter((d) =>
              !form.department ||
              (Array.isArray(d.department)
                ? d.department.includes(form.department)
                : d.department === form.department)
            )
            .filter((d) =>
              d.doctorName.toLowerCase().includes(form.doctorName.toLowerCase())
            ).length === 0 && (
            <div className="px-3 py-2 text-gray-500 text-sm">No doctors found</div>
          )}
        </div>
      )}

      {errors.doctorName && (
        <p className="text-xs text-red-500 mt-1">{errors.doctorName}</p>
      )}
    </div>

    {/* ========== Department ========== */}
    <div className="relative">
      <label className={theme.formLabel}>
        Department <span className="text-red-500">*</span>
      </label>

      <select
        value={form.department || ""}
        onChange={(e) => {
          const dept = e.target.value;

          setForm({
            ...form,
            department: dept,
            doctorName: "",
            doctorId: "",
            doctorPhoto: "",
          });

          setErrors((prev) => {
            const updated = { ...prev };
            delete updated.department;
            return updated;
          });

          if (dept) setOpenSelect("doctor");
          else setOpenSelect(null);
        }}
        className={theme.formInputGray}
      >
        <option value="">Select</option>


{form.doctorMongoId
  ? (() => {
      const doc = doctors.find((d) => d._id === form.doctorMongoId);
      const deptList = Array.isArray(doc?.department)
        ? doc.department
        : doc?.department
        ? [doc.department]
        : [];

      return deptList.map((dept) => (
        <option key={dept} value={dept}>{dept}</option>
      ));
    })()
  : [...new Set(doctors.map((d) =>
      Array.isArray(d.department) ? d.department : [d.department]
    ).flat())]
      .filter(Boolean)
      .map((dept) => (
        <option key={dept} value={dept}>{dept}</option>
      ))
}

      </select>

      {errors.department && (
        <p className="text-xs text-red-500 mt-1">{errors.department}</p>
      )}
    </div>

    {/* ========== Appointment Date ========== */}
    <div>
      <label className={theme.formLabel}>
        Appointment Date <span className="text-red-500">*</span>
      </label>

      <input
        type="date"
        min={todayISO()}
        value={form.appointmentDate}
        onChange={async (e) => {
  const date = e.target.value;
  // clear old validation error (if any)
  if (errors.appointmentDate) {
    const updated = { ...errors };
    delete updated.appointmentDate;
    setErrors(updated);
  }
  await handleAppointmentDateChange(date);
}}

        className={theme.formInputGray}
      />

      {errors.appointmentDate && (
        <p className="text-xs text-red-500 mt-1">{errors.appointmentDate}</p>
      )}
      {slotError && <p className="text-xs text-red-500 mt-1">{slotError}</p>}
    </div>

    {/* ========== Time Slot ========== */}
    {slots.length > 0 && (
      <div>
        <label className={theme.formLabel}>Time Slot</label>

        <select
          value={form.slot || ""}
          onChange={(e) => {
            setForm({ ...form, slot: e.target.value });

            if (errors.slot) {
              const updated = { ...errors };
              delete updated.slot;
              setErrors(updated);
            }
          }}
          className={theme.formInputGray}
        >
          <option value="">Select</option>
          {slots.map((s, index) => (
            <option key={index} value={`${s.from}-${s.to}`}>
              {s.from} - {s.to}
            </option>
          ))}
        </select>

        {errors.slot && <p className="text-xs text-red-500 mt-1">{errors.slot}</p>}
      </div>
    )}

    {/* ========== Consultation Fee ========== */}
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


  </div>

  {/* 🔵🔵🔵 REASON SECTION (INSIDE CARD) 🔵🔵🔵 */}
  <div className="border-t border-gray-200 px-6 pb-6">
    <label className={theme.formLabel}>Reason</label>

    {/* Tags */}
    <div className="flex flex-wrap items-center gap-2 mt-2">
      {tags.map((tag, index) => (
        <span
          key={index}
          className="flex items-center bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm"
        >
          {tag}
          <button
            type="button"
            onClick={() => removeTag(tag)}
            className="ml-2 text-gray-600 hover:text-red-500"
          >
            ✕
          </button>
        </span>
      ))}
    </div>

    {/* Input */}
    <input
      type="text"
      placeholder="Type & press Enter"
      value={tagInput}
      onChange={(e) => setTagInput(e.target.value)}
      onKeyDown={handleTagKeyDown}
      className={`mt-3 ${theme.formInputGray}`}
    />
  </div>
</div>



        {/* Buttons */}
        <div className="flex justify-end gap-3">
          <Link
            to="/patients"
            className={theme.btnCancel}
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className={theme.btnPrimary}
          >
            {saving ? "Saving..." : id ? "Update Patient" : "Add New Patient"}
          </button>
        </div>
      </form>
    </div>
  );
}




















