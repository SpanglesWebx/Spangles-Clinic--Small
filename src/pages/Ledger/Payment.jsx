import React, { useState, useEffect } from "react";
import { FaChartPie, FaCalendarAlt, FaPlus, FaTimes, FaExclamationTriangle } from "react-icons/fa";
import { theme } from "../../styles/theme";
import { CustomDatePicker } from "../../components/CustomDatePicker";
import Pagination from "../../components/Pagination";
import Toast from "../../components/Toast";
const API = import.meta.env.VITE_API_URL;

export default function Payment() {
  const [transactions, setTransactions] = useState([]);
  const [categoryTotals, setCategoryTotals] = useState({});
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0]
  });

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [showModal, setShowModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");
  const [ledgers, setLedgers] = useState([]);
  const [banks, setBanks] = useState([]);
  const [summaryData, setSummaryData] = useState([]);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0],
    category: "",
    paymentMethod: "Cash on Hands",
    bankAccountId: "",
    amount: "",
    referenceNo: "",
    description: ""
  });

  useEffect(() => {
    fetchPayment();
    fetchDependencies();
    fetchSummary();
  }, [dateRange]);

  const fetchDependencies = async () => {
    try {
      const resL = await fetch(`${API}/api/ledger/masters`);
      const dataL = await resL.json();
      setLedgers(dataL.filter(l =>
        (l.category.includes("Expense") || l.category.includes("Liabilit") || l.category.includes("Asset")) &&
        l.ledgerName
      ));

      const resB = await fetch(`${API}/api/ledger/banks`);
      const dataB = await resB.json();
      setBanks(dataB);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSummary = async () => {
    try {
      const sData = [];
      const keys = ["Cash on Hands", "Petty Cash"];
      for (const k of keys) {
        const res = await fetch(`${API}/api/ledger/petty-cash?account=${k}`);
        if (res.ok) {
          const data = await res.json();
          sData.push({
            id: sData.length + 1,
            accountKey: k,
            name: `${k} A/c`,
            balance: data.summary?.closingBalance || 0,
            date: data.summary?.latestDate || ""
          });
        }
      }
      setSummaryData(sData);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPayment = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams(dateRange).toString();
      const res = await fetch(`${API}/api/ledger/payment?${query}`);
      const data = await res.json();
      const fetchedTransactions = data.transactions || [];

      // Sort descending by date, fallback to Mongo creation timestamp for identical dates
      fetchedTransactions.sort((a, b) => {
        const dateA = new Date(a.date).setHours(0, 0, 0, 0);
        const dateB = new Date(b.date).setHours(0, 0, 0, 0);
        const dateDiff = dateB - dateA;
        if (dateDiff !== 0) return dateDiff;
        const getMongoTs = (t) => {
          const match = t.id ? t.id.match(/([a-f0-9]{24})/i) : null;
          return match ? parseInt(match[1].substring(0, 8), 16) : 0;
        };
        return getMongoTs(b) - getMongoTs(a);
      });

      const counts = {};
      const dateCounts = {};
      let globalPayCount = 0;
      const paymentRefMap = {};

      for (let i = fetchedTransactions.length - 1; i >= 0; i--) {
        const t = fetchedTransactions[i];
        let prefix = "Txn";
        if (t.id) {
          const parts = t.id.split('-');
          let rawPrefix = parts[0];
          if (parts[1] && !parts[1].match(/^[0-9a-f]{24}$/)) {
            rawPrefix += `-${parts[1]}`;
          }
          prefix = rawPrefix.toUpperCase();
        }
        counts[prefix] = (counts[prefix] || 0) + 1;
        t.shortId = `${prefix}-${String(counts[prefix]).padStart(3, '0')}`;

        const sharedId = t.paymentId || t.receiptId || t.referenceNo || t.id;

        const dateKey = new Date(t.date).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

        // Every shared payment gets a unique Trans No that resets daily
        if (!dateCounts[dateKey]) {
          dateCounts[dateKey] = { count: 0, map: {} };
        }
        if (!dateCounts[dateKey].map[sharedId]) {
          dateCounts[dateKey].count++;
          dateCounts[dateKey].map[sharedId] = String(dateCounts[dateKey].count).padStart(3, '0');
        }
        t.transNo = dateCounts[dateKey].map[sharedId];

        // Grouped rows share Payment No based on paymentId (Continuous globally)
        if (!paymentRefMap[sharedId]) {
          globalPayCount++;
          paymentRefMap[sharedId] = `Pay-${String(globalPayCount).padStart(2, '0')}`;
        }
        t.paymentRefNo = paymentRefMap[sharedId];
      }

      setTransactions(fetchedTransactions);
      setCategoryTotals(data.categoryTotals || {});
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePayment = async (e) => {
    e.preventDefault();
    if (!formData.category || !formData.amount) {
      return alert("Category and Amount are required.");
    }
    if (formData.paymentMethod === "Bank Transfer" && !formData.bankAccountId) {
      return alert("Please select a bank account.");
    }

    try {
      const payload = {
        type: "Expense",
        date: formData.date,
        category: formData.category,
        amount: Number(formData.amount),
        paymentMethod: formData.paymentMethod,
        referenceNo: formData.referenceNo,
        receiptId: formData.receiptId,
        paymentRefNo: formData.paymentRefNo,
        description: formData.description,
        bankAccountId: formData.paymentMethod === "Bank Transfer" ? formData.bankAccountId : null
      };

      const res = await fetch(`${API}/api/ledger/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Failed to save payment");
      }

      setToastType("success");
      setToastMsg("Payment saved successfully!");
      setShowModal(false);
      setFormData({
        ...formData,
        amount: "",
        referenceNo: "",
        receiptId: "",
        paymentRefNo: "",
        description: ""
      });
      fetchPayment();
    } catch (err) {
      setWarningMessage(err.message);
    }
  };

  const totalPayment = Object.values(categoryTotals).reduce((sum, val) => sum + val, 0);

  const indexOfLastItem = page * rowsPerPage;
  const indexOfFirstItem = indexOfLastItem - rowsPerPage;
  const currentItems = transactions.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className={theme.pageContainer}>
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className={theme.pageTitle}>Payments</h1>
          <p className="text-gray-500 mt-1 text-sm">Detailed view of all payments.</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center bg-white border border-gray-200 rounded-sm px-3 h-[36px]">
            <CustomDatePicker
              value={dateRange.startDate}
              onChange={val => setDateRange({ ...dateRange, startDate: val })}
              triggerClassName="text-sm font-medium text-gray-700 outline-none w-[125px] cursor-pointer flex items-center h-full"
              className="w-[125px]"
            />
            <span className="text-gray-400 mx-2 text-sm">to</span>
            <CustomDatePicker
              value={dateRange.endDate}
              onChange={val => setDateRange({ ...dateRange, endDate: val })}
              triggerClassName="text-sm font-medium text-gray-700 outline-none w-[125px] cursor-pointer flex items-center h-full"
              className="w-[125px]"
            />
          </div>
          <button
            onClick={() => setShowModal(true)}
            className={theme.btnPrimary}
          >
            <FaPlus size={12} /> Add Payment
          </button>
        </div>
      </div>



      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Date</th>
                <th className={theme.th}>Trans No.</th>
                <th className={theme.th}>Payment Ref No</th>
                <th className={theme.th}>Payment ID</th>
                <th className={theme.th}>Ledger Code</th>
                <th className={theme.th}>Ledger Name</th>
                <th className={theme.th}>Ledger Category</th>
                <th className={theme.th}>Description</th>
                <th className={theme.th}>Amount (₹)</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {loading ? (
                <tr><td colSpan="9" className="text-center py-8">Loading...</td></tr>
              ) : currentItems.length === 0 ? (
                <tr><td colSpan="9" className="text-center py-8 text-gray-400">No payments found</td></tr>
              ) : (
                currentItems.map((t) => (
                  <tr key={t.id} className={theme.tr}>
                    <td className={`${theme.td} font-medium text-gray-600`}>
                      {new Date(t.date).toLocaleDateString()}
                    </td>
                    <td className={`${theme.td} text-xs text-gray-500 font-medium`}>{t.transNo || t.referenceNo || "-"}</td>
                    <td className={`${theme.td} text-xs font-bold text-blue-700`}>
                      {t.paymentRefNo}
                    </td>
                    <td className={`${theme.td} text-xs text-gray-700 font-medium`} title={t.paymentId || t.id}>
                      {t.paymentId || t.shortId || t.id}
                    </td>
                    <td className={theme.td}>
                      {t.ledgerCode ? (
                        <span className={theme.badgeBlue}>{t.ledgerCode}</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className={`${theme.td} text-sm font-semibold text-gray-700`}>
                      {t.ledgerName || <span className="text-gray-400">-</span>}
                    </td>
                    <td className={theme.tdBold}>
                      {t.subCategory ? (
                        <span className="text-gray-600 font-semibold">{t.subCategory}</span>
                      ) : (
                        t.category
                      )}
                    </td>
                    <td className={`${theme.td} font-medium text-gray-800`}>{t.description}</td>
                    <td className={`${theme.td} font-bold text-gray-900 text-base`}>
                      {t.amount.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {transactions.length > 0 && (
        <Pagination
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          totalEntries={transactions.length}
        />
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-lg font-bold text-gray-800">Make Payment</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-red-500">
                <FaTimes size={20} />
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Payment Date</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                    className={theme.formInputGray}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.amount}
                    onChange={e => setFormData({ ...formData, amount: e.target.value })}
                    className={theme.formInputGray}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Pay To (Category/Ledger)
                  {formData.category && ledgers.find(l => l.ledgerName === formData.category)?.ledgerCode && (
                    <span className="ml-2 text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                      Code: {ledgers.find(l => l.ledgerName === formData.category).ledgerCode}
                    </span>
                  )}
                </label>
                <select
                  required
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                  className={theme.formInputGray}
                >
                  <option value="">-- Select Ledger --</option>
                  {ledgers.map((l, idx) => (
                    <option key={l.ledgerCode || idx} value={l.ledgerName}>
                      {l.ledgerName} {l.ledgerCode ? `(${l.ledgerCode})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Payment Method</label>
                  <select
                    value={formData.paymentMethod}
                    onChange={e => setFormData({ ...formData, paymentMethod: e.target.value, bankAccountId: "" })}
                    className={theme.formInputGray}
                  >
                    <option value="Cash on Hands">Cash on Hands</option>
                    <option value="Petty Cash">Petty Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                    <option value="UPI">UPI</option>
                  </select>
                  {(formData.paymentMethod === "Cash on Hands" || formData.paymentMethod === "Petty Cash") && (
                    <div className="mt-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 inline-block px-2 py-0.5 rounded">
                      Balance: ₹ {
                        (summaryData.find(s => s.accountKey === formData.paymentMethod)?.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
                      }
                    </div>
                  )}
                </div>

                {formData.paymentMethod === "Bank Transfer" && (
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Select Bank</label>
                    <select
                      required
                      value={formData.bankAccountId}
                      onChange={e => setFormData({ ...formData, bankAccountId: e.target.value })}
                      className={theme.formInputGray}
                    >
                      <option value="">-- Choose Bank --</option>
                      {banks.map(b => (
                        <option key={b._id} value={b._id}>{b.bankName} (...{b.accountNumber.slice(-4)})</option>
                      ))}
                    </select>
                    {formData.bankAccountId && (
                      <div className="mt-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 inline-block px-2 py-0.5 rounded">
                        Balance: ₹ {
                          (banks.find(b => b._id === formData.bankAccountId)?.currentBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
                        }
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Remarks / Description</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  className={theme.formInputGray}
                  placeholder="Payment notes..."
                />
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className={theme.btnCancel}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={theme.btnPrimary}
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {warningMessage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[200] p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden text-center p-6">
            <FaExclamationTriangle className="text-red-500 text-5xl mx-auto mb-4" />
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
