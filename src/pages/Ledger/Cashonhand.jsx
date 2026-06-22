import React, { useState, useEffect } from "react";
import { FaPlus, FaCoins, FaExclamationTriangle, FaTimes } from "react-icons/fa";
import { theme } from "../../styles/theme";
const API = import.meta.env.VITE_API_URL;

export default function PettyCash() {
  const [summaryData, setSummaryData] = useState([]);
  const [activityStatus, setActivityStatus] = useState({ cash: false, petty: false });
  const [loading, setLoading] = useState(true);
  const [showOpeningBalanceModal, setShowOpeningBalanceModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [toastMsg, setToastMsg] = useState(null);

  useEffect(() => {
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split("T")[0];
      
      const resCash = await fetch(`${API}/api/ledger/petty-cash?account=Cash on Hands`);
      const dataCash = await resCash.json();
      
      const resPetty = await fetch(`${API}/api/ledger/petty-cash?account=Petty Cash`);
      const dataPetty = await resPetty.json();
      
      const cashHasActivity = (dataCash.transactions && dataCash.transactions.length > 0) || (dataCash.summary && dataCash.summary.openingBalance !== 0);
      const pettyHasActivity = (dataPetty.transactions && dataPetty.transactions.length > 0) || (dataPetty.summary && dataPetty.summary.openingBalance !== 0);
      setActivityStatus({ cash: cashHasActivity, petty: pettyHasActivity });

      const pettyBalance = dataPetty.summary?.closingBalance || 0;
      setSummaryData([
        { id: 1, name: "Cash on Hands A/c", accountKey: "Cash on Hands", balance: dataCash.summary?.closingBalance || 0, date: today },
        { id: 2, name: "Petty Cash A/c", accountKey: "Petty Cash", balance: pettyBalance, date: today }
      ]);
      
      if (pettyBalance <= 1000) {
        setToastMsg(`Warning: Petty Cash balance is low (₹${pettyBalance.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })})`);
        setTimeout(() => setToastMsg(null), 6000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddOpeningBalance = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    
    data.source = "Cashbook";
    data.type = "Income";
    data.category = "Opening Balance";
    
    try {
      const res = await fetch(`${API}/api/ledger/receipt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        setShowOpeningBalanceModal(false);
        fetchSummary();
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

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <div className={theme.pageContainer}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className={theme.pageTitle}>Cash on Hands</h1>
          </div>
          <p className="text-gray-500 mt-1 text-sm">
            Overview of cash on hands and petty cash balances.
          </p>
        </div>

        {!loading && (!activityStatus.cash || !activityStatus.petty) && (
          <div className="flex items-center gap-3 w-full md:w-auto">
            <button 
              onClick={() => setShowOpeningBalanceModal(true)}
              className={theme.btnPrimary}
            >
              <FaPlus className="text-sm" />
              Add Opening Balance
            </button>
          </div>
        )}
      </div>

      <div className="bg-white border border-[#e2e8f0] rounded-sm overflow-hidden w-full">
        <div className="overflow-x-auto no-scrollbar">
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={`${theme.th} w-24 text-center uppercase tracking-wider`}>SL NO.</th>
                <th className={`${theme.th} uppercase tracking-wider`}>ACCOUNT NAME</th>
                <th className={`${theme.th} uppercase tracking-wider`}>CURRENT BALANCE</th>
                <th className={`${theme.th} uppercase tracking-wider`}>BALANCE CREATED</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {summaryData.map((item) => (
                <tr 
                  key={item.id} 
                  className={theme.tr}
                >
                  <td className={`${theme.td} text-center text-gray-500 font-medium`}>{item.id}</td>
                  <td className={`${theme.td} font-bold text-gray-800`}>{item.name}</td>
                  <td className={`${theme.td} font-bold text-[#059669]`}>
                    ₹ {item.balance.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                  </td>
                  <td className={`${theme.td} text-gray-500`}>{formatDate(item.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showOpeningBalanceModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-lg font-bold text-gray-800">Add Opening Balance</h2>
              <button onClick={() => setShowOpeningBalanceModal(false)} className="text-gray-400 hover:text-red-500"><FaTimes size={20} /></button>
            </div>
            <form onSubmit={handleAddOpeningBalance} className="p-6 space-y-4">
              <div>
                <label className={theme.formLabel}>Date</label>
                <input type="date" name="date" required defaultValue={new Date().toISOString().split("T")[0]} className={theme.formInputGray} />
              </div>
              
              <div>
                <label className={theme.formLabel}>Account</label>
                <select name="paymentMethod" required className={theme.formInputGray}>
                  {!activityStatus.cash && <option value="Cash on Hands">Cash on Hands A/c</option>}
                  {!activityStatus.petty && <option value="Petty Cash">Petty Cash A/c</option>}
                </select>
              </div>

              <div>
                <label className={theme.formLabel}>Amount (₹)</label>
                <input type="number" step="0.01" name="amount" required placeholder="0.00" className={theme.formInputGray} />
              </div>
              
              <div className="flex justify-center mt-4 border-t border-gray-100 pt-4">
                <button type="submit" className={theme.btnPrimary}>
                  Save Opening Balance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-4 right-4 bg-red-500 text-white px-6 py-3 rounded-xl shadow-lg z-50 flex items-center gap-3 animate-bounce">
          <span className="font-bold">⚠️</span>
          <span className="text-sm font-semibold">{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="ml-4 text-white/80 hover:text-white">&times;</button>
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
