import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { theme } from "../../styles/theme";
import { FiTrash2, FiPlus } from "react-icons/fi";
import Toast from "../../components/Toast";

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

export default function AddGRN() {
  const { id } = useParams();
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const poRef = searchParams.get("po");
  
  const getInitialSupplier = () => {
    if (poRef) {
      try {
        const storedPOs = JSON.parse(localStorage.getItem("poList") || "[]");
        const poData = storedPOs.find(p => p.poNumber === poRef);
        if (poData && poData.supplier) return poData.supplier;
      } catch(e) {}
      return "MedLife Suppliers";
    }
    return "";
  };

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!!id);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");

  const [form, setForm] = useState({
    grnNumber: `GRN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    referencePO: "",
    supplier: "",
    receivedDate: new Date().toLocaleDateString("en-CA"),
    status: "Pending",
    notes: "",
  });

  const [items, setItems] = useState([
    { id: 1, productCode: "", productName: "", batch: "", expiry: "", unit: 1, stripCount: 1, quantity: 1, cost: 0, gst: 0, total: 0 }
  ]);

  const [suppliers, setSuppliers] = useState([]);
  const [showSupplierSuggestions, setShowSupplierSuggestions] = useState(false);
  const supplierRef = useRef(null);

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/suppliers`);
        if (res.ok) {
          const data = await res.json();
          setSuppliers(data);
        }
      } catch (err) {
        console.error("Failed to fetch suppliers", err);
      }
    };
    fetchSuppliers();
  }, []);

  useEffect(() => {
    if (id) {
      const fetchPurchase = async () => {
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL}/api/purchases/${id}`);
          if (res.ok) {
            const data = await res.json();
            const poBase = data.purchaseOrderNo ? data.purchaseOrderNo.split('-')[1] : Math.floor(Math.random() * 10000);
            
            setForm({
              grnNumber: `GRN-${poBase}`,
              referencePO: data.purchaseOrderNo || "",
              supplier: data.supplierName || "",
              receivedDate: data.deliveryDate ? new Date(data.deliveryDate).toISOString().split("T")[0] : new Date().toLocaleDateString("en-CA"),
              status: data.status === "Received" ? "Verified" : data.status === "Sent" ? "Pending" : "Pending",
              notes: "",
            });

            if (data.items && data.items.length > 0) {
              setItems(data.items.map((it, idx) => ({
                id: Date.now() + idx,
                productCode: it.productCode || "",
                productName: it.productName || "",
                batch: it.batchNumber || "",
                expiry: it.expiryDate ? new Date(it.expiryDate).toISOString().split("T")[0] : "",
                unit: it.unitsPerStrip || it.unit || 1,
                stripCount: it.stripCount || 1,
                quantity: it.totalQty || 1,
                cost: it.purchasePrice || 0,
                gst: it.gstPercent || 0,
                total: it.totalAmount || 0
              })));
            }
          }
        } catch (e) {
          console.error("Failed to fetch purchase for GRN", e);
        } finally {
          setLoading(false);
        }
      };
      fetchPurchase();
    }
  }, [id]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (supplierRef.current && !supplierRef.current.contains(e.target)) {
        setShowSupplierSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredSuppliers = suppliers.filter(s => 
    (s.supplierName || "").toLowerCase().startsWith((form.supplier || "").toLowerCase())
  );

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const addItem = () => {
    setItems([...items, { id: Date.now(), productCode: "", productName: "", batch: "", expiry: "", unit: 1, stripCount: 1, quantity: 1, cost: 0, gst: 0, total: 0 }]);
  };

  const removeItem = (idToRemove) => {
    setItems(items.filter((item) => item.id !== idToRemove));
  };

  const updateItem = (idToUpdate, field, value) => {
    setItems(items.map((item) => {
      if (item.id === idToUpdate) {
        const updated = { ...item, [field]: value };
        if (field === 'unit' || field === 'stripCount' || field === 'quantity' || field === 'cost' || field === 'gst') {
          const unit = Number(updated.unit) || 1;
          const strip = Number(updated.stripCount) || 1;
          
          // Auto-calculate quantity if unit or stripCount changes
          if (field === 'unit' || field === 'stripCount') {
            updated.quantity = unit * strip;
          }
          
          const qty = Number(updated.quantity) || 0;
          const cost = Number(updated.cost) || 0;
          const gst = Number(updated.gst) || 0;
          const base = (updated.quantity / unit) * cost; // cost is usually per strip
          updated.total = base + (base * gst / 100);
        }
        return updated;
      }
      return item;
    }));
  };

  const overallTotal = items.reduce((sum, item) => sum + (Number(item.total) || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    if (!form.grnNumber || !form.supplier) {
      setToastType("error");
      setToastMsg("GRN Number and Supplier are required");
      setSaving(false);
      return;
    }

    if (items.length === 0 || (!items[0].productName && !items[0].productCode)) {
      setToastType("error");
      setToastMsg("Please add at least one item to receive.");
      setSaving(false);
      return;
    }

    try {
      const API = import.meta.env.VITE_API_URL;
      
      // Map back to Purchase Items structure
      const purchaseItems = items.map(it => ({
        productCode: it.productCode,
        productName: it.productName,
        batchNumber: it.batch,
        expiryDate: it.expiry,
        unitsPerStrip: Number(it.unit),
        stripCount: Number(it.stripCount),
        totalQty: Number(it.quantity),
        purchasePrice: Number(it.cost),
        gstPercent: Number(it.gst),
        totalAmount: Number(it.total)
      }));

      const purchaseStatus = form.status === "Verified" ? "Received" : form.status === "Disputed" ? "Draft" : "Sent";

      if (id) {
        // Update existing Purchase
        await fetch(`${API}/api/purchases/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            billAmount: overallTotal,
            totalItems: items.length,
            deliveryDate: form.receivedDate,
            status: purchaseStatus,
            items: purchaseItems
          })
        });

        if (form.status === "Verified") {
          // Add Stock
          await fetch(`${API}/api/stocks/add-grn-stock`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              items: purchaseItems,
              receivedDate: form.receivedDate
            }),
          });
        }
      }

      setToastType("success");
      setToastMsg(id ? "GRN updated successfully!" : "GRN saved successfully!");
      setTimeout(() => {
        nav("/pharmacy/grn");
      }, 1500);
    } catch (err) {
      console.error("Failed to save GRN", err);
      setToastType("error");
      setToastMsg("Failed to save GRN");
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-gray-500">Loading GRN Data...</div>;

  return (
    <div className={theme.pageContainerScroll}>
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      <div className="flex items-center justify-between mb-2">
        <h1 className={theme.pageTitle}>{id ? "Edit GRN" : "Create GRN"}</h1>
        <BackLink to="/pharmacy/grn">Back to GRN</BackLink>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 mt-4">
        {/* GRN Details */}
        <div className="border border-[#e2e8f0] bg-white rounded-sm">
          <div className="bg-gray-50 border-b border-gray-200 px-6 py-3">
            <h2 className="text-sm font-semibold text-gray-800">
              Goods Received Note Details
            </h2>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-5 items-start">
            <FormField label="GRN Number" required>
              <input type="text" value={form.grnNumber} onChange={set("grnNumber")} className={theme.formInputGray} />
            </FormField>

            <FormField label="Reference PO">
              <input type="text" value={form.referencePO} onChange={set("referencePO")} placeholder="e.g. PO-1042" className={theme.formInputGray} />
            </FormField>

            <FormField label="Supplier" required>
              <div className="relative" ref={supplierRef}>
                <input 
                  type="text" 
                  value={form.supplier} 
                  onChange={(e) => {
                    setForm({ ...form, supplier: e.target.value });
                    setShowSupplierSuggestions(true);
                  }}
                  onFocus={() => setShowSupplierSuggestions(true)}
                  placeholder="Type to search suppliers..." 
                  className={theme.formInputGray} 
                />
                {showSupplierSuggestions && form.supplier && form.supplier.length > 0 && filteredSuppliers.length > 0 && (
                  <ul className="absolute z-10 w-full bg-white border border-gray-200 mt-1 rounded shadow-lg text-left">
                    {filteredSuppliers.map((sup) => (
                      <li 
                        key={sup._id} 
                        className="px-3 py-2 cursor-pointer hover:bg-gray-50 border-b border-gray-100 last:border-0"
                        onClick={() => {
                          setForm({ ...form, supplier: sup.supplierName });
                          setShowSupplierSuggestions(false);
                        }}
                      >
                        <div className="text-[13px] font-semibold text-gray-800">{sup.supplierName}</div>
                        {(sup.contactPerson || sup.phone) && (
                          <div className="text-[11px] text-gray-500">
                            {sup.contactPerson} {sup.phone && `(${sup.phone})`}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </FormField>

            <FormField label="Received Date" required>
              <input type="date" value={form.receivedDate} onChange={set("receivedDate")} className={theme.formInputGray} />
            </FormField>

            <FormField label="Total Amount (₹)">
              <input type="number" readOnly value={overallTotal.toFixed(2)} className={`${theme.formInputGray} bg-gray-100 font-bold`} />
            </FormField>

            <FormField label="Status">
              <select value={form.status} onChange={set("status")} className={theme.formInputGray}>
                <option value="Pending">Pending</option>
                <option value="Verified">Verified</option>
                <option value="Disputed">Disputed</option>
              </select>
            </FormField>
          </div>
        </div>

        {/* Received Items */}
        <div className="border border-[#e2e8f0] bg-white rounded-sm">
          <div className="bg-gray-50 border-b border-gray-200 px-6 py-3 flex justify-between items-center">
            <h2 className="text-sm font-semibold text-gray-800">Received Items</h2>
            <button type="button" onClick={addItem} className="text-[#2e37a4] text-xs font-bold hover:underline flex items-center gap-1">
              <FiPlus /> Add Item
            </button>
          </div>
          <div className="p-0 overflow-visible">
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={theme.th}>Code / Name</th>
                  <th className={theme.th}>Batch / Expiry</th>
                  <th className="px-3 py-3 text-right text-[13px] font-semibold">Cost (₹)</th>
                  <th className="px-3 py-3 text-right text-[13px] font-semibold">Unit</th>
                  <th className="px-3 py-3 text-right text-[13px] font-semibold">Strip Cnt</th>
                  <th className="px-3 py-3 text-right text-[13px] font-semibold">Qty</th>
                  <th className="px-3 py-3 text-right text-[13px] font-semibold">GST %</th>
                  <th className="px-3 py-3 text-right text-[13px] font-semibold">Total (₹)</th>
                  <th className={theme.th}></th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {items.map((item) => (
                  <tr key={item.id} className={theme.tr}>
                    <td className="px-4 py-2 align-top space-y-2">
                      <input type="text" value={item.productCode} onChange={(e) => updateItem(item.id, 'productCode', e.target.value)} placeholder="Code" className={theme.formInputGray} />
                      <input type="text" value={item.productName} onChange={(e) => updateItem(item.id, 'productName', e.target.value)} placeholder="Name" className={theme.formInputGray} />
                    </td>
                    <td className="px-4 py-2 align-top space-y-2 w-48">
                      <input type="text" value={item.batch} onChange={(e) => updateItem(item.id, 'batch', e.target.value)} placeholder="Batch No" className={theme.formInputGray} />
                      <input type="date" value={item.expiry} onChange={(e) => updateItem(item.id, 'expiry', e.target.value)} className={theme.formInputGray} />
                    </td>
                    <td className="px-3 py-2 align-top w-28">
                      <input type="number" step="0.01" value={item.cost} onChange={(e) => updateItem(item.id, 'cost', e.target.value)} className={`${theme.formInputGray} text-right`} />
                    </td>
                    <td className="px-3 py-2 align-top w-20">
                      <input type="number" min="1" value={item.unit} onChange={(e) => updateItem(item.id, 'unit', e.target.value)} className={`${theme.formInputGray} text-right`} />
                    </td>
                    <td className="px-3 py-2 align-top w-20">
                      <input type="number" min="1" value={item.stripCount} onChange={(e) => updateItem(item.id, 'stripCount', e.target.value)} className={`${theme.formInputGray} text-right`} />
                    </td>
                    <td className="px-3 py-2 align-top w-24">
                      <input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(item.id, 'quantity', e.target.value)} className={`${theme.formInputGray} text-right bg-gray-50 font-bold`} readOnly />
                    </td>
                    <td className="px-3 py-2 align-top w-20">
                      <input type="number" value={item.gst} onChange={(e) => updateItem(item.id, 'gst', e.target.value)} className={`${theme.formInputGray} text-right`} />
                    </td>
                    <td className="px-3 py-2 align-top w-32">
                      <input type="number" readOnly value={item.total.toFixed(2)} className={`${theme.formInputGray} text-right bg-gray-50 font-bold`} />
                    </td>
                    <td className="px-4 py-2 align-middle w-12 text-center">
                      <button type="button" onClick={() => removeItem(item.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded transition-colors">
                        <FiTrash2 />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-white border-t border-gray-200 px-6 py-4 flex justify-end">
            <div className="flex items-center gap-4 text-lg">
              <span className="text-gray-600 font-medium">Verified Total:</span>
              <span className="text-[#2e37a4] font-bold">₹ {overallTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Note/Description Box */}
        <div className="border border-[#e2e8f0] bg-white rounded-sm">
          <div className="bg-gray-50 border-b border-gray-200 px-6 py-3">
            <h2 className="text-sm font-semibold text-gray-800">Additional Notes</h2>
          </div>
          <div className="p-6">
            <textarea value={form.notes} onChange={set("notes")} placeholder="Enter any remarks regarding damaged items, missing quantities, or other discrepancies..." className={theme.formTextarea} rows={3} />
          </div>
        </div>

        {/* BUTTONS */}
        <div className="flex justify-end gap-3 pb-6">
          <button type="button" onClick={() => nav("/pharmacy/grn")} className={theme.btnCancel}>Cancel</button>
          <button type="submit" disabled={saving} className={theme.btnPrimary}>
            {saving ? "Saving..." : (id ? "Update GRN" : "Save GRN")}
          </button>
        </div>
      </form>
    </div>
  );
}
