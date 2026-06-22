import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaSearch, FaEye, FaTimes } from "react-icons/fa";
import { MdPayment } from "react-icons/md";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";
const API = import.meta.env.VITE_API_URL;

export default function SupplierBalances() {
  const navigate = useNavigate();
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);

  const [banks, setBanks] = useState([]);
  const [summaryData, setSummaryData] = useState([]);

  const [payForm, setPayForm] = useState({
    amount: "",
    paymentMethod: "Cash on Hands",
    bankAccountId: "",
    date: new Date().toISOString().split("T")[0],
    referenceNo: "",
    notes: ""
  });

  useEffect(() => {
    fetchBalances();
    fetchDependencies();
    fetchSummary();
  }, []);

  const fetchDependencies = async () => {
    try {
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
            accountKey: k,
            balance: data.summary?.closingBalance || 0
          });
        }
      }
      setSummaryData(sData);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchBalances = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/api/ledger/supplier-balances`);
      const data = await res.json();
      setBalances(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredBalances = balances.filter(b => 
    b.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    b.phone.includes(searchTerm)
  );

  const indexOfLastItem = page * rowsPerPage;
  const indexOfFirstItem = indexOfLastItem - rowsPerPage;
  const currentItems = filteredBalances.slice(indexOfFirstItem, indexOfLastItem);

  const handlePaySubmit = (e) => {
    e.preventDefault();
    alert(`Payment of ₹${payForm.amount} for ${selectedSupplier.name} initiated!`);
    setShowPayModal(false);
  };

  return (
    <div className={theme.pageContainer}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className={theme.pageTitle}>Supplier Balances</h1>
          <p className="text-gray-500 mt-1 text-sm">Track outstanding dues owed to suppliers.</p>
        </div>
      </div>

      <div className={theme.tableCard}>
        <div className="p-4 border-b border-gray-200 bg-white flex items-center justify-between shrink-0">
           <div className="relative w-64">
             <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
             <input
               type="text"
               placeholder="Search by name or phone..."
               className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-sm outline-none focus:border-[#2e37a4] transition-colors"
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
             />
           </div>
        </div>
        
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Supplier Name</th>
                <th className={theme.th}>Company Name</th>
                <th className={theme.th}>Phone</th>
                <th className={theme.th}>Ledger Name</th>
                <th className={theme.th}>Total Billed (₹)</th>
                <th className={theme.th}>Total Paid (₹)</th>
                <th className={theme.th}>Balance Due (₹)</th>
                <th className={theme.th}>Action</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {loading ? (
                <tr><td colSpan="8" className="text-center py-8">Loading...</td></tr>
              ) : currentItems.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-8 text-gray-400">No outstanding balances found.</td></tr>
              ) : (
                currentItems.map((b, idx) => (
                  <tr key={idx} className={theme.tr}>
                    <td className={theme.td}>
                      <span className={theme.tdBold}>{b.name}</span>
                    </td>
                    <td className={`${theme.td} text-gray-600`}>{b.companyName}</td>
                    <td className={`${theme.td} text-gray-600`}>{b.phone}</td>
                    <td className={`${theme.td} text-blue-700 font-semibold`}>Supplier Balance</td>
                    <td className={`${theme.td} text-gray-600 font-medium`}>{b.totalBilled.toLocaleString()}</td>
                    <td className={`${theme.td} text-[#059669] font-medium`}>{b.totalPaid.toLocaleString()}</td>
                    <td className={`${theme.td} font-bold text-[#dc2626]`}>
                      {b.totalDue.toLocaleString()}
                    </td>
                    <td className={theme.td}>
                       <div className="flex items-center gap-2">
                         <button 
                           onClick={() => { setSelectedSupplier(b); setShowPayModal(true); }}
                           className={theme.btnOutline + " !p-2"} title="Pay">
                           <MdPayment size={16} className="text-[#2e37a4]"/>
                         </button>
                         <button 
                           onClick={() => navigate(`/ledger/supplier-balances/view/${b.supplierId}`, { state: { supplier: b } })}
                           className={theme.btnOutline + " !p-2"} title="View">
                           <FaEye size={14} className="text-gray-500 hover:text-gray-700"/>
                         </button>
                       </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredBalances.length > 0 && (
        <Pagination
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          totalEntries={filteredBalances.length}
        />
      )}

      {/* Pay Supplier Modal */}
      {showPayModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-lg font-bold text-gray-800">Make Payment - {selectedSupplier.name}</h2>
              <button onClick={() => setShowPayModal(false)} className="text-gray-400 hover:text-red-500">
                <FaTimes size={20} />
              </button>
            </div>
            
            <form onSubmit={handlePaySubmit} className="p-6 space-y-4">
              <div className="bg-emerald-50 border border-emerald-100 rounded-md p-3 flex justify-between items-center">
                <span className="text-emerald-800 font-medium text-sm">Outstanding Due Balance</span>
                <span className="text-emerald-700 font-bold text-lg">₹{selectedSupplier.totalDue.toLocaleString()}</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Payment Date</label>
                  <input 
                    type="date" 
                    required
                    value={payForm.date}
                    onChange={(e) => setPayForm({...payForm, date: e.target.value})}
                    className={theme.formInputGray}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Amount to Pay (₹)</label>
                  <input 
                    type="number" 
                    required
                    max={selectedSupplier.totalDue}
                    value={payForm.amount}
                    onChange={(e) => setPayForm({...payForm, amount: e.target.value})}
                    className={theme.formInputGray}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Payment Method</label>
                  <select 
                    className={theme.formInputGray}
                    value={payForm.paymentMethod}
                    onChange={(e) => setPayForm({...payForm, paymentMethod: e.target.value, bankAccountId: ""})}
                  >
                    <option value="Cash on Hands">Cash on Hands</option>
                    <option value="Petty Cash">Petty Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                    <option value="UPI">UPI</option>
                  </select>
                  {(payForm.paymentMethod === "Cash on Hands" || payForm.paymentMethod === "Petty Cash") && (
                    <div className="mt-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 inline-block px-2 py-0.5 rounded">
                      Balance: ₹ {
                        (summaryData.find(s => s.accountKey === payForm.paymentMethod)?.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
                      }
                    </div>
                  )}
                </div>

                {payForm.paymentMethod === "Bank Transfer" && (
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Select Bank</label>
                    <select
                      required
                      value={payForm.bankAccountId}
                      onChange={e => setPayForm({ ...payForm, bankAccountId: e.target.value })}
                      className={theme.formInputGray}
                    >
                      <option value="">-- Choose Bank --</option>
                      {banks.map(b => (
                        <option key={b._id} value={b._id}>{b.bankName} (...{b.accountNumber.slice(-4)})</option>
                      ))}
                    </select>
                    {payForm.bankAccountId && (
                      <div className="mt-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 inline-block px-2 py-0.5 rounded">
                        Balance: ₹ {
                          (banks.find(b => b._id === payForm.bankAccountId)?.currentBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
                        }
                      </div>
                    )}
                  </div>
                )}
                
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Reference No</label>
                  <input 
                    type="text" 
                    value={payForm.referenceNo}
                    onChange={(e) => setPayForm({...payForm, referenceNo: e.target.value})}
                    className={theme.formInputGray}
                    placeholder="e.g. UPI Ref / Cheque No"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Remarks / Description</label>
                <input 
                  type="text"
                  value={payForm.notes}
                  onChange={(e) => setPayForm({...payForm, notes: e.target.value})}
                  className={theme.formInputGray}
                  placeholder="Payment notes..."
                />
              </div>

              <div className="flex justify-end gap-3 mt-6 border-t border-gray-100 pt-4">
                <button type="button" onClick={() => setShowPayModal(false)} className={theme.btnCancel}>Cancel</button>
                <button type="submit" className={theme.btnPrimary}>Save Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
