import React, { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { theme } from "../../styles/theme";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

export default function AddNonBillStock() {
  const nav = useNavigate();
  const { id } = useParams();
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");

  // MASTER STATES (REQUIRED)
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

  const [allProducts, setAllProducts] = useState([]);
  const [allBatches, setAllBatches] = useState([]); // Flat list of batches
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showCodeSuggestions, setShowCodeSuggestions] = useState(false);
  const [showBatchSuggestions, setShowBatchSuggestions] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const [filteredCodeSuggestions, setFilteredCodeSuggestions] = useState([]);
  const [filteredBatchSuggestions, setFilteredBatchSuggestions] = useState([]);
  const [isExistingBatch, setIsExistingBatch] = useState(false);
  const [deleteUnitId, setDeleteUnitId] = useState(null); // ID of unit to delete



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
    quantity: "",
    gstPercent: "",
    purchasePrice: "",
    salesPrice: "",
    mrp: "",
    expiryAlertValue: "",
    expiryAlertUnit: "months",
    unitsPerStrip: "",
    stripCount: "",
  });

  const set = (key) => (e) =>
    setForm({ ...form, [key]: e.target.value });

  const setNum = (key) => (e) => {
    const val = e.target.value;
    if (val === "" || /^\d*\.?\d*$/.test(val)) {
      setForm({ ...form, [key]: val });
    }
  };

  const blockInvalidChar = (e) => {
    if (!/[0-9.]/.test(e.key)) {
      e.preventDefault();
    }
    // Prevent multiple decimals
    if (e.key === "." && e.target.value.includes(".")) {
      e.preventDefault();
    }
  };

  const blockInvalidInt = (e) => {
    if (!/[0-9]/.test(e.key)) {
      e.preventDefault();
    }
  };

  const [nextCode, setNextCode] = useState("");

  // Removed auto-generation logic for productCode

  // 🔹 Auto-calculate Total Quantity
  useEffect(() => {
    const ups = Number(form.unitsPerStrip || 0);
    const sc = Number(form.stripCount || 0);
    if (ups > 0 && sc > 0) {
      setForm(prev => ({ ...prev, quantity: String(ups * sc) }));
    } else {
      setForm(prev => ({ ...prev, quantity: "" }));
    }
  }, [form.unitsPerStrip, form.stripCount]);

  const formattedProductName = form.productName.trim();

  // 🔹 SUBMIT (DIFFERENT API)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    if (!form.productName) {
      setToastType("error");
      setToastMsg("Product Name is required");
      setSaving(false);
      return;
    }

    try {
      const payload = {
        ...form,
        productName: formattedProductName,
        lowStock: Number(form.lowStock || 0),
        quantity: Number(form.quantity || 0),          // Total Quantity
        purchasePrice: Number(form.purchasePrice || 0),
        salesPrice: Number(form.salesPrice || 0),
        mrp: Number(form.mrp || 0),
        gstPercent: Number(form.gstPercent || 0),
        expiryAlertValue: Number(form.expiryAlertValue || 0),
        expiryDate: form.expiryDate ? new Date(form.expiryDate) : null,
        stockedDate: form.stockedDate ? new Date(form.stockedDate) : null,
        unitsPerStrip: Number(form.unitsPerStrip || 0),
        stripCount: Number(form.stripCount || 0),
      };


      const url = id ? `${API}/api/non-bill-stocks/${id}` : `${API}/api/non-bill-stocks`;
      const method = id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to save");
      }

      setToastType("success");
      setToastMsg(id ? "Non-Bill Stock updated successfully!" : "Non-Bill Stock added successfully!");
      setTimeout(() => {
        nav("/pharmacy/non-bill-stocks");
      }, 1500);
    } catch (err) {
      setToastType("error");
      setToastMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    fetch(`${API}/api/stock-master/categories`)
      .then(res => res.json())
      .then(setCategories);

    if (id) {
      fetch(`${API}/api/non-bill-stocks/${id}`)
        .then((res) => res.json())
        .then((data) => {
          setForm({
            productCode: data.productCode || "",
            productName: data.productName || "",
            genericName: data.genericName || "",
            hsnCode: data.hsnCode || "",
            category: data.category || "",
            unit: data.unit || "",
            lowStock: data.lowStock || "",
            batchNumber: data.batchNumber || "",
            expiryDate: data.expiryDate ? new Date(data.expiryDate).toISOString().split("T")[0] : "",
            stockedDate: data.stockedDate ? new Date(data.stockedDate).toISOString().split("T")[0] : "",
            quantity: data.quantity || "",
            gstPercent: data.gstPercent || "",
            purchasePrice: data.purchasePrice || "",
            salesPrice: data.salesPrice || "",
            mrp: data.mrp || "",
            expiryAlertValue: data.expiryAlertValue || "",
            expiryAlertUnit: data.expiryAlertUnit || "months",
            unitsPerStrip: data.unitsPerStrip || "",
            stripCount: data.stripCount || "",
          });
        })
        .catch((err) => console.error("Error fetching non-bill stock:", err));
    }

    fetch(`${API}/api/stock-master/units`)
      .then(res => res.json())
      .then(setUnits);

    fetch(`${API}/api/stock-master/gst`)
      .then(res => res.json())
      .then(setGstList);

    fetch(`${API}/api/stock-master/generic-names`)
      .then(res => res.json())
      .then(setGenericNames);

    fetch(`${API}/api/stock-master/hsn-codes`)
      .then(res => res.json())
      .then(setHsnCodes);

    // Fetch all existing stocks for autocomplete
    fetch(`${API}/api/non-bill-stocks`).then(res => res.json()).then(data => {
      setAllProducts(data);
      const batchList = [];
      data.forEach(p => {
        if (p.batches) {
          p.batches.forEach(b => {
            batchList.push({ ...b, productName: p.productName, productCode: p.productCode, unitsPerStrip: p.unitsPerStrip });
          });
        }
      });
      setAllBatches(batchList);

      // 2. Generate Next Product Code
      const nbCodes = data
        .map(p => p.productCode)
        .filter(c => c && c.startsWith("N-PRD"));

      let maxNum = 0;
      nbCodes.forEach(c => {
        const num = parseInt(c.replace("N-PRD", ""));
        if (!isNaN(num) && num > maxNum) maxNum = num;
      });

      const nextGeneratedCode = `N-PRD${String(maxNum + 1).padStart(4, "0")}`;
      setForm(prev => ({ ...prev, productCode: nextGeneratedCode }));
    }).catch(err => console.error("Autocomplete fetch error:", err));
  }, []);



  const saveCategory = async () => {
    if (!newCategory.trim()) return;

    try {
      const res = await fetch(`${API}/api/stock-master/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCategory.trim() }),
      });

      if (!res.ok) {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          throw new Error(data.message || "Failed to save category");
        } else {
          throw new Error(`Server Error: ${res.status}`);
        }
      }

      setNewCategory("");
      setCategoryModal(false);

      const listRes = await fetch(`${API}/api/stock-master/categories`);
      setCategories(await listRes.json());
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteCategory = async (id) => {
    if (!confirm("Delete category?")) return;

    await fetch(`${API}/api/stock-master/categories/${id}`, {
      method: "DELETE",
    });

    const res = await fetch(`${API}/api/stock-master/categories`);
    setCategories(await res.json());
  };

  const addUnit = async () => {
    if (!newUnit.trim()) return;

    try {
      const res = await fetch(`${API}/api/stock-master/units`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newUnit.trim() }),
      });

      if (!res.ok) {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          throw new Error(data.message || "Failed to save unit");
        } else {
          throw new Error(`Server Error: ${res.status}`);
        }
      }

      setNewUnit("");
      setUnitModal(false);

      const listRes = await fetch(`${API}/api/stock-master/units`);
      setUnits(await listRes.json());
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteUnit = async (id) => {
    await fetch(`${API}/api/stock-master/units/${id}`, {
      method: "DELETE",
    });


    const res = await fetch(`${API}/api/stock-master/units`);
    setUnits(await res.json());
  };


  const addGst = async () => {
    if (!newGst.trim()) return;

    try {
      const res = await fetch(`${API}/api/stock-master/gst`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ percent: Number(newGst) }),
      });

      if (!res.ok) {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          throw new Error(data.message || "Failed to save GST");
        } else {
          throw new Error(`Server Error: ${res.status}`);
        }
      }

      setNewGst("");
      setGstModal(false);

      const listRes = await fetch(`${API}/api/stock-master/gst`);
      setGstList(await listRes.json());
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteGst = async (id) => {
    if (!confirm("Delete GST?")) return;

    await fetch(`${API}/api/stock-master/gst/${id}`, {
      method: "DELETE",
    });

    const res = await fetch(`${API}/api/stock-master/gst`);
    setGstList(await res.json());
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
      {/* HEADER */}
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-semibold text-gray-800">
          {id ? "Edit Non-Bill Stock" : "Add Non-Bill Stock"}
        </h1>

        <BackLink to="/pharmacy/non-bill-stocks">Back to Non-Bill Stocks</BackLink>
      </div>


      <form onSubmit={handleSubmit} className="space-y-8">
        {/* PRODUCT INFO */}
        <div className={theme.formCard}>
          <div className={theme.formCardHeader}>
            <h2 className={theme.formCardTitle}>Product Information</h2>
          </div>

          <div className={`${theme.formCardBody} grid grid-cols-1 md:grid-cols-3 gap-5`}>

            <div className="relative">
              <label className={theme.formLabel}>
                Product Code <span className="text-red-500">*</span>
              </label>
              <input
                value={form.productCode}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm({ ...form, productCode: val });
                  if (val.trim().length > 1) {
                    const filtered = allProducts.filter(p =>
                      p.productCode && p.productCode.toLowerCase().includes(val.toLowerCase())
                    );
                    setFilteredCodeSuggestions(filtered);
                    setShowCodeSuggestions(true);
                  } else {
                    setShowCodeSuggestions(false);
                  }
                }}
                onBlur={() => setTimeout(() => setShowCodeSuggestions(false), 200)}
                placeholder="Auto-generated Code"
                readOnly
                className={`${theme.formInputGray} bg-gray-100 text-gray-500 cursor-not-allowed`}
              />
              {showCodeSuggestions && filteredCodeSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 bg-white border border-[#d6e4ff] shadow-lg rounded-md z-[100] max-h-60 overflow-y-auto">
                  {filteredCodeSuggestions.map((p, idx) => (
                    <div
                      key={idx}
                      className="px-4 py-2 hover:bg-blue-50 cursor-pointer text-sm"
                      onClick={() => {
                        let batchInfo = {};
                        if (p.batches && p.batches.length > 0) {
                          const b = p.batches[0];
                          batchInfo = {
                            batchNumber: b.batchNumber || "",
                            purchasePrice: b.purchasePrice || "",
                            salesPrice: b.salesPrice || "",
                            mrp: b.mrp || "",
                            expiryDate: b.expiryDate ? new Date(b.expiryDate).toISOString().split('T')[0] : "",
                            stockedDate: b.stockedDate ? new Date(b.stockedDate).toISOString().split('T')[0] : "",
                          };
                        } else {
                          batchInfo = {
                            batchNumber: p.batchNumber || "",
                            purchasePrice: p.purchasePrice || "",
                            salesPrice: p.salesPrice || "",
                            mrp: p.mrp || "",
                            expiryDate: p.expiryDate ? new Date(p.expiryDate).toISOString().split('T')[0] : "",
                            stockedDate: p.stockedDate ? new Date(p.stockedDate).toISOString().split('T')[0] : "",
                          };
                        }

                        setForm({
                          ...form,
                          productCode: p.productCode,
                          productName: p.productName || "",
                          genericName: p.genericName || "",
                          hsnCode: p.hsnCode || "",
                          category: p.category || "",
                          unit: p.unit || "",
                          lowStock: p.lowStock || "",
                          gstPercent: p.gstPercent || "",
                          expiryAlertValue: p.expiryAlertValue || "",
                          expiryAlertUnit: p.expiryAlertUnit || "months",
                          unitsPerStrip: p.unitsPerStrip || "",
                          ...batchInfo
                        });
                        setShowCodeSuggestions(false);
                      }}
                    >
                      <div className="font-medium text-gray-800">{p.productCode}</div>
                      <div className="text-xs text-gray-500">{p.productName}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <label className={theme.formLabel}>
                Product Name <span className="text-red-500">*</span>
              </label>
              <input
                value={form.productName}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm({ ...form, productName: val });
                  if (val.trim().length > 1) {
                    const filtered = allProducts.filter(p =>
                      p.productName.toLowerCase().includes(val.toLowerCase())
                    );
                    setFilteredSuggestions(filtered);
                    setShowSuggestions(true);
                  } else {
                    setShowSuggestions(false);
                  }
                }}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                className={theme.formInputGray}
                placeholder="Type product name..."
              />
              {showSuggestions && filteredSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 bg-white border border-[#d6e4ff] shadow-lg rounded-md z-[100] max-h-60 overflow-y-auto">
                  {filteredSuggestions.map((p, idx) => (
                    <div
                      key={idx}
                      className="px-4 py-2 hover:bg-blue-50 cursor-pointer text-sm"
                      onClick={() => {
                        // Extract batch/price info if available
                        let batchInfo = {};
                        if (p.batches && p.batches.length > 0) {
                          const b = p.batches[0]; // Latest batch
                          batchInfo = {
                            batchNumber: b.batchNumber || "",
                            purchasePrice: b.purchasePrice || "",
                            salesPrice: b.salesPrice || "",
                            mrp: b.mrp || "",
                            expiryDate: b.expiryDate ? new Date(b.expiryDate).toISOString().split('T')[0] : "",
                            stockedDate: b.stockedDate ? new Date(b.stockedDate).toISOString().split('T')[0] : "",
                          };
                        } else {
                          batchInfo = {
                            batchNumber: p.batchNumber || "",
                            purchasePrice: p.purchasePrice || "",
                            salesPrice: p.salesPrice || "",
                            mrp: p.mrp || "",
                            expiryDate: p.expiryDate ? new Date(p.expiryDate).toISOString().split('T')[0] : "",
                            stockedDate: p.stockedDate ? new Date(p.stockedDate).toISOString().split('T')[0] : "",
                          };
                        }

                        setForm({
                          ...form,
                          productCode: p.productCode || "",
                          productName: p.productName,
                          genericName: p.genericName || "",
                          hsnCode: p.hsnCode || "",
                          category: p.category || "",
                          unit: p.unit || "",
                          lowStock: p.lowStock || "",
                          gstPercent: p.gstPercent || "",
                          expiryAlertValue: p.expiryAlertValue || "",
                          expiryAlertUnit: p.expiryAlertUnit || "months",
                          unitsPerStrip: p.unitsPerStrip || "",
                          ...batchInfo
                        });
                        setShowSuggestions(false);
                      }}
                    >
                      <div className="font-medium text-gray-800">{p.productName}</div>
                      <div className="text-xs text-gray-500">{p.genericName} | {p.category}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
               <div className={theme.formFieldHead}>
                 <label className={theme.formLabelRow}>
                   Generic Name
                 </label>
                 <button
                   type="button"
                   onClick={() => setGenericModal(true)}
                   className={theme.formFieldAction}
                 >
                   + Generic Name
                 </button>
               </div>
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
             </div>

            <div>
              <div className={theme.formFieldHead}>
                <label className={theme.formLabelRow}>
                  HSN Code
                </label>
                <button
                  type="button"
                  onClick={() => setHsnModal(true)}
                  className={theme.formFieldAction}
                >
                  + HSN Code
                </button>
              </div>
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
            </div>
            <div>
              <div className={theme.formFieldHead}>
                <label className={theme.formLabelRow}>
                  Category
                </label>

                <button
                  type="button"
                  onClick={() => setCategoryModal(true)}
                  className={theme.formFieldAction}
                >
                  + Category
                </button>
              </div>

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
            </div>




            {/* Pack Size / Units per Strip */}


            <div>
              <label className={theme.formLabel}>
                Low Stock Alert
              </label>
              <input
                value={form.lowStock}
                onChange={setNum("lowStock")}
                onKeyPress={blockInvalidInt}
                className={theme.formInputGray}
              />
            </div>

            <div className="md:col-span-1">
              <label className={theme.formLabel}>
                Expiry Alert
              </label>
              <div className="flex">
                <input
                  value={form.expiryAlertValue}
                  onChange={setNum("expiryAlertValue")}
                  onKeyPress={blockInvalidInt}
                  className={`${theme.formInputGray} rounded-r-none border-r-0`}
                />
                <select
                  value={form.expiryAlertUnit}
                  onChange={set("expiryAlertUnit")}
                  className={`${theme.formInputGray} rounded-l-none`}
                >
                  <option value="months">Months</option>
                  <option value="weeks">Weeks</option>
                  <option value="days">Days</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* BATCH DETAILS */}
        <div className={theme.formCard}>
          <div className={theme.formCardHeader}>
            <h2 className={theme.formCardTitle}>Batch & Pricing</h2>
          </div>

          <div className={`${theme.formCardBody} grid grid-cols-1 md:grid-cols-3 gap-5`}>

            {/* Batch Number */}
            <div className="relative">
              <label className={theme.formLabel}>
                Batch Number
              </label>
              <input
                value={form.batchNumber}
                onChange={(e) => {
                  const val = e.target.value;
                  const exactMatch = allBatches.find(b => b.batchNumber === val);

                  if (exactMatch) {
                    setIsExistingBatch(true);
                    setForm({
                      ...form,
                      batchNumber: val,
                      expiryDate: exactMatch.expiryDate ? new Date(exactMatch.expiryDate).toISOString().split('T')[0] : "",
                      stockedDate: exactMatch.stockedDate ? new Date(exactMatch.stockedDate).toISOString().split('T')[0] : "",
                      purchasePrice: exactMatch.purchasePrice || "",
                      salesPrice: exactMatch.salesPrice || "",
                      mrp: exactMatch.mrp || "",
                      unitsPerStrip: exactMatch.unitsPerStrip || "",
                      gstPercent: exactMatch.gstPercent || "",
                    });
                  } else {
                    setIsExistingBatch(false);
                    // New number or partial - clear batch-specific details only
                    setForm({
                      ...form,
                      batchNumber: val,
                      expiryDate: "",
                      stockedDate: "",
                      purchasePrice: "",
                      salesPrice: "",
                      mrp: "",
                      gstPercent: "",
                    });
                  }

                  if (val.trim().length > 0) {
                    const filtered = allBatches.filter(b =>
                      b.batchNumber && b.batchNumber.toLowerCase().includes(val.toLowerCase())
                    );
                    setFilteredBatchSuggestions(filtered);
                    setShowBatchSuggestions(true);
                  } else {
                    setShowBatchSuggestions(false);
                  }
                }}
                onBlur={() => setTimeout(() => setShowBatchSuggestions(false), 200)}
                placeholder="Type batch number..."
                className={theme.formInputGray}
              />
              {showBatchSuggestions && filteredBatchSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 bg-white border border-[#d6e4ff] shadow-lg rounded-md z-[110] max-h-60 overflow-y-auto">
                  {filteredBatchSuggestions.map((b, idx) => (
                    <div
                      key={idx}
                      className="px-4 py-2 hover:bg-blue-50 cursor-pointer text-sm"
                      onClick={() => {
                        setForm({
                          ...form,
                          batchNumber: b.batchNumber,
                          expiryDate: b.expiryDate ? new Date(b.expiryDate).toISOString().split('T')[0] : "",
                          stockedDate: b.stockedDate ? new Date(b.stockedDate).toISOString().split('T')[0] : "",
                          purchasePrice: b.purchasePrice || "",
                          salesPrice: b.salesPrice || "",
                          mrp: b.mrp || "",
                          unitsPerStrip: b.unitsPerStrip || "",
                          gstPercent: b.gstPercent || "",
                        });
                        setIsExistingBatch(true);
                        setShowBatchSuggestions(false);
                      }}
                    >
                      <div className="font-medium text-gray-800">{b.batchNumber}</div>
                      <div className="text-[10px] text-gray-500">{b.productName} | Exp: {b.expiryDate ? new Date(b.expiryDate).toLocaleDateString() : "-"}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Expiry Date */}
            <div>
              <label className={theme.formLabel}>
                Expiry Date
              </label>
              <input
                type="date"
                value={form.expiryDate}
                onChange={set("expiryDate")}
                readOnly={isExistingBatch}
                className={`${theme.formInputGray} ${isExistingBatch ? "bg-gray-100" : ""}`}
              />
            </div>

            {/* Stocked Date */}
            <div>
              <label className={theme.formLabel}>
                Stocked Date
              </label>
              <input
                type="date"
                value={form.stockedDate}
                onChange={set("stockedDate")}
                readOnly={isExistingBatch}
                className={`${theme.formInputGray} ${isExistingBatch ? "bg-gray-100" : ""}`}
              />
            </div>

            {/* Purchase Price */}
            <div>
              <label className={theme.formLabel}>
                Purchase Price <span className="text-[10px] text-[#2e37a4] font-normal">(per Strip/Box)</span>
              </label>
              <input
                value={form.purchasePrice}
                onChange={setNum("purchasePrice")}
                onKeyPress={blockInvalidChar}
                readOnly={isExistingBatch}
                className={`${theme.formInputGray} ${isExistingBatch ? "bg-gray-100" : ""}`}
              />
            </div>

            {/* Sales Price */}
            <div>
              <label className={theme.formLabel}>
                Sales Price <span className="text-[10px] text-[#2e37a4] font-normal">(per Strip/Box)</span>
              </label>
              <input
                value={form.salesPrice}
                onChange={setNum("salesPrice")}
                onKeyPress={blockInvalidChar}
                readOnly={isExistingBatch}
                className={`${theme.formInputGray} ${isExistingBatch ? "bg-gray-100" : ""}`}
              />
            </div>

            <div>
              <label className={theme.formLabel}>
                Units per Strip / Box
              </label>
              <input
                type="number"
                value={form.unitsPerStrip}
                onChange={(e) => {
                  setForm({ ...form, unitsPerStrip: e.target.value, unit: `${e.target.value} Tablets` });
                }}
                placeholder="e.g. 10"
                className={theme.formInputGray}
              />
            </div>

            <div>
              <label className={theme.formLabel}>
                Strip Count {form.unitsPerStrip > 0 && <span className="text-[#2e37a4] font-bold ml-1">({form.unitsPerStrip} x)</span>}
              </label>
              <input
                value={form.stripCount}
                onChange={setNum("stripCount")}
                onKeyPress={blockInvalidChar}
                placeholder="e.g. 10.5"
                className={theme.formInputGray}
              />
            </div>

            {/* Total Quantity */}
            <div>
              <label className={theme.formLabel}>
                Total Quantity
              </label>
              <input
                value={form.quantity}
                readOnly
                className={`${theme.formInputGray} bg-gray-50 text-gray-800 font-semibold cursor-not-allowed`}
              />
            </div>

            {/* Total Purchase Value */}
            <div>
              <label className={theme.formLabel}>
                Total Purchase Value
              </label>
              <div className={`${theme.formInputGray} bg-gray-50 text-gray-800 font-semibold cursor-not-allowed`}>
                ₹{(Number(form.purchasePrice || 0) * Number(form.stripCount || 0)).toFixed(2)}
              </div>
            </div>

            {/* GST */}
            <div>
              <div className={theme.formFieldHead}>
                <label className={theme.formLabelRow}>
                  GST (%)
                </label>

                <button
                  type="button"
                  onClick={() => setGstModal(true)}
                  className={theme.formFieldAction}
                >
                  + GST
                </button>
              </div>

              <select
                value={form.gstPercent}
                onChange={set("gstPercent")}
                disabled={isExistingBatch}
                className={`${theme.formInputGray} ${isExistingBatch ? "bg-gray-100" : ""}`}
              >
                <option value="">Select</option>
                {gstList.map((g) => (
                  <option key={g._id} value={g.percent}>
                    {g.percent}%
                  </option>
                ))}

              </select>
            </div>


            {/* MRP */}
            <div>
              <label className={theme.formLabel}>
                MRP
              </label>
              <input
                value={form.mrp}
                onChange={setNum("mrp")}
                onKeyPress={blockInvalidChar}
                className={theme.formInputGray}
              />
            </div>



          </div>

          {categoryModal && (
            <div className={theme.modalOverlay}>
              <div className={`${theme.modalContent} w-[420px]`}>

                {/* Header */}
                <div className={theme.modalHeader}>
                  <h3 className={theme.modalTitle}>Add Category</h3>
                  <button onClick={() => setCategoryModal(false)} className={theme.modalCloseBtn}>✕</button>
                </div>

                <div className={theme.modalBody}>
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
                </div>

                {/* Footer */}
                <div className={theme.modalFooter}>
                  <button
                    type="button"
                    onClick={() => setCategoryModal(false)}
                    className={theme.btnCancel}
                  >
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



          {unitModal && (
            <div className={theme.modalOverlay}>
              <div className={`${theme.modalContent} w-[420px]`}>

                {/* Header */}
                <div className={theme.modalHeader}>
                  <h3 className={theme.modalTitle}>Add Unit</h3>
                  <button onClick={() => setUnitModal(false)} className={theme.modalCloseBtn}>✕</button>
                </div>

                <div className={theme.modalBody}>
                  {/* Existing units */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {units.map((u) => (
                      <span key={u._id} className="flex items-center gap-2 bg-gray-100 px-3 py-1 rounded-full text-sm">
                        {u.name}
                        <button
                          onClick={() => setDeleteUnitId(u._id)}
                          className="text-red-500 hover:text-red-700 transition-colors"
                          title="Delete Unit"
                        >
                          ✕
                        </button>
                      </span>
                    ))}

                  </div>

                  {/* Add new */}
                  <input
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    placeholder="Enter unit (e.g. MG, ML, TAB)"
                    className={`${theme.formInputGray} mb-4`}
                  />
                </div>

                {/* Footer */}
                <div className={theme.modalFooter}>
                  <button
                    onClick={() => setUnitModal(false)}
                    className={theme.btnCancel}
                  >
                    Discard
                  </button>

                  <button
                    type="button"
                    onClick={addUnit}
                    className={theme.btnPrimary}
                  >
                    Save
                  </button>

                </div>

              </div>
            </div>
          )}



          {gstModal && (
            <div className={theme.modalOverlay}>
              <div className={`${theme.modalContent} w-[420px]`}>

                {/* Header */}
                <div className={theme.modalHeader}>
                  <h3 className={theme.modalTitle}>Add GST</h3>
                  <button onClick={() => setGstModal(false)} className={theme.modalCloseBtn}>✕</button>
                </div>

                <div className={theme.modalBody}>
                  {/* Existing GST */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {gstList.map((g) => (
                      <span key={g._id} className="flex items-center gap-2 bg-gray-100 px-3 py-1 rounded-full text-sm">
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
                </div>

                {/* Footer */}
                <div className={theme.modalFooter}>
                  <button
                    onClick={() => setGstModal(false)}
                    className={theme.btnCancel}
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



          {/* Generic Name Modal */}
          {genericModal && (
            <div className={theme.modalOverlay}>
              <div className={`${theme.modalContent} w-[420px]`}>
                <div className={theme.modalHeader}>
                  <h3 className={theme.modalTitle}>Add Generic Name</h3>
                  <button onClick={() => setGenericModal(false)} className={theme.modalCloseBtn}>✕</button>
                </div>
                <div className={theme.modalBody}>
                  <div>
                    <label className={theme.formLabel}>Generic Name</label>
                    <input
                      value={newGeneric}
                      onChange={(e) => setNewGeneric(e.target.value)}
                      placeholder="e.g. Paracetamol"
                      className={theme.formInputGray}
                    />
                  </div>
                </div>
                <div className={theme.modalFooter}>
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
                          const res = await fetch(`${API}/api/stock-master/generic-names`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ name: newGeneric.trim() }),
                          });
                          if (res.ok) {
                            const saved = await res.json();
                            setGenericNames(prev => [...prev, saved]);
                            setForm(f => ({ ...f, genericName: saved.name }));
                            setNewGeneric("");
                            setGenericModal(false);
                          } else {
                            const contentType = res.headers.get("content-type");
                            let msg = "Failed to save generic name";
                            if (contentType && contentType.includes("application/json")) {
                              const data = await res.json();
                              msg = data.message || msg;
                            } else {
                              msg = `Server Error: ${res.status}`;
                            }
                            alert(msg);
                          }
                        } catch (err) {
                          console.error(err);
                          alert("Network error. Failed to save generic name.");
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
          )}

          {/* HSN Code Modal */}
          {hsnModal && (
            <div className={theme.modalOverlay}>
              <div className={`${theme.modalContent} w-[420px]`}>
                <div className={theme.modalHeader}>
                  <h3 className={theme.modalTitle}>Add HSN Code</h3>
                  <button onClick={() => setHsnModal(false)} className={theme.modalCloseBtn}>✕</button>
                </div>
                <div className={theme.modalBody}>
                  <div>
                    <label className={theme.formLabel}>HSN Code</label>
                    <input
                      value={newHsn}
                      onChange={(e) => setNewHsn(e.target.value)}
                      placeholder="e.g. 3004"
                      className={theme.formInputGray}
                    />
                  </div>
                </div>
                <div className={theme.modalFooter}>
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
                          const res = await fetch(`${API}/api/stock-master/hsn-codes`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ code: newHsn.trim() }),
                          });
                          if (res.ok) {
                            const saved = await res.json();
                            setHsnCodes(prev => [...prev, saved]);
                            setForm(f => ({ ...f, hsnCode: saved.code }));
                            setNewHsn("");
                            setHsnModal(false);
                          } else {
                            const contentType = res.headers.get("content-type");
                            let msg = "Failed to save HSN code";
                            if (contentType && contentType.includes("application/json")) {
                              const data = await res.json();
                              msg = data.message || msg;
                            } else {
                              msg = `Server Error: ${res.status}`;
                            }
                            alert(msg);
                          }
                        } catch (err) {
                          console.error(err);
                          alert("Network error. Failed to save HSN code.");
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
          )}

        </div>

        {/* BUTTONS */}
        <div className="flex justify-end gap-3 mt-6">
          <Link to="/pharmacy/non-bill-stocks" className={theme.btnCancel}>
            Cancel
          </Link>
          <button type="submit" className={theme.btnPrimary}>
            {saving ? "Saving..." : (id ? "Update Non-Bill Stock" : "Add Non-Bill Stock")}
          </button>
        </div>
      </form>
    </div>
  );
}
