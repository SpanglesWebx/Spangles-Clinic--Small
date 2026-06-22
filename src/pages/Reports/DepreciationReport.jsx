import React, { useState, useEffect } from "react";
import { FaCalendarAlt, FaPrint, FaDownload, FaCalculator , FaFilePdf, FaSearch } from "react-icons/fa";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { theme } from "../../styles/theme";
import { CustomDatePicker } from "../../components/CustomDatePicker";
import Pagination from "../../components/Pagination";
const API = import.meta.env.VITE_API_URL;

export default function DepreciationReport() {
  const [report, setReport] = useState(null);
  const [openingReport, setOpeningReport] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [masters, setMasters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: "",
    endDate: ""
  });

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    fetchData();
  }, []);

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

      const [mastersRes, reportRes, openingRes, paymentsRes, incomeRes] = await Promise.all([
        fetch(`${API}/api/ledger/masters`),
        fetch(`${API}/api/ledger/report?${query}`),
        fetch(`${API}/api/ledger/report?${openingQuery}`),
        fetch(`${API}/api/ledger/payment?${allHistoryQuery}`),
        fetch(`${API}/api/ledger/income?${allHistoryQuery}`)
      ]);

      const mastersData = await mastersRes.json();
      const reportData = await reportRes.json();
      const openingData = await openingRes.json();
      const paymentsData = await paymentsRes.json();
      const incomeData = await incomeRes.json();

      setMasters(mastersData);
      setReport(reportData);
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
    doc.text("Depreciation Report", 105, 22, { align: "center" });
    doc.setFontSize(10);
    const periodText = `${dateRange.startDate && new Date(dateRange.startDate).toLocaleDateString("en-GB")} to ${dateRange.endDate && new Date(dateRange.endDate).toLocaleDateString("en-GB")}`;
    doc.text(`Period: ${periodText}`, 105, 28, { align: "center" });

    const formatCol = (num) => {
      if (!num || Number(num) === 0) return "";
      return Number(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const tableColumn = [
      "Particulars", 
      "W.D.V As On Start", 
      "Additions", 
      "Deletions", 
      "Gross Block", 
      "Rate %", 
      "Depr. Amount", 
      "W.D.V As On End"
    ];

    const tableRows = rows.map(row => {
      let particulars = row.isAddition ? `  Additions` : row.name;
      if (row.description && row.description !== '-') {
        particulars += `\n  (${row.description})`;
      }
      
      return [
        particulars,
        formatCol(row.openingWDV),
        formatCol(row.additions),
        formatCol(row.deletions),
        formatCol(row.grossBlock),
        row.depreciationPercentage ? `${row.depreciationPercentage}%` : '',
        formatCol(row.depreciationAmount),
        formatCol(row.netValue)
      ];
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 35,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [46, 55, 164] },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'center' },
        6: { halign: 'right' },
        7: { halign: 'right' }
      },
      foot: [[
        { content: "TOTAL", styles: { fontStyle: 'bold' } },
        { content: formatCol(totalOpeningWDV), styles: { halign: 'right', fontStyle: 'bold' } },
        { content: formatCol(totalAdditions), styles: { halign: 'right', fontStyle: 'bold' } },
        { content: formatCol(totalDeletions), styles: { halign: 'right', fontStyle: 'bold' } },
        { content: formatCol(totalGrossBlock), styles: { halign: 'right', fontStyle: 'bold' } },
        { content: "-", styles: { halign: 'center', fontStyle: 'bold' } },
        { content: formatCol(totalDepreciationAmount), styles: { halign: 'right', fontStyle: 'bold' } },
        { content: formatCol(totalNetValue), styles: { halign: 'right', fontStyle: 'bold' } }
      ]],
      footStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0] }
    });

    doc.save(`Depreciation_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const accounts = report?.accounts || {};
  const openingAccounts = openingReport?.accounts || {};

  // Filter for Current Assets
  const assetMasters = masters.filter(m => m.category === "Current Assets" && m.ledgerName);

  let totalOpeningWDV = 0;
  let totalAdditions = 0;
  let totalDeletions = 0;
  let totalGrossBlock = 0;
  let totalDepreciationAmount = 0;
  let totalNetValue = 0;

  const rows = assetMasters.flatMap(master => {
    // Extract depreciation percentage from ledger name if present (e.g., "Tables (Dep:25%)")
    let depreciationPercentage = 0;
    let displayName = master.ledgerName;
    const depMatch = master.ledgerName.match(/\(Dep:(\d+(\.\d+)?)%\)/i);
    if (depMatch) {
      depreciationPercentage = parseFloat(depMatch[1]);
      displayName = master.ledgerName.replace(depMatch[0], '').trim();
    }

    // Historical period transactions (Before Start Date)
    const openingExactAcc = openingAccounts[master.ledgerName] || { debit: 0, credit: 0 };
    const openingBaseAcc = master.ledgerName !== displayName ? (openingAccounts[displayName] || { debit: 0, credit: 0 }) : { debit: 0, credit: 0 };
    const openingExactAccManual = openingAccounts[`Manual: ${master.ledgerName}`] || { debit: 0, credit: 0 };
    const openingBaseAccManual = master.ledgerName !== displayName ? (openingAccounts[`Manual: ${displayName}`] || { debit: 0, credit: 0 }) : { debit: 0, credit: 0 };

    // WDV As On Start Date = Total Historical Debits - Total Historical Credits
    const openingWDV = (openingExactAcc.debit || 0) + (openingBaseAcc.debit || 0) + (openingExactAccManual.debit || 0) + (openingBaseAccManual.debit || 0)
      - ((openingExactAcc.credit || 0) + (openingBaseAcc.credit || 0) + (openingExactAccManual.credit || 0) + (openingBaseAccManual.credit || 0));

    const start = new Date(dateRange.startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dateRange.endDate);
    end.setHours(23, 59, 59, 999);

    const relevantTransactions = transactions.filter(t =>
      (t.category === master.ledgerName ||
        t.category === displayName ||
        t.category === `Manual: ${master.ledgerName}` ||
        t.category === `Manual: ${displayName}`) &&
      new Date(t.date) >= start && new Date(t.date) <= end
    );

    // Calculate Deletions from relevantTransactions (Income / Receipts)
    const currentDeletions = relevantTransactions
      .filter(t => t.type === 'Income')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    const rowsForMaster = [];

    const mainGrossBlock = openingWDV - currentDeletions;
    const mainDiffDays = Math.round(Math.abs(end - start) / (1000 * 60 * 60 * 24));
    const mainDepr = (mainGrossBlock * depreciationPercentage / 100) * mainDiffDays / 365;

    let additionsList = relevantTransactions.filter(t => t.type === 'Expense');
    additionsList.sort((a, b) => new Date(a.date) - new Date(b.date));

    // Handle Main Row
    if (openingWDV === 0 && currentDeletions === 0 && additionsList.length > 0) {
      // For a brand new asset, the very first purchase becomes the Main Row
      const firstAdd = additionsList.shift();
      const addDate = new Date(firstAdd.date);
      const addDiffTime = Math.abs(end - addDate);
      const addDiffDays = Math.round(addDiffTime / (1000 * 60 * 60 * 24));
      const mainDepr = (firstAdd.amount * depreciationPercentage / 100) * addDiffDays / 365;

      const customDesc = firstAdd.description ? ` - ${firstAdd.description}` : '';

      rowsForMaster.push({
        name: displayName,
        description: `Purchased ${addDate.toLocaleDateString('en-GB')}${customDesc}`,
        openingWDV: firstAdd.amount,
        additions: 0,
        deletions: 0,
        grossBlock: firstAdd.amount,
        depreciationPercentage,
        depreciationAmount: mainDepr,
        netValue: firstAdd.amount - mainDepr,
        isAddition: false
      });

      totalOpeningWDV += firstAdd.amount;
      totalGrossBlock += firstAdd.amount;
      totalDepreciationAmount += mainDepr;
      totalNetValue += (firstAdd.amount - mainDepr);
    } else if (openingWDV > 0 || currentDeletions > 0) {
      // Existing Asset Main Row
      rowsForMaster.push({
        name: displayName,
        description: '-',
        openingWDV,
        additions: 0,
        deletions: currentDeletions,
        grossBlock: mainGrossBlock,
        depreciationPercentage,
        depreciationAmount: mainDepr,
        netValue: mainGrossBlock - mainDepr,
        isAddition: false
      });

      totalOpeningWDV += openingWDV;
      totalDeletions += currentDeletions;
      totalGrossBlock += mainGrossBlock;
      totalDepreciationAmount += mainDepr;
      totalNetValue += (mainGrossBlock - mainDepr);
    }

    // Add Individual Rows for Each Addition
    additionsList.forEach(add => {
      const addDate = new Date(add.date);
      const addDiffTime = Math.abs(end - addDate);
      const addDiffDays = Math.round(addDiffTime / (1000 * 60 * 60 * 24));
      const addDepr = (add.amount * depreciationPercentage / 100) * addDiffDays / 365;

      const customDesc = add.description ? ` - ${add.description}` : '';
      const formattedDate = addDate.toLocaleDateString('en-GB');

      rowsForMaster.push({
        name: displayName,
        description: `Additions ${formattedDate}${customDesc}`,
        openingWDV: 0,
        additions: add.amount,
        deletions: 0,
        grossBlock: add.amount,
        depreciationPercentage,
        depreciationAmount: addDepr,
        netValue: add.amount - addDepr,
        isAddition: true
      });

      totalAdditions += add.amount;
      totalGrossBlock += add.amount;
      totalDepreciationAmount += addDepr;
      totalNetValue += (add.amount - addDepr);
    });

    return rowsForMaster;
  });

  const indexOfLastItem = page * rowsPerPage;
  const indexOfFirstItem = indexOfLastItem - rowsPerPage;
  const currentItems = rows.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className={theme.pageContainer}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 no-print">
        <div>
          <h1 className={theme.pageTitle}>Depreciation Report</h1>
          <p className="text-gray-500 mt-1 text-sm">Summary of Current Assets and their depreciated values.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-white border border-gray-200 rounded-sm px-3 h-[36px]">
            <CustomDatePicker
              value={dateRange.startDate}
              onChange={val => setDateRange({ ...dateRange, startDate: val })}
              triggerClassName="text-sm font-medium text-gray-700 outline-none w-32 cursor-text flex items-center h-full"
              className="w-32"
            />
            <span className="text-gray-400 mx-2 text-sm font-medium">to</span>
            <CustomDatePicker
              value={dateRange.endDate}
              onChange={val => setDateRange({ ...dateRange, endDate: val })}
              triggerClassName="text-sm font-medium text-gray-700 outline-none w-32 cursor-text flex items-center h-full"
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
            <FaPrint size={12} /> Print
          </button>
        </div>
      </div>

      <div className={`${theme.tableCard} bg-white border border-[#e2e8f0] rounded-sm w-full h-fit print:border-none print:shadow-none print:m-0 print:p-0`} id="print-area">

        {/* Print Header */}
        <div className="hidden print:block text-center mb-6">
          <h1 className="text-xl font-bold uppercase tracking-wide">SPANGLES CLINIC</h1>
          <h2 className="text-base font-bold mt-1">
            Depreciation Report for the Period {new Date(dateRange.startDate).toLocaleDateString("en-GB")} - {new Date(dateRange.endDate).toLocaleDateString("en-GB")}
          </h2>
          <div className="border-b-2 border-black mt-2"></div>
        </div>

        <div className="p-4 border-b border-gray-200 bg-white flex items-center gap-3 shrink-0 no-print">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-[#2e37a4]">
            <FaCalculator size={20} />
          </div>
          <div>
            <h3 className="font-bold text-gray-800 text-base">Current Assets Depreciation</h3>
            <p className="text-xs text-gray-500">For the period {new Date(dateRange.startDate).toLocaleDateString()} - {new Date(dateRange.endDate).toLocaleDateString()}</p>
          </div>
        </div>

        <div className={theme.tableWrapper}>
          {!report ? (
            <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center space-y-3">
              <FaCalculator className="text-4xl text-gray-300" />
              <p>Select a date range and click Search to view the Depreciation Report.</p>
            </div>
          ) : (
            <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={`${theme.th} text-left rounded-tl-lg`}>Particulars</th>
                <th className={`${theme.th} text-right`}>
                  W.D.V As On<br />
                  <span className="text-xs text-gray-500 font-normal">
                    {new Date(dateRange.startDate).toLocaleDateString('en-GB')}
                  </span>
                </th>
                <th className={`${theme.th} text-right`}>Additions</th>
                <th className={`${theme.th} text-right`}>Deletions</th>
                <th className={`${theme.th} text-right`}>Gross Block</th>
                <th className={`${theme.th} text-right`}>Depr. Rate</th>
                <th className={`${theme.th} text-right`}>Depr. Amount</th>
                <th className={`${theme.th} text-right rounded-tr-lg`}>
                  W.D.V As On<br />
                  <span className="text-xs text-gray-500 font-normal">
                    {new Date(dateRange.endDate).toLocaleDateString('en-GB')}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {loading ? (
                <tr><td colSpan="8" className="text-center py-8">Loading...</td></tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-8">
                    <div className="flex flex-col items-center justify-center text-gray-400 space-y-2">
                      <FaCalculator className="text-3xl text-gray-300" />
                      <p>No current assets found with transactions or depreciation for this period.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                <>
                  {currentItems.map((row, idx) => (
                    <tr key={idx} className={theme.tr}>
                      <td className={`${theme.tdBold} ${row.isAddition ? 'pl-8 text-gray-600' : 'text-blue-900'}`}>
                        <div>{row.isAddition ? 'Additions' : row.name}</div>
                        {row.description && row.description !== '-' && (
                          <div className="text-xs text-gray-500 mt-1 font-normal break-words max-w-[250px]">
                            {row.description}
                          </div>
                        )}
                      </td>
                      <td className={`${theme.td} text-right font-medium text-gray-500`}>
                        {row.openingWDV > 0 ? row.openingWDV.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                      </td>
                      <td className={`${theme.td} text-right font-medium text-gray-700`}>
                        {row.additions > 0 ? row.additions.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                      </td>
                      <td className={`${theme.td} text-right font-medium text-gray-500`}>
                        {row.deletions > 0 ? row.deletions.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}
                      </td>
                      <td className={`${theme.td} text-right font-medium text-gray-800`}>
                        {row.grossBlock.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className={`${theme.td} text-right font-medium text-blue-600`}>
                        {row.depreciationPercentage}%
                      </td>
                      <td className={`${theme.td} text-right font-medium text-red-600`}>
                        {row.depreciationAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className={`${theme.td} text-right font-bold text-gray-900`}>
                        {row.netValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}

                  <tr className="bg-gray-50/80 border-t-2 border-gray-200">
                    <td className={`${theme.td} text-left font-bold text-gray-800`}>TOTAL</td>
                    <td className={`${theme.td} text-right font-bold text-gray-500`}>{totalOpeningWDV.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className={`${theme.td} text-right font-bold text-gray-900`}>{totalAdditions.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className={`${theme.td} text-right font-bold text-gray-500`}>{totalDeletions.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className={`${theme.td} text-right font-bold text-gray-900`}>{totalGrossBlock.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className={`${theme.td} text-center font-bold text-gray-500`}>-</td>
                    <td className={`${theme.td} text-right font-bold text-red-600`}>{totalDepreciationAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className={`${theme.td} text-right font-bold text-green-700`}>{totalNetValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                </>
              )}
            </tbody>
            </table>
          )}
        </div>
      </div>

      {report && rows.length > 0 && (
        <div className="no-print">
          <Pagination
            page={page}
            setPage={setPage}
            rowsPerPage={rowsPerPage}
            setRowsPerPage={setRowsPerPage}
            totalEntries={rows.length}
          />
        </div>
      )}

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
