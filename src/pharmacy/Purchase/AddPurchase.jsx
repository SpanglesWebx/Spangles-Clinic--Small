import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { theme } from "../../styles/theme";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

export default function AddPurchase() {
  const { id } = useParams();
  const nav = useNavigate();

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!!id);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");
  const [openSelect, setOpenSelect] = useState(null);
  const [warningMessage, setWarningMessage] = useState("");
  const [balances, setBalances] = useState(null);

  const [nextSupplierCode, setNextSupplierCode] = useState("SUP-0000");
  const [suppliers, setSuppliers] = useState([]);

  const [purchaseOrderNo, setPurchaseOrderNo] = useState("PO-0000");
  const [supplierPlaceholder, setSupplierPlaceholder] = useState("Type supplier name...");

  const [banks, setBanks] = useState([]);
  const [payment, setPayment] = useState({ paymentMode: "Bank Transfer", bankAccountId: "", paidAmount: "" });

  const [stocks, setStocks] = useState([]);
  const [openItemSelect, setOpenItemSelect] = useState(null);
  // example value: { row: 0, field: "productCode" }

  const [openBatchSelect, setOpenBatchSelect] = useState(null); // { row: index, product: productObject }
  const [batchModalData, setBatchModalData] = useState({}); // Kept for minimal compatibility if needed elsewhere

  const blockInvalidChar = (e) => {
    if (["e", "E", "+", "-"].includes(e.key)) e.preventDefault();
  };





  const [form, setForm] = useState({
    supplierMongoId: "",
    supplierCode: "",
    supplierName: "",
    supplierPhone: "",

    invoiceNumber: "",
    invoiceDate: "",
    deliveryDate: "",
  });

  const emptyRow = {
    productCode: "",
    medicineName: "",
    hsn: "",
    category: "",
    batchNo: "",
    expiryDate: "",
    quantity: "",
    stripCount: "",
    unitsPerStrip: "",
    free: "",
    unit: "",
    totalQty: "",
    purchasePrice: "",
    saleRate: "",
    stripPrice: "",
    mrp: "",
    discount: "",
    gst: "",
    gstValue: "",
    amount: "",
    salesValue: ""
  };

  const [items, setItems] = useState([{ ...emptyRow }]);


  useEffect(() => {
    fetch(`${API}/api/stocks`)
      .then((r) => r.json())
      .then((data) => {
        // only ACTIVE stocks
        setStocks(data.filter((s) => s.status !== "Inactive"));
      })
      .catch(() => { });

    fetch(`${API}/api/ledger/banks`)
      .then((r) => r.json())
      .then(setBanks)
      .catch(() => { });

    fetch(`${API}/api/ledger/report`)
      .then((r) => r.json())
      .then((data) => {
        if (data && data.balances) {
          setBalances(data.balances);
        }
      })
      .catch(() => { });
  }, []);


  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".relative")) {
        setOpenSelect(null);
        setOpenItemSelect(null);
        setOpenBatchSelect(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, []);



  /* 🔹 FETCH SUPPLIERS */
  useEffect(() => {
    fetch(`${API}/api/suppliers`)
      .then((r) => r.json())
      .then(setSuppliers);
  }, []);

  useEffect(() => {
    if (id) {
      fetch(`${API}/api/purchases/${id}`)
        .then((r) => r.json())
        .then((data) => {
          let initialSupName = data.supplierName || "";
          if (initialSupName === "System Generated (Low Stock)") {
            initialSupName = "";
            setSupplierPlaceholder("System Generated (Low Stock)");
          }

          setPurchaseOrderNo(data.purchaseOrderNo || "");
          setForm({
            supplierMongoId: data.supplier || "",
            supplierCode: data.supplierCode || "",
            supplierName: initialSupName,
            supplierPhone: data.supplierPhone || "",
            invoiceNumber: data.invoiceNumber || "",
            invoiceDate: data.invoiceDate ? new Date(data.invoiceDate).toISOString().split("T")[0] : "",
            deliveryDate: data.deliveryDate ? new Date(data.deliveryDate).toISOString().split("T")[0] : "",
          });

          if (data.items && data.items.length > 0) {
            const fetchedItems = data.items.map(it => ({
              ...emptyRow,
              productCode: it.productCode || "",
              medicineName: it.productName || "",
              hsn: it.hsn || "",
              category: it.category || "",
              batchNo: it.batchNumber || "",
              expiryDate: it.expiryDate ? new Date(it.expiryDate).toISOString().split("T")[0] : "",
              unit: it.unit || "",
              unitsPerStrip: it.unitsPerStrip || "",
              stripCount: it.stripCount || "",
              free: it.free || "",
              totalQty: it.totalQty || "",
              purchasePrice: it.purchasePrice || "",
              stripPrice: it.salePrice || "",
              saleRate: it.tabletRate || "",
              mrp: it.mrp || "",
              discount: it.discount || "",
              gst: it.gstPercent || "",
              salesValue: it.salesValue || "",
              gstValue: it.gstValue || "",
              amount: it.totalAmount || ""
            }));
            setItems(fetchedItems.length > 0 ? fetchedItems : [{ ...emptyRow }]);
            setPayment({
              paymentMode: data.paymentMode || "Bank Transfer",
              bankAccountId: data.bankAccountId || "",
              paidAmount: data.paidAmount || data.billAmount || ""
            });
          }
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else {
      fetch(`${API}/api/purchases/next-code`)
        .then((r) => r.json())
        .then((d) => setPurchaseOrderNo(d.nextCode))
        .catch(() => { });
    }
  }, [id]);


  /* 🔹 HANDLE INPUT */
  const set = (key) => (e) =>
    setForm({ ...form, [key]: e.target.value });

  const setNumber = (key) => (e) => {
    let val = e.target.value.replace(/\D/g, "");
    if (val.length > 10) val = val.slice(0, 10);
    setForm({ ...form, [key]: val });
  };

  /* 🔹 SAVE PURCHASE */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      let supplierId = form.supplierMongoId;

      /* 🟢 CREATE SUPPLIER IF NEW */
      if (!supplierId) {
        const res = await fetch(`${API}/api/suppliers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            supplierCode: form.supplierCode,
            supplierName: form.supplierName,
            phone: form.supplierPhone,
          }),
        });

        if (!res.ok)
          throw new Error("Failed to create supplier");

        const newSupplier = await res.json();
        supplierId = newSupplier._id;
      }

      /* 🟢 CREATE PURCHASE (BACKEND LATER) */
      /* 🟢 CREATE OR UPDATE PURCHASE */
      const url = id ? `${API}/api/purchases/${id}` : `${API}/api/purchases`;
      const method = id ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplier: supplierId,

          supplierCode: form.supplierCode,
          supplierName: form.supplierName,
          supplierPhone: form.supplierPhone,

          invoiceNumber: form.invoiceNumber,
          invoiceDate: form.invoiceDate,
          deliveryDate: form.deliveryDate,

          billAmount: grandTotal,
          totalItems: totalItemsCount,

          paymentMode: payment.paymentMode,
          bankAccountId: payment.bankAccountId || null,
          paidAmount: Number(payment.paidAmount) || 0,
          paymentStatus: (Number(payment.paidAmount) || 0) >= grandTotal ? "Paid" : (Number(payment.paidAmount) || 0) > 0 ? "Partial" : "Unpaid",

          items: purchaseItems,
        }),
      });


      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to save purchase");
      }

      await res.json();

      // 🟢 SYNC AMOUNT TO GRN (If a GRN exists for this PO)
      try {
        const grnList = JSON.parse(localStorage.getItem("grnList") || "[]");
        const poNo = purchaseOrderNo; // from component state
        let updated = false;

        const updatedGrnList = grnList.map(grn => {
          if (grn.referencePO === poNo) {
            updated = true;
            return { ...grn, totalAmount: grandTotal };
          }
          return grn;
        });

        if (updated) {
          localStorage.setItem("grnList", JSON.stringify(updatedGrnList));
        }
      } catch (e) {
        console.error("Failed to sync GRN amount:", e);
      }

      // 🟢 SYNC STATUS TO PURCHASE ORDER LIST (Mark as Verified)
      try {
        if (purchaseOrderNo) {
          const API = import.meta.env.VITE_API_URL;
          await fetch(`${API}/api/purchase-orders/po/${purchaseOrderNo}/status`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "Verified" }),
          });
        }
      } catch (e) {
        console.error("Failed to update PO status on backend:", e);
      }

      setToastType("success");
      setToastMsg("Purchase saved successfully!");
      setTimeout(() => {
        nav("/pharmacy/purchase");
      }, 1500);
    } catch (err) {
      setWarningMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  const purchaseItems = items
    .filter(row => row.productCode && row.medicineName)
    .map((row) => ({
      productCode: row.productCode,
      productName: row.medicineName,
      hsn: row.hsn,
      category: row.category,

      batchNumber: row.batchNo,
      expiryDate: row.expiryDate,

      unit: row.unit,
      unitsPerStrip: Number(row.unitsPerStrip || 1),
      stripCount: Number(row.stripCount || 0),
      free: Number(row.free || 0),
      totalQty: Number(row.totalQty),

      purchasePrice: Number(row.purchasePrice), // Cost per strip
      salePrice: Number(row.stripPrice),       // Sale price per strip
      tabletRate: Number(row.saleRate),        // S.PRICE

      mrp: Number(row.mrp),
      discount: Number(row.discount),
      gstPercent: Number(row.gst),

      salesValue: Number(row.salesValue),
      gstValue: Number(row.gstValue),
      totalAmount: Number(row.amount),
    }));

  const totalItemsCount = purchaseItems.length;
  const totalQtyCount = purchaseItems.reduce((acc, item) => acc + item.totalQty, 0);
  const grandTotal = purchaseItems.reduce((acc, item) => acc + item.totalAmount, 0);
  const totalTax = purchaseItems.reduce((acc, item) => acc + item.gstValue, 0);
  const totalDiscount = purchaseItems.reduce((acc, item) => {
    const sv = item.purchasePrice * item.stripCount;
    return acc + ((sv * item.discount) / 100);
  }, 0);
  const subTotal = (grandTotal - totalTax) + totalDiscount;
  const updateItem = (index, keyOrChanges, value) => {
    setItems(prev => {
      const updated = [...prev];
      if (typeof keyOrChanges === 'string') {
        updated[index] = { ...updated[index], [keyOrChanges]: value };
      } else {
        updated[index] = { ...updated[index], ...keyOrChanges };
      }

      const row = updated[index];
      const unitsPerStrip = Number(row.unitsPerStrip || 0);
      const stripCount = Number(row.stripCount || 0);
      const free = Number(row.free || 0);
      const purchasePrice = Number(row.purchasePrice || 0);
      const stripPrice = Number(row.stripPrice || 0);
      const discount = Number(row.discount || 0);
      const gst = Number(row.gst || 0);

      // 🔹 1. TOTAL QTY = (Unit Size * Strip Qty) + Free Units
      const totalQty = (unitsPerStrip * stripCount) + free;
      row.totalQty = totalQty;

      // 🔹 2. S.PRICE (Retail Tablet Price) from Strip Price
      const tabletPrice = unitsPerStrip > 0 ? (stripPrice / unitsPerStrip) : 0;
      row.saleRate = tabletPrice.toFixed(2);

      // 🔹 3. PURCHASE VALUE = Cost per Strip * Strip Count
      const pValue = purchasePrice * stripCount;
      row.salesValue = pValue.toFixed(2); // In purchase terms, this is the basic cost

      // 🔹 4. FINAL AMOUNT (Based on Purchase Cost)
      const taxableValue = pValue * (1 - (discount * 0.01));
      const gstValue = taxableValue * (gst * 0.01);
      const finalAmount = taxableValue + gstValue;

      row.gstValue = gstValue.toFixed(2);
      row.amount = finalAmount.toFixed(2);

      return updated;
    });
  };


  const addRow = () => {
    setItems([...items, { ...emptyRow }]);
  };



  const removeRow = (index) => {
    if (items.length === 1) {
      setItems([{ ...emptyRow }]);
      return;
    }
    setItems(items.filter((_, i) => i !== index));
  };

  const selectProduct = (s) => {
    if (!openItemSelect) return;
    const { row: i } = openItemSelect;

    const latestBatch = (s.batches || []).sort((a, b) => new Date(b.stockedDate) - new Date(a.stockedDate))[0] || {};

    updateItem(i, {
      productCode: s.productCode,
      medicineName: s.productName,
      hsn: s.hsnCode || "",
      category: s.category || "",
      batchNo: latestBatch.batchNumber || "",
      expiryDate: latestBatch.expiryDate ? new Date(latestBatch.expiryDate).toISOString().split("T")[0] : "",
      purchasePrice: latestBatch.purchasePrice || "",
      stripPrice: latestBatch.salesPrice || "",
      mrp: latestBatch.mrp || "",
      gst: latestBatch.gstPercent || "",
      discount: latestBatch.discount || "",
      unitsPerStrip: items[i].unitsPerStrip || s.unitsPerStrip || 1
    });

    setOpenItemSelect(null);

    setTimeout(() => {
      const el = document.getElementById(`batchNumber-${i}`);
      if (el) el.focus();
    }, 100);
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
      {/* HEADER */}
      <div className={theme.pageHeader}>
        <h1 className={theme.pageTitle}>
          {id ? "Edit Purchase" : "Add Purchase"}
        </h1>

        <BackLink to="/pharmacy/purchase">Back to Purchase</BackLink>
      </div>

      <div className="hidden">
        Home » Pharmacy » Add Purchase
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">

        {/* SUPPLIER & INVOICE INFO */}
        <div className="border border-[#e2e8f0] bg-white rounded-sm">
          <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-end">
            <div className="text-sm font-semibold text-gray-700">
              Order Number :
              <span className="ml-2 text-[#2e37a4]">
                {purchaseOrderNo}
              </span>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-5">

            {/* SUPPLIER ID (AUTOCOMPLETE) */}
            <div className="relative">
              <label className={theme.formLabel}>
                Supplier ID
              </label>
              <input
                type="text"
                value={form.supplierCode}
                onChange={(e) => {
                  const text = e.target.value;
                  const match = suppliers.find(s => s.supplierCode === text);

                  if (match) {
                    setForm({
                      ...form,
                      supplierMongoId: match._id,
                      supplierCode: match.supplierCode,
                      supplierName: match.supplierName,
                      supplierPhone: match.phone,
                    });
                    setOpenSelect(null);
                  } else {
                    setForm({
                      ...form,
                      supplierCode: text,
                      supplierMongoId: "",
                      supplierName: "",
                      supplierPhone: "",
                    });
                    if (text.trim()) setOpenSelect("supplierCode");
                    else setOpenSelect(null);
                  }
                }}
                className={theme.formInputGray}
                placeholder="Search ID..."
              />

              {openSelect === "supplierCode" && (
                <div className="absolute w-full mt-1 bg-white border border-gray-200
                                rounded-sm shadow-md z-10 max-h-52 overflow-y-auto">
                  {suppliers
                    .filter((s) =>
                      (s.supplierCode || "")
                        .toLowerCase()
                        .includes(form.supplierCode.toLowerCase())
                    )
                    .map((s) => (
                      <div
                        key={s._id}
                        className="px-3 py-2 hover:bg-gray-50 cursor-pointer"
                        onClick={() => {
                          setForm({
                            ...form,
                            supplierMongoId: s._id,
                            supplierCode: s.supplierCode,
                            supplierName: s.supplierName,
                            supplierPhone: s.phone,
                          });
                          setOpenSelect(null);
                        }}
                      >
                        <div className="font-medium">{s.supplierCode}</div>
                        <div className="text-xs text-gray-500">{s.supplierName}</div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* SUPPLIER NAME (AUTOCOMPLETE) */}
            {/* ========== Supplier Name ========== */}
            <div className="relative">
              <label className={theme.formLabel}>
                Supplier Name <span className="text-red-500">*</span>
              </label>

              <input
                type="text"
                value={form.supplierName}
                onChange={(e) => {
                  const text = e.target.value;

                  setForm({
                    ...form,
                    supplierName: text,
                    supplierMongoId: "",
                    supplierPhone: "",
                    supplierCode: "",
                  });

                  if (text.trim()) setOpenSelect("supplier");
                  else setOpenSelect(null);
                }}
                className={theme.formInputGray}
                placeholder={supplierPlaceholder}
              />

              {/* Dropdown */}
              {openSelect === "supplier" && (
                <div className="absolute w-full mt-1 bg-white border border-gray-200
                    rounded-sm shadow-md z-10 max-h-52 overflow-y-auto">

                  {suppliers
                    .filter((s) => {
                      const q = form.supplierName.toLowerCase();
                      return (
                        (s.supplierName || "").toLowerCase().includes(q) ||
                        (s.supplierCode || "").toLowerCase().includes(q) ||
                        (s.phone || "").includes(q)
                      );
                    })
                    .map((s) => (
                      <div
                        key={s._id}
                        className="px-3 py-2 hover:bg-gray-50 cursor-pointer"
                        onClick={() => {
                          setForm({
                            ...form,
                            supplierMongoId: s._id,
                            supplierCode: s.supplierCode,
                            supplierName: s.supplierName,
                            supplierPhone: s.phone,
                          });
                          setOpenSelect(null);
                        }}
                      >
                        <div className="font-medium">{s.supplierName}</div>
                        <div className="text-xs text-gray-500">
                          {s.phone || "No phone"}
                        </div>
                      </div>
                    ))}

                  {/* No suppliers */}
                  {suppliers.filter((s) =>
                    s.supplierName
                      .toLowerCase()
                      .includes(form.supplierName.toLowerCase())
                  ).length === 0 && (
                      <div className="px-3 py-2 text-gray-500 text-sm">
                        New supplier will be created
                      </div>
                    )}
                </div>
              )}
            </div>


            {/* SUPPLIER PHONE (AUTOCOMPLETE) */}
            <div className="relative">
              <label className={theme.formLabel}>
                Supplier Phone
              </label>
              <input
                type="text"
                value={form.supplierPhone}
                onChange={(e) => {
                  let text = e.target.value;
                  const match = suppliers.find(s => s.phone === text || s.supplierName?.toLowerCase() === text.toLowerCase());

                  if (match) {
                    setForm({
                      ...form,
                      supplierMongoId: match._id,
                      supplierCode: match.supplierCode,
                      supplierName: match.supplierName,
                      supplierPhone: match.phone,
                    });
                    setOpenSelect(null);
                  } else {
                    setForm({
                      ...form,
                      supplierPhone: text,
                      supplierMongoId: "",
                      supplierName: "",
                      supplierCode: nextSupplierCode,
                    });
                    if (text.trim()) setOpenSelect("supplierPhone");
                    else setOpenSelect(null);
                  }
                }}
                className={theme.formInputGray}
                placeholder="Search phone..."
              />

              {openSelect === "supplierPhone" && (
                <div className="absolute w-full mt-1 bg-white border border-gray-200
                                rounded-sm shadow-md z-10 max-h-52 overflow-y-auto">
                  {suppliers
                    .filter((s) => {
                      const q = form.supplierPhone.toLowerCase();
                      return (
                        (s.phone || "").toLowerCase().includes(q) ||
                        (s.supplierName || "").toLowerCase().includes(q) ||
                        (s.supplierCode || "").toLowerCase().includes(q)
                      );
                    })
                    .map((s) => (
                      <div
                        key={s._id}
                        className="px-3 py-2 hover:bg-gray-50 cursor-pointer"
                        onClick={() => {
                          setForm({
                            ...form,
                            supplierMongoId: s._id,
                            supplierCode: s.supplierCode,
                            supplierName: s.supplierName,
                            supplierPhone: s.phone,
                          });
                          setOpenSelect(null);
                        }}
                      >
                        <div className="font-medium">{s.supplierName}</div>
                        <div className="text-xs text-gray-500">{s.phone}</div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div>
              <label className={theme.formLabel}>
                Invoice Number
              </label>
              <input
                value={form.invoiceNumber}
                onChange={set("invoiceNumber")}
                className={theme.formInputGray}
              />
            </div>

            <div>
              <label className={theme.formLabel}>
                Invoice Date
              </label>
              <input
                type="date"
                value={form.invoiceDate}
                onChange={set("invoiceDate")}
                className={`${theme.formInputGray} [appearance:none] [&::-webkit-calendar-picker-indicator]:hidden`}
              />
            </div>

            <div>
              <label className={theme.formLabel}>
                Delivery Date
              </label>
              <input
                type="date"
                value={form.deliveryDate}
                onChange={set("deliveryDate")}
                className={`${theme.formInputGray} [appearance:none] [&::-webkit-calendar-picker-indicator]:hidden`}
              />
            </div>
          </div>
        </div>

        {/* ================= PURCHASE ITEMS TABLE ================= */}
        {/* ================= PURCHASE ITEMS TABLE ================= */}
        <div className="overflow-x-auto border border-[#e2e8f0] rounded-sm bg-white">
          <table className="min-w-full text-sm text-gray-700 border-collapse">
            <thead className="bg-white border-b border-gray-200">
              <tr>
                {[
                  { label: "PRO CODE", width: "w-20" },
                  { label: "MED NAME", width: "w-40" },
                  { label: "HSN CODE", width: "w-16" },
                  { label: "CATEGORY", width: "w-20" },
                  { label: "BATCH", width: "w-20" },
                  { label: "EXP DATE", width: "w-28" },
                  { label: "GST %", width: "w-12" },
                  { label: "UNITS", width: "w-24" },
                  { label: "STRIP QTY", width: "w-16" },
                  { label: "FREE", width: "w-12" },
                  { label: "T-QUANTITY", width: "w-16" },
                  { label: "MRP", width: "w-16" },
                  { label: "PURCHASE RATE", width: "w-24" },
                  { label: "P. STRIP", width: "w-24" },
                  { label: "S.PRICE", width: "w-16" },
                  { label: "S.VALUE", width: "w-24" },
                  { label: "GST VALE", width: "w-24" },
                  { label: "DIS %", width: "w-12" },
                  { label: "AMOUNT", width: "w-24" },
                  { label: "", width: "w-8" }
                ].map((h) => (
                  <th
                    key={h.label}
                    className={`px-1 py-2 text-center border-r border-gray-200 whitespace-nowrap text-[10px] font-bold uppercase tracking-tighter ${h.width}`}
                  >
                    {h.label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200">
              {items.map((row, i) => (
                <tr key={i}>
                  {/* Product CODE */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.productCode}
                      onChange={(e) => {
                        const val = e.target.value;
                        const match = stocks.find((s) => s.productCode === val);
                        if (match) {
                          const latestBatch = (match.batches || []).sort((a, b) => new Date(b.stockedDate) - new Date(a.stockedDate))[0] || {};
                          updateItem(i, {
                            productCode: val,
                            medicineName: match.productName,
                            hsn: match.hsnCode || "",
                            category: match.category || "",
                            batchNo: latestBatch.batchNumber || "",
                            expiryDate: latestBatch.expiryDate ? new Date(latestBatch.expiryDate).toISOString().split("T")[0] : "",
                            purchasePrice: latestBatch.purchasePrice || "",
                            stripPrice: latestBatch.salesPrice || "",
                            mrp: latestBatch.mrp || "",
                            gst: latestBatch.gstPercent || "",
                            discount: latestBatch.discount || "",
                            unitsPerStrip: row.unitsPerStrip || match.unitsPerStrip || 1
                          });
                          setTimeout(() => {
                            const el = document.getElementById(`batchNumber-${i}`);
                            if (el) el.focus();
                          }, 100);
                        } else {
                          updateItem(i, { productCode: val });
                        }
                      }}
                      className="w-full h-8 px-1 text-center bg-transparent outline-none border-0 text-xs"
                    />
                  </td>

                  {/* MEDICINE NAME */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.medicineName}
                      onFocus={() => setOpenItemSelect({ row: i, field: "medicineName" })}
                      onBlur={() => setOpenItemSelect(null)}
                      onChange={(e) => {
                        const val = e.target.value;
                        const match = stocks.find((s) => (s.productName || "").toLowerCase() === val.toLowerCase());
                        if (match) {
                          const latestBatch = (match.batches || []).sort((a, b) => new Date(b.stockedDate) - new Date(a.stockedDate))[0] || {};
                          updateItem(i, {
                            medicineName: val,
                            productCode: match.productCode,
                            hsn: match.hsnCode || "",
                            category: match.category || "",
                            batchNo: latestBatch.batchNumber || "",
                            expiryDate: latestBatch.expiryDate ? new Date(latestBatch.expiryDate).toISOString().split("T")[0] : "",
                            purchasePrice: latestBatch.purchasePrice || "",
                            stripPrice: latestBatch.salesPrice || "",
                            mrp: latestBatch.mrp || "",
                            gst: latestBatch.gstPercent || "",
                            discount: latestBatch.discount || "",
                            unitsPerStrip: row.unitsPerStrip || match.unitsPerStrip || 1
                          });
                          setTimeout(() => {
                            const el = document.getElementById(`batchNumber-${i}`);
                            if (el) el.focus();
                          }, 100);
                        } else {
                          updateItem(i, { medicineName: val });
                        }

                        const hasMatches = stocks.some(s => 
                          (s.productCode || "").toLowerCase().includes(val.toLowerCase()) ||
                          (s.productName || "").toLowerCase().includes(val.toLowerCase()) ||
                          (s.genericName || "").toLowerCase().includes(val.toLowerCase())
                        );

                        if (val.trim().length > 0 && !hasMatches) {
                          setOpenItemSelect(null);
                        } else {
                          setOpenItemSelect({ row: i, field: "medicineName" });
                        }
                      }}
                      className="w-full h-8 px-1 text-left bg-transparent outline-none border-0 text-xs truncate"
                    />
                  </td>

                  {/* HSN CODE */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.hsn}
                      onChange={(e) => updateItem(i, "hsn", e.target.value)}
                      className="w-full h-8 px-1 text-center bg-transparent outline-none border-0 text-xs"
                    />
                  </td>

                  {/* CATEGORY */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.category}
                      onChange={(e) => updateItem(i, "category", e.target.value)}
                      className="w-full h-8 px-1 text-center bg-transparent outline-none border-0 text-xs"
                    />
                  </td>

                  {/* BATCH NUMBER */}
                  <td className="border-r border-gray-200">
                    <div className="relative">
                      <input
                        id={`batchNumber-${i}`}
                        value={row.batchNo}
                        onFocus={() => {
                          const p = stocks.find(s => s.productCode === row.productCode);
                          if (p && p.batches && p.batches.some(b => b.batchNumber && b.batchNumber.trim() !== "")) {
                            setOpenBatchSelect({ row: i, product: p });
                          }
                        }}
                        onBlur={() => setOpenBatchSelect(null)}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          let changes = { batchNo: val };

                          if (row.productCode && val.trim().length > 0) {
                            const product = stocks.find(s => s.productCode === row.productCode);
                            let hasMatches = true;
                            
                            if (product && product.batches) {
                              const match = product.batches.find(b => b.batchNumber === val);
                              if (match) {
                                if (match.expiryDate) changes.expiryDate = match.expiryDate.split("T")[0];
                                if (match.mrp) changes.mrp = match.mrp;
                                if (match.salesPrice) changes.stripPrice = match.salesPrice;
                                if (match.gstPercent) changes.gst = match.gstPercent;
                                if (match.purchasePrice) changes.purchasePrice = match.purchasePrice;
                                // Preserve existing unit and stripCount from PO
                                if (!row.unit && product.unit) changes.unit = product.unit;
                                if (!row.unitsPerStrip && product.unitsPerStrip) changes.unitsPerStrip = product.unitsPerStrip;

                                const ups = row.unitsPerStrip || product.unitsPerStrip || 1;
                                if (!row.stripCount && match.quantity && ups > 0) {
                                  changes.stripCount = (match.quantity / ups).toFixed(0);
                                }

                                if (match.salesPrice && ups > 0) {
                                  changes.saleRate = (match.salesPrice / ups).toFixed(2);
                                }
                              }
                              
                              hasMatches = product.batches.some(b => b.batchNumber && b.batchNumber.trim() !== "" && b.batchNumber.toLowerCase().includes(val.toLowerCase()));
                            }
                            
                            if (!hasMatches) {
                              setOpenBatchSelect(null);
                            } else if (product && product.batches && product.batches.some(b => b.batchNumber && b.batchNumber.trim() !== "")) {
                              setOpenBatchSelect({ row: i, product });
                            }
                          } else if (row.productCode && val.trim().length === 0) {
                            const product = stocks.find(s => s.productCode === row.productCode);
                            if (product && product.batches && product.batches.some(b => b.batchNumber && b.batchNumber.trim() !== "")) {
                              setOpenBatchSelect({ row: i, product });
                            }
                          }
                          updateItem(i, changes);
                        }}
                        className="w-full h-8 px-1 text-center bg-transparent outline-none border-0 uppercase font-semibold text-xs"
                        autoComplete="off"
                        required
                      />
                    </div>
                  </td>

                  {/* EXP DATE */}
                  <td className="border-r border-gray-200">
                    <input
                      type="date"
                      value={row.expiryDate}
                      onChange={(e) => updateItem(i, { expiryDate: e.target.value })}
                      className="w-full h-8 px-1 text-center bg-transparent outline-none border-0 text-xs [appearance:none] [&::-webkit-calendar-picker-indicator]:hidden"
                      required
                    />
                  </td>

                  {/* GST % */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.gst}
                      onChange={(e) => updateItem(i, { gst: e.target.value.replace(/[^0-9.]/g, "") })}
                      className="w-full h-8 px-1 text-center bg-transparent outline-none border-0 text-xs"
                      required
                    />
                  </td>

                  {/* UNITS */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.unit}
                      onChange={(e) => {
                        const val = e.target.value;
                        const numMatch = val.match(/\d+/);
                        const ups = numMatch ? Number(numMatch[0]) : (row.unitsPerStrip || 1);
                        updateItem(i, { unit: val, unitsPerStrip: ups });
                      }}
                      className="w-full h-8 px-1 text-center bg-transparent outline-none border-0 text-xs"
                      placeholder="Unit"
                      required
                    />
                  </td>

                  {/* STRIP QTY */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.stripCount}
                      onChange={(e) => updateItem(i, { stripCount: e.target.value.replace(/\D/g, "") })}
                      className="w-full h-8 px-1 text-center bg-transparent outline-none border-0 text-xs"
                      required
                    />
                  </td>

                  {/* FREE */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.free}
                      onChange={(e) => updateItem(i, { free: e.target.value.replace(/\D/g, "") })}
                      className="w-full h-8 px-1 text-center bg-transparent outline-none border-0 text-xs"
                    />
                  </td>

                  {/* T-QUANTITY */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.totalQty}
                      readOnly
                      className="w-full h-8 px-1 text-center bg-gray-50/30 outline-none border-0 font-semibold text-xs"
                      required
                    />
                  </td>

                  {/* MRP */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.mrp}
                      onChange={(e) => updateItem(i, { mrp: e.target.value.replace(/[^0-9.]/g, "") })}
                      className="w-full h-8 px-1 text-center bg-transparent outline-none border-0 text-xs"
                      required
                    />
                  </td>

                  {/* PURCHASE RATE (Purchase Price per Strip) */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.purchasePrice}
                      onChange={(e) => updateItem(i, { purchasePrice: e.target.value.replace(/[^0-9.]/g, "") })}
                      className="w-full h-8 px-1 text-center bg-transparent outline-none border-0 font-medium text-xs text-[#2e37a4]"
                      required
                    />
                  </td>

                  {/* P. STRIP (Sale Price per Strip) */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.stripPrice}
                      onChange={(e) => updateItem(i, { stripPrice: e.target.value.replace(/[^0-9.]/g, "") })}
                      className="w-full h-8 px-1 text-center bg-gray-50 outline-none border-0 font-bold text-xs"
                      required
                    />
                  </td>

                  {/* S.PRICE (Tablet Price) */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.saleRate}
                      readOnly
                      className="w-full h-8 px-1 text-center bg-gray-50/20 outline-none border-0 font-semibold text-[10px] text-gray-500"
                      required
                    />
                  </td>

                  {/* S.VALUE */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.salesValue}
                      readOnly
                      className="w-full h-8 px-1 text-center bg-emerald-50/10 outline-none border-0 font-bold text-xs text-emerald-700"
                      required
                    />
                  </td>

                  {/* GST VALE (Amount) */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.gstValue}
                      readOnly
                      className="w-full h-8 px-1 text-center bg-orange-50/10 outline-none border-0 font-bold text-xs text-orange-600"
                      required
                    />
                  </td>

                  {/* DIS % */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.discount}
                      onChange={(e) => updateItem(i, { discount: e.target.value.replace(/[^0-9.]/g, "") })}
                      className="w-full h-8 px-1 text-center bg-transparent outline-none border-0 text-xs"
                    />
                  </td>

                  {/* AMOUNT */}
                  <td className="border-r border-gray-200">
                    <input
                      value={row.amount}
                      readOnly
                      className="w-full h-8 px-1 text-center bg-transparent outline-none font-bold text-xs"
                      required
                    />
                  </td>

                  {/* ACTION */}
                  <td className="text-center">
                    <button
                      type="button"
                      onClick={() => removeRow(i)}
                      className="text-red-500 px-2 text-lg hover:text-red-700 transition-colors"
                      title="Remove Row"
                    >
                      🗑
                    </button>
                  </td>

                </tr>
              ))}

            </tbody>
          </table>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={addRow}
            className={theme.btnOutline}
          >
            + Add Medicine Row
          </button>
        </div>

        {/* ================= SEARCH RESULTS PANEL (BELOW TABLE) ================= */}
        {openItemSelect && openItemSelect.field === "medicineName" && (
          <div className="mt-4 mb-6 border border-gray-200 rounded-sm bg-white overflow-hidden shadow-lg animate-in fade-in slide-in-from-top-2">
            <div className="bg-[#2e37a4] px-4 py-2 text-white text-sm font-bold flex justify-between items-center">
              <span>SELECT MEDICINE FOR ROW {openItemSelect.row + 1}</span>
              <button
                onClick={() => setOpenItemSelect(null)}
                className="bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded text-xs"
              >
                Close
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto text-gray-800">
              {stocks
                .filter((s) => {
                  const row = items[openItemSelect.row];
                  const field = openItemSelect.field;
                  const q = (row[field] || "").toLowerCase();
                  if (!q.trim()) return false;

                  return (
                    (s.productCode || "").toLowerCase().includes(q) ||
                    (s.productName || "").toLowerCase().includes(q) ||
                    (s.genericName || "").toLowerCase().includes(q)
                  );
                })
                .map((s) => (
                  <div
                    key={s._id}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectProduct(s);
                    }}
                    className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 flex justify-between items-center group relative"
                  >
                    <div className="flex-1">
                      <div className="font-bold text-gray-800 group-hover:text-[#2e37a4] transition-colors flex items-center gap-2">
                        {s.productName}
                        <span className="opacity-0 group-hover:opacity-100 text-[10px] bg-[#f0f4ff] text-[#2e37a4] px-1 rounded transition-opacity">
                          Click to Select
                        </span>
                      </div>
                      <div className="text-xs text-[#2e37a4] font-medium">
                        {s.productCode} {s.hsnCode && `| HSN: ${s.hsnCode}`}
                      </div>
                      <div className="text-[10px] text-gray-400 italic">
                        {s.genericName}
                      </div>
                      <div className="text-[10px] text-gray-500 font-medium mt-1">
                        Batches: {s.batches && s.batches.filter(b => b.batchNumber && b.batchNumber.trim() !== "").length > 0 ? Array.from(new Set(s.batches.filter(b => b.batchNumber && b.batchNumber.trim() !== "").map(b => b.batchNumber))).join(', ') : "None"}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-green-600">
                        STOCK: {(s.batches || []).reduce((acc, b) => acc + Number(b.quantity || 0), 0)}
                      </div>
                      <div className="text-[10px] text-gray-400">{s.category}</div>
                    </div>
                  </div>
                ))}

              {stocks.filter(s => {
                const row = items[openItemSelect.row];
                const field = openItemSelect.field;
                const q = (row[field] || "").toLowerCase();
                return (
                  (s.productCode || "").toLowerCase().includes(q) ||
                  (s.productName || "").toLowerCase().includes(q) ||
                  (s.genericName || "").toLowerCase().includes(q)
                );
              }).length === 0 && (
                  <div className="p-8 text-center text-gray-500 italic">
                    No matching products found. Keep typing...
                  </div>
                )}
            </div>
          </div>
        )}

        {/* ================= BATCH SEARCH RESULTS PANEL (MIRRORS PRODUCT UI) ================= */}
        {openBatchSelect && (
          <div className="mt-4 mb-6 border border-gray-200 rounded-sm bg-white overflow-hidden shadow-lg animate-in fade-in slide-in-from-top-2">
            <div className="bg-[#2e37a4] px-4 py-2 text-white text-sm font-bold flex justify-between items-center">
              <span>SELECT EXISTING BATCH FOR {openBatchSelect.product.productName.toUpperCase()}</span>
              <button
                onClick={() => setOpenBatchSelect(null)}
                className="bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded text-xs"
              >
                Close
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto text-gray-800">
              {Array.from(
                new Map(
                  (openBatchSelect.product.batches || [])
                    .filter(b => b.batchNumber && b.batchNumber.trim() !== "" && b.batchNumber.toLowerCase().includes((items[openBatchSelect.row].batchNo || "").toLowerCase()))
                    .map(b => [b.batchNumber, b])
                ).values()
              ).map((b, idx) => (
                  <div
                    key={idx}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      const product = openBatchSelect.product;
                      const changes = {
                        batchNo: b.batchNumber,
                        expiryDate: b.expiryDate ? b.expiryDate.split("T")[0] : "",
                        mrp: b.mrp || "",
                        stripPrice: b.salesPrice || "",
                        gst: b.gstPercent || "",
                        purchasePrice: b.purchasePrice || "",
                      };
                      const row = items[openBatchSelect.row];
                      if (!row.unit && product.unit) changes.unit = product.unit;
                      if (!row.unitsPerStrip && product.unitsPerStrip) changes.unitsPerStrip = product.unitsPerStrip;

                      const ups = row.unitsPerStrip || product.unitsPerStrip || 1;
                      if (!row.stripCount && b.quantity && ups > 0) {
                        changes.stripCount = (b.quantity / ups).toFixed(0);
                      }
                      if (b.salesPrice && ups > 0) {
                        changes.saleRate = (b.salesPrice / ups).toFixed(2);
                      }
                      updateItem(openBatchSelect.row, changes);
                      setOpenBatchSelect(null);
                    }}
                    className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 flex justify-between items-center group relative"
                  >
                    <div className="flex-1">
                      <div className="font-bold text-gray-800 group-hover:text-[#2e37a4] transition-colors flex items-center gap-2">
                        BATCH: {b.batchNumber}
                        <span className="opacity-0 group-hover:opacity-100 text-[10px] bg-[#f0f4ff] text-[#2e37a4] px-1 rounded transition-opacity">
                          Click to Select
                        </span>
                      </div>
                      <div className="text-xs text-[#2e37a4] font-medium mt-1">
                        MRP: ₹{(b.mrp || 0).toFixed(2)} | Expiry: {b.expiryDate ? new Date(b.expiryDate).toLocaleDateString("en-GB", { month: "short", year: "2-digit" }) : 'N/A'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-green-600">
                        AVAILABLE: {b.quantity} UNITS
                      </div>
                      <div className="text-[10px] text-gray-400">Rate: ₹{(b.salesPrice || 0).toFixed(2)} / Strip</div>
                    </div>
                  </div>
                ))}

              {(!openBatchSelect.product.batches ||
                openBatchSelect.product.batches.filter(b => b.batchNumber && b.batchNumber.trim() !== "" && b.batchNumber.toLowerCase().includes((items[openBatchSelect.row].batchNo || "").toLowerCase())).length === 0) && (
                  <div className="p-8 text-center text-gray-500 italic">
                    No matching batches found for this medicine.
                  </div>
                )}
            </div>
          </div>
        )}


        {/* ================= SUMMARY & PAYMENT CARDS ================= */}
        <div className="flex justify-end gap-6">
          {/* PAYMENT CARD */}
          <div className="w-80 bg-white border border-[#e2e8f0] rounded-sm overflow-hidden shadow-sm">
            <div className="bg-white px-4 py-2 border-b border-gray-200 font-semibold text-gray-800">
              Payment Details
            </div>
            <div className="p-4 space-y-4 text-sm">
              <div>
                <label className={theme.formLabel}>Amount Paid</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₹</span>
                  <input
                    type="number"
                    value={payment.paidAmount}
                    onChange={(e) => setPayment(p => ({ ...p, paidAmount: e.target.value }))}
                    className={`${theme.formInputGray} pl-7`}
                    placeholder={grandTotal.toFixed(2)}
                  />
                </div>
              </div>

              <div>
                <label className={theme.formLabel}>Payment Mode</label>
                <select
                  value={payment.paymentMode}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPayment(p => ({ ...p, paymentMode: val, bankAccountId: val === "Cash" ? "" : p.bankAccountId }));
                  }}
                  className={theme.formInputGray}
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                  <option value="UPI">UPI</option>
                  <option value="Cheque">Cheque</option>
                </select>
                {payment.paymentMode === "Cash" && balances && (
                  <div className="text-[10px] text-gray-500 mt-1 font-medium">
                    Available: <span className={balances.cash.closing >= 0 ? "text-green-600" : "text-red-500"}>₹ {balances.cash.closing.toFixed(2)}</span>
                  </div>
                )}
              </div>

              {payment.paymentMode !== "Cash" && (
                <div>
                  <label className={theme.formLabel}>Bank Account</label>
                  <select
                    value={payment.bankAccountId}
                    onChange={(e) => setPayment(p => ({ ...p, bankAccountId: e.target.value }))}
                    className={theme.formInputGray}
                    required={Number(payment.paidAmount) > 0}
                  >
                    <option value="">-- Select Bank --</option>
                    {banks.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.bankName} - {b.accountNumber.slice(-4)}
                      </option>
                    ))}
                  </select>
                  {payment.bankAccountId && banks.length > 0 && (
                    <div className="text-[10px] text-gray-500 mt-1 font-medium">
                      Available: <span className={(banks.find(b => b._id === payment.bankAccountId)?.currentBalance || 0) >= 0 ? "text-green-600" : "text-red-500"}>
                        ₹ {(banks.find(b => b._id === payment.bankAccountId)?.currentBalance || 0).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* SUMMARY CARD */}
          <div className="w-80 bg-white border border-[#e2e8f0] rounded-sm overflow-hidden shadow-sm h-fit">
            <div className="bg-white px-4 py-2 border-b border-gray-200 font-semibold text-gray-800">
              Purchase Summary
            </div>
            <div className="p-4 space-y-3 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Total Items :</span>
                <span className="font-semibold text-gray-800">{totalItemsCount}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Sub Total :</span>
                <span>₹ {subTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Total Discount :</span>
                <span className="text-red-500">- ₹ {totalDiscount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600 border-b border-dashed pb-2">
                <span>Total Tax (GST) :</span>
                <span className="text-green-600">+ ₹ {totalTax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-[#2e37a4] pt-1">
                <span>Grand Total :</span>
                <span>₹ {grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* BUTTONS */}
        <div className="flex justify-end gap-3 mt-8">
          <Link
            to="/pharmacy/purchase"
            className={theme.btnCancel}
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className={`${theme.btnPrimary} disabled:opacity-50`}
          >
            {saving ? "Saving..." : "Save Purchase"}
          </button>
        </div>
      </form>

      {warningMessage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[200] p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden text-center p-6">
            <div className="text-red-500 text-5xl mx-auto mb-4 flex justify-center">
              <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 512 512" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M504 256c0 136.997-111.043 248-248 248S8 392.997 8 256C8 119.083 119.043 8 256 8s248 111.083 248 248zm-248 50c-25.405 0-46 20.595-46 46s20.595 46 46 46 46-20.595 46-46-20.595-46-46-46zm-43.673-165.346l7.418 136c.347 6.364 5.609 11.346 11.982 11.346h48.546c6.373 0 11.635-4.982 11.982-11.346l7.418-136c.375-6.874-5.098-12.654-11.982-12.654h-63.383c-6.884 0-12.356 5.78-11.981 12.654z"></path></svg>
            </div>
            <h2 className="text-xl font-bold text-gray-800 mb-2">Insufficient Balance</h2>
            <p className="text-gray-600 text-sm mb-6">{warningMessage}</p>
            <button
              onClick={() => setWarningMessage("")}
              className="bg-red-500 text-white font-bold py-2 px-6 rounded-xl w-full hover:bg-red-600 transition-colors"
            >
              Okay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
