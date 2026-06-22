import React, { useState, useEffect } from "react";
import { FaPrint, FaFilePdf, FaSearch } from "react-icons/fa";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { theme } from "../../styles/theme";
import { CustomDatePicker } from "../../components/CustomDatePicker";
const API = import.meta.env.VITE_API_URL;

export default function PaymentReport() {
  const [allData, setAllData] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [ledgers, setLedgers] = useState([]);
  const [selectedLedger, setSelectedLedger] = useState("");
  const [dateRange, setDateRange] = useState({
    startDate: "",
    endDate: ""
  });

  const [totalAmount, setTotalAmount] = useState(0);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/api/ledger/payment`);
      const data = await res.json();
      
      const allTransactions = data.transactions || [];
      
      allTransactions.sort((a, b) => {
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

      for (let i = allTransactions.length - 1; i >= 0; i--) {
        const t = allTransactions[i];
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

        if (!dateCounts[dateKey]) {
          dateCounts[dateKey] = { count: 0, map: {} };
        }
        if (!dateCounts[dateKey].map[sharedId]) {
          dateCounts[dateKey].count++;
          dateCounts[dateKey].map[sharedId] = String(dateCounts[dateKey].count).padStart(3, '0');
        }
        t.transNo = dateCounts[dateKey].map[sharedId];

        if (!paymentRefMap[sharedId]) {
          globalPayCount++;
          paymentRefMap[sharedId] = `Pay-${String(globalPayCount).padStart(2, '0')}`;
        }
        t.paymentRefNo = paymentRefMap[sharedId];
      }

      setAllData(allTransactions);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (overrideLedger) => {
    const activeLedger = overrideLedger !== undefined ? overrideLedger : selectedLedger;
    let filtered = allData;
    if (dateRange.startDate && dateRange.endDate) {
      const startDate = new Date(dateRange.startDate).setHours(0, 0, 0, 0);
      const endDate = new Date(dateRange.endDate).setHours(23, 59, 59, 999);
      filtered = filtered.filter(t => {
        const d = new Date(t.date).getTime();
        return d >= startDate && d <= endDate;
      });
    } else if (!activeLedger) {
      setTransactions([]);
      setTotalAmount(0);
      setLedgers([]);
      return;
    }
    
    // Extract unique ledgers available in the current date filter BEFORE ledger filtering
    const uniqueLedgers = [...new Set(filtered.map(t => t.ledgerName).filter(Boolean))].sort();
    setLedgers(uniqueLedgers);

    if (activeLedger) {
      // If the selected ledger doesn't exist in the new date range, clear the selection
      if (uniqueLedgers.includes(activeLedger)) {
        filtered = filtered.filter(t => t.ledgerName === activeLedger);
      } else {
        setSelectedLedger("");
      }
    }

    setTransactions(filtered);
    setTotalAmount(filtered.reduce((sum, t) => sum + (Number(t.amount) || 0), 0));
  };

  const handlePDF = () => {
    const doc = new jsPDF();
    
    doc.setTextColor(46, 55, 164);
    doc.setFontSize(16);
    doc.text("CLINIC PAYMENT REPORT", 105, 15, { align: "center" });
    
    doc.setTextColor(0, 0, 0);
    
    let periodText = "All Time";
    if (dateRange.startDate && dateRange.endDate) {
      periodText = `${new Date(dateRange.startDate).toLocaleDateString("en-GB")} to ${new Date(dateRange.endDate).toLocaleDateString("en-GB")}`;
    }
    doc.setFontSize(10);
    doc.text(`Period: ${periodText}`, 105, 22, { align: "center" });

    const tableColumn = ["Date", "Trans No", "Payment Ref No", "Ledger Name", "Description", "Amount (Rs)"];
    const tableRows = [];

    transactions.forEach(t => {
      const rowData = [
        new Date(t.date).toLocaleDateString("en-GB"),
        t.transNo || t.referenceNo || "-",
        t.paymentRefNo || "-",
        t.ledgerName || "-",
        t.description || "-",
        t.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"
      ];
      tableRows.push(rowData);
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 30,
      margin: { left: 10, right: 10 },
      styles: { fontSize: 8, fillColor: [255, 255, 255] },
      didParseCell: function(data) {
        if (data.section === 'body' && data.row.index % 2 === 1) {
          data.cell.styles.fillColor = [249, 250, 251];
        }
      },
      columnStyles: {
        5: { halign: 'right' }
      },
      headStyles: { fillColor: [46, 55, 164] },
      foot: [[
        "", "", "", "", 
        { content: "Total Payments", styles: { halign: 'left' } }, 
        { content: `Rs ${totalAmount.toLocaleString('en-IN', {minimumFractionDigits: 2})}`, styles: { halign: 'right' } }
      ]],
      footStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold' }
    });

    doc.save(`Payment_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className={theme.pageContainer}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 no-print">
        <div>
          <h1 className={theme.pageTitle}>Payment Report</h1>
          <p className="text-gray-500 mt-1 text-sm">Detailed report of all payments for the period.</p>
        </div>
        
        <div className="flex items-center gap-3 flex-wrap">
           <select
             value={selectedLedger}
             onChange={e => {
               setSelectedLedger(e.target.value);
               handleSearch(e.target.value);
             }}
             className="border border-gray-200 rounded-sm px-3 h-[36px] text-sm text-gray-700 outline-none w-48 bg-white"
           >
             <option value="">All Ledgers</option>
             {ledgers.map(l => (
               <option key={l} value={l}>{l}</option>
             ))}
           </select>
           <div className="flex items-center bg-white border border-gray-200 rounded-sm px-3 h-[36px]">
              <CustomDatePicker 
                value={dateRange.startDate}
                onChange={val => setDateRange({...dateRange, startDate: val})}
                triggerClassName="text-sm font-medium text-gray-700 outline-none w-[125px] cursor-pointer flex items-center h-full"
                className="w-[125px]"
              />
              <span className="text-gray-400 mx-2 text-sm">to</span>
              <CustomDatePicker 
                value={dateRange.endDate}
                onChange={val => setDateRange({...dateRange, endDate: val})}
                triggerClassName="text-sm font-medium text-gray-700 outline-none w-[125px] cursor-pointer flex items-center h-full"
                className="w-[125px]"
              />
           </div>
           <button onClick={() => handleSearch()} className={theme.btnPrimary}>
             Search
           </button>
           <button onClick={handlePDF} className={theme.btnPrimary}>
             <FaFilePdf size={12}/> PDF
           </button>
           <button onClick={handlePrint} className={`${theme.btnPrimary} h-[36px]`}>
             <FaPrint size={12}/> Print
           </button>
        </div>
      </div>

      <div className="bg-white border border-[#e2e8f0] rounded-sm w-full h-fit print:border-none print:shadow-none print:m-0 print:p-0" id="print-area">
        
        {/* Print Header */}
        <div className="hidden print:block text-center mb-6">
          <h1 className="text-xl font-bold uppercase tracking-wide">SPANGLES CLINIC</h1>
          <h2 className="text-base font-bold mt-1">
            Payment Report for the Period {dateRange.startDate ? new Date(dateRange.startDate).toLocaleDateString("en-GB") : "..."} - {dateRange.endDate ? new Date(dateRange.endDate).toLocaleDateString("en-GB") : "..."}
          </h2>
          <div className="border-b-2 border-black mt-2 mb-4"></div>
        </div>

        <div className="p-4 border-b border-gray-200 bg-white flex items-center gap-3 no-print">
           <div>
             <h3 className="font-bold text-gray-800 text-base">Payment Transactions</h3>
             {dateRange.startDate && dateRange.endDate && (
               <p className="text-xs text-gray-500">Period {new Date(dateRange.startDate).toLocaleDateString()} to {new Date(dateRange.endDate).toLocaleDateString()}</p>
             )}
           </div>
        </div>
        
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : (
          <div className="w-full">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-500 print:text-black print:bg-transparent uppercase text-xs border-b border-gray-200 print:border-black">
                <tr>
                  <th className="p-3 font-semibold">Date</th>
                  <th className="p-3 font-semibold">Trans No</th>
                  <th className="p-3 font-semibold">Payment Ref No</th>
                  <th className="p-3 font-semibold">Ledger Name</th>
                  <th className="p-3 font-semibold">Description</th>
                  <th className="p-3 font-semibold text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 print:divide-gray-300">
                {transactions.length > 0 ? (
                  transactions.map((t, idx) => (
                    <tr key={idx} className="hover:bg-gray-50 print:hover:bg-transparent transition-colors text-gray-700 print:text-black">
                      <td className="p-3">{new Date(t.date).toLocaleDateString("en-GB")}</td>
                      <td className="p-3">{t.transNo || t.referenceNo || "-"}</td>
                      <td className="p-3 font-bold">{t.paymentRefNo || "-"}</td>
                      <td className="p-3 font-semibold">{t.ledgerName || "-"}</td>
                      <td className="p-3 max-w-[150px] truncate" title={t.description}>{t.description || "-"}</td>
                      <td className="p-3 text-right tabular-nums font-bold">
                        {t.amount?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="p-8 text-center text-gray-500">
                      No payments found for the selected period.
                    </td>
                  </tr>
                )}
              </tbody>
              {transactions.length > 0 && (
                <tfoot className="border-t border-gray-200 print:border-gray-300 font-bold text-gray-900 print:text-black bg-gray-50 print:bg-transparent">
                  <tr>
                    <td colSpan="4"></td>
                    <td className="p-3 text-left uppercase tracking-widest text-[13px] print:text-[12px]">Total Payments</td>
                    <td className="p-3 text-right tabular-nums text-lg print:text-base tracking-tight">
                      ₹{totalAmount.toLocaleString('en-IN', {minimumFractionDigits: 2})}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>
      
      {/* Print Styles */}
      <style>{`
        @media print {
          @page { margin: 10mm; }
          body * { visibility: hidden; }
          .no-print { display: none !important; }
          #print-area, #print-area * { visibility: visible; }
          #print-area { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>
    </div>
  );
}
