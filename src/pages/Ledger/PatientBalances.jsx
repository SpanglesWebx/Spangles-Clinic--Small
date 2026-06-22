import React, { useState, useEffect } from "react";
import { FaUserInjured, FaSearch, FaCreditCard } from "react-icons/fa";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";
const API = import.meta.env.VITE_API_URL;

export default function PatientBalances() {
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    fetchBalances();
  }, []);

  const fetchBalances = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/api/ledger/patient-balances`);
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
    b.mobile.includes(searchTerm)
  );

  const indexOfLastItem = page * rowsPerPage;
  const indexOfFirstItem = indexOfLastItem - rowsPerPage;
  const currentItems = filteredBalances.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className={theme.pageContainer}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className={theme.pageTitle}>Patient Balances</h1>
          <p className="text-gray-500 mt-1 text-sm">Track outstanding dues from patients.</p>
        </div>
        

      </div>

      <div className={theme.tableCard}>
        <div className="p-4 border-b border-gray-200 bg-white flex items-center justify-between shrink-0">
           <div className="relative w-64">
             <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
             <input
               type="text"
               placeholder="Search by name or mobile..."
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
                <th className={theme.th}>Patient Name</th>
                <th className={theme.th}>Mobile</th>
                <th className={theme.th}>Total Billed (₹)</th>
                <th className={theme.th}>Total Paid (₹)</th>
                <th className={theme.th}>Balance Due (₹)</th>
                <th className={`${theme.th} text-center`}>Action</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8">Loading...</td></tr>
              ) : currentItems.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-8 text-gray-400">No outstanding balances found.</td></tr>
              ) : (
                currentItems.map((b, idx) => (
                  <tr key={idx} className={theme.tr}>
                    <td className={theme.td}>
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 rounded-full bg-blue-50 text-[#2e37a4] flex items-center justify-center shrink-0">
                            <FaUserInjured size={14} />
                         </div>
                         <span className={theme.tdBold}>{b.name}</span>
                      </div>
                    </td>
                    <td className={`${theme.td} text-gray-600`}>{b.mobile}</td>
                    <td className={`${theme.td} text-gray-600 font-medium`}>{b.totalBilled.toLocaleString()}</td>
                    <td className={`${theme.td} text-[#059669] font-medium`}>{b.totalPaid.toLocaleString()}</td>
                    <td className={`${theme.td} font-bold text-[#dc2626]`}>
                      {b.totalDue.toLocaleString()}
                    </td>
                    <td className={`${theme.td} text-center`}>
                       <button className={theme.btnOutline + " mx-auto"}>
                         <FaCreditCard size={12}/> Collect
                       </button>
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
          setRowsPerPage={setRowsPerPage}
          totalEntries={filteredBalances.length}
        />
      )}
    </div>
  );
}
