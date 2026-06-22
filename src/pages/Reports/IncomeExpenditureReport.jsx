import React, { useState, useEffect } from "react";
import { FaFileInvoiceDollar, FaFilePdf, FaPrint, FaSearch } from "react-icons/fa";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { theme } from "../../styles/theme";
import { CustomDatePicker } from "../../components/CustomDatePicker";
import { calculateDepreciation } from "../../utils/depreciationLogic";
const API = import.meta.env.VITE_API_URL;

export default function IncomeExpenditureReport() {
  const [report, setReport] = useState(null);
  const [openingReport, setOpeningReport] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [masters, setMasters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState({
    startDate: "",
    endDate: ""
  });

  const fetchData = async () => {
    if (!dateRange.startDate || !dateRange.endDate) {
      setReport(null);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const query = new URLSearchParams(dateRange).toString();
      
      const prevDate = new Date(dateRange.startDate);
      prevDate.setDate(prevDate.getDate() - 1);
      const openingQuery = new URLSearchParams({ endDate: prevDate.toISOString().split("T")[0] }).toString();
      const allHistoryQuery = new URLSearchParams({ endDate: dateRange.endDate }).toString();

      const [reportRes, mastersRes, openingRes, paymentsRes, incomeRes] = await Promise.all([
        fetch(`${API}/api/ledger/report?${query}`),
        fetch(`${API}/api/ledger/masters`),
        fetch(`${API}/api/ledger/report?${openingQuery}`),
        fetch(`${API}/api/ledger/payment?${allHistoryQuery}`),
        fetch(`${API}/api/ledger/income?${allHistoryQuery}`)
      ]);
      
      const reportData = await reportRes.json();
      const mastersData = await mastersRes.json();
      const openingData = await openingRes.json();
      const paymentsData = await paymentsRes.json();
      const incomeData = await incomeRes.json();
      
      setReport(reportData);
      setMasters(mastersData);
      setOpeningReport(openingData);
      setTransactions([...(paymentsData.transactions || []), ...(incomeData.transactions || [])]);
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
    doc.text("Income & Expenditure A/C", 105, 22, { align: "center" });
    doc.setFontSize(10);
    const periodText = `${dateRange.startDate && new Date(dateRange.startDate).toLocaleDateString("en-GB")} to ${dateRange.endDate && new Date(dateRange.endDate).toLocaleDateString("en-GB")}`;
    doc.text(`Period: ${periodText}`, 105, 28, { align: "center" });

    const tableColumn = ["Expenditure", "Amount (Rs)", "Income", "Amount (Rs)"];
    const tableRows = [];

    const formatCol = (num) => {
      if (!num || Number(num) === 0) return "";
      return Number(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const leftRows = [];
    const rightRows = [];

    // Left Side: Expenditures
    expenditureAccountTypes.forEach(accountTypeName => {
      leftRows.push([{ content: accountTypeName, styles: { fontStyle: 'bold', textColor: [46, 55, 164] } }, ""]);
      Object.keys(expenditures[accountTypeName]).sort().forEach(categoryName => {
        leftRows.push([{ content: categoryName, styles: { fontStyle: 'bold' } }, ""]);
        expenditures[accountTypeName][categoryName].forEach(item => leftRows.push([item.name, formatCol(item.amount)]));
      });
      leftRows.push(["", ""]);
    });

    if (totalDepreciationAmount > 0) {
      leftRows.push([{ content: "DEPRECIATION", styles: { fontStyle: 'bold' } }, ""]);
      leftRows.push(["To DEPRECIATION - as per annexed statement", formatCol(totalDepreciationAmount)]);
      leftRows.push(["", ""]);
    }

    if (surplus > 0) {
      leftRows.push(["SURPLUS (Excess of Income)", formatCol(surplus)]);
    }

    // Right Side: Incomes
    incomeAccountTypes.forEach(accountTypeName => {
      rightRows.push([{ content: accountTypeName, styles: { fontStyle: 'bold', textColor: [46, 55, 164] } }, ""]);
      Object.keys(incomes[accountTypeName]).sort().forEach(categoryName => {
        rightRows.push([{ content: categoryName, styles: { fontStyle: 'bold' } }, ""]);
        incomes[accountTypeName][categoryName].forEach(item => rightRows.push([item.name, formatCol(item.amount)]));
      });
      rightRows.push(["", ""]);
    });

    if (deficit > 0) {
      rightRows.push(["DEFICIT (Excess of Exp.)", formatCol(deficit)]);
    }

    const cleanRows = (rows) => rows.filter(r => r[1] !== "" || typeof r[0] === 'object' || r[0] === "");
    const clLeftRows = cleanRows(leftRows);
    const clRightRows = cleanRows(rightRows);

    const maxRows = Math.max(clLeftRows.length, clRightRows.length);
    for (let i = 0; i < maxRows; i++) {
      const left = clLeftRows[i] || ["", ""];
      const right = clRightRows[i] || ["", ""];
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
        { content: formatCol(grandTotal), styles: { halign: 'right', fontStyle: 'bold' } },
        { content: "TOTAL", styles: { fontStyle: 'bold' } },
        { content: formatCol(grandTotal), styles: { halign: 'right', fontStyle: 'bold' } }
      ]],
      footStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0] }
    });

    doc.save(`Income_Expenditure_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const accounts = report?.accounts || {};
  
  const getHierarchy = (ledgerName, type) => {
    let master = masters.find(m => 
      m.ledgerName && m.ledgerName.trim().toLowerCase() === ledgerName?.trim().toLowerCase()
    );
    if (!master) {
      master = masters.find(m => 
        !m.ledgerName && m.subcategory && m.subcategory.trim().toLowerCase() === ledgerName?.trim().toLowerCase()
      );
    }
    if (master) return { accountType: master.category, category: master.subcategory };
    return type === 'Income' ? { accountType: "Direct Incomes", category: "OTHER INCOMES" } : { accountType: "Direct Expenses", category: "OTHER EXPENSES" };
  };

  const incomes = {};
  let totalIncome = 0;

  const expenditures = {};
  let totalExpenditure = 0;

  Object.keys(accounts).forEach(name => {
    const acc = accounts[name];
    const { accountType, category } = getHierarchy(name, acc.type);
    
    if (acc.type === 'Income') {
      const net = (acc.credit || 0) - (acc.debit || 0);
      if (net > 0) {
        if (!incomes[accountType]) incomes[accountType] = {};
        if (!incomes[accountType][category]) incomes[accountType][category] = [];
        incomes[accountType][category].push({ name, amount: net });
        totalIncome += net;
      }
    } else if (acc.type === 'Expense') {
      const net = (acc.debit || 0) - (acc.credit || 0);
      if (net > 0) {
        if (!expenditures[accountType]) expenditures[accountType] = {};
        if (!expenditures[accountType][category]) expenditures[accountType][category] = [];
        expenditures[accountType][category].push({ name, amount: net });
        totalExpenditure += net;
      }
    }
  });

  const incomeAccountTypes = Object.keys(incomes).sort();
  const expenditureAccountTypes = Object.keys(expenditures).sort();

  // Calculate Depreciation using the shared utility
  let totalDepreciationAmount = 0;
  if (report && openingReport && dateRange.startDate && dateRange.endDate) {
    const openingAccounts = openingReport?.accounts || {};
    const deprData = calculateDepreciation({ masters, openingAccounts, transactions, dateRange });
    totalDepreciationAmount = deprData.totalDepreciationAmount || 0;
  }

  // Add depreciation to total expenditures BEFORE calculating surplus/deficit
  totalExpenditure += totalDepreciationAmount;

  const surplus = totalIncome > totalExpenditure ? totalIncome - totalExpenditure : 0;
  const deficit = totalExpenditure > totalIncome ? totalExpenditure - totalIncome : 0;

  const grandTotal = Math.max(totalIncome, totalExpenditure);

  const renderAccountType = (accountTypeName, categoriesObj) => {
    const catKeys = Object.keys(categoriesObj).sort();
    return (
      <div key={accountTypeName} className="mb-6">
        <div className="font-bold uppercase mb-2 text-[13px] print:text-[12px] text-[#2e37a4] print:text-black tracking-wider border-b border-gray-200 print:border-black pb-1">{accountTypeName}</div>
        {catKeys.map(cat => renderCategory(cat, categoriesObj[cat]))}
      </div>
    );
  };

  const renderCategory = (categoryName, items) => {
    const groupTotal = items.reduce((sum, item) => sum + item.amount, 0);
    return (
      <div key={categoryName} className="mb-4 ml-2">
        <div className="font-bold uppercase mb-1 text-gray-700 print:text-black text-[11px]">{categoryName}</div>
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          return (
            <div key={i} className="flex py-0.5 ml-2 items-center hover:bg-gray-50 print:hover:bg-transparent transition-colors">
              <span className="uppercase text-gray-600 font-medium print:text-black flex-1 truncate pr-2">{item.name}</span>
              <span className="w-24 text-right tabular-nums text-gray-700 print:text-black">{item.amount.toFixed(2)}</span>
              <span className={`w-24 text-right tabular-nums print:text-black ${isLast ? 'font-bold text-gray-900' : ''}`}>
                {isLast ? groupTotal.toFixed(2) : ''}
              </span>
            </div>
          )
        })}
      </div>
    );
  };

  return (
    <div className={theme.pageContainer}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 no-print">
        <div>
          <h1 className={theme.pageTitle}>Income & Expenditure A/C</h1>
          <p className="text-gray-500 mt-1 text-sm">Statement of comprehensive income and expenditures.</p>
        </div>
        
        <div className="flex items-center gap-3">
           <div className="flex items-center bg-white border border-gray-200 rounded-sm px-3 h-[36px]">
              <CustomDatePicker 
                value={dateRange.startDate}
                onChange={val => setDateRange({...dateRange, startDate: val})}
                triggerClassName="text-sm font-medium text-gray-700 outline-none w-32 cursor-pointer flex items-center h-full"
                className="w-32"
              />
              <span className="text-gray-400 mx-2 text-sm">to</span>
              <CustomDatePicker 
                value={dateRange.endDate}
                onChange={val => setDateRange({...dateRange, endDate: val})}
                triggerClassName="text-sm font-medium text-gray-700 outline-none w-32 cursor-pointer flex items-center h-full"
                className="w-32"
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
          <h2 className="text-base font-bold mt-1">
            Income & Expenditure A/C for the Period {dateRange.startDate && new Date(dateRange.startDate).toLocaleDateString("en-GB")} - {dateRange.endDate && new Date(dateRange.endDate).toLocaleDateString("en-GB")}
          </h2>
          <div className="border-b-2 border-black mt-2"></div>
        </div>

        <div className="p-4 border-b border-gray-200 bg-white flex items-center gap-3 no-print">
           <div>
             <h3 className="font-bold text-gray-800 text-base">Income & Expenditure</h3>
             <p className="text-xs text-gray-500">
                Period {dateRange.startDate && new Date(dateRange.startDate).toLocaleDateString()} to {dateRange.endDate && new Date(dateRange.endDate).toLocaleDateString()}
             </p>
           </div>
        </div>
        
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : !report ? (
          <div className="p-8 text-center text-gray-400 flex flex-col items-center justify-center space-y-3">
             <FaFileInvoiceDollar className="text-4xl text-gray-300"/>
             <p>Select a date range and click Search to view the report.</p>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row print:flex-row w-full text-[11px] print:text-[10px] md:text-sm">
            {/* Expenditure Column (Left) */}
            <div className="w-full md:w-1/2 print:w-1/2 border-r border-gray-200 print:border-black min-h-[400px]">
              <div className="flex items-center border-b border-gray-200 print:border-black font-bold p-3 text-xs print:text-[11px] uppercase bg-gray-50 print:bg-transparent text-gray-500 print:text-black">
                <span className="flex-1">Expenditure</span>
                <span className="w-24 text-right">Amount</span>
                <span className="w-24 text-right">Total</span>
              </div>
              <div className="p-4">
                {expenditureAccountTypes.map(accType => renderAccountType(accType, expenditures[accType]))}
                
                {totalDepreciationAmount > 0 && (
                  <div className="mt-4 mb-2">
                    <div className="font-bold uppercase mb-1 text-gray-700 print:text-black text-[11px]">DEPRECIATION - as per annexed statement</div>
                    <div className="flex py-0.5 ml-2 items-center hover:bg-gray-50 print:hover:bg-transparent transition-colors">
                      <span className="uppercase text-gray-600 font-medium print:text-black flex-1 truncate pr-2">To DEPRECIATION - as per annexed statement</span>
                      <span className="w-24 text-right tabular-nums text-gray-700 print:text-black"></span>
                      <span className="w-24 text-right tabular-nums font-bold text-gray-900 print:text-black">{totalDepreciationAmount.toFixed(2)}</span>
                    </div>
                  </div>
                )}
                
                {surplus > 0 && (
                  <div className="mt-6 pt-4 border-t border-gray-200 print:border-black">
                    <div className="flex py-1 ml-2 items-center">
                      <span className="uppercase text-[#2e37a4] font-bold print:text-black flex-1 truncate pr-2">SURPLUS (Excess of Income)</span>
                      <span className="w-24 text-right tabular-nums text-gray-700 print:text-black"></span>
                      <span className="w-24 text-right tabular-nums font-bold text-[#2e37a4] print:text-black">{surplus.toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Income Column (Right) */}
            <div className="w-full md:w-1/2 print:w-1/2 min-h-[400px]">
              <div className="flex items-center border-b border-gray-200 print:border-black font-bold p-3 text-xs print:text-[11px] uppercase bg-gray-50 print:bg-transparent text-gray-500 print:text-black">
                <span className="flex-1">Income</span>
                <span className="w-24 text-right">Amount</span>
                <span className="w-24 text-right">Total</span>
              </div>
              <div className="p-4">
                {incomeAccountTypes.map(accType => renderAccountType(accType, incomes[accType]))}
                
                {deficit > 0 && (
                  <div className="mt-6 pt-4 border-t border-gray-200 print:border-black">
                    <div className="flex py-1 ml-2 items-center">
                      <span className="uppercase text-red-600 font-bold print:text-black flex-1 truncate pr-2">DEFICIT (Excess of Exp.)</span>
                      <span className="w-24 text-right tabular-nums text-gray-700 print:text-black"></span>
                      <span className="w-24 text-right tabular-nums font-bold text-red-600 print:text-black">{deficit.toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Totals Row */}
        {!loading && (
          <div className="flex flex-col md:flex-row print:flex-row w-full border-t border-gray-200 print:border-t-2 print:border-black text-[13px] print:text-[12px] md:text-sm">
            <div className="w-full md:w-1/2 print:w-1/2 flex items-center px-4 py-5 border-r border-gray-200 print:border-black bg-white print:bg-transparent">
              <span className="font-black text-gray-800 print:text-black uppercase tracking-widest">TOTAL</span>
              <span className="ml-auto text-right tabular-nums font-black text-gray-900 print:text-black text-xl tracking-tight pr-4">₹{grandTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
            </div>
            <div className="w-full md:w-1/2 print:w-1/2 flex items-center px-4 py-5 bg-white print:bg-transparent">
              <span className="font-black text-gray-800 print:text-black uppercase tracking-widest pl-2">TOTAL</span>
              <span className="ml-auto text-right tabular-nums font-black text-gray-900 print:text-black text-xl tracking-tight pr-4">₹{grandTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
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
