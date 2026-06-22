import React, { useState, useEffect } from "react";
import { FaFilePdf, FaPrint, FaSearch } from "react-icons/fa";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { theme } from "../../styles/theme";
import { CustomDatePicker } from "../../components/CustomDatePicker";
const API = import.meta.env.VITE_API_URL;

export default function BalanceSheet() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: "",
    endDate: new Date().toISOString().split("T")[0] // Default to today
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams();
      if (dateRange.startDate) query.append("startDate", dateRange.startDate);
      if (dateRange.endDate) query.append("endDate", dateRange.endDate);
      
      const res = await fetch(`${API}/api/ledger/balance-sheet?${query.toString()}`);
      const data = await res.json();
      setReport(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handlePDF = () => {
    const doc = new jsPDF();
    
    doc.setTextColor(46, 55, 164);
    doc.setFontSize(16);
    doc.text("SPANGLES CLINIC", 105, 15, { align: "center" });
    
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text("CLINIC BALANCE SHEET", 105, 22, { align: "center" });
    doc.setFontSize(10);
    doc.text(`As of ${new Date(dateRange.endDate).toLocaleDateString("en-GB")}`, 105, 28, { align: "center" });

    const tableColumn = ["Liabilities & Capital", "Amount (Rs)", "Assets", "Amount (Rs)"];
    const tableRows = [];

    const formatCol = (num) => {
      if (!num || Number(num) === 0) return "";
      return Number(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    // Prepare left side rows
    const leftRows = [
      [{ content: "CAPITAL", styles: { fontStyle: 'bold', textColor: [46, 55, 164] } }, ""],
      ["Capital Fund", formatCol(capitalFund)],
      ["", ""],
      [{ content: "LIABILITIES", styles: { fontStyle: 'bold', textColor: [46, 55, 164] } }, ""],
      ["Supplier Balance", formatCol(liabilities["Supplier Balance"])],
      ["Current Liabilities", formatCol(liabilities["Current Liabilities"])],
      ["Long Term Liabilities", formatCol(liabilities["Long Term Liabilities"])]
    ].filter(r => r[1] !== "" || typeof r[0] === 'object' || r[0] === "");

    // Prepare right side rows
    const rightRows = [
      [{ content: "CURRENT ASSETS", styles: { fontStyle: 'bold', textColor: [46, 55, 164] } }, ""],
      ["Cash in Hand", formatCol(assets["Cash in Hand"])],
      ["Bank Accounts", formatCol(assets["Bank Accounts"])],
      ["Patient Receivables", formatCol(assets["Patient Receivables"])],
      ["Other Current Assets", formatCol(assets["Other Current Assets"])],
      ["", ""],
      [{ content: "INVENTORY / STOCK", styles: { fontStyle: 'bold', textColor: [46, 55, 164] } }, ""],
      ["Pharmacy Stock", formatCol(assets["Pharmacy Stock"])],
      ["Lab Stock", formatCol(assets["Lab Stock"])],
      ["", ""],
      [{ content: "FIXED ASSETS", styles: { fontStyle: 'bold', textColor: [46, 55, 164] } }, ""],
      ["Fixed Assets", formatCol(assets["Fixed Assets"])]
    ].filter(r => r[1] !== "" || typeof r[0] === 'object' || r[0] === "");

    const maxRows = Math.max(leftRows.length, rightRows.length);
    for (let i = 0; i < maxRows; i++) {
      const left = leftRows[i] || ["", ""];
      const right = rightRows[i] || ["", ""];
      tableRows.push([left[0], left[1], right[0], right[1]]);
    }

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 35,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [46, 55, 164] },
      columnStyles: {
        1: { halign: 'right' },
        3: { halign: 'right' }
      },
      foot: [[
        { content: "TOTAL", styles: { fontStyle: 'bold' } },
        { content: formatCol(leftSideTotal), styles: { halign: 'right', fontStyle: 'bold' } },
        { content: "TOTAL", styles: { fontStyle: 'bold' } },
        { content: formatCol(rightSideTotal), styles: { halign: 'right', fontStyle: 'bold' } }
      ]],
      footStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0] }
    });

    doc.save(`Balance_Sheet_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  // Safe accessors
  const assets = report?.assets || {};
  const liabilities = report?.liabilities || {};
  const capital = report?.capital || {};

  const totalAssets = assets["Total Assets"] || 0;
  const totalLiabilities = liabilities["Total Liabilities"] || 0;
  const capitalFund = capital["Capital Fund"] || 0;
  
  // To perfectly balance: Liabilities Side = Liabilities + Capital Fund (which equals Assets)
  const leftSideTotal = totalLiabilities + capitalFund; 
  const rightSideTotal = totalAssets;

  const renderRow = (label, amount, isBold = false) => {
    if (!amount || amount === 0) return null;
    return (
      <div className="flex py-1 ml-2 items-center hover:bg-gray-50 print:hover:bg-transparent transition-colors">
        <span className={`uppercase text-gray-600 print:text-black flex-1 pr-2 ${isBold ? 'font-bold text-gray-800' : 'font-medium'}`}>{label}</span>
        <span className={`w-32 text-right tabular-nums print:text-black ${isBold ? 'font-bold text-gray-900' : 'text-gray-700'}`}>
          {amount.toLocaleString('en-IN', {minimumFractionDigits: 2})}
        </span>
      </div>
    );
  };

  return (
    <div className={theme.pageContainer}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 no-print">
        <div>
          <h1 className={theme.pageTitle}>Balance Sheet</h1>
          <p className="text-gray-500 mt-1 text-sm">Assets, Liabilities, and Capital summary.</p>
        </div>
        
        <div className="flex items-center gap-3">
           <div className="flex items-center bg-white border border-gray-200 rounded-sm px-3 h-[36px]">
              <span className="text-gray-400 mr-2 text-sm">As of</span>
              <CustomDatePicker 
                value={dateRange.endDate}
                onChange={val => setDateRange({...dateRange, endDate: val})}
                triggerClassName="text-sm font-medium text-gray-700 outline-none w-28 cursor-pointer flex items-center h-full"
                className="w-28"
              />
           </div>
           <button onClick={fetchData} className={theme.btnPrimary}>
             Search
           </button>
           <button onClick={fetchData} className={`${theme.btnPrimary} h-[36px]`}>
             <FaSearch size={12}/> Search
           </button>
           <button onClick={handlePDF} className={`${theme.btnPrimary} h-[36px]`}>
             <FaFilePdf size={12}/> PDF
           </button>
           <button onClick={handlePrint} className={`${theme.btnPrimary} h-[36px]`}>
             <FaPrint size={12}/> Print Report
           </button>
        </div>
      </div>

      <div className="bg-white border border-[#e2e8f0] rounded-sm w-full h-fit print:border-none print:shadow-none print:m-0 print:p-0" id="print-area">
        
        {/* Print Header */}
        <div className="hidden print:block text-center mb-6">
          <h1 className="text-xl font-bold uppercase tracking-wide">SPANGLES CLINIC</h1>
          <p className="text-sm font-bold mt-2 uppercase">CLINIC BALANCE SHEET</p>
          <h2 className="text-base font-bold mt-1">
            As of {new Date(dateRange.endDate).toLocaleDateString("en-GB")}
          </h2>
          <div className="border-b-2 border-black mt-2"></div>
        </div>

        <div className="p-4 border-b border-gray-200 bg-white flex items-center gap-3 no-print">
           <div>
             <h3 className="font-bold text-gray-800 text-base">Balance Sheet Report</h3>
             <p className="text-xs text-gray-500">As of {new Date(dateRange.endDate).toLocaleDateString()}</p>
           </div>
        </div>
        
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : (
          <div className="flex flex-col md:flex-row print:flex-row w-full text-[11px] print:text-[10px] md:text-sm">
            {/* Liabilities Column (Left) */}
            <div className="w-full md:w-1/2 print:w-1/2 border-r border-gray-200 print:border-black min-h-[400px]">
              <div className="flex items-center border-b border-gray-200 print:border-black font-bold p-3 text-xs print:text-[11px] uppercase bg-gray-50 print:bg-transparent text-gray-500 print:text-black">
                <span className="flex-1">Liabilities & Capital</span>
                <span className="w-32 text-right">Amount (₹)</span>
              </div>
              <div className="p-4">
                <div className="mb-6">
                  <div className="font-bold uppercase mb-2 text-[13px] print:text-[12px] text-[#2e37a4] print:text-black tracking-wider border-b border-gray-200 print:border-black pb-1">CAPITAL</div>
                  {renderRow("Capital Fund", capitalFund, true)}
                  <div className="text-[10px] text-gray-400 italic ml-2 mt-1 print:hidden">(Formula: Total Assets - Total Liabilities)</div>
                </div>

                <div className="mb-6">
                  <div className="font-bold uppercase mb-2 text-[13px] print:text-[12px] text-[#2e37a4] print:text-black tracking-wider border-b border-gray-200 print:border-black pb-1">LIABILITIES</div>
                  {renderRow("Supplier Balance", liabilities["Supplier Balance"])}
                  {renderRow("Current Liabilities", liabilities["Current Liabilities"])}
                  {renderRow("Long Term Liabilities", liabilities["Long Term Liabilities"])}
                </div>
              </div>
            </div>

            {/* Assets Column (Right) */}
            <div className="w-full md:w-1/2 print:w-1/2 min-h-[400px]">
              <div className="flex items-center border-b border-gray-200 print:border-black font-bold p-3 text-xs print:text-[11px] uppercase bg-gray-50 print:bg-transparent text-gray-500 print:text-black">
                <span className="flex-1">Assets</span>
                <span className="w-32 text-right">Amount (₹)</span>
              </div>
              <div className="p-4">
                <div className="mb-6">
                  <div className="font-bold uppercase mb-2 text-[13px] print:text-[12px] text-[#2e37a4] print:text-black tracking-wider border-b border-gray-200 print:border-black pb-1">CURRENT ASSETS</div>
                  {renderRow("Cash in Hand", assets["Cash in Hand"])}
                  {renderRow("Bank Accounts", assets["Bank Accounts"])}
                  {renderRow("Patient Receivables", assets["Patient Receivables"])}
                  {renderRow("Other Current Assets", assets["Other Current Assets"])}
                </div>

                <div className="mb-6">
                  <div className="font-bold uppercase mb-2 text-[13px] print:text-[12px] text-[#2e37a4] print:text-black tracking-wider border-b border-gray-200 print:border-black pb-1">INVENTORY / STOCK</div>
                  {renderRow("Pharmacy Stock", assets["Pharmacy Stock"])}
                  {renderRow("Lab Stock", assets["Lab Stock"])}
                </div>

                <div className="mb-6">
                  <div className="font-bold uppercase mb-2 text-[13px] print:text-[12px] text-[#2e37a4] print:text-black tracking-wider border-b border-gray-200 print:border-black pb-1">FIXED ASSETS</div>
                  {renderRow("Fixed Assets", assets["Fixed Assets"])}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Totals Row */}
        {!loading && (
          <div className="flex flex-col md:flex-row print:flex-row w-full border-t border-gray-200 print:border-t-2 print:border-black text-[13px] print:text-[12px] md:text-sm">
            <div className="w-full md:w-1/2 print:w-1/2 flex items-center px-4 py-5 border-r border-gray-200 print:border-black bg-white print:bg-transparent">
              <span className="font-black text-gray-800 print:text-black uppercase tracking-widest">TOTAL</span>
              <span className="ml-auto text-right tabular-nums font-black text-gray-900 print:text-black text-xl tracking-tight pr-4">₹{leftSideTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
            </div>
            <div className="w-full md:w-1/2 print:w-1/2 flex items-center px-4 py-5 bg-white print:bg-transparent">
              <span className="font-black text-gray-800 print:text-black uppercase tracking-widest pl-2">TOTAL</span>
              <span className="ml-auto text-right tabular-nums font-black text-gray-900 print:text-black text-xl tracking-tight pr-4">₹{rightSideTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
            </div>
          </div>
        )}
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
