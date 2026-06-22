import React, { useState, useEffect } from "react";
import { FaCalendarAlt, FaPrint, FaFileInvoiceDollar } from "react-icons/fa";
import { theme } from "../../styles/theme";
import { CustomDatePicker } from "../../components/CustomDatePicker";
const API = import.meta.env.VITE_API_URL;

export default function ReceiptPaymentReport() {
  const [report, setReport] = useState(null);
  const [masters, setMasters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0]
  });

  useEffect(() => {
    fetchData();
  }, [dateRange]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams(dateRange).toString();
      
      const [reportRes, mastersRes] = await Promise.all([
        fetch(`${API}/api/ledger/report?${query}`),
        fetch(`${API}/api/ledger/masters`)
      ]);
      
      const reportData = await reportRes.json();
      const mastersData = await mastersRes.json();
      
      setReport(reportData);
      setMasters(mastersData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const accounts = report?.accounts || {};
  const balancesData = report?.balances || null;
  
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

  const receipts = {};
  let totalReceipts = 0;

  const payments = {};
  let totalPayments = 0;

  Object.keys(accounts).forEach(name => {
    const acc = accounts[name];
    const { accountType, category } = getHierarchy(name, acc.type);
    
    if (acc.type === 'Income' && acc.credit > 0) {
      if (!receipts[accountType]) receipts[accountType] = {};
      if (!receipts[accountType][category]) receipts[accountType][category] = [];
      receipts[accountType][category].push({ name, amount: acc.credit });
      totalReceipts += acc.credit;
    } else if (acc.type === 'Expense' && acc.debit > 0) {
      if (!payments[accountType]) payments[accountType] = {};
      if (!payments[accountType][category]) payments[accountType][category] = [];
      payments[accountType][category].push({ name, amount: acc.debit });
      totalPayments += acc.debit;
    }
  });

  const receiptAccountTypes = Object.keys(receipts).sort();
  const paymentAccountTypes = Object.keys(payments).sort();

  let grandTotalReceipts = totalReceipts;
  let grandTotalPayments = totalPayments;

  if (balancesData) {
    const openCash = (balancesData.cash?.opening || 0) + (balancesData.pettyCash?.opening || 0);
    const openBank = (balancesData.banks || []).reduce((sum, b) => sum + (b.opening || 0), 0) + (balancesData.uncategorizedBank?.opening || 0);
    grandTotalReceipts += openCash + openBank;

    const closeCash = (balancesData.cash?.closing || 0) + (balancesData.pettyCash?.closing || 0);
    const closeBank = (balancesData.banks || []).reduce((sum, b) => sum + (b.closing || 0), 0) + (balancesData.uncategorizedBank?.closing || 0);
    grandTotalPayments += closeCash + closeBank;
  }

  const renderBalanceSection = (title, isOpening) => {
    if (!balancesData) return null;
    
    const cashKey = isOpening ? 'opening' : 'closing';
    
    const cashAmt = balancesData.cash?.[cashKey] || 0;
    const pettyAmt = balancesData.pettyCash?.[cashKey] || 0;
    const totalCash = cashAmt + pettyAmt;
    
    const bankItems = balancesData.banks || [];
    const uncatBank = balancesData.uncategorizedBank?.[cashKey] || 0;
    const totalBank = bankItems.reduce((sum, b) => sum + (b[cashKey] || 0), 0) + uncatBank;
    
    return (
      <div className="mb-6">
        <div className="font-bold uppercase mb-2 text-[#2e37a4] print:text-black tracking-wider text-xs border-b border-gray-200 print:border-black pb-1">{title}</div>
        
        {/* Cash on Hand */}
        <div className="font-bold uppercase text-gray-700 print:text-black text-[11px] mt-2 mb-1">CASH ON HAND A/C</div>
        <div className="flex py-0.5 ml-2 items-center">
          <span className="uppercase text-gray-600 font-medium print:text-black flex-1 truncate">CASH A/C</span>
          <span className="w-24 text-right tabular-nums text-gray-700 print:text-black">{cashAmt.toFixed(2)}</span>
          <span className="w-24 text-right tabular-nums"></span>
        </div>
        <div className="flex py-0.5 ml-2 items-center">
          <span className="uppercase text-gray-600 font-medium print:text-black flex-1 truncate">PETTY CASH A/C</span>
          <span className="w-24 text-right tabular-nums text-gray-700 print:text-black">{pettyAmt.toFixed(2)}</span>
          <span className="w-24 text-right tabular-nums font-bold text-gray-900 print:text-black">{totalCash.toFixed(2)}</span>
        </div>

        {/* Cash on Bank */}
        <div className="font-bold uppercase text-gray-700 print:text-black text-[11px] mt-3 mb-1">CASH ON BANK A/C</div>
        {bankItems.map((b, i) => {
           const isLast = i === bankItems.length - 1 && uncatBank === 0;
           return (
             <div key={i} className="flex py-0.5 ml-2 items-center">
               <span className="uppercase text-gray-600 font-medium print:text-black flex-1 truncate pr-2">{b.name}</span>
               <span className="w-24 text-right tabular-nums text-gray-700 print:text-black">{b[cashKey].toFixed(2)}</span>
               <span className={`w-24 text-right tabular-nums print:text-black ${isLast ? 'font-bold text-gray-900' : ''}`}>
                 {isLast ? totalBank.toFixed(2) : ''}
               </span>
             </div>
           );
        })}
        {uncatBank > 0 && (
          <div className="flex py-0.5 ml-2 items-center">
             <span className="uppercase text-gray-600 font-medium print:text-black flex-1 truncate pr-2">UNCATEGORIZED BANK</span>
             <span className="w-24 text-right tabular-nums text-gray-700 print:text-black">{uncatBank.toFixed(2)}</span>
             <span className="w-24 text-right tabular-nums font-bold text-gray-900 print:text-black">{totalBank.toFixed(2)}</span>
          </div>
        )}
        {bankItems.length === 0 && uncatBank === 0 && (
          <div className="flex py-0.5 ml-2 items-center">
             <span className="uppercase text-gray-600 font-medium print:text-black flex-1 truncate pr-2">NO BANK ACCOUNTS</span>
             <span className="w-24 text-right tabular-nums text-gray-700 print:text-black">0.00</span>
             <span className="w-24 text-right tabular-nums font-bold text-gray-900 print:text-black">0.00</span>
          </div>
        )}
      </div>
    );
  };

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
          <h1 className={theme.pageTitle}>Receipts and Payments A/C</h1>
          <p className="text-gray-500 mt-1 text-sm">Income and Expenses summary for the period.</p>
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
           <button onClick={handlePrint} className={theme.btnPrimary}>
             <FaPrint size={12}/> Print Report
           </button>
        </div>
      </div>

      <div className="bg-white border border-[#e2e8f0] rounded-sm w-full h-fit print:border-none print:shadow-none print:m-0 print:p-0" id="print-area">
        
        {/* Print Header */}
        <div className="hidden print:block text-center mb-6">
          <h1 className="text-xl font-bold uppercase tracking-wide">C S I Christ Church</h1>
          <p className="text-sm font-medium">1558, TRICHY ROAD, COIMBATORE - 641018</p>
          <p className="text-sm font-bold mt-2 uppercase">GENERAL FUND A/C</p>
          <h2 className="text-base font-bold mt-1">
            Receipts and Payments A/C for the Period {new Date(dateRange.startDate).toLocaleDateString("en-GB")} - {new Date(dateRange.endDate).toLocaleDateString("en-GB")}
          </h2>
          <div className="border-b-2 border-black mt-2"></div>
        </div>

        <div className="p-4 border-b border-gray-200 bg-white flex items-center gap-3 no-print">
           <div>
             <h3 className="font-bold text-gray-800 text-base">Receipts & Payments</h3>
             <p className="text-xs text-gray-500">Period {new Date(dateRange.startDate).toLocaleDateString()} to {new Date(dateRange.endDate).toLocaleDateString()}</p>
           </div>
        </div>
        
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : (
          <div className="flex flex-col md:flex-row print:flex-row w-full text-[11px] print:text-[10px] md:text-sm">
            {/* Receipts Column */}
            <div className="flex-1 border-r border-gray-200 print:border-black min-h-[400px]">
              <div className="flex items-center border-b border-gray-200 print:border-black font-bold p-3 text-xs print:text-[11px] uppercase bg-gray-50 print:bg-transparent text-gray-500 print:text-black">
                <span className="flex-1">Receipts</span>
                <span className="w-24 text-right">Amount</span>
                <span className="w-24 text-right">Total</span>
              </div>
              <div className="p-4">
                {renderBalanceSection("OPENING BALANCE", true)}
                {receiptAccountTypes.map(accType => renderAccountType(accType, receipts[accType]))}
              </div>
            </div>

            {/* Payments Column */}
            <div className="flex-1 min-h-[400px]">
              <div className="flex items-center border-b border-gray-200 print:border-black font-bold p-3 text-xs print:text-[11px] uppercase bg-gray-50 print:bg-transparent text-gray-500 print:text-black">
                <span className="flex-1">Payments</span>
                <span className="w-24 text-right">Amount</span>
                <span className="w-24 text-right">Total</span>
              </div>
              <div className="p-4">
                {paymentAccountTypes.map(accType => renderAccountType(accType, payments[accType]))}
                {renderBalanceSection("CLOSING BALANCE", false)}
              </div>
            </div>
          </div>
        )}

        {/* Totals Row */}
        {!loading && (
          <div className="flex flex-col md:flex-row print:flex-row w-full border-t border-gray-200 print:border-t-2 print:border-black text-[13px] print:text-[12px] md:text-sm">
            <div className="flex-1 flex items-center px-4 py-5 border-r border-gray-200 print:border-black bg-white print:bg-transparent">
              <span className="flex-1 font-black text-gray-800 print:text-black uppercase tracking-widest">TOTAL RECEIPTS</span>
              <span className="w-24 text-right tabular-nums"></span>
              <span className="w-28 text-right tabular-nums font-black text-gray-900 print:text-black text-xl tracking-tight">₹{grandTotalReceipts.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
            </div>
            <div className="flex-1 flex items-center px-4 py-5 bg-white print:bg-transparent">
              <span className="flex-1 font-black text-gray-800 print:text-black uppercase tracking-widest">TOTAL PAYMENTS</span>
              <span className="w-24 text-right tabular-nums"></span>
              <span className="w-28 text-right tabular-nums font-black text-gray-900 print:text-black text-xl tracking-tight">₹{grandTotalPayments.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
            </div>
          </div>
        )}
      </div>
      
      {/* Print Styles */}
      <style>{`
        @media print {
          @page { size: portrait; margin: 10mm; }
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
