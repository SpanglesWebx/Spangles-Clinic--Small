// D:\WebX-Clinic-Management\frontend\src\pages\OPNurse\AddOPNurse.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { theme } from "../../styles/theme";

const API = import.meta.env.VITE_API_URL;

export default function AddOPNurse() {
  const nav = useNavigate();

  const [form, setForm] = useState({
    patient: { patientId: "", patientName: "", mobile: "" },
    doctor: { doctorId: "", doctorName: "", department: "" },
    appointmentDate: "",
    timeSlot: "",
    reason: [],
    notes: "",
    status: "Register",
  });

  const [openSelect, setOpenSelect] = useState(null);
  const [errors, setErrors] = useState({});
  const [patientOptions, setPatientOptions] = useState([]);
  const [doctorOptions, setDoctorOptions] = useState([]);
  const [slots, setSlots] = useState([]);
  const [slotError, setSlotError] = useState("");
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [tokenPreview, setTokenPreview] = useState("");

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

    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    if (form.appointmentDate !== today && !form.timeSlot) {
      e.timeSlot = "Required";
    }
    return e;
  };

  const filter = (list, key, text) => {
    const v = text.toLowerCase().trim();
    return list.filter((o) => (o[key] || "").toLowerCase().includes(v)).slice(0, 10);
  };

  const autofillPatient = (p) => {
    setForm({ ...form, patient: { patientId: p.patientId, patientName: p.patientName, mobile: p.mobile } });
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
        setForm((f) => ({ ...f, reason: updated }));
      }
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove) => {
    const updated = tags.filter((t) => t !== tagToRemove);
    setTags(updated);
    setForm((f) => ({ ...f, reason: updated }));
  };

