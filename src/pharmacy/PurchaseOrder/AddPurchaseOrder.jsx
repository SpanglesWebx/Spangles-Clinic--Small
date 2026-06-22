import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { theme } from "../../styles/theme";
import { FiTrash2, FiPlus } from "react-icons/fi";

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

export default function AddPurchaseOrder() {
  const { id } = useParams();
  const nav = useNavigate();
  const location = useLocation();
  const poData = location.state?.poData;

  const [saving, setSaving] = useState(false);

  const initSupplier = poData?.supplier || "";
  const isAutoSupplier = initSupplier === "System Generated (Low Stock)";

  const [form, setForm] = useState({
    poNumber: poData?.poNumber || (id ? `PO-104${id}` : `PO-${Math.floor(1000 + Math.random() * 9000)}`),
    supplier: isAutoSupplier ? "" : initSupplier,
    orderDate: poData?.orderDate ? new Date(poData.orderDate).toLocaleDateString("en-CA") : new Date().toLocaleDateString("en-CA"),
    expectedDate: poData?.expectedDate && poData.expectedDate !== "-" ? new Date(poData.expectedDate).toLocaleDateString("en-CA") : "",
    status: poData?.status || "Draft",
    notes: poData?.notes || "",
  });

  const [supplierPlaceholder, setSupplierPlaceholder] = useState(isAutoSupplier ? "System Generated (Low Stock)" : "Type to search suppliers...");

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

    // Fetch next PO Number if creating a new PO
    if (!id && !poData) {
      const fetchNextPoCode = async () => {
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL}/api/purchase-orders/next-code/code`);
          if (res.ok) {
            const data = await res.json();
            setForm(prev => ({ ...prev, poNumber: data.nextCode }));
          }
        } catch (err) {
          console.error("Failed to fetch next PO code", err);
        }
      };
      fetchNextPoCode();
    }
  }, [id, poData]);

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

  const [products, setProducts] = useState([]);
  const [activeProductInput, setActiveProductInput] = useState(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const [billableRes, nonBillableRes] = await Promise.all([
          fetch(`${import.meta.env.VITE_API_URL}/api/stocks`),
          fetch(`${import.meta.env.VITE_API_URL}/api/non-bill-stocks`)
        ]);
        const billable = billableRes.ok ? await billableRes.json() : [];
        const nonBillable = nonBillableRes.ok ? await nonBillableRes.json() : [];
        setProducts([...billable, ...nonBillable]);
      } catch (err) {
        console.error("Failed to fetch products", err);
      }
    };
    fetchProducts();
  }, []);

  const [items, setItems] = useState(
    poData?.items?.length > 0 
      ? poData.items.map((it, idx) => ({
          id: Date.now() + idx,
          productCode: it.productCode || "",
          productName: it.productName || "",
          unit: it.unit || 1,
          stripCount: it.stripCount || 1,
          quantity: it.quantity || 1
        }))
      : [{ id: 1, productCode: "", productName: "", unit: 1, stripCount: 1, quantity: 1 }]
  );

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const addItem = () => {
    setItems([...items, { id: Date.now(), productCode: "", productName: "", unit: 1, stripCount: 1, quantity: 1 }]);
  };

  const removeItem = (idToRemove) => {
    setItems(items.filter((item) => item.id !== idToRemove));
  };

  const updateItem = (idToUpdate, field, value) => {
    setItems(items.map((item) => {
      if (item.id === idToUpdate) {
        const updated = { ...item, [field]: value };
        
        if (field === 'unit' || field === 'stripCount' || field === 'quantity') {
          const unit = Number(updated.unit) || 1;
          const strip = Number(updated.stripCount) || 1;
          
          if (field === 'unit' || field === 'stripCount') {
            updated.quantity = unit * strip;
          }
        }
        return updated;
      }
      return item;
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    if (!form.poNumber || !form.supplier) {
      alert("PO Number and Supplier are required");
      setSaving(false);
      return;
    }

    if (items.length === 0 || !items[0].productName) {
      alert("Please add at least one item to order.");
      setSaving(false);
      return;
    }

    const newPO = {
      poNumber: form.poNumber,
      supplier: form.supplier,
      orderDate: form.orderDate,
      expectedDate: form.expectedDate,
      totalAmount: 0,
      status: form.status,
      notes: form.notes,
      isAuto: poData?.isAuto || false,
      items: items
    };

    const API = import.meta.env.VITE_API_URL;

    try {
      if (id) {
        await fetch(`${API}/api/purchase-orders/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newPO)
        });
      } else {
        await fetch(`${API}/api/purchase-orders`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newPO)
        });
      }
    } catch (err) {
      console.error("Failed to save PO to backend", err);
    }

    // Backend Sync if Sent
    if (form.status === "Sent") {
      try {
        const API = import.meta.env.VITE_API_URL;
        
        // Sync to Backend 
        const supRes = await fetch(`${API}/api/suppliers`);
        const allSuppliers = await supRes.json();
        const matchSup = allSuppliers.find(s => s.supplierName === form.supplier);

        const stockRes = await fetch(`${API}/api/stocks`);
        const allStocks = await stockRes.json();

        const purchasePayload = {
          purchaseOrderNo: form.poNumber,
          supplier: matchSup ? matchSup._id : "64b1f8e2e4b0111111111111", 
          supplierCode: matchSup ? matchSup.supplierCode : "UNKNOWN",
          supplierName: form.supplier,
          supplierPhone: matchSup ? matchSup.phone : "",
          invoiceNumber: "",
          invoiceDate: form.orderDate && form.orderDate !== "-" ? form.orderDate : new Date().toISOString(),
          deliveryDate: form.expectedDate && form.expectedDate !== "-" ? form.expectedDate : null,
          status: "Draft",
          billAmount: newPO.totalAmount || 0,
          totalItems: items.length,
          skipStockUpdate: true,
          items: items.map(it => {
            const matchedStock = allStocks.find(s => s.productCode === it.productCode) || {};
            return {
              productCode: it.productCode || "",
              productName: it.productName || "",
              hsn: matchedStock.hsnCode || "",
              category: matchedStock.category || "",
              unit: String(it.unit || ""),
              unitsPerStrip: Number(it.unit || 1),
              stripCount: Number(it.stripCount || 1),
              totalQty: Number(it.quantity || 1),
              purchasePrice: 0,
              totalAmount: 0
            };
          })
        };

        await fetch(`${API}/api/purchases`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(purchasePayload)
        });
      } catch (err) {
        console.error("Failed to sync PO to Purchases", err);
      }
    }
    
    // Backend Sync if Received
    if (form.status === "Received" && items && items.length > 0) {
      try {
        const API = import.meta.env.VITE_API_URL;
        await fetch(`${API}/api/stocks/add-grn-stock`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            items: items,
            receivedDate: new Date().toLocaleDateString("en-CA")
          }),
        });
      } catch (err) {
        console.error("Failed to add stock directly from PO", err);
      }
    }

    setSaving(false);
    nav("/pharmacy/purchase-order");
  };

  return (
    <div className={theme.pageContainerScroll}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <h1 className={theme.pageTitle}>{id ? "Edit Purchase Order" : "Create Purchase Order"}</h1>
        <BackLink to="/pharmacy/purchase-order">Back to Purchase Orders</BackLink>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 mt-4">
        {/* Order Details */}
        <div className="border border-[#e2e8f0] bg-white rounded-sm">
          <div className="bg-gray-50 border-b border-gray-200 px-6 py-3">
            <h2 className="text-sm font-semibold text-gray-800">
              Order Details
            </h2>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-x-5 gap-y-5 items-start">
            <FormField label="PO Number" required>
              <input type="text" value={form.poNumber} readOnly className={`${theme.formInputGray} bg-gray-100 font-mono`} />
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
                  placeholder={supplierPlaceholder} 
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

            <FormField label="Order Date" required>
              <input type="date" value={form.orderDate} onChange={set("orderDate")} className={theme.formInputGray} />
            </FormField>

            <FormField label="Expected Delivery Date">
              <input type="date" value={form.expectedDate} onChange={set("expectedDate")} className={theme.formInputGray} />
            </FormField>

            <FormField label="Status">
              <select value={form.status} onChange={set("status")} className={theme.formInputGray}>
                <option value="Draft">Draft</option>
                <option value="Sent">Sent</option>
              </select>
            </FormField>
          </div>
        </div>

        {/* Order Items */}
        <div className="border border-[#e2e8f0] bg-white rounded-sm">
          <div className="bg-gray-50 border-b border-gray-200 px-6 py-3 flex justify-between items-center">
            <h2 className="text-sm font-semibold text-gray-800">Order Items</h2>
            <button type="button" onClick={addItem} className="text-[#2e37a4] text-xs font-bold hover:underline flex items-center gap-1">
              <FiPlus /> Add Item
            </button>
          </div>
          <div className="p-0 overflow-visible">
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={theme.th}>Product Name / Description</th>
                  <th className="px-4 py-3 text-right text-[13px] font-semibold">Unit</th>
                  <th className="px-4 py-3 text-right text-[13px] font-semibold">Strip Cnt</th>
                  <th className="px-4 py-3 text-right text-[13px] font-semibold">Qty</th>
                  <th className={theme.th}></th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {items.map((item, idx) => (
                  <tr key={item.id} className={theme.tr}>
                    <td className="px-4 py-2 align-top">
                      <div className="relative">
                        <input 
                          type="text" 
                          value={item.productName} 
                          onChange={(e) => {
                            updateItem(item.id, 'productName', e.target.value);
                            setActiveProductInput(item.id);
                          }} 
                          onFocus={() => setActiveProductInput(item.id)}
                          onBlur={() => setTimeout(() => setActiveProductInput(null), 200)}
                          placeholder="Type to search products..." 
                          className={theme.formInputGray} 
                        />
                        {activeProductInput === item.id && item.productName && item.productName.length > 0 && (
                          <ul className="absolute z-10 w-full bg-white border border-gray-200 mt-1 rounded shadow-lg text-left">
                            {products
                              .filter(p => (p.productName || "").toLowerCase().startsWith((item.productName || "").toLowerCase()))
                              .map(p => (
                                <li 
                                  key={p._id} 
                                  className="px-3 py-2 cursor-pointer hover:bg-gray-50 border-b border-gray-100 last:border-0"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => {
                                    setItems(prevItems => prevItems.map(i => {
                                      if (i.id === item.id) {
                                        return { ...i, productName: p.productName, productCode: p.productCode };
                                      }
                                      return i;
                                    }));
                                    setActiveProductInput(null);
                                  }}
                                >
                                  <div className="text-[13px] font-semibold text-gray-800">{p.productName}</div>
                                  <div className="text-[11px] text-gray-500">Code: {p.productCode}</div>
                                </li>
                              ))
                            }
                            {products.filter(p => (p.productName || "").toLowerCase().startsWith((item.productName || "").toLowerCase())).length === 0 && (
                               <li className="px-3 py-2 text-[12px] text-gray-500 italic">No products found...</li>
                            )}
                          </ul>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2 align-top w-24">
                      <input 
                        type="number" 
                        min="1" 
                        value={item.unit} 
                        onChange={(e) => updateItem(item.id, 'unit', e.target.value)} 
                        className={`${theme.formInputGray} text-right`} 
                      />
                    </td>
                    <td className="px-4 py-2 align-top w-24">
                      <input 
                        type="number" 
                        min="1" 
                        value={item.stripCount} 
                        onChange={(e) => updateItem(item.id, 'stripCount', e.target.value)} 
                        className={`${theme.formInputGray} text-right`} 
                      />
                    </td>
                    <td className="px-4 py-2 align-top w-24">
                      <input 
                        type="number" 
                        min="1" 
                        value={item.quantity} 
                        onChange={(e) => updateItem(item.id, 'quantity', e.target.value)} 
                        className={`${theme.formInputGray} text-right bg-gray-50 font-bold`} 
                        readOnly
                      />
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
        </div>

        {/* Note/Description Box */}
        <div className="border border-[#e2e8f0] bg-white rounded-sm">
          <div className="bg-gray-50 border-b border-gray-200 px-6 py-3">
            <h2 className="text-sm font-semibold text-gray-800">
              Terms & Conditions / Notes
            </h2>
          </div>
          <div className="p-6">
            <textarea
              value={form.notes}
              onChange={set("notes")}
              placeholder="Enter payment terms, delivery instructions, etc..."
              className={theme.formTextarea}
              rows={3}
            />
          </div>
        </div>

        {/* BUTTONS */}
        <div className="flex justify-end gap-3 pb-6">
          <button type="button" onClick={() => nav("/pharmacy/purchase-order")} className={theme.btnCancel}>Cancel</button>
          <button type="button" onClick={() => { setForm({ ...form, status: 'Sent' }); handleSubmit(new Event('submit')); }} className="flex items-center gap-2 border-[1px] border-[#10b981] bg-white text-[#10b981] text-[13px] px-[10px] py-[6px] rounded hover:bg-[#ecfdf5] transition-colors font-semibold">
            Save & Send
          </button>
          <button type="submit" disabled={saving} className={theme.btnPrimary}>
            {saving ? "Saving..." : (id ? "Update PO" : "Save as Draft")}
          </button>
        </div>
      </form>
    </div>
  );
}
