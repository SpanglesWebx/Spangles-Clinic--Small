import React, { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { theme } from "../../styles/theme";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

function FormField({ label, required, action, children }) {
  return (
    <div className={theme.formField}>
      <div className={theme.formFieldHead}>
        <label className={theme.formLabelRow}>
          {label}
          {required ? <span className="text-red-500"> *</span> : null}
        </label>
        {action ?? <span className="shrink-0" aria-hidden="true" />}
      </div>
      {children}
    </div>
  );
}

export default function AddStock() {
  const { id } = useParams();
  const nav = useNavigate();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!!id);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");

  const [nextProductCode, setNextProductCode] = useState("");

  // CATEGORY STATES
  const [categories, setCategories] = useState([]);
  const [categoryModal, setCategoryModal] = useState(false);
  const [newCategory, setNewCategory] = useState("");

  const [units, setUnits] = useState([]);
  const [unitModal, setUnitModal] = useState(false);
  const [newUnit, setNewUnit] = useState("");

  const [gstList, setGstList] = useState([]);
  const [gstModal, setGstModal] = useState(false);
  const [newGst, setNewGst] = useState("");

  const [genericNames, setGenericNames] = useState([]);
  const [genericModal, setGenericModal] = useState(false);
  const [newGeneric, setNewGeneric] = useState("");

  const [hsnCodes, setHsnCodes] = useState([]);
  const [hsnModal, setHsnModal] = useState(false);
  const [newHsn, setNewHsn] = useState("");

  const [form, setForm] = useState({
    productCode: "",
    productName: "",
    genericName: "",
    hsnCode: "",
    category: "",
    unit: "",
    lowStock: "",
    batchNumber: "",
    expiryDate: "",
    stockedDate: "",
    purchasePrice: "",
    salesPrice: "",
    mrp: "",
    quantity: "",
    gstPercent: "",
    expiryAlertValue: "",
    expiryAlertUnit: "months",
  });

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    if (!form.productName) {
      alert("Product Code and Product Name are required");
      setSaving(false);
      return;
    }

    try {
      const payload = {
        ...form,

        // ✅ keep productName as entered

        lowStock: Number(form.lowStock || 0),
        purchasePrice: Number(form.purchasePrice || 0),
        salesPrice: Number(form.salesPrice || 0),
        mrp: Number(form.mrp || 0),
        quantity: Number(form.quantity || 0),
        expiryDate: form.expiryDate ? new Date(form.expiryDate) : null,
        stockedDate: form.stockedDate ? new Date(form.stockedDate) : null,
      };

      const url = id ? `${API}/api/stocks/${id}` : `${API}/api/stocks`;
      const method = id ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to save stock");
      }

      setToastType("success");
      setToastMsg(id ? "Stock updated successfully!" : "Stock added successfully!");
      setTimeout(() => {
        nav("/pharmacy/stocks");
      }, 1500);
      return; 
    } catch (err) {
      console.error("Add Stock Error:", err);
      setToastType("error");
      setToastMsg(err.message || "Failed to save stock");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    fetch(`${API}/api/stock-master/categories`)
      .then((res) => res.json())
      .then((data) => setCategories(data));

    fetch(`${API}/api/stock-master/units`)
      .then((res) => res.json())
      .then((data) => setUnits(data));

    fetch(`${API}/api/stock-master/generic-names`)
      .then((res) => res.json())
      .then((data) => setGenericNames(data));

    fetch(`${API}/api/stock-master/hsn-codes`)
      .then((res) => res.json())
      .then((data) => setHsnCodes(data));
  }, []);

  useEffect(() => {
    if (id) {
      fetch(`${API}/api/stocks/${id}`)
        .then((r) => r.json())
        .then((d) => {
          setForm({
            ...d,
            expiryDate: d.expiryDate?.split("T")[0] || "",
            stockedDate: d.stockedDate?.split("T")[0] || "",
          });
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else {
      fetch(`${API}/api/stocks/next-code`)
        .then((r) => r.json())
        .then((d) => {
          setNextProductCode(d.nextCode || "PRD0000");
          setForm((f) => ({ ...f, productCode: d.nextCode }));
        })
        .catch(() => {});
    }
  }, [id]);

  const saveCategory = async () => {
    if (!newCategory.trim()) return;

    await fetch(`${API}/api/stock-master/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCategory }),
    });

    setNewCategory("");
    setCategoryModal(false);

    const res = await fetch(`${API}/api/stock-master/categories`);
    setCategories(await res.json());
  };

  const deleteCategory = async (id) => {
    if (!confirm("Delete category?")) return;

    await fetch(`${API}/api/stock-master/categories/${id}`, {
      method: "DELETE",
    });

    const res = await fetch(`${API}/api/stock-master/categories`);
    setCategories(await res.json());
  };

  if (loading) return <div className="p-8 text-gray-500">Loading...</div>;

  return (
    <div className={theme.pageContainerScroll}>
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <h1 className={theme.pageTitle}>{id ? "Edit Stock" : "Add Stock"}</h1>
        <BackLink to="/pharmacy/stocks">Back to Stocks</BackLink>
      </div>


      <form onSubmit={handleSubmit} className="space-y-8">
        {/* PRODUCT INFO */}
        <div className="border border-[#e2e8f0] bg-white rounded-sm">
          <div className="bg-white border-b border-gray-200 px-6 py-3">
            <h2 className="text-sm font-semibold text-gray-800">
              Product Information
            </h2>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-x-5 gap-y-5 items-start">
            <FormField label="Product Code" required>
              <input
                type="text"
                value={form.productCode}
                readOnly
                className={`${theme.formInputGray} bg-gray-100`}
              />
            </FormField>

            <FormField label="Product Name" required>
              <input
                value={form.productName}
                onChange={set("productName")}
                className={theme.formInputGray}
              />
            </FormField>

             <FormField
               label="Generic Name"
               action={
                 <button
                   type="button"
                   onClick={() => setGenericModal(true)}
                   className={theme.formFieldAction}
                 >
                   + Generic Name
                 </button>
               }
             >
               <select
                 value={form.genericName}
                 onChange={set("genericName")}
                 className={theme.formInputGray}
               >
                 <option value="">Select</option>
                 {genericNames.map((g) => (
                   <option key={g._id} value={g.name}>
                     {g.name}
                   </option>
                 ))}
               </select>
             </FormField>

            <FormField
              label="HSN Code"
              action={
                <button
                  type="button"
                  onClick={() => setHsnModal(true)}
                  className={theme.formFieldAction}
                >
                  + HSN Code
                </button>
              }
            >
              <select
                value={form.hsnCode}
                onChange={set("hsnCode")}
                className={theme.formInputGray}
              >
                <option value="">Select</option>
                {hsnCodes.map((h) => (
                  <option key={h._id} value={h.code}>
                    {h.code}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label="Category"
              action={
                <button
                  type="button"
                  onClick={() => setCategoryModal(true)}
                  className={theme.formFieldAction}
                >
                  + Category
                </button>
              }
            >
              <select
                value={form.category}
                onChange={set("category")}
                className={theme.formInputGray}
              >
                <option value="">Select</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label="Unit"
              action={
                <button
                  type="button"
                  onClick={() => setUnitModal(true)}
                  className={theme.formFieldAction}
                >
                  + Unit
                </button>
              }
            >
              <select
                value={form.unit}
                onChange={set("unit")}
                className={theme.formInputGray}
              >
                <option value="">Select</option>
                {units.map((u) => (
                  <option key={u._id} value={u.name}>
                    {u.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Low Stock Alert">
              <input
                value={form.lowStock}
                onChange={set("lowStock")}
                className={theme.formInputGray}
              />
            </FormField>

            <FormField label="Expiry Alert">
              <div className="flex items-stretch w-full">
                <input
                  value={form.expiryAlertValue}
                  onChange={set("expiryAlertValue")}
                  className={`${theme.formInputGray} w-1/2 min-w-0 rounded-r-none`}
                />
                <select
                  value={form.expiryAlertUnit}
                  onChange={set("expiryAlertUnit")}
                  className={`${theme.formInputGray} w-1/2 min-w-0 rounded-l-none border-l-0`}
                >
                  <option value="months">Months</option>
                  <option value="weeks">Weeks</option>
                  <option value="days">Days</option>
                </select>
              </div>
            </FormField>
          </div>
        </div>
        {categoryModal && (
          <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50">
            <div className="bg-white w-[420px] rounded-sm border border-gray-200 p-4 shadow-xl">
              {/* Header */}
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-semibold text-gray-800">
                  Add Category
                </h3>
                <button onClick={() => setCategoryModal(false)}>❌</button>
              </div>

              {/* Existing categories */}
              <div className="flex flex-wrap gap-2 mb-4">
                {categories.map((c) => (
                  <span
                    key={c._id}
                    className="flex items-center gap-2 bg-gray-100 px-3 py-1 rounded-full text-sm"
                  >
                    {c.name}
                    <button
                      onClick={() => deleteCategory(c._id)}
                      className="text-red-500"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>

              {/* Add new */}
              <input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Enter new category"
                className={`${theme.formInputGray} mb-4`}
              />

              {/* Footer */}
              <div className="flex justify-between">
                <button type="button" onClick={() => setCategoryModal(false)}>
                  Discard
                </button>

                <button
                  type="button"
                  onClick={saveCategory}
                  className={theme.btnPrimary}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}

        {gstModal && (
          <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50">
            <div className="bg-white w-[420px] rounded-sm border border-gray-200 p-4 shadow-xl">
              {/* Header */}
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-semibold text-gray-800">Add GST</h3>
                <button onClick={() => setGstModal(false)}>❌</button>
              </div>

              {/* Existing GST */}
              <div className="flex flex-wrap gap-2 mb-4">
                {gstList.map((g) => (
                  <span
                    key={g._id}
                    className="flex items-center gap-2 bg-gray-100 px-3 py-1 rounded-full text-sm"
                  >
                    {g.percent}%
                    <button
                      onClick={() => deleteGst(g._id)}
                      className="text-red-500"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>

              {/* Add new GST */}
              <input
                value={newGst}
                onChange={(e) => setNewGst(e.target.value)}
                placeholder="Enter GST % (e.g. 5)"
                className={`${theme.formInputGray} mb-4`}
              />

              {/* Footer */}
              <div className="flex justify-between">
                <button
                  onClick={() => setGstModal(false)}
                  className={theme.btnOutline}
                >
                  Discard
                </button>

                <button
                  type="button"
                  onClick={addGst}
                  className={theme.btnPrimary}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}

        {/* BUTTONS */}
        <div className="flex justify-end gap-3">
          <Link to="/pharmacy/stocks" className={theme.btnCancel}>
            Cancel
          </Link>
          <button type="submit" className={theme.btnPrimary}>
            {saving ? "Saving..." : (id ? "Update Stock" : "Add Stock")}
          </button>
        </div>
      </form>

      {/* Generic Name Modal */}
      {genericModal && (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50">
          <div className="bg-white w-[420px] rounded-sm border border-gray-200 p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-semibold text-gray-800">
                Add Generic Name
              </h3>
              <button
                onClick={() => setGenericModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className={theme.formLabel}>Generic Name</label>
                <input
                  value={newGeneric}
                  onChange={(e) => setNewGeneric(e.target.value)}
                  placeholder="e.g. Paracetamol"
                  className={theme.formInputGray}
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setGenericModal(false)}
                  className={theme.btnCancel}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (newGeneric.trim()) {
                      try {
                        const res = await fetch(
                          `${API}/api/stock-master/generic-names`,
                          {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ name: newGeneric.trim() }),
                          },
                        );
                        if (res.ok) {
                          const saved = await res.json();
                          setGenericNames((prev) => [...prev, saved]);
                          setForm((f) => ({ ...f, genericName: saved.name }));
                          setNewGeneric("");
                          setGenericModal(false);
                        }
                      } catch (err) {
                        console.error(err);
                      }
                    }
                  }}
                  className={theme.btnPrimary}
                >
                  Save & Select
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HSN Code Modal */}
      {hsnModal && (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50">
          <div className="bg-white w-[420px] rounded-sm border border-gray-200 p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-semibold text-gray-800">
                Add HSN Code
              </h3>
              <button
                onClick={() => setHsnModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className={theme.formLabel}>HSN Code</label>
                <input
                  value={newHsn}
                  onChange={(e) => setNewHsn(e.target.value)}
                  placeholder="e.g. 3004"
                  className={theme.formInputGray}
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setHsnModal(false)}
                  className={theme.btnCancel}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (newHsn.trim()) {
                      try {
                        const res = await fetch(
                          `${API}/api/stock-master/hsn-codes`,
                          {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ code: newHsn.trim() }),
                          },
                        );
                        if (res.ok) {
                          const saved = await res.json();
                          setHsnCodes((prev) => [...prev, saved]);
                          setForm((f) => ({ ...f, hsnCode: saved.code }));
                          setNewHsn("");
                          setHsnModal(false);
                        }
                      } catch (err) {
                        console.error(err);
                      }
                    }
                  }}
                  className={theme.btnPrimary}
                >
                  Save & Select
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Unit Modal */}
      {unitModal && (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50">
          <div className="bg-white w-[420px] rounded-sm border border-gray-200 p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-semibold text-gray-800">
                Add Unit
              </h3>
              <button
                onClick={() => setUnitModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className={theme.formLabel}>Unit Name</label>
                <input
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  placeholder="e.g. Box, Strip, Tablet"
                  className={theme.formInputGray}
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setUnitModal(false)}
                  className={theme.btnCancel}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (newUnit.trim()) {
                      try {
                        const res = await fetch(
                          `${API}/api/stock-master/units`,
                          {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ name: newUnit.trim() }),
                          },
                        );
                        if (res.ok) {
                          const saved = await res.json();
                          setUnits((prev) => [...prev, saved]);
                          setForm((f) => ({ ...f, unit: saved.name }));
                          setNewUnit("");
                          setUnitModal(false);
                        }
                      } catch (err) {
                        console.error(err);
                      }
                    }
                  }}
                  className={theme.btnPrimary}
                >
                  Save & Select
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
