import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { HiArrowLeft, HiPrinter, HiPlus, HiTrash, HiSearch, HiRefresh } from "react-icons/hi";
import { LuFileText, LuReceiptText } from "react-icons/lu";
import { theme } from "../../styles/theme";
import BackLink from "../../components/BackLink";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

const EMPTY_ITEM = {
  productId: "", productCode: "", productName: "", category: "", batchNumber: "",
  expiryDate: "", unit: "", mrp: 0, salesPrice: 0, gstPercent: 0,
  quantity: 1, taxableAmt: 0, gstAmt: 0, totalAmt: 0,
  stockType: "billable",
};

function calcItem(it) {
  const qty = Number(it.quantity) || 0;
  const price = Number(it.salesPrice) || 0;
  const gstPct = Number(it.gstPercent) || 0;
  const taxable = qty * price;
  const gstAmt = (taxable * gstPct) / 100;
  const total = taxable + gstAmt;
  return { ...it, taxableAmt: taxable, gstAmt, totalAmt: total };
}

const formatQty = (totalQty, ups) => {
  if (!totalQty) return "0";
  if (!ups || ups <= 1) return `${totalQty}`;

  const strips = Math.floor(totalQty / ups);
  const units = totalQty % ups;

  let parts = [];
  if (strips > 0) parts.push(`${strips} Strip${strips > 1 ? "s" : ""}`);
  if (units > 0) parts.push(`${units} Unit${units > 1 ? "s" : ""}`);

  return parts.length > 0 ? parts.join(" ") : "0";
};

