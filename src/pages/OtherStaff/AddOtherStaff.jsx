import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FiSave, FiX } from "react-icons/fi";
import { theme } from "../../styles/theme";
import BackLink from "../../components/BackLink";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

export default function AddOtherStaff() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const [formData, setFormData] = useState({
    name: "",
    designation: "",
    phone: "",
    email: "",
    address: "",
    dob: "",
    gender: "Male",
    joiningDate: "",
    status: "Active",
  });

  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");
  const [emailError, setEmailError] = useState("");

  const [departmentsList, setDepartmentsList] = useState([]);
  const [designationsList, setDesignationsList] = useState([]);

  const loadDepartments = () => {
    fetch(`${API}/api/departments`)
      .then(res => res.json())
      .then(data => {
        const active = data.filter(d => d.status === "Active");
        setDepartmentsList(active);
        if (!formData.department && !isEdit && active.length > 0) {
          setFormData(prev => ({ ...prev, department: active[0].name }));
        }
      })
      .catch(console.error);
  };

  useEffect(() => {
    loadDepartments();
    loadDesignations();
  }, [isEdit]);

  const loadDesignations = () => {
    fetch(`${API}/api/designations`)
      .then(res => res.json())
      .then(data => {
        const active = data.filter(d => d.status === "Active");
        setDesignationsList(active);
      })
      .catch(console.error);
  };

  useEffect(() => {
    if (isEdit) {
      loadStaff();
    }
  }, [id]);

  const loadStaff = async () => {
    try {
      const res = await fetch(`${API}/api/other-staff/${id}`);
      if (!res.ok) throw new Error("Failed to load staff");
      const data = await res.json();
      setFormData({
        name: data.name || "",
        designation: data.designation || "",
        phone: data.phone || "",
        email: data.email || "",
        address: data.address || "",
        dob: data.dob ? data.dob.split("T")[0] : "",
        gender: data.gender || "Male",
        joiningDate: data.joiningDate ? data.joiningDate.split("T")[0] : "",
        status: data.status || "Active",
      });
    } catch (err) {
      setToastType("error");
      setToastMsg(err.message);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === "email") setEmailError("");
  };

  const handleEmailBlur = async () => {
    if (!formData.email.trim()) {
      setEmailError("Email is required");
      return;
    }
    // Simple regex check before hitting API
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setEmailError("Enter a valid email");
      return;
    }
    
    try {
      const url = `${API}/api/auth/check-email?email=${encodeURIComponent(formData.email.trim())}${isEdit ? `&excludeId=${id}` : ""}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (!data.unique) setEmailError("This email address is already registered.");
        else setEmailError("");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (emailError) {
      setToastType("error");
      setToastMsg("Please fix the validation errors before submitting.");
      return;
    }
    
    setLoading(true);
    setToastMsg(null);

    try {
      const url = isEdit ? `${API}/api/other-staff/${id}` : `${API}/api/other-staff`;
      const method = isEdit ? "PUT" : "POST";

      const payload = {
        ...formData,
        username: formData.email,
        password: "TempPass123!"
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to save staff");

      setToastType("success");
      setToastMsg(isEdit ? "Staff updated successfully!" : "Staff saved successfully!");
      setTimeout(() => {
        navigate("/other-staff");
      }, 1500);
    } catch (err) {
      setToastType("error");
      setToastMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={theme.pageContainer}>
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      <div className="flex items-center justify-between mb-6">
        <h1 className={theme.pageTitle}>{isEdit ? "Edit Other Staff" : "Add New Other Staff"}</h1>
        <BackLink to="/other-staff">Back to Staff List</BackLink>
      </div>

      <div className={theme.formCard}>
        <div className={theme.formCardHeader}>
          <h2 className={theme.formCardTitle}>Staff Information</h2>
        </div>
        <form onSubmit={handleSubmit} className={theme.formCardBody}>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className={theme.formLabel}>Full Name <span className="text-red-500">*</span></label>
              <input
                type="text"
                name="name"
                required
                className={theme.formInputGray}
                value={formData.name}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className={theme.formLabel}>Department <span className="text-red-500">*</span></label>
              <select name="department" value={formData.department} onChange={handleChange} className={theme.formInputGray} required>
                <option value="">-- Select Department --</option>
                {departmentsList.map((d) => (
                  <option key={d._id} value={d.name}>{d.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={theme.formLabel}>Designation <span className="text-red-500">*</span></label>
              <select name="designation" value={formData.designation} onChange={handleChange} className={theme.formInputGray} required>
                <option value="">-- Select Designation --</option>
                {designationsList.map((d) => (
                  <option key={d._id} value={d.name}>{d.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={theme.formLabel}>Phone <span className="text-red-500">*</span></label>
              <input
                type="text"
                name="phone"
                required
                className={theme.formInputGray}
                value={formData.phone}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className={theme.formLabel}>Email <span className="text-red-500">*</span></label>
              <input
                type="email"
                name="email"
                required
                className={theme.formInputGray}
                value={formData.email}
                onChange={handleChange}
                onBlur={handleEmailBlur}
              />
              {emailError && <p className="text-xs text-red-500 mt-1">{emailError}</p>}
            </div>

            <div>
              <label className={theme.formLabel}>Date of Birth</label>
              <input
                type="date"
                name="dob"
                className={theme.formInputGray}
                value={formData.dob}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className={theme.formLabel}>Gender</label>
              <select
                name="gender"
                className={theme.formInputGray}
                value={formData.gender}
                onChange={handleChange}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className={theme.formLabel}>Joining Date</label>
              <input
                type="date"
                name="joiningDate"
                className={theme.formInputGray}
                value={formData.joiningDate}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className={theme.formLabel}>Status</label>
              <select
                name="status"
                className={theme.formInputGray}
                value={formData.status}
                onChange={handleChange}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className={theme.formLabel}>Address</label>
              <textarea
                name="address"
                className={theme.formTextarea}
                rows="2"
                value={formData.address}
                onChange={handleChange}
              ></textarea>
            </div>
          </div>
          <div className="pt-6 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className={theme.btnPrimary}
            >
              <FiSave /> {loading ? "Saving..." : isEdit ? "Update Staff" : "Save Staff"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