const handleDateChange = async (selected) => {
  setForm({ ...form, appointmentDate: selected, timeSlot: "" });
  setSlotError("");
  setSlots([]);
  setTokenPreview("");

  if (!selected) return;

  // ---------- TOKEN PREVIEW ----------
  try {
    const resCount = await fetch(`${API}/api/opnurses/count?date=${selected}`);
    if (resCount.ok) {
      const { count } = await resCount.json();
      const pad4 = (n) => n.toString().padStart(4, "0");
      setTokenPreview(`PT${pad4(count + 1)}`);
    }
  } catch (err) {
    console.error("token preview error", err);
  }

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  // Doctor not selected yet
  if (!form.doctor._id) return;

  // ---------- GET FULL DOCTOR DETAILS ----------
  const res = await fetch(`${API}/api/doctors/${form.doctor._id}`);
  const doctorFull = await res.json();

  const dayName = new Date(selected).toLocaleDateString("en-US", { weekday: "long" });
  const timing = doctorFull.workingTimings.find((t) => t.day === dayName);

  // ---------- CASE 1: DOCTOR IS OFF TODAY ----------
  if (!timing || timing.status === "Off" || !timing.slots?.length) {
    if (selected === today) {
      setSlotError("Doctor is Off today. You cannot book appointment today.");
    }
    return;
  }

  // ---------- CASE 2: TODAY'S BOOKING LOGIC ----------
  if (selected === today) {
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();

    const toMins = (t) => {
      const [h, m] = t.split(":").map(Number);
      return h * 60 + m;
    };

    // Upcoming slots (whose 'to' time is still after current time)
    const upcoming = timing.slots.filter((s) => toMins(s.to) > nowMins);

    // No slots left today
    if (upcoming.length === 0) {
      setSlotError("Doctor's today's slots are over.");
      return;
    }

    // Auto-assign earliest upcoming slot
    const next = upcoming[0];
    const auto = `${next.from}-${next.to}`;

    setForm((f) => ({ ...f, timeSlot: auto }));
    setSlotError(
      `Doctor is available today at ${next.from}–${next.to}. Appointment auto-assigned.`
    );
    return;
  }

  // ---------- FUTURE DATE LOGIC ----------
  try {
    const res = await fetch(
      `${API}/api/doctors/${form.doctor._id}/slots?date=${selected}`
    );
    const data = await res.json();

    if (!data.available) {
      setSlots([]);
      setSlotError(data.message || "No slots available for this date");
    } else {
      // Convert UTC → IST
      const istSlots = data.slots.map((s) => {
        const toIST = (t) => {
          const [h, m] = t.split(":");
          return new Date(
            new Date(selected + "T" + t + ":00Z").getTime() +
              5.5 * 60 * 60 * 1000
          )
            .toISOString()
            .substring(11, 16);
        };
        return { from: toIST(s.from), to: toIST(s.to) };
      });

      setSlots(istSlots);
      setSlotError("");
    }
  } catch (err) {
    console.log(err);
    setSlotError("Failed to load slots");
  }
};

  const handleSubmit = async (e) => {
    e.preventDefault();
    const eObj = validate();
    setErrors(eObj);
    if (Object.keys(eObj).length) return;

    const payload = { ...form };
    const res = await fetch(`${API}/api/opnurses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => null);
      return alert("Failed to create OPNurse entry" + (err?.message ? `: ${err.message}` : ""));
    }

    nav("/opnurse");
  };

  return (
    <div className={theme.pageContainerScroll}>
      <h1 className="text-2xl font-semibold mb-4">New OPNurse Entry</h1>

      <form onSubmit={handleSubmit} className="bg-white border border-[#d6e4ff] p-6 rounded-sm space-y-6">
        <h2 className="font-semibold text-lg text-gray-800">Patient Information</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="autocomplete-box relative">
            <label className={theme.formLabel}>Patient ID *</label>
            <input type="text" value={form.patient.patientId} onChange={(e)=>{setForm({...form, patient:{...form.patient, patientId: e.target.value}}); setOpenSelect("pId");}} onFocus={()=>setOpenSelect("pId")} className={theme.formInput} placeholder="Search by ID"/>
            {openSelect==="pId" && form.patient.patientId && (<ul className="absolute w-full bg-white border border-[#d6e4ff] rounded-sm max-h-52 overflow-y-auto z-20">{filter(patientOptions,"patientId",form.patient.patientId).map(p=>(<li key={p._id} className="px-3 py-2 hover:bg-[#f0f6ff] cursor-pointer" onClick={()=>autofillPatient(p)}>{p.patientId} — {p.patientName}</li>))}</ul>)}
          </div>

          <div className="autocomplete-box relative">
            <label className={theme.formLabel}>Patient Name *</label>
            <input type="text" value={form.patient.patientName} onChange={(e)=>{setForm({...form, patient:{...form.patient, patientName: e.target.value}}); setOpenSelect("pName");}} onFocus={()=>setOpenSelect("pName")} className={theme.formInput} placeholder="Search patient by name"/>
            {openSelect==="pName" && form.patient.patientName && (<ul className="absolute w-full bg-white border border-[#d6e4ff] rounded-sm max-h-52 overflow-y-auto z-20">{filter(patientOptions,"patientName",form.patient.patientName).map(p=>(<li key={p._id} className="px-3 py-2 hover:bg-[#f0f6ff] cursor-pointer" onClick={()=>autofillPatient(p)}>{p.patientName} — {p.patientId}</li>))}</ul>)}
          </div>

          <div className="autocomplete-box relative">
            <label className={theme.formLabel}>Mobile *</label>
            <input type="text" value={form.patient.mobile} onChange={(e)=>{const num=e.target.value.replace(/\D/g,""); setForm({...form, patient:{...form.patient, mobile:num}}); setOpenSelect("pMobile");}} onFocus={()=>setOpenSelect("pMobile")} className={theme.formInput} placeholder="Search by mobile"/>
            {openSelect==="pMobile" && form.patient.mobile && (<ul className="absolute w-full bg-white border border-[#d6e4ff] rounded-sm max-h-52 overflow-y-auto z-20">{filter(patientOptions,"mobile",form.patient.mobile).map(p=>(<li key={p._id} className="px-3 py-2 hover:bg-[#f0f6ff] cursor-pointer" onClick={()=>autofillPatient(p)}>{p.mobile} — {p.patientName}</li>))}</ul>)}
          </div>
        </div>

        <h2 className="font-semibold text-lg text-gray-800 mt-6">Doctor Information</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative autocomplete-box">
            <label className={theme.formLabel}>Doctor ID <span className="text-red-500">*</span></label>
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

    // open dropdown only when user types
    if (text.trim()) setOpenSelect("doctorId");
    else setOpenSelect(null);

    setSlots([]);
    setSlotError("");
  }}
  className={theme.formInput}
  placeholder="Type doctor ID..."
/>
            {/* <input type="text" value={form.doctor.doctorId} onChange={(e)=>{const text=e.target.value; setForm({...form, doctor:{doctorId:text, doctorName:"", department:""}, appointmentDate:"", timeSlot:""}); setSlots([]); setOpenSelect("doctorId");}} onFocus={()=>setOpenSelect("doctorId")} className={theme.formInput} placeholder="Type doctor ID..."/> */}
            {openSelect==="doctorId" && form.doctor.doctorId && (<div className="absolute w-full mt-1 bg-white border border-[#d6e4ff] rounded-sm shadow-md z-20 max-h-52 overflow-y-auto">{doctorOptions.filter(d=>d.doctorId?.toLowerCase().includes(form.doctor.doctorId.toLowerCase())).map(d=>(<div key={d._id} className="px-3 py-2 hover:bg-[#f0f6ff] cursor-pointer" onClick={()=>{let dept=""; if(Array.isArray(d.department)){dept=d.department.length===1?d.department[0]:"";} else dept=d.department||""; setForm({...form, doctor:{_id:d._id, doctorId:d.doctorId, doctorName:d.doctorName, department:dept}, appointmentDate:"", timeSlot:""}); setSlots([]); setSlotError(""); setOpenSelect(null);}}><div className="font-medium">{d.doctorId}</div><div className="text-xs text-gray-500">{d.doctorName}</div><div className="text-[10px] text-gray-400">{Array.isArray(d.department)?d.department.join(", "):d.department}</div></div>))}{doctorOptions.filter(d=>d.doctorId?.toLowerCase().includes(form.doctor.doctorId.toLowerCase())).length===0 && (<div className="px-3 py-2 text-gray-500 text-sm">No doctor found</div>)}</div>)}
          </div>

          <div className="relative autocomplete-box">
            <label className={theme.formLabel}>Doctor Name <span className="text-red-500">*</span></label>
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

    // open dropdown ONLY when typed something
    if (text.trim()) setOpenSelect("doctor");
    else setOpenSelect(null);
  }}
  className={theme.formInput}
  placeholder="Type doctor name..."
/>
            {/* <input type="text" value={form.doctor.doctorName} onChange={(e)=>{const text=e.target.value; setForm({...form, doctor:{doctorName:text, doctorId:"", department:""}, appointmentDate:"", timeSlot:""}); setSlots([]); setOpenSelect("doctor");}} onFocus={()=>setOpenSelect("doctor")} className={theme.formInput} placeholder="Type doctor name..."/> */}
            {openSelect==="doctor" && (<div className="absolute w-full mt-1 bg-white border border-[#d6e4ff] rounded-sm shadow-md z-20 max-h-52 overflow-y-auto">{doctorOptions.filter(d=>!form.doctor.department || (Array.isArray(d.department)? d.department.includes(form.doctor.department) : d.department===form.doctor.department)).filter(d=>d.doctorName.toLowerCase().includes(form.doctor.doctorName.toLowerCase())).map(d=>(<div key={d._id} className="px-3 py-2 hover:bg-[#f0f6ff] cursor-pointer" onClick={()=>{let dept=""; if(Array.isArray(d.department)){dept=d.department.length===1?d.department[0]:"";} else dept=d.department||""; setForm({...form, doctor:{_id:d._id, doctorId:d.doctorId, doctorName:d.doctorName, department:dept}, appointmentDate:"", timeSlot:""}); setSlots([]); setSlotError(""); setOpenSelect(null);}}><div className="font-medium">{d.doctorName}</div><div className="text-xs text-gray-500">{Array.isArray(d.department)?d.department.join(", "):d.department}</div></div>))}{doctorOptions.filter(d=>d.doctorName.toLowerCase().includes(form.doctor.doctorName.toLowerCase())).length===0 && (<div className="px-3 py-2 text-gray-500 text-sm">No doctors found</div>)}</div>)}
            {errors.doctorName && (<p className="text-xs text-red-500 mt-1">{errors.doctorName}</p>)}
          </div>

          <div>
            <label className={theme.formLabel}>Department <span className="text-red-500">*</span></label>
            <select value={form.doctor.department || ""} onChange={(e)=> setForm({...form, doctor:{...form.doctor, department: e.target.value}})} className={theme.formInput}>
              <option value="">Select</option>
              {form.doctor.doctorId ? (Array.isArray(doctorOptions.find(d=>d.doctorId===form.doctor.doctorId)?.department) ? doctorOptions.find(d=>d.doctorId===form.doctor.doctorId)?.department : [doctorOptions.find(d=>d.doctorId===form.doctor.doctorId)?.department]).filter(Boolean).map(dept=>(<option key={dept} value={dept}>{dept}</option>)) : [...new Set(doctorOptions.flatMap(d=> Array.isArray(d.department)? d.department : [d.department]).filter(Boolean))].map(dept=>(<option key={dept} value={dept}>{dept}</option>))}
            </select>
            {errors.department && (<p className="text-xs text-red-500 mt-1">{errors.department}</p>)}
          </div>
        </div>

        <h2 className="font-semibold text-lg text-gray-800 mt-6">Appointment Details</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={theme.formLabel}>Appointment Date <span className="text-red-500">*</span></label>
            <input type="date" value={form.appointmentDate} onChange={async (e)=> await handleDateChange(e.target.value)} className={theme.formInput} />
            {errors.appointmentDate && (<p className="text-xs text-red-500 mt-1">{errors.appointmentDate}</p>)}
            {slotError && (<p className="text-xs text-red-500 mt-1">{slotError}</p>)}
            {tokenPreview && (<p className="text-xs text-gray-600 mt-2">Token (preview for selected date): <span className="font-medium">{tokenPreview}</span></p>)}
          </div>

          {slots.length > 0 && (
            <div>
              <label className={theme.formLabel}>Time Slot</label>
              <select value={form.timeSlot} onChange={(e)=> setForm({...form, timeSlot: e.target.value})} className={theme.formInput}>
                <option value="">Select</option>
                {slots.map((s,i)=>(<option key={i} value={`${s.from}-${s.to}`}>{s.from} - {s.to}</option>))}
              </select>
            </div>
          )}
        </div>

        <div>
          <label className={theme.formLabel}>Reason</label>
          <div className="flex flex-wrap items-center gap-2 mt-2">{tags.map((tag,index)=> (<span key={index} className="flex items-center bg-[#e8ebff] text-[#2e37a4] px-3 py-1 rounded-full text-sm">{tag}<button type="button" onClick={()=>removeTag(tag)} className="ml-2 text-[#2e37a4] hover:text-red-500">✕</button></span>))}</div>
          <input type="text" placeholder="Type & press Enter" value={tagInput} onChange={(e)=>setTagInput(e.target.value)} onKeyDown={handleTagKeyDown} className={`${theme.formInput} mt-3`} />
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={()=>nav("/opnurse")} className={theme.btnCancel}>Cancel</button>
          <button type="submit" className="px-4 py-2 bg-[#2e37a4] hover:bg-[#25327a] text-white rounded-sm">Add Entry</button>
        </div>
      </form>
    </div>
  );
}
