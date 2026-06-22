import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { theme } from "../../styles/theme";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

function FormField({ label, required, children }) {
  return (
    <div className={theme.formField}>
      <div className={theme.formFieldHead}>
        <label className={theme.formLabelRow}>
          {label}
          {required ? <span className="text-red-500"> *</span> : null}
        </label>
      </div>
      {children}
    </div>
  );
}

export default function AddSupplier() {
  const { id } = useParams();
  const nav = useNavigate();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!!id);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");

  const [supplierId, setSupplierId] = useState("");

  const [form, setForm] = useState({
    supplierName: "",
    phone: "",
    adhaarNumber: "",
    email: "",
    address: "",

    companyName: "",
    companyNumber: "",
    companyAddress: "",
    ledgerName: "",
  });

  const [ledgers, setLedgers] = useState([]);
  useEffect(() => {
    fetch(`${API}/api/ledger/masters`)
      .then(res => res.json())
      .then(data => setLedgers(data))
      .catch(console.error);
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const setNumber = (key) => (e) => {
    let val = e.target.value.replace(/\D/g, "");
    if (val.length > 10) val = val.slice(0, 10);
    setForm({ ...form, [key]: val });
  };

  const handleAdhaarChange = (e) => {
    let val = e.target.value.replace(/\D/g, ""); // Remove all non-digits
    if (val.length > 12) val = val.slice(0, 12); // Limit to 12 digits

    // Format with spaces: XXXX XXXX XXXX
    const formatted = val.match(/.{1,4}/g)?.join(" ") || val;

    setForm({ ...form, adhaarNumber: formatted });
  };

  /* 🔹 AUTO SUPPLIER CODE or FETCH EXISTING */
  useEffect(() => {
    if (id) {
      fetch(`${API}/api/suppliers/${id}`)
        .then((res) => res.json())
        .then((data) => {
          setSupplierId(data.supplierCode || "");
          setForm(data);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else {
      fetch(`${API}/api/suppliers/next-code`)
        .then((r) => r.json())
        .then((d) => setSupplierId(d.nextCode || "SUP-0001"))
        .catch(() => setSupplierId("SUP-0001"));
    }
  }, [id]);

  /* 🔹 SUBMIT */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    if (!form.supplierName || !form.phone) {
      setToastType("error");
      setToastMsg("Supplier Name & Phone Number are required");
      setSaving(false);
      return;
    }

    try {
      const payload = {
        supplierCode: supplierId,
        ...form,
      };

      const url = id ? `${API}/api/suppliers/${id}` : `${API}/api/suppliers`;
      const method = id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || `Failed to ${id ? "update" : "save"} supplier`);
      }

      setToastType("success");
      setToastMsg(`Supplier ${id ? "updated" : "saved"} successfully!`);
      setTimeout(() => {
        nav("/pharmacy/suppliers");
      }, 1500);
    } catch (err) {
      setToastType("error");
      setToastMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;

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
        <h1 className={theme.pageTitle}>{id ? "Edit Supplier" : "Add Supplier"}</h1>
        <BackLink to="/pharmacy/suppliers">Back to Suppliers</BackLink>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="border border-[#e2e8f0] bg-white rounded-sm">
          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-x-5 gap-y-5 items-start">
            <FormField label="Supplier ID">
              <input
                value={supplierId}
                readOnly
                className={`${theme.formInputGray} bg-gray-100`}
              />
            </FormField>

            <FormField label="Supplier Name" required>
              <input
                value={form.supplierName}
                onChange={set("supplierName")}
                className={theme.formInputGray}
                placeholder="Enter full name"
              />
            </FormField>

            <FormField label="Mobile Number" required>
              <input
                value={form.phone}
                onChange={setNumber("phone")}
                className={theme.formInputGray}
                placeholder="+91"
              />
            </FormField>

            <FormField label="Adhaar Number">
              <input
                value={form.adhaarNumber}
                onChange={handleAdhaarChange}
                className={theme.formInputGray}
                placeholder="0000 0000 0000"
              />
            </FormField>

            <FormField label="Email">
              <input
                value={form.email}
                onChange={set("email")}
                className={theme.formInputGray}
                placeholder="example@mail.com"
              />
            </FormField>

            <FormField label="Company Name">
              <input
                value={form.companyName}
                onChange={set("companyName")}
                className={theme.formInputGray}
                placeholder="Enter company name"
              />
            </FormField>

            <FormField label="Company Number">
              <input
                value={form.companyNumber}
                onChange={setNumber("companyNumber")}
                className={theme.formInputGray}
                placeholder="Contact number"
              />
            </FormField>

            <FormField label="Linked Ledger">
              <select
                value={form.ledgerName || ""}
                onChange={set("ledgerName")}
                className={theme.formInputGray}
              >
                <option value="">-- No Ledger Linked --</option>
                {ledgers.map((l, i) => (
                  <option key={i} value={l.ledgerName || l.subcategory || l.category}>
                    {l.ledgerName || l.subcategory || l.category}
                  </option>
                ))}
              </select>
            </FormField>

            <div className="md:col-span-3">
              <FormField label="Residential Address">
                <textarea
                  value={form.address}
                  onChange={set("address")}
                  rows={2}
                  className={theme.formTextarea}
                  placeholder="Enter full address..."
                />
              </FormField>
            </div>

            <div className="md:col-span-3">
              <FormField label="Company Address">
                <textarea
                  value={form.companyAddress}
                  onChange={set("companyAddress")}
                  rows={2}
                  className={theme.formTextarea}
                  placeholder="Enter company address..."
                />
              </FormField>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link to="/pharmacy/suppliers" className={theme.btnCancel}>
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className={`${theme.btnPrimary} disabled:opacity-50`}
          >
            {saving ? "Saving..." : (id ? "Update Supplier" : "Save Supplier")}
          </button>
        </div>
      </form>
    </div>
  );
}