export default function SalesBill() {
  // Clear daily temp saves if date has changed
  const todayStr = new Date().toDateString();
  const savedDate = localStorage.getItem("sb_save_date");
  if (!savedDate) {
    localStorage.setItem("sb_save_date", todayStr);
  } else if (savedDate !== todayStr) {
    localStorage.removeItem("sb_items");
    localStorage.removeItem("sb_search");
    localStorage.removeItem("sb_patient");
    localStorage.removeItem("sb_payment");
    localStorage.removeItem("sb_billDiscount");
    localStorage.removeItem("sb_tempSaves");
    localStorage.removeItem("sb_activeTab");
    localStorage.removeItem("sb_sessions");
    localStorage.setItem("sb_save_date", todayStr);
  }

  const [stocks, setStocks] = useState([]);
  const [banks, setBanks] = useState([]);
  const [bills, setBills] = useState([]);
  const [summary, setSummary] = useState({ totalRevenue: 0, billsCount: 0 });
  const [items, setItems] = useState(() => {
    const s = localStorage.getItem("sb_items");
    return s ? JSON.parse(s) : [{ ...EMPTY_ITEM }];
  });
  const [search, setSearch] = useState(() => {
    const s = localStorage.getItem("sb_search");
    return s ? JSON.parse(s) : [""];
  });
  const [suggestions, setSugg] = useState(() => {
    const s = localStorage.getItem("sb_search");
    return s ? JSON.parse(s).map(() => null) : [null];
  });
  const [activeRow, setActiveRow] = useState(null);
  const [patient, setPatient] = useState(() => {
    const s = localStorage.getItem("sb_patient");
    return s ? JSON.parse(s) : { patientName: "", patientAge: "", patientMobile: "" };
  });
  const [payment, setPayment] = useState(() => {
    const s = localStorage.getItem("sb_payment");
    return s ? JSON.parse(s) : { mode: "Cash", amountPaid: "", cashAmount: "", upiAmount: "", bankAccountId: "" };
  });
  const [billDiscount, setBillDiscount] = useState(() => {
    const s = localStorage.getItem("sb_billDiscount");
    return s ? JSON.parse(s) : "";
  });
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");
  const [printBill, setPrintBill] = useState(null);
  const [view, setView] = useState("new"); // "new" | "history"
  const [tempSaves, setTempSaves] = useState(() => {
    const s = localStorage.getItem("sb_tempSaves");
    return s ? JSON.parse(s) : [1];
  });
  const [activeTab, setActiveTab] = useState(() => {
    const s = localStorage.getItem("sb_activeTab");
    return s ? JSON.parse(s) : 1;
  });
  const [sessions, setSessions] = useState(() => {
    const s = localStorage.getItem("sb_sessions");
    return s ? JSON.parse(s) : {};
  });
  
  useEffect(() => {
    localStorage.setItem("sb_items", JSON.stringify(items));
    localStorage.setItem("sb_search", JSON.stringify(search));
    localStorage.setItem("sb_patient", JSON.stringify(patient));
    localStorage.setItem("sb_payment", JSON.stringify(payment));
    localStorage.setItem("sb_billDiscount", JSON.stringify(billDiscount));
    localStorage.setItem("sb_tempSaves", JSON.stringify(tempSaves));
    localStorage.setItem("sb_activeTab", JSON.stringify(activeTab));
    localStorage.setItem("sb_sessions", JSON.stringify(sessions));
  }, [items, search, patient, payment, billDiscount, tempSaves, activeTab, sessions]);
  const printRef = useRef();
  const suggRefs = useRef([]);
  const location = useLocation();
  const navigate = useNavigate();

  const switchTab = (newTabId) => {
    if (activeTab === newTabId) return;
    const updatedSessions = {
      ...sessions,
      [activeTab]: { items, search, patient, payment, billDiscount }
    };
    setSessions(updatedSessions);
    setActiveTab(newTabId);

    const targetSession = updatedSessions[newTabId];
    setItems(targetSession?.items || [{ ...EMPTY_ITEM }]);
    setSearch(targetSession?.search || [""]);
    setSugg(targetSession?.search ? targetSession.search.map(() => null) : [null]);
    setPatient(targetSession?.patient || { patientName: "", patientAge: "", patientMobile: "" });
    setPayment(targetSession?.payment || { mode: "Cash", amountPaid: "" });
    setBillDiscount(targetSession?.billDiscount || "");
  };

  const addTab = () => {
    const newId = tempSaves.length > 0 ? Math.max(...tempSaves) + 1 : 1;
    setTempSaves(prev => [...prev, newId]);
    switchTab(newId);
  };

  const deleteTab = (idToDelete, e) => {
    e.stopPropagation();
    const newTabs = tempSaves.filter(n => n !== idToDelete);

    const updatedSessions = { ...sessions };
    delete updatedSessions[idToDelete];
    setSessions(updatedSessions);

    if (newTabs.length === 0) {
      setTempSaves([1]);
      setActiveTab(1);
      setItems([{ ...EMPTY_ITEM }]);
      setSearch([""]);
      setSugg([null]);
      setPatient({ patientName: "", patientAge: "", patientMobile: "" });
      setPayment({ mode: "Cash", amountPaid: "" });
      setBillDiscount("");
    } else {
      setTempSaves(newTabs);
      if (activeTab === idToDelete) {
        const fallbackId = newTabs[newTabs.length - 1];
        setActiveTab(fallbackId);

        const targetSession = updatedSessions[fallbackId];
        setItems(targetSession?.items || [{ ...EMPTY_ITEM }]);
        setSearch(targetSession?.search || [""]);
        setSugg(targetSession?.search ? targetSession.search.map(() => null) : [null]);
        setPatient(targetSession?.patient || { patientName: "", patientAge: "", patientMobile: "" });
        setPayment(targetSession?.payment || { mode: "Cash", amountPaid: "" });
        setBillDiscount(targetSession?.billDiscount || "");
      }
    }
  };

  const stateRef = useRef();
  useEffect(() => {
    stateRef.current = { items, search, patient, payment, billDiscount, activeTab, tempSaves, sessions };
  });

  // Handle incoming data from Prescriptions page
  useEffect(() => {
    if (location.state && location.state.patient && stocks.length > 0) {
      const { patient: pData, prescriptions } = location.state;

      const newPatient = {
        patientName: pData.patientName || "",
        patientAge: pData.patientAge || "",
        patientMobile: pData.patientMobile || "",
        patientId: pData.patientId || "",
        appointmentId: pData.appointmentId || "",
        ipNumber: pData.ipNumber || ""
      };

      let newItems = [{ ...EMPTY_ITEM }];
      if (prescriptions && prescriptions.length > 0) {
        newItems = prescriptions.map(pres => {
          const match = stocks.find(s => s.productName.toLowerCase() === pres.medicineName.toLowerCase());
          if (match) {
            let upd;
            if (match.stockType === "non-billable") {
              upd = calcItem({
                ...EMPTY_ITEM,
                productId: match._id,
                productCode: match.productCode,
                productName: match.productName,
                genericName: match.genericName || "",
                unit: match.unit || "",
                batchNumber: match.batchNumber || "",
                expiryDate: match.expiryDate || "",
                mrp: match.unitsPerStrip > 1 ? (match.mrp / match.unitsPerStrip) : (match.mrp || 0),
                salesPrice: match.unitsPerStrip > 1 ? (match.salesPrice / match.unitsPerStrip) : (match.salesPrice || 0),
                gstPercent: match.gstPercent || 0,
                availableQty: match.quantity || 0,
                unitsPerStrip: match.unitsPerStrip || 0,
                category: match.category || pres.category || "",
                quantity: pres.quantity || 1,
                stockType: "non-billable",
              });
            } else {
              const batches = match.batches || [];
              const validBatches = batches.filter(b => b.batchNumber && b.batchNumber.trim() !== "");
              const batch = validBatches.slice().sort((a, b) => (b.quantity || 0) - (a.quantity || 0))[0] || {};
              upd = calcItem({
                ...EMPTY_ITEM,
                productId: match._id,
                productCode: match.productCode,
                productName: match.productName,
                genericName: match.genericName || "",
                unit: match.unit || "",
                batchNumber: batch.batchNumber || match.batchNumber || "",
                expiryDate: batch.expiryDate || match.expiryDate || "",
                mrp: match.unitsPerStrip > 1 ? ((batch.mrp || match.mrp) / match.unitsPerStrip) : (batch.mrp || match.mrp || 0),
                salesPrice: match.unitsPerStrip > 1 ? ((batch.salesPrice || match.salesPrice) / match.unitsPerStrip) : (batch.salesPrice || match.salesPrice || 0),
                gstPercent: batch.gstPercent || match.gstPercent || 0,
                availableQty: batch.quantity || match.quantity || 0,
                unitsPerStrip: match.unitsPerStrip || 0,
                category: match.category || pres.category || "",
                quantity: pres.quantity || 1,
                stockType: "billable",
              });
            }
            return upd;
          }
          return { ...EMPTY_ITEM, productName: pres.medicineName, quantity: pres.quantity, category: pres.category || "" };
        });
      }

      const newSearch = newItems.map(it => it.productName);
      const newSugg = newItems.map(() => null);

      const { items: cItems, patient: cPatient, activeTab: cTab, tempSaves: cSaves, sessions: cSessions, payment: cPayment, billDiscount: cDiscount, search: cSearch } = stateRef.current;

      const isCurrentEmpty = cItems.length === 1 && !cItems[0].productId && !cPatient.patientName;

      if (isCurrentEmpty) {
        setPatient(newPatient);
        setItems(newItems);
        setSearch(newSearch);
        setSugg(newSugg);
      } else {
        const newId = cSaves.length > 0 ? Math.max(...cSaves) + 1 : 1;
        setSessions(prev => ({
          ...prev,
          [cTab]: { items: cItems, search: cSearch, patient: cPatient, payment: cPayment, billDiscount: cDiscount }
        }));
        setActiveTab(newId);
        setTempSaves(prev => [...prev, newId]);

        setPatient(newPatient);
        setItems(newItems);
        setSearch(newSearch);
        setSugg(newSugg);
        setPayment({ mode: "Cash", amountPaid: "" });
        setBillDiscount("");
      }

      window.history.replaceState({}, document.title);
    }
  }, [location.state, stocks]);

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/stocks`).then(r => r.json()),
      fetch(`${API}/api/non-bill-stocks`).then(r => r.json())
    ]).then(([billable, nonBillable]) => {
      console.log("Billable stocks fetched:", billable);
      console.log("Non-Billable stocks fetched:", nonBillable);

      const b = Array.isArray(billable) ? billable.map(s => ({ ...s, stockType: "billable" })) : [];
      const nb = Array.isArray(nonBillable) ? nonBillable.map(s => ({ ...s, stockType: "non-billable" })) : [];

      const combined = [...b, ...nb].filter(s => s.status !== "Inactive");
      console.log("Combined active stocks:", combined.length);
      setStocks(combined);
    }).catch(err => {
      console.error("Error fetching stocks:", err);
    });
    
    fetch(`${API}/api/ledger/banks`)
      .then((r) => r.json())
      .then(setBanks)
      .catch(() => {});

    loadBills();
    loadSummary();
  }, []);

  // Clear daily temp saves dynamically if date transitions while page is open/focused
  useEffect(() => {
    const checkDateAndReset = () => {
      const currentToday = new Date().toDateString();
      const saved = localStorage.getItem("sb_save_date");
      if (saved && saved !== currentToday) {
        setItems([{ ...EMPTY_ITEM }]);
        setSearch([""]);
        setSugg([null]);
        setPatient({ patientName: "", patientAge: "", patientMobile: "" });
        setPayment({ mode: "Cash", amountPaid: "", cashAmount: "", upiAmount: "" });
        setBillDiscount("");
        setTempSaves([1]);
        setActiveTab(1);
        setSessions({});

        localStorage.removeItem("sb_items");
        localStorage.removeItem("sb_search");
        localStorage.removeItem("sb_patient");
        localStorage.removeItem("sb_payment");
        localStorage.removeItem("sb_billDiscount");
        localStorage.removeItem("sb_tempSaves");
        localStorage.removeItem("sb_activeTab");
        localStorage.removeItem("sb_sessions");
        localStorage.setItem("sb_save_date", currentToday);
      }
    };

    checkDateAndReset();
    window.addEventListener("focus", checkDateAndReset);
    return () => window.removeEventListener("focus", checkDateAndReset);
  }, []);

  // Close suggestion dropdown when clicking outside
  useEffect(() => {
    const handler = (e) => {
      const clickedInsideSugg = suggRefs.current.some(r => r && r.contains(e.target));
      if (!clickedInsideSugg) {
        setSugg(prev => prev.map(() => null));
        setActiveRow(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const loadBills = () => fetch(`${API}/api/sale-bills`).then(r => r.json()).then(setBills).catch(() => { });
  const loadSummary = () => fetch(`${API}/api/sale-bills/today-summary`).then(r => r.json()).then(setSummary).catch(() => { });

  /* ── item helpers ─────────────────────────────────────── */
  const updateItem = (i, key, val) => {
    const next = items.map((it, idx) => idx === i ? calcItem({ ...it, [key]: val }) : it);
    setItems(next);
  };

  const addRow = () => {
    setItems(p => [...p, { ...EMPTY_ITEM }]);
    setSearch(p => [...p, ""]);
    setSugg(p => [...p, null]);
  };

  const removeRow = (i) => {
    setItems(p => p.filter((_, idx) => idx !== i));
    setSearch(p => p.filter((_, idx) => idx !== i));
    setSugg(p => p.filter((_, idx) => idx !== i));
  };

  const pickProduct = (i, stock) => {
    let upd;

    if (stock.stockType === "non-billable") {
      upd = calcItem({
        ...EMPTY_ITEM,
        productId: stock._id,
        productCode: stock.productCode,
        productName: stock.productName,
        genericName: stock.genericName || "",
        unit: stock.unit || "",
        batchNumber: stock.batchNumber || "",
        expiryDate: stock.expiryDate || "",
        mrp: stock.unitsPerStrip > 1 ? (stock.mrp / stock.unitsPerStrip) : (stock.mrp || 0),
        salesPrice: stock.unitsPerStrip > 1 ? (stock.salesPrice / stock.unitsPerStrip) : (stock.salesPrice || 0),
        gstPercent: stock.gstPercent || 0,
        availableQty: stock.quantity || 0,
        unitsPerStrip: stock.unitsPerStrip || 0,
        category: stock.category || "",
        quantity: 1,
        stockType: "non-billable",
      });
    } else {
      const batches = stock.batches || [];
      const validBatches = batches.filter(b => b.batchNumber && b.batchNumber.trim() !== "");
      const batch = validBatches.slice().sort((a, b) => (b.quantity || 0) - (a.quantity || 0))[0] || {};
      upd = calcItem({
        ...EMPTY_ITEM,
        productId: stock._id,
        productCode: stock.productCode,
        productName: stock.productName,
        genericName: stock.genericName || "",
        unit: stock.unit || "",
        batchNumber: batch.batchNumber || "",
        expiryDate: batch.expiryDate || "",
        mrp: stock.unitsPerStrip > 1 ? (batch.mrp / stock.unitsPerStrip) : (batch.mrp || 0),
        salesPrice: stock.unitsPerStrip > 1 ? (batch.salesPrice / stock.unitsPerStrip) : (batch.salesPrice || 0),
        gstPercent: batch.gstPercent || stock.gstPercent || 0,
        availableQty: batch.quantity || 0,
        unitsPerStrip: stock.unitsPerStrip || 0,
        category: stock.category || "",
        quantity: 1,
        stockType: "billable",
      });
    }

    const ni = [...items]; ni[i] = upd; setItems(ni);
    const ns = [...search]; ns[i] = stock.productName; setSearch(ns);
    const ng = [...suggestions]; ng[i] = null; setSugg(ng);
    setActiveRow(null);
  };

  const searchChange = (i, val) => {
    const ns = [...search];
    ns[i] = val;
    setSearch(ns);
    setActiveRow(i);

    if (!val || !val.trim()) {
      const ng = [...suggestions];
      ng[i] = null;
      setSugg(ng);
      return;
    }

    const q = val.toLowerCase().trim();
    const searchTerms = q.split(/\s+/);
    console.log(`Searching for terms: [${searchTerms.join(", ")}] in ${stocks.length} products...`);

    const results = stocks.filter(s => {
      const pName = (s.productName || "").toLowerCase();
      const pCode = (s.productCode || "").toLowerCase();
      const gName = (s.genericName || "").toLowerCase();

      // Match all search terms (e.g. "para 500" matches "Paracetamol 500mg")
      return searchTerms.every(term =>
        pName.includes(term) || pCode.includes(term) || gName.includes(term)
      );
    }).slice(0, 15);

    console.log(`Found ${results.length} matches`);
    const ng = [...suggestions];
    ng[i] = results;
    setSugg(ng);
  };

  /* ── totals ───────────────────────────────────────────── */
  const subTotal = items.reduce((s, it) => s + (Number(it.salesPrice) || 0) * (Number(it.quantity) || 0), 0);
  const baseGst = items.reduce((s, it) => s + (it.gstAmt || 0), 0);

  const discountPercent = Number(billDiscount) || 0;
  const totalDisc = (subTotal * discountPercent) / 100;
  const totalGst = baseGst - ((baseGst * discountPercent) / 100);

  const grandTotal = subTotal - totalDisc + totalGst;
  const isSplit = payment.mode === "Cash / UPI";
  const paid = isSplit
    ? (Number(payment.cashAmount) || 0) + (Number(payment.upiAmount) || 0)
    : (payment.amountPaid !== "" ? Number(payment.amountPaid) : grandTotal);
  const balance = paid - grandTotal;

  /* ── save bill ────────────────────────────────────────── */
  const handleSave = async () => {
    if (!items[0].productId) {
      setToastType("error");
      setToastMsg("Add at least one product.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${API}/api/sale-bills`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...patient,
          items,
          subTotal, totalDiscount: totalDisc, totalGst, grandTotal,
          paymentMode: payment.mode,
          bankAccountId: payment.bankAccountId || null,
          amountPaid: paid,
          balanceAmt: balance,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).message);
      const bill = await res.json();
      setPrintBill(bill);
      setItems([{ ...EMPTY_ITEM }]);
      setSearch([""]);
      setSugg([null]);
      setPatient({ patientName: "", patientAge: "", patientMobile: "" });
      setPayment({ mode: "Cash", amountPaid: "", cashAmount: "", upiAmount: "" });
      setBillDiscount("");
      setToastType("success");
      setToastMsg("Bill saved successfully!");
      loadBills(); loadSummary();
      setTimeout(() => navigate("/pharmacy/prescriptions"), 1500);
    } catch (e) {
      setToastType("error");
      setToastMsg(e.message);
    }
    finally { setSaving(false); }
  };

  /* ── print ────────────────────────────────────────────── */
  const handlePrint = () => {
    const w = window.open("", "_blank");
    w.document.write(`
      <html><head><title>Bill</title>
      <style>
        body{font-family:Arial,sans-serif;padding:24px;font-size:13px}
        h2{text-align:center;margin:0 0 4px}p{margin:2px 0}
        table{width:100%;border-collapse:collapse;margin-top:12px}
        th,td{border:1px solid #ccc;padding:6px 8px;text-align:left}
        th{background:#f3f4f6}.tot{text-align:right;font-weight:bold}
        .right{text-align:right}.footer{margin-top:20px;text-align:center;font-size:11px;color:#666}
      </style></head><body>
      <h2>PHARMACY SALES BILL</h2>
      <p><b>Bill No:</b> ${printBill?.billNo}</p>
      <p><b>Date:</b> ${new Date(printBill?.billDate).toLocaleDateString("en-IN")}</p>
      <p><b>Patient:</b> ${printBill?.patientName || "Walk-in"} &nbsp;|&nbsp; Age: ${printBill?.patientAge || "-"} &nbsp;|&nbsp; Mobile: ${printBill?.patientMobile || "-"}</p>
      <table>
        <thead><tr><th>#</th><th>Product</th><th>Batch</th><th>Unit</th><th>Price</th><th>Qty</th><th>GST%</th><th>Total</th></tr></thead>
        <tbody>
        ${(printBill?.items || []).map((it, i) => `
          <tr>
            <td>${i + 1}</td><td>${it.productName}</td><td>${it.batchNumber || "-"}</td>
            <td>${it.unit || "-"}</td><td>₹${it.salesPrice}</td>
            <td>${it.quantity}</td><td>${it.gstPercent}%</td>
            <td class="right">₹${it.totalAmt?.toFixed(2)}</td>
          </tr>`).join("")}
        </tbody>
      </table>
      <div style="text-align:right;margin-top:12px">
        <p>Sub Total: ₹${printBill?.subTotal?.toFixed(2)}</p>
        <p>Discount: -₹${printBill?.totalDiscount?.toFixed(2)}</p>
        <p>GST: +₹${printBill?.totalGst?.toFixed(2)}</p>
        <p><b>Grand Total: ₹${printBill?.grandTotal?.toFixed(2)}</b></p>
        <p>Paid (${printBill?.paymentMode}): ₹${printBill?.amountPaid?.toFixed(2)}</p>
        <p>Balance: ₹${printBill?.balanceAmt?.toFixed(2)}</p>
      </div>
      <div class="footer">Thank you for your visit!</div>
      </body></html>`);
    w.document.close(); w.print();
  };

  const fmt = d => d ? new Date(d).toLocaleDateString("en-IN") : "-";

  const getNextBillNumber = () => {
    if (!bills || bills.length === 0) return "BL0001";
    const blBills = bills.filter(b => b.billNo && b.billNo.startsWith("BL"));
    if (blBills.length === 0) return "BL0001";
    const lastNum = parseInt(blBills[0].billNo.replace("BL", ""), 10);
    return isNaN(lastNum) ? "BL----" : `BL${String(lastNum + 1).padStart(4, "0")}`;
  };
  const nextBillNoPreview = getNextBillNumber();

  const clearAllTempSaves = () => {
    if (!window.confirm("Are you sure you want to clear all temp saves? This will discard all current unsaved bills.")) return;
    
    // Clear localStorage
    localStorage.removeItem("sb_items");
    localStorage.removeItem("sb_search");
    localStorage.removeItem("sb_patient");
    localStorage.removeItem("sb_payment");
    localStorage.removeItem("sb_billDiscount");
    localStorage.removeItem("sb_tempSaves");
    localStorage.removeItem("sb_activeTab");
    localStorage.removeItem("sb_sessions");

    // Reset state
    setItems([{ ...EMPTY_ITEM }]);
    setSearch([""]);
    setSugg([null]);
    setPatient({ patientName: "", patientAge: "", patientMobile: "" });
    setPayment({ mode: "Cash", amountPaid: "", cashAmount: "", upiAmount: "", bankAccountId: "" });
    setBillDiscount("");
    setTempSaves([1]);
    setActiveTab(1);
    setSessions({});
  };

  /* ────────────────────────────────────────────────────── */
  return (
    <div className={theme.pageContainerScroll}>
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}

      {/* ── Header ── */}
      <div className={theme.pageHeader}>
        <h1 className={`${theme.pageTitle} flex items-center gap-2`}>
          <LuReceiptText className="text-[#2e37a4]" /> Sales Billing
          {view === "new" && (
            <span className={`ml-3 ${theme.badgeBlue} shadow-sm`}>
              Bill No: {nextBillNoPreview}
            </span>
          )}
        </h1>
        <div className="flex gap-2 items-center">
          <button
            onClick={clearAllTempSaves}
            className={theme.btnCancel}
            title="Clear All Temp Saves"
          >
            <HiRefresh className="text-gray-500" size={16} /> Clear Saves
          </button>
          <button
            onClick={() => setView(v => v === "new" ? "history" : "new")}
            className={theme.btnOutline}
          >
            <LuFileText /> {view === "new" ? "Bill History" : "New Bill"}
          </button>
          {printBill && (
            <button onClick={handlePrint}
              className={theme.btnPrimary}>
              <HiPrinter /> Print Last Bill
            </button>
          )}
          <BackLink to="/">Back to Home</BackLink>
        </div>
      </div>




      {view === "history" ? (
        /* ════════════ BILL HISTORY ════════════ */
        <div className={theme.formCard}>
          <div className={theme.formCardHeader}>
            <h2 className={theme.formCardTitle}>Bill History</h2>
          </div>
          <div className={theme.tableWrapper}>
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  {["Bill No", "Date", "Patient", "Items", "Grand Total", "Mode", "Status"].map(h => (
                    <th key={h} className={theme.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {bills.map(b => (
                  <tr key={b._id} className={theme.tr}>
                    <td className={`${theme.td} font-medium ${theme.activeText}`}>{b.billNo}</td>
                    <td className={theme.td}>{fmt(b.billDate)}</td>
                    <td className={theme.td}>{b.patientName || "Walk-in"}</td>
                    <td className={theme.td}>{b.items?.length}</td>
                    <td className={`${theme.td} font-semibold text-green-700`}>₹{b.grandTotal?.toFixed(2)}</td>
                    <td className={theme.td}>{b.paymentMode}</td>
                    <td className={theme.td}>
                      <span className={b.status === "Saved" ? theme.badgeGreen : theme.badgeGray}>
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {!bills.length && (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">No bills found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ════════════ NEW BILL FORM ════════════ */
        <div className="space-y-5">

          {/* Patient Info */}
          <div className={theme.formCard}>
            <div className={`${theme.formCardHeader} flex items-center justify-between`}>
              <h2 className={theme.formCardTitle}>Patient Information <span className="text-xs text-gray-400 font-normal">(optional — leave blank for walk-in)</span></h2>

              <div className="flex items-center gap-2">
                {tempSaves.map(num => (
                  <div key={num} className="relative group">
                    <button
                      onClick={() => switchTab(num)}
                      className={`px-3 py-1 text-xs font-semibold rounded-md border transition-colors ${activeTab === num
                          ? "bg-[#2e37a4] text-white border-[#2e37a4] shadow-md"
                          : "bg-[#f0f4ff] text-[#2e37a4] hover:bg-[#e0e7ff] border-gray-200"
                        }`}
                    >
                      Temp Save {num}
                    </button>
                    <button
                      onClick={(e) => deleteTab(num, e)}
                      className={`absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600 shadow-sm transition-colors z-10 ${tempSaves.length > 1 ? 'hidden group-hover:flex' : 'hidden'}`}
                      title="Delete Temp Save"
                    >
                      <HiTrash className="text-[10px]" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={addTab}
                  className="bg-[#2e37a4] hover:bg-[#252c80] text-white p-1 text-sm font-bold rounded-md transition-colors"
                  title="Add new Temp Save"
                >
                  <HiPlus />
                </button>
              </div>
            </div>
            <div className={`${theme.formCardBody} grid grid-cols-1 md:grid-cols-3 gap-4`}>
              {[
                { label: "Patient Name", key: "patientName", placeholder: "Walk-in / Patient name" },
                { label: "Age", key: "patientAge", placeholder: "e.g. 35" },
                { label: "Mobile", key: "patientMobile", placeholder: "10-digit number" },
              ].map(f => (
                <div key={f.key}>
                  <label className={theme.formLabel}>{f.label}</label>
                  <input
                    value={patient[f.key]}
                    onChange={e => setPatient(p => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className={theme.formInputGray}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Items Table */}
          <div className={theme.formCard}>
            <div className={`${theme.formCardHeader} flex items-center justify-between`}>
              <h2 className={theme.formCardTitle}>Bill Items <span className="text-[10px] text-[#2e37a4] font-normal ml-2">(Note: 1 Qty = 1 Unit/Tablet)</span></h2>
              <button onClick={addRow}
                className={theme.btnPrimary}>
                <HiPlus /> Add Row
              </button>
            </div>

            <div className={theme.tableWrapper} style={{ minHeight: activeRow !== null ? "400px" : "auto" }}>
              <table className={theme.table}>
                <thead className={theme.thead}>
                  <tr>
                    <th className={`${theme.th} w-64`}>Product</th>
                    <th className={`${theme.th} w-24`}>Batch</th>
                    <th className={`${theme.th} w-24`}>Expiry</th>
                    <th className={`${theme.th} w-24`}>MRP</th>
                    <th className={`${theme.th} w-28`}>Sale Price</th>
                    <th className={`${theme.th} w-28`}>Qty (Units)</th>
                    <th className={`${theme.th} w-20`}>GST%</th>
                    <th className={`${theme.th} w-28`}>Amount</th>
                    <th className={`${theme.th} text-center w-10`}></th>
                  </tr>
                </thead>
                <tbody className={theme.tbody}>
                  {items.map((it, i) => (
                    <tr key={i} className={theme.tr}>

                      {/* Product Search / Selected Name */}
                      <td className="px-3 py-2 relative" ref={el => (suggRefs.current[i] = el)}>

                        {/* If product is selected — show name as label */}
                        {it.productId ? (
                          <div className="flex items-start justify-between gap-1">
                            <div>
                              <div className="text-xs font-black text-gray-900 leading-tight">
                                {it.productName}
                                {it.category && <span className="text-[#2e37a4]/80 font-bold ml-1">- {it.category.toUpperCase()}</span>}
                                {it.unit && <span className="text-gray-400 font-bold ml-1">- {it.unit.toUpperCase()}</span>}
                              </div>
                              <div className="text-[10px] text-gray-400 mt-0.5">{it.productCode}</div>
                            </div>
                            <button
                              type="button"
                              title="Change product"
                              onMouseDown={() => {
                                const ni = [...items];
                                ni[i] = { ...EMPTY_ITEM };
                                setItems(ni);
                                const ns = [...search]; ns[i] = ""; setSearch(ns);
                                const ng = [...suggestions]; ng[i] = null; setSugg(ng);
                                setActiveRow(i);
                              }}
                              className="text-gray-300 hover:text-red-500 text-xs mt-0.5 shrink-0"
                            >✕</button>
                          </div>
                        ) : (
                          /* If no product — show search input */
                          <div className="relative">
                            <HiSearch className="absolute left-2 top-2.5 text-gray-400 text-xs" />
                            <input
                              value={search[i] || ""}
                              onChange={e => searchChange(i, e.target.value)}
                              onFocus={() => {
                                if (search[i]?.trim()) searchChange(i, search[i]);
                                else setActiveRow(i);
                              }}
                              placeholder="Type to search product..."
                              autoComplete="off"
                              autoFocus={activeRow === i}
                              className={`${theme.formInputGray} pl-8`}
                            />
                          </div>
                        )}

                        {/* Dropdown */}
                        {activeRow === i && suggestions[i] !== null && !it.productId && (
                          <div className="absolute z-30 left-3 top-full mt-1 w-72 bg-white border border-[#d6e4ff] shadow-lg rounded-sm max-h-56 overflow-y-auto">
                            {suggestions[i].length === 0 ? (
                              <div className="px-3 py-3 text-xs text-gray-400 text-center italic">
                                No products found for "{search[i]}"
                              </div>
                            ) : (
                              suggestions[i].map(s => {
                                const totalQty = s.stockType === "non-billable"
                                  ? (s.quantity || 0)
                                  : (s.batches || []).reduce((acc, b) => acc + (b.quantity || 0), 0);
                                return (
                                  <div
                                    key={s._id}
                                    onMouseDown={() => pickProduct(i, s)}
                                    className="px-3 py-2.5 hover:bg-[#f0f6ff] cursor-pointer border-b border-[#f0f6ff] last:border-0"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-semibold text-gray-800 text-xs">{s.productName}</span>
                                      <div className="flex gap-1">
                                        <span className={`text-[9px] px-1 py-0.5 rounded-sm font-bold uppercase ${s.stockType === "non-billable" ? "bg-orange-100 text-orange-700" : "bg-[#f0f4ff] text-[#2e37a4]"}`}>
                                          {s.stockType === "non-billable" ? "Non-Bill" : "Billable"}
                                        </span>
                                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${totalQty > 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                                          Stock: {formatQty(totalQty, s.unitsPerStrip)}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="text-[11px] text-gray-500 mt-0.5">
                                      {s.productCode}
                                      {s.genericName ? ` · ${s.genericName}` : ""}
                                      {s.category ? ` · ${s.category}` : ""}
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-2 text-xs text-gray-600">{it.batchNumber || "-"}</td>
                      <td className="px-3 py-2 text-xs text-gray-600">{it.expiryDate ? new Date(it.expiryDate).toLocaleDateString("en-IN", { month: "2-digit", year: "2-digit" }) : "-"}</td>
                      <td className="px-3 py-2 text-xs font-medium">₹{it.mrp}</td>

                      {/* Sale Price */}
                      <td className="px-3 py-2 text-sm font-medium text-[#2e37a4]">₹{it.salesPrice}</td>

                      {/* Qty */}
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-start gap-1">
                          <input type="number" min="1" value={it.quantity}
                            onChange={e => updateItem(i, "quantity", e.target.value)}
                            className="w-16 border border-gray-200 rounded-sm px-2 py-1 text-sm text-left focus:outline-none focus:border-[#2e37a4] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                          <span className="text-[10px] text-gray-400 font-medium whitespace-nowrap">{it.unit}</span>
                        </div>
                        {it.productId && (
                          <div className="text-[10px] text-gray-400 mt-0.5 text-left">
                            Avail: {formatQty(it.availableQty, it.unitsPerStrip)}
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-2 text-xs">{it.gstPercent}%</td>
                      <td className="px-3 py-2 text-sm font-semibold text-gray-800">
                        <div className="w-20 text-right">₹{(it.totalAmt || 0).toFixed(2)}</div>
                      </td>

                      {/* Remove */}
                      <td className="px-3 py-2 text-center">
                        {items.length > 1 && (
                          <button onClick={() => removeRow(i)} className="text-red-400 hover:text-red-600">
                            <HiTrash />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals + Payment */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* Payment */}
            <div className={theme.formCard}>
              <div className={theme.formCardHeader}>
                <h2 className={theme.formCardTitle}>Payment</h2>
              </div>
              <div className={`${theme.formCardBody} space-y-4`}>
                <div>
                  <label className={theme.formLabel}>Payment Mode</label>
                  <select value={payment.mode}
                    onChange={e => {
                      const val = e.target.value;
                      setPayment(p => ({ ...p, mode: val, bankAccountId: val === "Cash" ? "" : p.bankAccountId }));
                    }}
                    className={theme.formInputGray}>
                    {["Cash", "Card", "UPI", "Bank Transfer", "Cheque", "Cash / UPI"].map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                {payment.mode !== "Cash" && payment.mode !== "Cash / UPI" && (
                  <div>
                    <label className={theme.formLabel}>Bank Account</label>
                    <select
                      value={payment.bankAccountId}
                      onChange={(e) => setPayment(p => ({ ...p, bankAccountId: e.target.value }))}
                      className={theme.formInputGray}
                      required={Number(payment.amountPaid) > 0 || Number(grandTotal) > 0}
                    >
                      <option value="">-- Select Bank --</option>
                      {banks.map((b) => (
                        <option key={b._id} value={b._id}>
                          {b.bankName} - {b.accountNumber.slice(-4)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {/* Removed Amount Paid and Change sections as payment is collected at Unified Billing */}
              </div>
            </div>

            {/* Bill Summary */}
            <div className={theme.formCard}>
              <div className={theme.formCardHeader}>
                <h2 className={theme.formCardTitle}>Bill Summary</h2>
              </div>
              <div className={`${theme.formCardBody} space-y-2 text-sm`}>
                <div className="flex justify-between text-gray-700"><span>Total Items</span><span>{items.filter(it => it.productId).length}</span></div>
                <div className="flex justify-between text-gray-700"><span>Total Units</span><span>{items.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0)}</span></div>
                <div className="flex justify-between text-gray-700"><span>Sub Total</span><span>₹{subTotal.toFixed(2)}</span></div>

                <div className="flex justify-between items-center text-gray-700">
                  <span>Discount (%)</span>
                  <div className="flex items-center gap-2">
                    {totalDisc > 0 && <span className="text-orange-600 font-bold">-₹{totalDisc.toFixed(2)}</span>}
                    <input type="number" min="0" max="100" value={billDiscount} onChange={e => setBillDiscount(e.target.value)} placeholder="0" className="w-16 h-[30px] text-center border border-gray-200 rounded-sm px-2 text-sm focus:outline-none focus:border-[#2e37a4] text-orange-600 font-medium [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                  </div>
                </div>

                <div className="flex justify-between text-gray-700"><span>GST</span><span className="text-[#2e37a4]">+₹{totalGst.toFixed(2)}</span></div>
                <div className="border-t border-gray-200 pt-2 flex justify-between font-bold text-gray-900 text-base">
                  <span>Grand Total</span>
                  <span className="text-[#10b981]">₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* BUTTONS */}
          <div className="flex justify-end gap-3 mt-4">
            <button
              type="button"
              onClick={() => {
                if(confirm("Are you sure you want to cancel? All unsaved data will be lost.")) {
                  setItems([{ ...EMPTY_ITEM }]);
                  setSearch([""]);
                  setSugg([null]);
                  setPatient({ patientName: "", patientAge: "", patientMobile: "" });
                  setPayment({ mode: "Cash", amountPaid: "", cashAmount: "", upiAmount: "" });
                  setBillDiscount("");
                  setTempSaves([1]);
                  setActiveTab(1);
                  setSessions({});
                }
              }}
              className={theme.btnCancel}
            >
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving} className={theme.btnPrimary}>
              {saving ? "Saving..." : "Save Bill"}
            </button>
          </div>

          {/* Last saved confirmation */}
          {printBill && (
            <div className={`${theme.formCard} px-5 py-4 flex items-center justify-between`}>
              <div>
                <p className={`text-sm font-semibold ${theme.activeText}`}>✅ Bill saved: <b>{printBill.billNo}</b></p>
                <p className="text-xs text-gray-500 mt-0.5">Grand Total: ₹{printBill.grandTotal?.toFixed(2)} · {printBill.paymentMode}</p>
              </div>
              <button onClick={handlePrint} className={theme.btnPrimary}>
                <HiPrinter /> Print Bill
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}