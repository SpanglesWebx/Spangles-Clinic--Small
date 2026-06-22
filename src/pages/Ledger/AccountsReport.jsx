import React, { useState, useEffect } from "react";
import { FaFileInvoiceDollar, FaCalendarAlt, FaDownload } from "react-icons/fa";
import { theme } from "../../styles/theme";
import { CustomDatePicker } from "../../components/CustomDatePicker";
import Pagination from "../../components/Pagination";
const API = import.meta.env.VITE_API_URL;

export default function AccountsReport() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0]
  });
  
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    fetchReport();
  }, [dateRange]);

  const fetchReport = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams(dateRange).toString();
      const res = await fetch(`${API}/api/ledger/report?${query}`);
      const data = await res.json();
      setReport(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const accounts = report?.accounts || {};
  
  let totalDebit = 0;
  let totalCredit = 0;

  const accountRows = Object.keys(accounts).map(name => {
    const acc = accounts[name];
    totalDebit += acc.debit || 0;
    totalCredit += acc.credit || 0;
    return { name, ...acc };
  });

  const indexOfLastItem = page * rowsPerPage;
  const indexOfFirstItem = indexOfLastItem - rowsPerPage;
  const currentItems = accountRows.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className={theme.pageContainer}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className={theme.pageTitle}>Accounts Report (Trial Balance)</h1>
          <p className="text-gray-500 mt-1 text-sm">Summary of all ledger accounts and balances.</p>
        </div>
        
        <div className="flex items-center gap-3">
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
           <button className={theme.btnPrimary}>
             <FaDownload size={12} /> Export
           </button>
        </div>
      </div>

      <div className={theme.tableCard}>
        <div className="p-4 border-b border-gray-200 bg-white flex items-center gap-3 shrink-0">

           <div>
             <h3 className="font-bold text-gray-800 text-base">Trial Balance</h3>
             <p className="text-xs text-gray-500">For the period {new Date(dateRange.startDate).toLocaleDateString()} - {new Date(dateRange.endDate).toLocaleDateString()}</p>
           </div>
        </div>
        
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={`${theme.th} w-12 text-center`}>#</th>
                <th className={theme.th}>Ledger Account</th>
                <th className={theme.th}>Debit Balance (₹)</th>
                <th className={theme.th}>Credit Balance (₹)</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {loading ? (
                <tr><td colSpan="4" className="text-center py-8">Loading...</td></tr>
              ) : currentItems.length === 0 ? (
                <tr><td colSpan="4" className="text-center py-8 text-gray-400">No accounts found in this period.</td></tr>
              ) : (
                <>
                  {currentItems.map((acc, idx) => (
                    <tr key={idx} className={theme.tr}>
                      <td className={`${theme.td} text-center font-mono text-gray-500`}>{indexOfFirstItem + idx + 1}</td>
                      <td className={theme.tdBold}>{acc.name}</td>
                      <td className={`${theme.td} font-medium text-gray-700`}>
                        {acc.type === 'Expense' ? acc.debit.toLocaleString() : "-"}
                      </td>
                      <td className={`${theme.td} font-medium text-gray-700`}>
                        {acc.type === 'Income' ? acc.credit.toLocaleString() : "-"}
                      </td>
                    </tr>
                  ))}
                  
                  <tr className="bg-gray-50 font-bold border-t-2 border-gray-200">
                     <td className={`${theme.td} text-right text-gray-800`} colSpan="2">TOTAL</td>
                     <td className={`${theme.td} text-[#dc2626] text-base`}>{totalDebit.toLocaleString()}</td>
                     <td className={`${theme.td} text-[#059669] text-base`}>{totalCredit.toLocaleString()}</td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {accountRows.length > 0 && (
        <Pagination
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          totalEntries={accountRows.length}
        />
      )}
    </div>
  );
}
