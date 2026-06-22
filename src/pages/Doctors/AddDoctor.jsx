import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { IoChevronDown, IoChevronUp } from "react-icons/io5";
import { MdAddCircleOutline, MdDeleteOutline } from "react-icons/md";
import { FaTimes, FaLock, FaLockOpen } from "react-icons/fa";
import { theme } from "../../styles/theme";
import Toast from "../../components/Toast";

// ====== Constants ======
const API = import.meta.env.VITE_API_URL;
// const DEPTS = ["Dentistry", "Pediatrics", "Cardiology", "Orthopedics", "Dermatology", "Neurology"];
// const SPECIALISTS = DEPTS;

const GENDERS = ["Male", "Female"];
const MARITAL_STATUS = ["Married", "Unmarried"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const STATUSES = ["Working", "Off"];

export default function AddDoctor() {
  const nav = useNavigate();
  const { id } = useParams();

  // ====== State ======
  const [nextId, setNextId] = useState("DR0000");
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");
  const [errors, setErrors] = useState({});
  const [openSelect, setOpenSelect] = useState(null);
  const [activeScheduleTab, setActiveScheduleTab] = useState(0);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [showDeptModal, setShowDeptModal] = useState(false);

  const [form, setForm] = useState({
    doctorName: "",
    dob: "",
    age: "",
    gender: "",
    bloodGroup: "",
    medicalLicenseNumber: "",
    department: "",
    designation: "",
    languageSpoken: "",
    bio: "",
    featureOnWebsite: false,
    mobile: "",
    email: "",
    address1: "",
    address2: "",
    country: "",
    city: "",
    state: "",
    pincode: "",
    workingTimings: DAYS.map((day) => ({
      day,
      status: "Working",
      slots: [{ from: "09:00", to: "17:00" }],
    })),
    appointmentType: "",
    advanceBookings: "",
    appointmentDuration: "",
    consultationCharge: "",
    doctorType: "Normal",
    salary: "",
    surgeryFeePerCase: "",
    anesthesiaFeePerCase: "",
    maxBookingsPerSlot: "",
    displayOnBookingPage: false,
    education: [{ degree: "", university: "", from: "", to: "" }],
    awards: [{ name: "", from: "", to: "" }],
    certifications: [{ name: "", from: "", to: "" }],
    yearOfExperience: "",
    status: "Active",
  });

  useEffect(() => {
    if (id) {
      fetch(`${API}/api/doctors/${id}`)
        .then(async (r) => {
          if (!r.ok) {
            const errorData = await r.json();
            throw new Error(errorData.message || "Failed to fetch doctor details");
          }
          return r.json();
        })
        .then((data) => {
          setNextId(data.doctorId);
          setForm({
            doctorName: data.doctorName || "",
            dob: data.dob ? data.dob.split("T")[0] : "",
            age: data.age || "",
            gender: data.gender || "",
            bloodGroup: data.bloodGroup || "",
            medicalLicenseNumber: data.medicalLicenseNumber || data.registrationNo || "",
            department: data.department || "",
            designation: data.designation || "",
            languageSpoken: data.languageSpoken || "",
            bio: data.bio || "",
            featureOnWebsite: data.featureOnWebsite || false,
            mobile: data.mobile || "",
            email: data.email || "",
            address1: data.address1 || data.address || "",
            address2: data.address2 || "",
            country: data.country || "",
            city: data.city || "",
            state: data.state || "",
            pincode: data.pincode || "",
            workingTimings: data.workingTimings?.length ? data.workingTimings.map(wt => ({
              ...wt,
              slots: wt.slots?.length ? wt.slots : (wt.from && wt.to ? [{ from: wt.from, to: wt.to }] : [{ from: "09:00", to: "17:00" }])
            })) : DAYS.map((day) => ({
              day,
              status: "Working",
              slots: [{ from: "09:00", to: "17:00" }],
            })),
            appointmentType: data.appointmentType || "",
            advanceBookings: data.advanceBookings || "",
            appointmentDuration: data.appointmentDuration || "",
            consultationCharge: data.consultationCharge || data.consultationFee || "",
            doctorType: data.doctorType || "Normal",
            salary: data.salary || "",
            surgeryFeePerCase: data.surgeryFeePerCase || "",
            anesthesiaFeePerCase: data.anesthesiaFeePerCase || "",
            maxBookingsPerSlot: data.maxBookingsPerSlot || "",
            displayOnBookingPage: data.displayOnBookingPage || false,
            education: (data.education || []).filter(Boolean).length ? data.education.filter(Boolean).map(edu => ({
              degree: edu.qualification || edu.degree || "",
              university: edu.institute || edu.university || "",
              from: edu.year ? `${edu.year}-01-01` : (edu.from || ""),
              to: edu.year ? `${edu.year}-12-31` : (edu.to || "")
            })) : [{ degree: "", university: "", from: "", to: "" }],
            awards: (data.awards || []).filter(Boolean).length ? data.awards.filter(Boolean) : [{ name: "", from: "", to: "" }],
            certifications: (data.certifications || []).filter(Boolean).length ? data.certifications.filter(Boolean) : [{ name: "", from: "", to: "" }],
            yearOfExperience: data.yearOfExperience || data.totalExperience || "",
            status: data.status || "Active",
          });
          if (data.profileImage) {
            if (data.profileImage.startsWith("http") || data.profileImage.startsWith("data:")) {
              setImagePreview(data.profileImage);
            } else {
              setImagePreview(`${API}/${data.profileImage.replace(/\\/g, '/')}`);
            }
          }
        })
        .catch((err) => console.error("Fetch doctor error:", err));
    } else {
      fetch(`${API}/api/doctors/next-id`)
        .then((res) => res.json())
        .then((data) => {
          if (data?.nextId) {
            setNextId(data.nextId);
          }
        })
        .catch((err) => console.error("Next ID load error", err));
    }
  }, [id]);

  const loadDepartments = () => {
    fetch(`${API}/api/departments`)
      .then((r) => r.json())
      .then((data) => {
        const activeDepts = data.filter((d) => d.status === "Active").map((d) => d.name);
        setDepartments(activeDepts);
      })
      .catch((err) => console.error("Dept load error", err));
  };

  const loadDesignations = () => {
    fetch(`${API}/api/designations`)
      .then(async (r) => {
        if (!r.ok) {
          const text = await r.text();
          console.error(`Designation API Error (${r.status}):`, text.substring(0, 100));
          throw new Error("Failed to load designations");
        }
        return r.json();
      })
      .then((data) => {
        const activeDesigs = data.filter((d) => d.status === "Active").map((d) => d.name);
        setDesignations(activeDesigs);
      })
      .catch((err) => console.error("Designation load error", err));
  };

  useEffect(() => {
    loadDepartments();
    loadDesignations();
  }, []);



  // Auto calculate age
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

  // ====== Handlers ======

  // Generic setter for text inputs
  const set = (key) => (e) => {
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    setForm({ ...form, [key]: e.target.value });
  };

  const handleMobileChange = (e) => {
    let value = e.target.value.replace(/\D/g, "");

    const errs = { ...errors };

    if (value.length > 10) {
      value = value.slice(0, 10);
      errs.mobile = "Mobile number cannot exceed 10 digits";
    } else if (value && !/^\d{0,10}$/.test(value)) {
      errs.mobile = "Only numbers are allowed";
    } else {
      delete errs.mobile;
    }

    setErrors(errs);
    setForm({ ...form, mobile: value });
  };


  // Email input handler
  const handleEmailChange = (e) => {
    setForm({ ...form, email: e.target.value });
  };

  // Validate on blur (only after user leaves field)
  const handleBlur = async (field) => {
    const errs = { ...errors };
    if (field === "mobile") {
      if (!form.mobile.trim()) errs.mobile = "Mobile number is required";
      else if (!/^\d{10}$/.test(form.mobile)) errs.mobile = "Enter a valid 10-digit number";
      else delete errs.mobile;
    }
    if (field === "email") {
      if (!form.email.trim()) errs.email = "Email is required";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Enter a valid email";
      else {
        try {
          const url = `${API}/api/auth/check-email?email=${encodeURIComponent(form.email.trim())}${id ? `&excludeId=${id}` : ""}`;
          const res = await fetch(url);
          if (res.ok) {
            const data = await res.json();
            if (!data.unique) errs.email = "This email address is already registered.";
            else delete errs.email;
          } else {
            delete errs.email;
          }
        } catch (error) {
          delete errs.email;
        }
      }
    }
    setErrors(errs);
  };

  // Image handler
  const handleImageChange = (file) => {
    setImageFile(file || null);
    setImagePreview(file ? URL.createObjectURL(file) : "");
  };



  // Working Timings handler
  const setWT = (i, key) => (e) => {
    const value = e.target.value;
    const updated = form.workingTimings.map((row, idx) => {
      if (idx !== i) return row;
      if (key === "status" && value === "Off")
        return { ...row, status: "Off", slots: [] };
      return { ...row, [key]: value };
    });

    setForm({ ...form, workingTimings: updated });
  };





  // Education / Experience add, remove, update
  const setEdu = (i, key) => (e) => {
    const updated = form.education.map((r, idx) => (i === idx ? { ...r, [key]: e.target.value } : r));
    setForm({ ...form, education: updated });

    // 🧹 Clear respective field error
    const errKey = `${key}_${i}`;
    if (errors[errKey]) {
      const updatedErrors = { ...errors };
      delete updatedErrors[errKey];
      setErrors(updatedErrors);
    }
  };
  const addEdu = () =>
    setForm({ ...form, education: [...form.education, { institute: "", qualification: "", year: "" }] });
  const delEdu = (i) =>
    setForm({ ...form, education: form.education.filter((_, idx) => idx !== i) });

  const setExp = (i, key) => (e) => {
    const updated = form.experience.map((r, idx) => (i === idx ? { ...r, [key]: e.target.value } : r));
    setForm({ ...form, experience: updated });

    // 🧹 Clear respective field error
    const errKey = `${key}_${i}`;
    if (errors[errKey]) {
      const updatedErrors = { ...errors };
      delete updatedErrors[errKey];
      setErrors(updatedErrors);
    }
  };

  const addExp = () =>
    setForm({ ...form, experience: [...form.experience, { hospital: "", years: "", fromYear: "", toYear: "" }] });
  const delExp = (i) =>
    setForm({ ...form, experience: form.experience.filter((_, idx) => idx !== i) });


  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".relative")) setOpenSelect(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ====== Dropdown (custom UI) ======
  const renderSelect = (label, field, options, required = false, onAdd = null) => (
    <div className="relative">
      <div className="flex items-center justify-between mb-1">
        <label className={theme.formLabel}>
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            className="text-[#2e37a4] hover:text-blue-800 transition flex items-center gap-1 text-xs font-semibold"
            title={`Add ${label}`}
          >
            <MdAddCircleOutline size={16} />
            <span>Add</span>
          </button>
        )}
      </div>
      <div onClick={() => setOpenSelect(openSelect === field ? null : field)}>
        <div className={`${theme.formInputGray} flex justify-between items-center cursor-pointer bg-white`}>
          <span>{form[field] || "Select"}</span>
          <div className="mr-1 text-gray-500 pointer-events-none">
            {openSelect === field ? <IoChevronUp /> : <IoChevronDown />}
          </div>
        </div>
        {openSelect === field && (
          <div className="absolute w-full mt-1 bg-white border border-gray-200 rounded-sm shadow-md z-10">
            {["Select", ...options].map((opt) => (
              <div
                key={opt}
                className={`px-3 py-2 hover:bg-gray-50 cursor-pointer ${opt === form[field] ? "font-semibold" : ""
                  }`}
                onClick={() => {
                  const value = opt === "Select" ? "" : opt;
                  setForm({ ...form, [field]: value });
                  setOpenSelect(null);
                  if (errors[field]) {
                    const updatedErrors = { ...errors };
                    delete updatedErrors[field];
                    setErrors(updatedErrors);
                  }
                }}
              >
                {opt}
              </div>
            ))}
          </div>
        )}
      </div>
      {errors[field] && <p className="text-xs text-red-500 mt-1">{errors[field]}</p>}
    </div>
  );

  // ====== Validation ======
  const validate = () => {
    const e = {};
    if (!form.doctorName) e.doctorName = "Name is required";
    if (!form.dob) e.dob = "DOB is required";
    if (!form.gender) e.gender = "Select gender";
    if (!form.medicalLicenseNumber) e.medicalLicenseNumber = "Medical License is required";
    if (!form.department) e.department = "Select department";
    if (!form.designation) e.designation = "Select designation";
    if (!form.mobile.trim()) e.mobile = "Mobile number is required";
    else if (!/^\d{10}$/.test(form.mobile)) e.mobile = "Enter a valid 10-digit mobile number";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email";
    return e;
  };

  // ====== Submit ======
  const handleSubmit = async (e) => {
    e.preventDefault();
    const eObj = validate();
    setErrors(eObj);
    if (Object.keys(eObj).length) return;

    try {
      setSaving(true);
      const fd = new FormData();
      [
        "doctorName", "dob", "gender", "department", "designation",
        "mobile", "email", "bloodGroup",
        "medicalLicenseNumber", "languageSpoken", "bio",
        "address1", "address2", "country", "city", "state", "pincode",
        "appointmentType", "advanceBookings", "appointmentDuration",
        "consultationCharge", "doctorType", "salary", "surgeryFeePerCase", "anesthesiaFeePerCase", "maxBookingsPerSlot", "yearOfExperience"
      ].forEach((k) => {
        if (form[k] !== undefined && form[k] !== null) {
          fd.append(k, form[k]);
        }
      });

      fd.append("featureOnWebsite", form.featureOnWebsite);
      fd.append("displayOnBookingPage", form.displayOnBookingPage);
      fd.append("status", form.status || "Active");

      // For backward compatibility with backend
      fd.append("maritalStatus", "Unmarried");
      fd.append("registrationNo", form.medicalLicenseNumber);
      fd.append("address", form.address1);
      fd.append("totalExperience", form.yearOfExperience);
      fd.append("username", form.email);
      fd.append("password", "TempPass123!");

      fd.append("workingTimings", JSON.stringify(form.workingTimings));
      const mappedEducation = form.education.map(edu => ({
        qualification: edu.degree || edu.qualification,
        institute: edu.university || edu.institute,
        year: edu.to ? parseInt(edu.to.substring(0, 4)) : (edu.from ? parseInt(edu.from.substring(0, 4)) : edu.year)
      }));
      fd.append("education", JSON.stringify(mappedEducation));
      fd.append("awards", JSON.stringify(form.awards));
      fd.append("certifications", JSON.stringify(form.certifications));

      if (imageFile) fd.append("profileImage", imageFile);

      const url = id ? `${API}/api/doctors/${id}` : `${API}/api/doctors`;
      const method = id ? "PUT" : "POST";
      const res = await fetch(url, { method, body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to save doctor");
      
      setToastType("success");
      setToastMsg(id ? "Doctor updated successfully!" : "Doctor saved successfully!");
      setTimeout(() => {
        nav("/doctors");
      }, 1500);
    } catch (err) {
      setToastType("error");
      setToastMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ====== Helper to calculate total experience ======
  const calculateTotalExperience = (experienceList) => {
    let totalMonths = 0;

    experienceList.forEach((exp) => {
      if (exp.fromYear && exp.toYear) {
        const from = new Date(exp.fromYear);
        const to = new Date(exp.toYear);
        if (to >= from) {
          const months =
            (to.getFullYear() - from.getFullYear()) * 12 +
            (to.getMonth() - from.getMonth());
          totalMonths += months;
        }
      }
    });

    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;

    if (totalMonths === 0) return "";
    return (
      (years ? `${years} year${years > 1 ? "s" : ""}` : "") +
      (years && months ? " " : "") +
      (months ? `${months} month${months > 1 ? "s" : ""}` : "")
    );
  };


  return (
    <div className="bg-[#f7f8fa] h-full min-h-full w-full px-8 py-6 overflow-auto">
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      {/* Page Header */}
      <div className="flex items-center justify-between mb-2">
        <h1 className={theme.pageTitle}>{id ? "Edit Doctor" : "New Doctor"}</h1>
        <BackLink to="/doctors">Back to Doctors</BackLink>
      </div>

      <div className="text-sm text-gray-500 mb-6">
        Home &nbsp;»&nbsp; <span className="text-gray-700">{id ? "Edit Doctor" : "New Doctor"}</span>
      </div>

      {/* ========================= FORM START ========================= */}
      <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-sm pt-4 pb-8 space-y-2">
        {/* ========== Contact Information ========== */}
        <div className="border-b border-gray-100 pb-4 mb-4 last:border-0">
          <div className="px-8 py-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2 flex items-center justify-between mb-2">
              <h3 className="font-semibold text-gray-700">Contact Information</h3>
              <span
                className={
                  (form.status || "Active") === "Active"
                    ? theme.badgeGreen
                    : theme.badgeRed
                }
              >
                {form.status || "Active"}
              </span>
            </div>

            {/* Profile Image (Top Left) */}
            <div className="md:col-span-2">
              <label className={theme.formLabel}>Profile Image</label>
              <div className="flex items-center gap-4 mt-1">
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" onError={() => setImagePreview("")} className="w-16 h-16 rounded-full object-cover border border-gray-300 shadow-sm" />
                ) : (
                  <div className="w-16 h-16 rounded-full border border-dashed border-gray-300 flex items-center justify-center text-gray-400 text-xs bg-gray-50">
                    <span className="text-[20px]">👤</span>
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <label className="bg-black text-white text-[12px] px-3 py-1.5 rounded cursor-pointer hover:bg-gray-800 transition">
                      {imagePreview ? "Change Image" : "Upload Image"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/jpg"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const validTypes = ["image/jpeg", "image/png", "image/jpg"];
                          if (!validTypes.includes(file.type)) return alert("❌ Invalid format. Use JPG/PNG.");
                          if (file.size > 20 * 1024 * 1024) return alert("⚠️ Max size is 20MB.");
                          handleImageChange(file);
                        }}
                      />
                    </label>
                    {imagePreview && (
                      <button type="button" onClick={() => handleImageChange(null)} className="bg-red-600 text-white text-[12px] px-3 py-1.5 rounded hover:bg-red-700 transition">Remove</button>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-500">Allowed JPG, JPEG or PNG. Max size of 20MB</p>
                </div>
              </div>
            </div>

            {/* Row 1 */}
            <div>
              <label className={theme.formLabel}>Name <span className="text-red-500">*</span></label>
              <input value={form.doctorName} onChange={set("doctorName")} className={theme.formInputGray} />
              {errors.doctorName && <p className="text-xs text-red-500 mt-1">{errors.doctorName}</p>}
            </div>
            <div>
              <label className={theme.formLabel}>Email Address <span className="text-red-500">*</span></label>
              <input value={form.email} onChange={handleEmailChange} onBlur={() => handleBlur("email")} className={theme.formInputGray} />
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
            </div>

            {/* Row 2 */}
            <div>
              <label className={theme.formLabel}>Phone Number <span className="text-red-500">*</span></label>
              <input value={form.mobile} onChange={handleMobileChange} onBlur={() => handleBlur("mobile")} className={theme.formInputGray} />
              {errors.mobile && <p className="text-xs text-red-500 mt-1">{errors.mobile}</p>}
            </div>
            <div>
              <label className={theme.formLabel}>DOB <span className="text-red-500">*</span></label>
              <input type="date" value={form.dob} onChange={set("dob")} className={theme.formInputGray} max={new Date().toISOString().split("T")[0]} />
              {errors.dob && <p className="text-xs text-red-500 mt-1">{errors.dob}</p>}
              <p className="text-[10px] text-gray-400 mt-1">Age: {form.age || "—"}</p>
            </div>
            <div>
              <label className={theme.formLabel}>Year Of Experience <span className="text-red-500">*</span></label>
              <input value={form.yearOfExperience} onChange={set("yearOfExperience")} className={theme.formInputGray} />
              {errors.yearOfExperience && <p className="text-xs text-red-500 mt-1">{errors.yearOfExperience}</p>}
            </div>

            {/* Row 4 */}
            {renderSelect("Department", "department", departments, true)}
            {renderSelect("Designation", "designation", designations, true)}

            {/* Row 5 */}
            <div>
              <label className={theme.formLabel}>Medical License Number <span className="text-red-500">*</span></label>
              <input value={form.medicalLicenseNumber} onChange={set("medicalLicenseNumber")} className={theme.formInputGray} />
              {errors.medicalLicenseNumber && <p className="text-xs text-red-500 mt-1">{errors.medicalLicenseNumber}</p>}
            </div>
            <div>
              <label className={theme.formLabel}>Language Spoken</label>
              <input placeholder="English, French" value={form.languageSpoken} onChange={set("languageSpoken")} className={theme.formInputGray} />
            </div>

            {/* Row 6 */}
            {renderSelect("Blood Group", "bloodGroup", ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"], true)}
            {renderSelect("Gender", "gender", GENDERS, true)}

            {/* Bio */}
            <div className="md:col-span-2">
              <label className={theme.formLabel}>Bio</label>
              <textarea rows="3" placeholder="Special Doctor..." value={form.bio} onChange={set("bio")} className={theme.formTextarea}></textarea>
            </div>

            {/* Feature On Website Toggle */}
            <div className="md:col-span-2 flex items-center gap-2 mt-2">
              <input
                type="checkbox"
                id="featureOnWebsite"
                checked={form.featureOnWebsite}
                onChange={(e) => setForm({ ...form, featureOnWebsite: e.target.checked })}
                className="w-4 h-4 text-[#2e37a4] rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
              />
              <label htmlFor="featureOnWebsite" className="text-[13px] text-gray-700 font-medium cursor-pointer">Feature On Website</label>
            </div>
          </div>
        </div>

        {/* ========== Address Information ========== */}
        <div className="border-b border-gray-100 pb-4 mb-4 last:border-0">
          <div className="px-8 py-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <h3 className="font-semibold text-gray-700">Address Information</h3>
            </div>
            <div>
              <label className={theme.formLabel}>Address 1 <span className="text-red-500">*</span></label>
              <input value={form.address1} onChange={set("address1")} className={theme.formInputGray} />
              {errors.address1 && <p className="text-xs text-red-500 mt-1">{errors.address1}</p>}
            </div>
            <div>
              <label className={theme.formLabel}>Address 2</label>
              <input value={form.address2} onChange={set("address2")} className={theme.formInputGray} />
            </div>
            <div>
              <label className={theme.formLabel}>Country</label>
              <input value={form.country} onChange={set("country")} className={theme.formInputGray} />
            </div>
            <div>
              <label className={theme.formLabel}>City</label>
              <input value={form.city} onChange={set("city")} className={theme.formInputGray} />
            </div>
            <div>
              <label className={theme.formLabel}>State</label>
              <input value={form.state} onChange={set("state")} className={theme.formInputGray} />
            </div>
            <div>
              <label className={theme.formLabel}>Pincode</label>
              <input value={form.pincode} onChange={set("pincode")} className={theme.formInputGray} />
            </div>
          </div>
        </div>

        {/* ========== Working Timings / Schedule Information ========== */}
        <div className="border-b border-gray-100 pb-4 mb-4 last:border-0">
          <div className="px-8 py-2">
            <h3 className="font-semibold text-gray-700 mb-4">Schedule Information</h3>

            <div className="border border-gray-200 rounded-sm overflow-hidden">
              {/* Tabs */}
              <div className="flex border-b border-gray-200 bg-gray-50 overflow-x-auto scrollbar-hide">
                {form.workingTimings.map((wt, i) => (
                  <button
                    key={wt.day}
                    type="button"
                    onClick={() => setActiveScheduleTab(i)}
                    className={`px-4 py-2 text-[12px] font-semibold whitespace-nowrap ${activeScheduleTab === i ? "bg-[#2e37a4] text-white" : "text-gray-600 hover:bg-gray-100"}`}
                  >
                    {wt.day}
                  </button>
                ))}
              </div>

              {/* Content Area */}
              {form.workingTimings.map((wt, i) => {
                if (activeScheduleTab !== i) return null;

                return (
                  <div key={wt.day} className="p-4 grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                    {/* Session Toggle */}
                    <div>
                      <label className={theme.formLabel}>Session</label>
                      <select
                        value={wt.status}
                        onChange={(e) => {
                          const updated = JSON.parse(JSON.stringify(form.workingTimings));
                          updated[i].status = e.target.value;
                          setForm({ ...form, workingTimings: updated });
                        }}
                        className={theme.formInputGray}
                      >
                        <option value="Working">Working</option>
                        <option value="Off">Off</option>
                      </select>
                    </div>

                    {wt.status === "Working" && wt.slots.map((slot, si) => (
                      <React.Fragment key={si}>
                        <div>
                          <label className={theme.formLabel}>From</label>
                          <input
                            type="time"
                            value={slot.from || ""}
                            onChange={(e) => {
                              const updated = JSON.parse(JSON.stringify(form.workingTimings));
                              updated[i].slots[si].from = e.target.value;
                              setForm({ ...form, workingTimings: updated });
                            }}
                            className={theme.formInputGray}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <label className={theme.formLabel}>To</label>
                            <input
                              type="time"
                              value={slot.to || ""}
                              onChange={(e) => {
                                const updated = JSON.parse(JSON.stringify(form.workingTimings));
                                updated[i].slots[si].to = e.target.value;
                                setForm({ ...form, workingTimings: updated });
                              }}
                              className={theme.formInputGray}
                            />
                          </div>
                          {/* Only 1 slot in mockup UI for now, but keeping add/remove logic if needed, mockup doesn't explicitly show add button but has an Apply All button */}
                        </div>
                      </React.Fragment>
                    ))}

                    <div className="md:col-span-3">
                      <button
                        type="button"
                        onClick={() => {
                          const applyToAll = form.workingTimings.map(t => ({
                            ...t,
                            status: wt.status,
                            slots: JSON.parse(JSON.stringify(wt.slots))
                          }));
                          setForm({ ...form, workingTimings: applyToAll });
                          alert("Schedule applied to all days!");
                        }}
                        className={`${theme.btnPrimary} w-fit mt-2`}
                      >
                        Apply All
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ========== Appointment Information ========== */}
        <div className="border-b border-gray-100 pb-4 mb-4 last:border-0">
          <div className="px-8 py-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <h3 className="font-semibold text-gray-700">Appointment Information</h3>
            </div>
            <div className="md:col-span-2">
              <label className={theme.formLabel}>Appointment Type</label>
              <input value={form.appointmentType} onChange={set("appointmentType")} className={theme.formInputGray} />
            </div>
            <div>
              <label className={theme.formLabel}>Accept Bookings (In Advance)</label>
              <div className="flex border border-gray-200 rounded-sm">
                <input value={form.advanceBookings} onChange={set("advanceBookings")} className="flex-1 px-3 py-2 outline-none text-[14px]" />
                <div className="bg-gray-100 border-l border-gray-200 px-3 py-2 text-[13px] text-gray-600 flex items-center">Days</div>
              </div>
            </div>
            <div>
              <label className={theme.formLabel}>Appointment Duration</label>
              <div className="flex border border-gray-200 rounded-sm">
                <input value={form.appointmentDuration} onChange={set("appointmentDuration")} className="flex-1 px-3 py-2 outline-none text-[14px]" />
                <div className="bg-gray-100 border-l border-gray-200 px-3 py-2 text-[13px] text-gray-600 flex items-center">Mins</div>
              </div>
            </div>
            <div>
              <label className={theme.formLabel}>Consultation Charge</label>
              <div className="flex border border-gray-200 rounded-sm">
                <div className="bg-gray-100 border-r border-gray-200 px-3 py-2 text-[13px] text-gray-600 flex items-center">₹</div>
                <input value={form.consultationCharge} onChange={set("consultationCharge")} className="flex-1 px-3 py-2 outline-none text-[14px]" />
              </div>
            </div>
            <div>
              <label className={theme.formLabel}>Max Bookings Per Slot</label>
              <input value={form.maxBookingsPerSlot} onChange={set("maxBookingsPerSlot")} className={theme.formInputGray} />
            </div>

            <div className="md:col-span-2 mt-4 pt-4 border-t border-gray-100">
              <h3 className="font-semibold text-gray-700 mb-4">Payout / Compensation</h3>
            </div>

            <div>
              <label className={theme.formLabel}>Monthly Salary (Optional)</label>
              <div className="flex border border-gray-200 rounded-sm">
                <div className="bg-gray-100 border-r border-gray-200 px-3 py-2 text-[13px] text-gray-600 flex items-center">₹</div>
                <input value={form.salary} onChange={set("salary")} placeholder="e.g. 50000" className="flex-1 px-3 py-2 outline-none text-[14px]" />
              </div>
            </div>

            {form.department.toLowerCase().includes("anesth") ? (
              <div>
                <label className={theme.formLabel}>Anesthesia Fee (Per Case - Optional)</label>
                <div className="flex border border-gray-200 rounded-sm">
                  <div className="bg-gray-100 border-r border-gray-200 px-3 py-2 text-[13px] text-gray-600 flex items-center">₹</div>
                  <input value={form.anesthesiaFeePerCase} onChange={set("anesthesiaFeePerCase")} placeholder="e.g. 5000" className="flex-1 px-3 py-2 outline-none text-[14px]" />
                </div>
              </div>
            ) : (
              <div>
                <label className={theme.formLabel}>Surgery Fee (Per Case - Optional)</label>
                <div className="flex border border-gray-200 rounded-sm">
                  <div className="bg-gray-100 border-r border-gray-200 px-3 py-2 text-[13px] text-gray-600 flex items-center">₹</div>
                  <input value={form.surgeryFeePerCase} onChange={set("surgeryFeePerCase")} placeholder="e.g. 10000" className="flex-1 px-3 py-2 outline-none text-[14px]" />
                </div>
              </div>
            )}
            <div className="md:col-span-2 flex items-center gap-2 mt-2">
              <input
                type="checkbox"
                id="displayOnBookingPage"
                checked={form.displayOnBookingPage}
                onChange={(e) => setForm({ ...form, displayOnBookingPage: e.target.checked })}
                className="w-4 h-4 text-[#2e37a4] rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
              />
              <label htmlFor="displayOnBookingPage" className="text-[13px] text-gray-700 font-medium cursor-pointer">Display on Booking Page</label>
            </div>
          </div>
        </div>

        {/* ========== Educational Information ========== */}
        <div className="border-b border-gray-100 pb-4 mb-4 last:border-0">
          <div className="px-8 py-2">
            <h3 className="font-semibold text-gray-700 mb-4">Educational Information</h3>

            {/* Education Array */}
            <div className="space-y-4">
              {form.education.map((edu, i) => (
                <div key={i} className="grid grid-cols-1 md:grid-cols-[1.5fr_1.5fr_1fr_1fr_auto] gap-4 items-end">
                  <div>
                    <label className={theme.formLabel}>{i === 0 ? "Educational Degree" : ""}</label>
                    <input value={edu.degree || ""} onChange={(e) => {
                      const updated = [...form.education];
                      updated[i].degree = e.target.value;
                      setForm({ ...form, education: updated });
                    }} className={theme.formInputGray} />
                  </div>
                  <div>
                    <label className={theme.formLabel}>{i === 0 ? "University" : ""}</label>
                    <input value={edu.university || ""} onChange={(e) => {
                      const updated = [...form.education];
                      updated[i].university = e.target.value;
                      setForm({ ...form, education: updated });
                    }} className={theme.formInputGray} />
                  </div>
                  <div>
                    <label className={theme.formLabel}>{i === 0 ? "From" : ""}</label>
                    <input type="date" value={edu.from || ""} onChange={(e) => {
                      const updated = [...form.education];
                      updated[i].from = e.target.value;
                      setForm({ ...form, education: updated });
                    }} className={theme.formInputGray} />
                  </div>
                  <div>
                    <label className={theme.formLabel}>{i === 0 ? "To" : ""}</label>
                    <input type="date" value={edu.to || ""} onChange={(e) => {
                      const updated = [...form.education];
                      updated[i].to = e.target.value;
                      setForm({ ...form, education: updated });
                    }} className={theme.formInputGray} />
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setForm({ ...form, education: [...form.education, { degree: "", university: "", from: "", to: "" }] })} className="bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-600 w-8 h-8 rounded flex items-center justify-center font-bold text-lg">+</button>
                    {form.education.length > 1 && (
                      <button type="button" onClick={() => setForm({ ...form, education: form.education.filter((_, idx) => idx !== i) })} className="bg-red-50 hover:bg-red-100 border border-red-200 text-red-500 w-8 h-8 rounded flex items-center justify-center font-bold text-lg">-</button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <h3 className="font-semibold text-gray-700 mt-8 mb-4">Awards & Recognition</h3>
            <div className="space-y-4">
              {form.awards.map((award, i) => (
                <div key={i} className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_auto] gap-4 items-end">
                  <div>
                    <label className={theme.formLabel}>{i === 0 ? "Name" : ""}</label>
                    <input value={award.name || ""} onChange={(e) => {
                      const updated = [...form.awards];
                      updated[i].name = e.target.value;
                      setForm({ ...form, awards: updated });
                    }} className={theme.formInputGray} />
                  </div>
                  <div>
                    <label className={theme.formLabel}>{i === 0 ? "From" : ""}</label>
                    <input type="date" value={award.from || ""} onChange={(e) => {
                      const updated = [...form.awards];
                      updated[i].from = e.target.value;
                      setForm({ ...form, awards: updated });
                    }} className={theme.formInputGray} />
                  </div>
                  <div>
                    <label className={theme.formLabel}>{i === 0 ? "To" : ""}</label>
                    <input type="date" value={award.to || ""} onChange={(e) => {
                      const updated = [...form.awards];
                      updated[i].to = e.target.value;
                      setForm({ ...form, awards: updated });
                    }} className={theme.formInputGray} />
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setForm({ ...form, awards: [...form.awards, { name: "", from: "", to: "" }] })} className="bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-600 w-8 h-8 rounded flex items-center justify-center font-bold text-lg">+</button>
                    {form.awards.length > 1 && (
                      <button type="button" onClick={() => setForm({ ...form, awards: form.awards.filter((_, idx) => idx !== i) })} className="bg-red-50 hover:bg-red-100 border border-red-200 text-red-500 w-8 h-8 rounded flex items-center justify-center font-bold text-lg">-</button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <h3 className="font-semibold text-gray-700 mt-8 mb-4">Certifications</h3>
            <div className="space-y-4">
              {form.certifications.map((cert, i) => (
                <div key={i} className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_auto] gap-4 items-end">
                  <div>
                    <label className={theme.formLabel}>{i === 0 ? "Name" : ""}</label>
                    <input value={cert.name || ""} onChange={(e) => {
                      const updated = [...form.certifications];
                      updated[i].name = e.target.value;
                      setForm({ ...form, certifications: updated });
                    }} className={theme.formInputGray} />
                  </div>
                  <div>
                    <label className={theme.formLabel}>{i === 0 ? "From" : ""}</label>
                    <input type="date" value={cert.from || ""} onChange={(e) => {
                      const updated = [...form.certifications];
                      updated[i].from = e.target.value;
                      setForm({ ...form, certifications: updated });
                    }} className={theme.formInputGray} />
                  </div>
                  <div>
                    <label className={theme.formLabel}>{i === 0 ? "To" : ""}</label>
                    <input type="date" value={cert.to || ""} onChange={(e) => {
                      const updated = [...form.certifications];
                      updated[i].to = e.target.value;
                      setForm({ ...form, certifications: updated });
                    }} className={theme.formInputGray} />
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setForm({ ...form, certifications: [...form.certifications, { name: "", from: "", to: "" }] })} className="bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-600 w-8 h-8 rounded flex items-center justify-center font-bold text-lg">+</button>
                    {form.certifications.length > 1 && (
                      <button type="button" onClick={() => setForm({ ...form, certifications: form.certifications.filter((_, idx) => idx !== i) })} className="bg-red-50 hover:bg-red-100 border border-red-200 text-red-500 w-8 h-8 rounded flex items-center justify-center font-bold text-lg">-</button>
                    )}
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>

        {/* ========== Actions ========== */}
        <div className="flex justify-end gap-3 mt-6 px-8">
          <Link to="/doctors" className={theme.btnCancel}>
            Cancel
          </Link>
          <button type="submit" disabled={saving} className={theme.btnPrimary}>
            {saving ? (id ? "Updating..." : "Saving...") : (id ? "Update Doctor" : "Save Doctor")}
          </button>
        </div>
      </form>

      {/* ========================= FORM END ========================= */}
      <DoctorDepartmentModal
        open={showDeptModal}
        onClose={() => {
          setShowDeptModal(false);
          loadDepartments();
        }}
      />

    </div>
  );

}

function DoctorDepartmentModal({ open, onClose }) {
  const [deptName, setDeptName] = useState("");
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState([]);
  const [confirmId, setConfirmId] = useState(null);

  const load = async () => {
    try {
      const r = await fetch(`${API}/api/departments`);
      setRows(await r.json());
    } catch {
      setRows([]);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  const handleAdd = async () => {
    if (!deptName.trim()) return;
    setSaving(true);
    await fetch(`${API}/api/departments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: deptName }),
    });
    setDeptName("");
    setSaving(false);
    load();
  };

  const toggleStatus = async (id) => {
    await fetch(`${API}/api/departments/${id}/toggle`, {
      method: "PUT",
    });
    load();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-2xl rounded-lg shadow-lg border border-gray-200 text-xs">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-800">Doctor Department</h2>
          <button onClick={onClose}>
            <FaTimes className="text-gray-600 hover:text-red-500" size={20} />
          </button>
        </div>
        <div className="p-6 space-y-6">
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Enter Department"
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              className={theme.formInputGray}
            />
            <button
              onClick={handleAdd}
              disabled={saving}
              className="bg-[#2e37a4] hover:bg-[#252c80] text-white px-4 rounded-md font-semibold"
            >
              +Department
            </button>
          </div>
          <div className="overflow-x-auto max-h-[250px]">
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={`${theme.th} text-center`}>S.No</th>
                  <th className={theme.th}>Department Name</th>
                  <th className={`${theme.th} text-center`}>Status</th>
                  <th className={`${theme.th} text-center`}>Action</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {rows.map((d, i) => (
                  <tr key={d._id} className={theme.tr}>
                    <td className={`${theme.td} text-center`}>{i + 1}</td>
                    <td className={theme.td}>{d.name}</td>
                    <td className={`${theme.td} text-center`}>
                      <span className={d.status === "Active" ? theme.badgeGreen : theme.badgeRed}>
                        {d.status}
                      </span>
                    </td>
                    <td className={`${theme.td} text-center`}>
                      <button
                        onClick={() => d.status === "Active" && setConfirmId(d._id)}
                        disabled={d.status !== "Active"}
                        className={`p-1.5 rounded-md ${d.status === "Active" ? "hover:bg-gray-100 cursor-pointer" : "opacity-40 cursor-not-allowed"}`}
                      >
                        {d.status === "Active" ? <FaLockOpen className="text-green-600" /> : <FaLock className="text-red-600" />}
                      </button>
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-gray-500">No Departments Added Yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {confirmId && (
            <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-xl p-6 w-[350px] text-center">
                <div className="text-4xl mb-3 text-red-500">🔒</div>
                <h2 className="text-sm font-semibold mb-5">Are you sure you want to LOCK this department?</h2>
                <div className="flex justify-center gap-3">
                  <button className={theme.btnCancel} onClick={() => setConfirmId(null)}>Cancel</button>
                  <button className="px-3 py-1.5 rounded-md bg-red-600 text-white hover:bg-red-700 font-semibold" onClick={async () => { await toggleStatus(confirmId); setConfirmId(null); }}>Yes, LOCK</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DoctorDesignationModal({ open, onClose, onAddSuccess }) {
  const [designationName, setDesignationName] = useState("");
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState([]);
  const [confirmId, setConfirmId] = useState(null);

  const load = async () => {
    try {
      const r = await fetch(`${API}/api/designations`);
      if (!r.ok) throw new Error("Failed to fetch designations");
      const data = await r.json();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Designation load error:", err);
      setRows([]);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  const handleAdd = async () => {
    if (!designationName.trim()) return;
    try {
      setSaving(true);
      const res = await fetch(`${API}/api/designations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: designationName.trim() }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to add designation");
      }
      setDesignationName("");
      await load();
      if (onAddSuccess) onAddSuccess(designationName.trim());
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (id) => {
    await fetch(`${API}/api/designations/${id}/toggle`, {
      method: "PUT",
    });
    load();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-2xl rounded-lg shadow-lg border border-gray-200 text-xs">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-800">Doctor Designation</h2>
          <button onClick={onClose}>
            <FaTimes className="text-gray-600 hover:text-red-500" size={20} />
          </button>
        </div>
        <div className="p-6 space-y-6">
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Enter Designation"
              value={designationName}
              onChange={(e) => setDesignationName(e.target.value)}
              className={theme.formInputGray}
            />
            <button
              onClick={handleAdd}
              disabled={saving}
              className="bg-[#2e37a4] hover:bg-[#252c80] text-white px-4 rounded-md font-semibold"
            >
              {saving ? "Saving..." : "+ Designation"}
            </button>
          </div>
          <div className="overflow-x-auto max-h-[250px]">
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={`${theme.th} text-center`}>S.No</th>
                  <th className={theme.th}>Designation Name</th>
                  <th className={`${theme.th} text-center`}>Status</th>
                  <th className={`${theme.th} text-center`}>Action</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {rows.map((d, i) => (
                  <tr key={d._id} className={theme.tr}>
                    <td className={`${theme.td} text-center`}>{i + 1}</td>
                    <td className={`${theme.td} font-medium`}>{d.name}</td>
                    <td className={`${theme.td} text-center`}>
                      <span className={d.status === "Active" ? theme.badgeGreen : theme.badgeRed}>
                        {d.status}
                      </span>
                    </td>
                    <td className={`${theme.td} text-center`}>
                      <button
                        onClick={() => d.status === "Active" && setConfirmId(d._id)}
                        disabled={d.status !== "Active"}
                        className={`p-1.5 rounded-md transition-colors ${d.status === "Active" ? "hover:bg-gray-100 cursor-pointer" : "opacity-40 cursor-not-allowed"}`}
                      >
                        {d.status === "Active" ? <FaLockOpen className="text-green-600" /> : <FaLock className="text-red-600" />}
                      </button>
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-gray-500 italic">No designations found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {confirmId && (
            <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-xl p-6 w-[350px] text-center">
                <div className="text-4xl mb-3 text-red-500">🔒</div>
                <h2 className="text-sm font-semibold mb-5">Are you sure you want to LOCK this designation?</h2>
                <div className="flex justify-center gap-3">
                  <button className={theme.btnCancel} onClick={() => setConfirmId(null)}>Cancel</button>
                  <button className="px-3 py-1.5 rounded-md bg-red-600 text-white hover:bg-red-700 font-semibold" onClick={async () => { await toggleStatus(confirmId); setConfirmId(null); }}>Yes, LOCK</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
















