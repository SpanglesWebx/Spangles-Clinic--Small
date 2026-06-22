import React, { useState, useEffect } from "react";
import { FaLandmark, FaArrowRight, FaArrowLeft, FaCalendarAlt, FaPlus, FaFilter, FaTimes } from "react-icons/fa";
import { CustomDatePicker } from "../../components/CustomDatePicker";
import { theme } from "../../styles/theme";
import Toast from "../../components/Toast";
const API = import.meta.env.VITE_API_URL;

export default function Bankbook() {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ openingBalance: 0, closingBalance: 0, totalBankIn: 0, totalBankOut: 0 });
  const [bankAccounts, setBankAccounts] = useState([]);
  const [ledgerMasters, setLedgerMasters] = useState([]);
  const [selectedBank, setSelectedBank] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [newAccountNumber, setNewAccountNumber] = useState("");
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState('success');
  
  const [dateRange, setDateRange] = useState({
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0]
  });

  useEffect(() => {
    fetchBankAccounts();
    fetchLedgerMasters();
  }, []);

  useEffect(() => {
    fetchBankbook();
  }, [dateRange, selectedBank]);

  const fetchBankAccounts = async () => {
    try {
      const res = await fetch(`${API}/api/ledger/banks`);
      const data = await res.json();
      setBankAccounts(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLedgerMasters = async () => {
    try {
      const res = await fetch(`${API}/api/ledger/masters`);
      const data = await res.json();
      setLedgerMasters(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchBankbook = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams(dateRange);
      if (selectedBank) queryParams.append("bankAccountId", selectedBank);
      
      const res = await fetch(`${API}/api/ledger/bankbook?${queryParams.toString()}`);
      const data = await res.json();
      
      const sortedTransactions = (data.transactions || []).sort((a, b) => new Date(a.date) - new Date(b.date));
      
      let currentBal = data.summary?.openingBalance || 0;
      const transactionsWithBal = sortedTransactions.map(t => {
         if(t.type === 'Income') currentBal += t.amount;
         if(t.type === 'Expense') currentBal -= t.amount;
         return { ...t, runningBalance: currentBal };
      });
      
      setTransactions(transactionsWithBal);
      setSummary(data.summary || { openingBalance: 0, closingBalance: 0, totalBankIn: 0, totalBankOut: 0 });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddBank = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    
    try {
      const res = await fetch(`${API}/api/ledger/banks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        setToastType("success");
        setToastMsg("Bank account saved successfully!");
        setShowAddBankModal(false);
        fetchBankAccounts();
      } else {
        const err = await res.json().catch(() => null);
        setToastType("error");
        setToastMsg(err?.message || "Failed to save bank account");
      }
    } catch (err) {
      console.error(err);
      setToastType("error");
      setToastMsg("An error occurred");
    }
  };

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
          <h1 className={theme.pageTitle}>Bank Book</h1>
          <p className="text-gray-500 mt-1 text-sm">Track all bank, card, and UPI transactions.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
           <div className="flex items-center bg-white border border-gray-200 rounded-sm px-3 h-[36px]">
             <FaFilter className="text-gray-400 mr-2" size={12} />
             <select 
               className="text-sm font-medium text-gray-700 outline-none bg-transparent"
               value={selectedBank}
               onChange={(e) => setSelectedBank(e.target.value)}
             >
               <option value="">All Banks (Consolidated)</option>
               {bankAccounts.map(b => (
                 <option key={b._id} value={b._id}>{b.bankName} - {b.accountNumber.slice(-4)}</option>
               ))}
             </select>
           </div>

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
             onClick={() => {
                setNewAccountNumber("");
                setShowAddBankModal(true);
              }}
             className={theme.btnPrimary}
           >
             <FaLandmark /> Add Bank
           </button>
        </div>
      </div>


      {selectedBank === "" ? (
        <div className={theme.tableCard}>
          <div className={theme.tableWrapper}>
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={theme.th}>Bank Name</th>
                  <th className={theme.th}>Account Name</th>
                  <th className={theme.th}>Account Number</th>
                  <th className={theme.th}>IFSC Code</th>
                  <th className={`${theme.th} text-right`}>Current Balance (₹)</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {bankAccounts.map((b) => (
                  <tr key={b._id} className={theme.tr}>
                    <td className={`${theme.td} font-bold text-gray-800`}>{b.bankName}</td>
                    <td className={`${theme.td} font-medium text-gray-600`}>{b.accountName}</td>
                    <td className={`${theme.td} text-gray-500`}>{b.accountNumber}</td>
                    <td className={`${theme.td} text-gray-500`}>{b.ifscCode || "-"}</td>
                    <td className={`${theme.td} text-right font-semibold text-[#2e37a4]`}>
                      {(b.currentBalance || 0).toLocaleString()}
                    </td>
                  </tr>
                ))}
                {bankAccounts.length === 0 && (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-gray-500">
                      No bank accounts found. Click "Add Bank" to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className={theme.tableCard}>
          <div className={theme.tableWrapper}>
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={`${theme.th} w-32`}>Date</th>
                  <th className={theme.th}>Particulars</th>
                  <th className={theme.th}>Vch Type</th>
                  <th className={`${theme.th} text-right`}>Deposit (₹)</th>
                  <th className={`${theme.th} text-right`}>Withdrawal (₹)</th>
                  <th className={`${theme.th} text-right bg-blue-50/50`}>Balance (₹)</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {loading ? (
                  <tr><td colSpan="6" className="text-center py-8">Loading...</td></tr>
                ) : (
                  <>
                    {/* Removed Opening Balance row as requested */}
                    
                    {transactions.map((t) => (
                      <tr key={t.id} className={theme.tr}>
                        <td className={`${theme.td} text-gray-600`}>
                          {new Date(t.date).toLocaleDateString()}
                        </td>
                        <td className={theme.td}>
                          <div className="font-medium text-gray-800">{t.category}</div>
                          <div className="text-xs text-gray-500 mt-0.5">{t.description}</div>
                        </td>
                        <td className={`${theme.td} font-medium text-gray-500`}>{t.source}</td>
                        <td className={`${theme.td} text-right font-medium text-[#059669]`}>
                          {t.type === "Income" ? t.amount.toLocaleString() : ""}
                        </td>
                        <td className={`${theme.td} text-right font-medium text-[#dc2626]`}>
                          {t.type === "Expense" ? t.amount.toLocaleString() : ""}
                        </td>
                        <td className={`${theme.td} text-right font-semibold text-[#2e37a4] bg-blue-50/30`}>
                           {t.runningBalance.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                    
                    <tr className="bg-gray-50/80 font-bold border-t-2 border-gray-300">
                       <td className={theme.td} colSpan="3">Current Balance</td>
                       <td className={`${theme.td} text-right text-[#059669]`}>{summary.totalBankIn.toLocaleString()}</td>
                       <td className={`${theme.td} text-right text-[#dc2626]`}>{summary.totalBankOut.toLocaleString()}</td>
                       <td className={`${theme.td} text-right text-[#2e37a4] bg-blue-50/50`}>{summary.closingBalance.toLocaleString()}</td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Bank Account Modal */}
      {showAddBankModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2"><FaLandmark /> Add Bank Account</h2>
              <button onClick={() => setShowAddBankModal(false)} className="text-gray-400 hover:text-red-500"><FaTimes size={20} /></button>
            </div>
            <form onSubmit={handleAddBank} className="p-6 space-y-4">
              <div>
                <label className={theme.formLabel}>Bank Name</label>
                <input type="text" name="bankName" required placeholder="e.g. HDFC Bank, SBI" className={theme.formInputGray} />
              </div>
              <div>
                <label className={theme.formLabel}>Account Name</label>
                <input type="text" name="accountName" required placeholder="e.g. Clinic Current A/c" className={theme.formInputGray} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={theme.formLabel}>Account Number</label>
                  <input 
                    type="text" 
                    name="accountNumber" 
                    required 
                    value={newAccountNumber}
                    onChange={(e) => setNewAccountNumber(e.target.value)}
                    className={theme.formInputGray} 
                  />
                </div>
                <div>
                  <label className={theme.formLabel}>IFSC Code</label>
                  <input type="text" name="ifscCode" className={theme.formInputGray} />
                </div>
              </div>
              
              {!bankAccounts.some(b => b.accountNumber === newAccountNumber) && (
                <div>
                  <label className={theme.formLabel}>Current Balance (₹)</label>
                  <input type="number" name="openingBalance" defaultValue={0} step="0.01" className={theme.formInputGray} />
                </div>
              )}
              
              <div className="flex justify-center mt-4 border-t border-gray-100 pt-4">
                <button type="submit" className={theme.btnPrimary}>
                  Save Bank Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
