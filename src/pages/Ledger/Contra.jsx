import React, { useState, useEffect } from "react";
import { FaExchangeAlt, FaPlus, FaExclamationTriangle, FaTimes } from "react-icons/fa";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";
import { CustomDatePicker } from "../../components/CustomDatePicker";
import Toast from "../../components/Toast";
const API = import.meta.env.VITE_API_URL;

export default function Contra() {
  const [transactions, setTransactions] = useState([]);
  const [categoryTotals, setCategoryTotals] = useState({});
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0]
  });

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  const [showRefillModal, setShowRefillModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");
  const [banks, setBanks] = useState([]);
  const [summaryData, setSummaryData] = useState([]);
  const [transferSource, setTransferSource] = useState("Cash on Hands");
  const [transferDestination, setTransferDestination] = useState("Petty Cash");

  useEffect(() => {
    fetchContra();
    fetchBanks();
    fetchSummary();
  }, [dateRange]);

  useEffect(() => {
    setPage(1);
  }, [transactions]);

  const fetchContra = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams(dateRange).toString();
      const res = await fetch(`${API}/api/ledger/contra?${query}`);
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
      let globalCount = 0;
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
        
        globalCount++;
        t.transNo = `Trans-${String(globalCount).padStart(3, '0')}`;
      }
      
      setTransactions(fetchedTransactions);
      setCategoryTotals(data.categoryTotals || {});
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBanks = async () => {
    try {
      const res = await fetch(`${API}/api/ledger/banks`);
      const data = await res.json();
      setBanks(data);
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

  const handleRefillPettyCash = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    
    const sourceValue = data.transferFromSource;
    if (sourceValue === "Cash on Hands" || sourceValue === "Petty Cash") {
      data.transferFrom = sourceValue;
    } else {
      data.transferFrom = "Bank Transfer";
      data.fromBankAccountId = sourceValue;
    }
    delete data.transferFromSource;

    const destValue = data.transferToSource;
    if (destValue === "Cash on Hands" || destValue === "Petty Cash") {
      data.transferTo = destValue;
    } else {
      data.transferTo = "Bank Transfer";
      data.toBankAccountId = destValue;
    }
    delete data.transferToSource;
    
    try {
      const res = await fetch(`${API}/api/ledger/contra`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        setToastType("success");
        setToastMsg("Funds transferred successfully!");
        setShowRefillModal(false);
        fetchContra();
        fetchSummary();
        fetchBanks();
      } else {
        const errorData = await res.json();
        setWarningMessage(errorData.message);
        console.error(errorData);
      }
    } catch (err) {
      console.error(err);
      setWarningMessage(err.message);
    }
  };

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
          <div className="flex items-center gap-3">
            <h1 className={theme.pageTitle}>Contra / Transfers</h1>
            <span className={theme.badge}>
              {transactions.length} Transfers
            </span>
          </div>
          <p className="text-gray-500 mt-1 text-sm">
            Track all internal transfers between cash and bank accounts.
          </p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex items-center bg-white border border-gray-200 rounded-sm px-3 h-[36px]">
           <CustomDatePicker 
             value={dateRange.startDate}
             onChange={val => setDateRange({...dateRange, startDate: val})}
             triggerClassName="text-sm font-medium text-gray-700 outline-none w-28 cursor-pointer flex items-center h-full"
             className="w-28"
           />
           <span className="text-gray-400 mx-2 text-sm">to</span>
           <CustomDatePicker 
             value={dateRange.endDate}
             onChange={val => setDateRange({...dateRange, endDate: val})}
             triggerClassName="text-sm font-medium text-gray-700 outline-none w-28 cursor-pointer flex items-center h-full"
             className="w-28"
           />
          </div>
          <button 
            onClick={() => setShowRefillModal(true)}
            className={theme.btnPrimary}
          >
            <FaPlus className="text-sm" />
            Transfer Funds
          </button>
        </div>
      </div>

      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Date</th>
                <th className={theme.th}>Contra ID</th>
                <th className={theme.th}>Trans No.</th>
                <th className={theme.th}>Ledger Category</th>
                <th className={theme.th}>Description</th>
                <th className={theme.th}>Amount (₹)</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8">Loading...</td></tr>
              ) : currentItems.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-8 text-gray-400">No contra entries found</td></tr>
              ) : (
                currentItems.map((t) => {
                  let origin = "";
                  let destination = "";
                  const currentAccount = t.bankName || t.paymentMethod;
                  let otherAccount = t.category.replace("Manual: Transfer to ", "").replace("Manual: Transfer from ", "").replace("Manual: Transfer ", "");
                  
                  if (t.type === 'Expense') {
                    origin = currentAccount;
                    destination = otherAccount;
                  } else {
                    origin = otherAccount;
                    destination = currentAccount;
                  }

                  return (
                  <tr key={t.id} className={theme.tr}>
                    <td className={`${theme.td} font-medium text-gray-600`}>
                      {new Date(t.date).toLocaleDateString()}
                    </td>
                    <td className={`${theme.td} text-xs text-gray-700 font-medium`} title={t.id}>
                      {t.shortId || t.id}
                    </td>
                    <td className={`${theme.td} text-xs text-gray-500 font-medium`}>{t.transNo || t.referenceNo || "-"}</td>
                    <td className={`${theme.tdBold} text-[#2e37a4]`}>
                      <div className="flex items-center gap-2">
                        <span>{origin}</span>
                        <FaExchangeAlt className="text-[10px] text-gray-400" />
                        <span>{destination}</span>
                      </div>
                    </td>
                    <td className={`${theme.td} font-medium text-gray-800`}>
                      {t.description || `Transfer from ${origin} to ${destination}`}
                    </td>
                    <td className={`${theme.td} font-bold text-gray-900 text-base`}>
                      {t.amount.toLocaleString()}
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!loading && transactions.length > 0 && (
        <Pagination
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          totalEntries={transactions.length}
        />
      )}

      {showRefillModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-lg font-bold text-gray-800">Transfer Funds</h2>
              <button onClick={() => setShowRefillModal(false)} className="text-gray-400 hover:text-red-500">
                <FaTimes size={20} />
              </button>
            </div>
            <form onSubmit={handleRefillPettyCash} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Date</label>
                  <input type="date" name="date" required defaultValue={new Date().toISOString().split("T")[0]} className={theme.formInputGray} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Amount (₹)</label>
                  <input type="number" step="0.01" name="amount" required placeholder="0.00" className={theme.formInputGray} />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Transfer From</label>
                  <select 
                    name="transferFromSource" 
                    required 
                    className={theme.formInputGray}
                    value={transferSource}
                    onChange={(e) => {
                      const newSource = e.target.value;
                      setTransferSource(newSource);
                      if (newSource === transferDestination) {
                        if (newSource !== "Cash on Hands") setTransferDestination("Cash on Hands");
                        else setTransferDestination("Petty Cash");
                      }
                    }}
                  >
                    <option value="Cash on Hands" hidden={transferDestination === "Cash on Hands"}>Cash on Hands A/c</option>
                    <option value="Petty Cash" hidden={transferDestination === "Petty Cash"}>Petty Cash A/c</option>
                    {banks.map((b) => (
                      <option key={b._id} value={b._id} hidden={transferDestination === b._id}>{b.bankName} - {b.accountNumber}</option>
                    ))}
                  </select>
                  <div className="mt-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 inline-block px-2 py-0.5 rounded">
                    Balance: ₹ {
                      transferSource === "Cash on Hands" || transferSource === "Petty Cash"
                        ? (summaryData.find(s => s.accountKey === transferSource)?.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
                        : (banks.find(b => b._id === transferSource)?.currentBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
                    }
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Transfer To</label>
                  <select 
                    name="transferToSource" 
                    required 
                    className={theme.formInputGray}
                    value={transferDestination}
                    onChange={(e) => {
                      const newDest = e.target.value;
                      setTransferDestination(newDest);
                      if (newDest === transferSource) {
                        if (newDest !== "Cash on Hands") setTransferSource("Cash on Hands");
                        else setTransferSource("Petty Cash");
                      }
                    }}
                  >
                    <option value="Cash on Hands" hidden={transferSource === "Cash on Hands"}>Cash on Hands A/c</option>
                    <option value="Petty Cash" hidden={transferSource === "Petty Cash"}>Petty Cash A/c</option>
                    {banks.map((b) => (
                      <option key={b._id} value={b._id} hidden={transferSource === b._id}>{b.bankName} - {b.accountNumber}</option>
                    ))}
                  </select>
                  <div className="mt-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 inline-block px-2 py-0.5 rounded">
                    Balance: ₹ {
                      transferDestination === "Cash on Hands" || transferDestination === "Petty Cash"
                        ? (summaryData.find(s => s.accountKey === transferDestination)?.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
                        : (banks.find(b => b._id === transferDestination)?.currentBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
                    }
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Description (Optional)</label>
                <input type="text" name="description" placeholder="e.g. Weekly refill" className={theme.formInputGray} />
              </div>
              
              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowRefillModal(false)}
                  className={theme.btnCancel}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={theme.btnPrimary}
                >
                  Transfer Amount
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
