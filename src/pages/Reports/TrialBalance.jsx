import React, { useState, useEffect } from "react";
import { FaDownload , FaFilePdf , FaPrint, FaSearch } from "react-icons/fa";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { theme } from "../../styles/theme";
import { CustomDatePicker } from "../../components/CustomDatePicker";
const API = import.meta.env.VITE_API_URL;

export default function TrialBalance() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0]
  });

  useEffect(() => {
    fetchReport();
  }, []);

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

  const handlePrint = () => { window.print(); };

  const handlePDF = () => {
    const doc = new jsPDF();
    
    doc.setTextColor(46, 55, 164);
    doc.setFontSize(16);
    doc.text("CLINIC TRIAL BALANCE", 105, 15, { align: "center" });
    
    doc.setTextColor(0, 0, 0);
    const periodText = `${new Date(dateRange.startDate).toLocaleDateString("en-GB")} to ${new Date(dateRange.endDate).toLocaleDateString("en-GB")}`;
    doc.setFontSize(10);
    doc.text(`Period: ${periodText}`, 105, 22, { align: "center" });

    const tableColumn = ["Sl.No", "Description", "Opening", "Dr Amount", "Cr Amount", "Closing"];
    const tableRows = [];

    groups.forEach(group => {
      tableRows.push([{ content: group.title, colSpan: 6, styles: { fontStyle: 'italic', fontStyle: 'bold', fillColor: [240, 240, 240] } }]);
      
      group.rows.forEach(row => {
        tableRows.push([
          row.slNo + ".",
          row.description,
          formatBal(row.opening, row.isDrNormal),
          formatCol(row.debit),
          formatCol(row.credit),
          formatBal(row.closing, row.isDrNormal)
        ]);
      });
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 30,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [46, 55, 164] },
      columnStyles: {
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' }
      },
      foot: [[
        { content: "TOTAL", colSpan: 3, styles: { halign: 'right' } },
        { content: formatCol(grandTotalDr), styles: { halign: 'right' } },
        { content: formatCol(grandTotalCr), styles: { halign: 'right' } },
        ""
      ]],
      footStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold' }
    });

    doc.save(`Trial_Balance_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const formatBal = (amount, isDrNormal) => {
    if (!amount || amount === 0) return "....";
    const abs = Math.abs(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (isDrNormal) {
      return amount > 0 ? `${abs} Dr` : `${abs} Cr`;
    } else {
      return amount > 0 ? `${abs} Cr` : `${abs} Dr`;
    }
  };

  const formatCol = (num) => {
    if (!num || Number(num) === 0) return "....";
    return Number(num).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const groups = [];
  let slNo = 1;
  let grandTotalDr = 0;
  let grandTotalCr = 0;

  if (report) {
    // CASH A/C
    const cashGroup = { title: "CASH A/C", rows: [] };
    if (report.balances?.cash) {
      const b = report.balances.cash;
      grandTotalDr += b.debit || 0;
      grandTotalCr += b.credit || 0;
      cashGroup.rows.push({
        slNo: slNo++,
        description: "CASH A/C",
        opening: b.opening,
        debit: b.debit || 0,
        credit: b.credit || 0,
        closing: b.closing,
        isDrNormal: true
      });
    }
    if (report.balances?.pettyCash) {
      const b = report.balances.pettyCash;
      grandTotalDr += b.debit || 0;
      grandTotalCr += b.credit || 0;
      cashGroup.rows.push({
        slNo: slNo++,
        description: "PETTY CASH A/C",
        opening: b.opening,
        debit: b.debit || 0,
        credit: b.credit || 0,
        closing: b.closing,
        isDrNormal: true
      });
    }
    if (cashGroup.rows.length) groups.push(cashGroup);

    // BANK A/C
    const bankGroup = { title: "BANK A/C", rows: [] };
    if (report.balances?.banks) {
      report.balances.banks.forEach(b => {
        grandTotalDr += b.debit || 0;
        grandTotalCr += b.credit || 0;
        bankGroup.rows.push({
          slNo: slNo++,
          description: b.name.toUpperCase(),
          opening: b.opening,
          debit: b.debit || 0,
          credit: b.credit || 0,
          closing: b.closing,
          isDrNormal: true
        });
      });
    }

    if (report.balances?.uncategorizedBank) {
      const ub = report.balances.uncategorizedBank;
      if (ub.debit > 0 || ub.credit > 0 || ub.opening !== 0 || ub.closing !== 0) {
        grandTotalDr += ub.debit || 0;
        grandTotalCr += ub.credit || 0;
        bankGroup.rows.push({
          slNo: slNo++,
          description: "UNCATEGORIZED BANK A/C",
          opening: ub.opening,
          debit: ub.debit || 0,
          credit: ub.credit || 0,
          closing: ub.closing,
          isDrNormal: true
        });
      }
    }
    
    if (bankGroup.rows.length) groups.push(bankGroup);

    // INCOME AND EXPENSES
    const incomeGroup = { title: "INCOME A/C", rows: [] };
    const expenseGroup = { title: "EXPENSE A/C", rows: [] };

    if (report.accounts) {
      Object.keys(report.accounts).forEach(name => {
        const acc = report.accounts[name];
        grandTotalDr += acc.debit || 0;
        grandTotalCr += acc.credit || 0;
        
        const isDrNormal = acc.type === 'Expense';
        const row = {
          slNo: slNo++,
          description: name.toUpperCase(),
          opening: acc.opening || 0,
          debit: acc.debit || 0,
          credit: acc.credit || 0,
          closing: acc.balance,
          isDrNormal
        };
        
        if (acc.type === 'Income') incomeGroup.rows.push(row);
        else expenseGroup.rows.push(row);
      });
    }

    if (incomeGroup.rows.length) groups.push(incomeGroup);
    if (expenseGroup.rows.length) groups.push(expenseGroup);
  }

  return (
    <div className={theme.pageContainer}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 no-print">
        <div>
          <h1 className={theme.pageTitle}>Trial Balance</h1>
          <p className="text-gray-500 mt-1 text-sm">Comprehensive ledger trial balance report.</p>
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
           <button onClick={fetchReport} className={`${theme.btnPrimary} h-[36px]`}>
             <FaSearch size={12}/> Search
           </button>
           <button onClick={handlePDF} className={`${theme.btnPrimary} h-[36px]`}>
             <FaFilePdf size={12}/> PDF
           </button>
           <button onClick={handlePrint} className={`${theme.btnPrimary} h-[36px]`}>
             <FaPrint size={12}/> Print
           </button>
        </div>
      </div>

      <div className={`${theme.tableCard} bg-white border border-[#e2e8f0] rounded-sm w-full h-fit print:border-none print:shadow-none print:m-0 print:p-0`} id="print-area">
        {/* Print Header */}
        <div className="hidden print:block text-center mb-6">
          <h1 className="text-xl font-bold uppercase tracking-wide">SPANGLES CLINIC</h1>
          <h2 className="text-base font-bold mt-1">
            TRIAL BALANCE
          </h2>
          <p className="text-sm font-bold mt-1">
            Period: {new Date(dateRange.startDate).toLocaleDateString("en-GB")} to {new Date(dateRange.endDate).toLocaleDateString("en-GB")}
          </p>
          <div className="border-b-2 border-black mt-2"></div>
        </div>

        <div className="p-4 border-b border-gray-200 bg-white flex flex-col items-center justify-center text-center shrink-0 no-print">
           <h3 className="font-bold text-gray-700 text-base mt-1 uppercase">TRIAL BALANCE</h3>
           <p className="text-xs text-gray-500 mt-1">Period: {new Date(dateRange.startDate).toLocaleDateString()} to {new Date(dateRange.endDate).toLocaleDateString()}</p>
        </div>
        
        <div className={theme.tableWrapper + " bg-white p-4"}>
          <table className="w-full text-sm text-gray-800 border-collapse">
            <thead>
              <tr className="border-t border-b border-gray-300">
                <th className="py-2 px-2 text-left font-semibold w-12">Sl.No</th>
                <th className="py-2 px-2 text-left font-semibold">Description</th>
                <th className="py-2 px-2 text-right font-semibold">Opening Balance</th>
                <th className="py-2 px-2 text-right font-semibold">Dr Amount</th>
                <th className="py-2 px-2 text-right font-semibold">Cr Amount</th>
                <th className="py-2 px-2 text-right font-semibold">Closing Balance</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8">Loading...</td></tr>
              ) : groups.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-8 text-gray-400">No data found in this period.</td></tr>
              ) : (
                <>
                  {groups.map((group, gIdx) => (
                    <React.Fragment key={gIdx}>
                      <tr>
                        <td colSpan="6" className="py-3 px-2 font-bold italic text-gray-900 border-b border-gray-100">
                          {group.title}
                        </td>
                      </tr>
                      {group.rows.map((row) => (
                        <tr key={row.description} className="hover:bg-gray-50 transition-colors border-b border-gray-50">
                          <td className="py-2 px-2 text-gray-600">{row.slNo}.</td>
                          <td className="py-2 px-2 pl-6 font-medium">{row.description}</td>
                          <td className="py-2 px-2 text-right text-gray-600 whitespace-nowrap">{formatBal(row.opening, row.isDrNormal)}</td>
                          <td className="py-2 px-2 text-right text-gray-600 whitespace-nowrap">{formatCol(row.debit)}</td>
                          <td className="py-2 px-2 text-right text-gray-600 whitespace-nowrap">{formatCol(row.credit)}</td>
                          <td className="py-2 px-2 text-right font-semibold whitespace-nowrap">{formatBal(row.closing, row.isDrNormal)}</td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                  
                  {/* Final Totals Row */}
                  <tr className="border-t-2 border-b-2 border-gray-400 font-bold bg-gray-50">
                    <td colSpan="3" className="py-3 px-2 text-right text-gray-800">TOTAL</td>
                    <td className="py-3 px-2 text-right text-gray-800">{formatCol(grandTotalDr)}</td>
                    <td className="py-3 px-2 text-right text-gray-800">{formatCol(grandTotalCr)}</td>
                    <td></td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          @page { margin: 10mm; }
          body * {
            visibility: hidden;
          }
          .no-print {
            display: none !important;
          }
          #print-area, #print-area * {
            visibility: visible;
          }
          #print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
