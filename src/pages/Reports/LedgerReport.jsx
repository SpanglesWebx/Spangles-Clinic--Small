import React, { useEffect, useState, useMemo, useRef } from "react";
import { FaPrint, FaFilePdf, FaChevronDown, FaUndo, FaTimes } from "react-icons/fa";
import { FiEye } from "react-icons/fi";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import BackLink from "../../components/BackLink";
import Pagination from "../../components/Pagination";
import { theme } from "../../styles/theme";
import { CustomDatePicker } from "../../components/CustomDatePicker";

const API = import.meta.env.VITE_API_URL;

export default function LedgerReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAccountGroup, setSelectedAccountGroup] = useState("All");
  const [selectedAccount, setSelectedAccount] = useState("All");
  const [isGroupDropdownOpen, setIsGroupDropdownOpen] = useState(false);
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false);
  const groupDropdownRef = useRef(null);
  const accountDropdownRef = useRef(null);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const [viewAccount, setViewAccount] = useState(null);

  useEffect(() => {
    fetch(`${API}/api/reports/ledger-report`)
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load ledger report:", err);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (groupDropdownRef.current && !groupDropdownRef.current.contains(event.target)) {
        setIsGroupDropdownOpen(false);
      }
      if (accountDropdownRef.current && !accountDropdownRef.current.contains(event.target)) {
        setIsAccountDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const accountGroups = useMemo(() => {
    const groups = [...new Set(data.map(item => item.accountGroup))];
    return ["All", ...groups.filter(Boolean).sort()];
  }, [data]);

  const getLedgerName = (t) => {
    return t.category || "Unknown Ledger";
  };

  const accounts = useMemo(() => {
    let filteredForAccounts = data;
    if (selectedAccountGroup !== "All") {
      filteredForAccounts = filteredForAccounts.filter(item => item.accountGroup === selectedAccountGroup);
    }
    const uniqueAccounts = [...new Set(filteredForAccounts.map(item => getLedgerName(item)))];
    return uniqueAccounts.filter(Boolean).sort();
  }, [data, selectedAccountGroup]);

  const ledgerSummaries = useMemo(() => {
    let accountFiltered = data;
    if (selectedAccountGroup !== "All") {
      accountFiltered = accountFiltered.filter(item => item.accountGroup === selectedAccountGroup);
    }
    if (selectedAccount !== "All") {
      accountFiltered = accountFiltered.filter(item => getLedgerName(item) === selectedAccount);
    }

    const sDate = startDate ? new Date(startDate) : null;
    if (sDate) sDate.setHours(0, 0, 0, 0);
    const eDate = endDate ? new Date(endDate) : null;
    if (eDate) eDate.setHours(23, 59, 59, 999);

    const summaries = {};

    accountFiltered.forEach(t => {
      const cat = getLedgerName(t);
      if (!cat) return;
      if (!summaries[cat]) {
        summaries[cat] = {
          category: cat,
          accountGroup: t.accountGroup || "-",
          openingBalance: 0,
          totalDebit: 0,
          totalCredit: 0,
          closingBalance: 0,
          transactions: []
        };
      }

      const tDate = new Date(t.date);
      const isBeforeStart = sDate && tDate < sDate;
      const isWithinRange = (!sDate || tDate >= sDate) && (!eDate || tDate <= eDate);

      const netAmt = (t.credit || 0) - (t.debit || 0);

      if (isBeforeStart) {
        summaries[cat].openingBalance += netAmt;
        summaries[cat].closingBalance += netAmt;
      } else if (isWithinRange) {
        summaries[cat].totalDebit += (t.debit || 0);
        summaries[cat].totalCredit += (t.credit || 0);
        summaries[cat].closingBalance += netAmt;
        summaries[cat].transactions.push(t);
      }
    });

    const result = Object.values(summaries)
      .filter(s => s.totalDebit !== 0 || s.totalCredit !== 0)
      .sort((a, b) => a.category.localeCompare(b.category));
    
    // Now calculate running balance for transactions
    result.forEach(summary => {
      let currentBalance = summary.openingBalance;
      summary.transactions.sort((a, b) => new Date(a.date) - new Date(b.date));
      const calculated = summary.transactions.map(t => {
        currentBalance += (t.credit || 0) - (t.debit || 0);
        return { ...t, balance: currentBalance };
      });
      summary.transactions = calculated;
    });

    return result;
  }, [data, selectedAccountGroup, selectedAccount, startDate, endDate]);

  const paginatedData = useMemo(() => {
    const startIndex = (page - 1) * rowsPerPage;
    return ledgerSummaries.slice(startIndex, startIndex + rowsPerPage);
  }, [ledgerSummaries, page, rowsPerPage]);

  const formatDate = (d) => {
    if (!d) return "-";
    const date = new Date(d);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatCurrency = (val) => {
    if (!val) return "-";
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const formatBalance = (val) => {
    const absVal = Math.abs(val || 0);
    const formatted = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(absVal);
    // Based on user's table: + is Dr, - is Cr
    return `${formatted} ${val >= 0 ? 'Dr' : 'Cr'}`;
  };

  const getParticulars = (row) => {
    if (row.type === 'Sale') return `${row.description || row.category} - Sales`;
    if (row.type === 'Purchase') return `${row.description || row.category} - Purchase`;
    if (row.type === 'Receipt') {
      if (row.category && row.category.includes(" - ")) {
         const parts = row.category.split(" - ");
         const base = parts[0].trim();
         const specific = parts.slice(1).join(" - ").trim();
         
         if (base === "IP Admission Bill") return `IP Admission - ${specific}`;
         if (base === "Consultation") {
            const patient = row.description && row.description.startsWith("Consultation for ") ? row.description.replace("Consultation for ", "") : specific;
            return `Consultation (${specific}) - ${patient}`;
         }
         return `${base} - ${specific}`;
      }
      return `${row.description && row.description !== "-" ? row.description : "Receipt"} - ${row.category}`;
    }
    if (row.type === 'Payment') return `Payment for ${row.category} ${row.description && row.description !== "-" ? "(" + row.description + ")" : ""}`;
    return row.category;
  };

  const handlePDF = () => {
    const doc = new jsPDF("landscape");
    doc.setTextColor(46, 55, 164);
    doc.setFontSize(16);
    doc.text("LEDGER REPORT", 148, 15, { align: "center" });

    doc.setTextColor(0, 0, 0);
    let periodText = "All Time";
    if (startDate && endDate) {
      periodText = `${formatDate(startDate)} to ${formatDate(endDate)}`;
    }
    doc.setFontSize(10);
    doc.text(`Period: ${periodText}`, 148, 22, { align: "center" });

    const tableColumn = [
      { content: "Account Group", styles: { halign: 'left' } },
      { content: "Ledger Name", styles: { halign: 'left' } },
      { content: "Debit (Rs)", styles: { halign: 'right' } },
      { content: "Credit (Rs)", styles: { halign: 'right' } }
    ];
    const tableRows = [];

    ledgerSummaries.forEach(t => {
      tableRows.push([
        t.accountGroup || "-",
        t.category || "-",
        t.totalDebit > 0 ? formatCurrency(t.totalDebit) : "-",
        t.totalCredit > 0 ? formatCurrency(t.totalCredit) : "-"
      ]);
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 30,
      margin: { left: 10, right: 10 },
      styles: { fontSize: 8, fillColor: [255, 255, 255] },
      headStyles: { fillColor: [46, 55, 164] },
      columnStyles: {
        0: { halign: 'left' },
        1: { halign: 'left' },
        2: { halign: 'right' },
        3: { halign: 'right' }
      }
    });

    doc.save(`Ledger_Summary_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const handleModalPDF = () => {
    if (!viewAccount) return;
    const doc = new jsPDF("landscape");
    doc.setTextColor(46, 55, 164);
    doc.setFontSize(16);
    doc.text(`${viewAccount.category} - LEDGER REPORT`, 148, 15, { align: "center" });

    doc.setTextColor(0, 0, 0);
    let periodText = "All Time";
    if (startDate && endDate) {
      periodText = `${formatDate(startDate)} to ${formatDate(endDate)}`;
    }
    doc.setFontSize(10);
    doc.text(`Group: ${viewAccount.accountGroup} | Period: ${periodText}`, 148, 22, { align: "center" });

    const tableColumn = [
      { content: "Date", styles: { halign: 'left' } },
      { content: "Voucher Type", styles: { halign: 'left' } },
      { content: "Voucher No", styles: { halign: 'left' } },
      { content: "Particulars", styles: { halign: 'left' } },
      { content: "Debit (Rs)", styles: { halign: 'right' } },
      { content: "Credit (Rs)", styles: { halign: 'right' } },
      { content: "Balance", styles: { halign: 'right' } }
    ];
    const tableRows = [];

    tableRows.push([
      startDate ? formatDate(startDate) : "-", "OB", "-", "Opening Balance", "-", "-", formatBalance(viewAccount.openingBalance)
    ]);

    viewAccount.transactions.forEach(t => {
      tableRows.push([
        formatDate(t.date),
        t.type || "-",
        t.referenceNo || "-",
        getParticulars(t),
        t.debit > 0 ? formatCurrency(t.debit) : "-",
        t.credit > 0 ? formatCurrency(t.credit) : "-",
        formatBalance(t.balance)
      ]);
    });

    tableRows.push([
      "", "", "", "Closing Balance", "", "", formatBalance(viewAccount.closingBalance)
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 30,
      margin: { left: 10, right: 10 },
      styles: { fontSize: 8, fillColor: [255, 255, 255] },
      headStyles: { fillColor: [46, 55, 164] },
      columnStyles: {
        0: { halign: 'left' },
        1: { halign: 'left' },
        2: { halign: 'left' },
        3: { halign: 'left' },
        4: { halign: 'right' },
        5: { halign: 'right' },
        6: { halign: 'right' }
      }
    });

    doc.save(`${viewAccount.category}_Ledger_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const renderLedgerModal = () => {
    if (!viewAccount) return null;

    return (
      <div className={theme.modalOverlay}>
        <div className="bg-white w-full max-w-6xl max-h-[90vh] rounded-lg shadow-xl flex flex-col">
          <div className="flex justify-between items-center p-4 border-b border-gray-200">
            <div>
              <h2 className="text-xl font-bold text-gray-800">{viewAccount.category} Ledger</h2>
              <div className="text-sm text-gray-500">Group: {viewAccount.accountGroup} | Period: {startDate && endDate ? `${formatDate(startDate)} to ${formatDate(endDate)}` : 'All Time'}</div>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={handleModalPDF} className={`${theme.btnPrimary} h-[32px] px-3`}>
                <FaFilePdf size={12} /> PDF
              </button>
              <button onClick={() => setViewAccount(null)} className="text-gray-500 hover:text-red-500 transition-colors ml-2">
                <FaTimes size={24} />
              </button>
            </div>
          </div>
          
          <div className="p-4 flex-1 overflow-auto">
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={theme.th}>Date</th>
                  <th className={theme.th}>Voucher Type</th>
                  <th className={theme.th}>Voucher No</th>
                  <th className={theme.th}>Particulars</th>
                  <th className={`${theme.th} text-right`}>Debit (₹)</th>
                  <th className={`${theme.th} text-right`}>Credit (₹)</th>
                  <th className={`${theme.th} text-right`}>Balance (₹)</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <td className="px-4 py-3 text-left text-sm text-gray-600">{startDate ? formatDate(startDate) : "-"}</td>
                  <td className="px-4 py-3 text-left text-sm text-gray-600">OB</td>
                  <td colSpan="2" className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Opening Balance</td>
                  <td className="px-4 py-3 text-right text-sm font-bold text-gray-800 whitespace-nowrap" colSpan="3">
                    {formatBalance(viewAccount.openingBalance)}
                  </td>
                </tr>
                {viewAccount.transactions.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-gray-500">No transactions in this period.</td>
                  </tr>
                ) : (
                  viewAccount.transactions.map((row, i) => (
                    <tr key={i} className={theme.tr}>
                      <td className={theme.td}>{formatDate(row.date)}</td>
                      <td className={theme.td}>{row.type}</td>
                      <td className={theme.td}><span className="font-medium text-gray-800">{row.referenceNo}</span></td>
                      <td className={theme.td}>{getParticulars(row)}</td>
                      <td className={`${theme.tdBold} text-right text-rose-600`}>{row.debit > 0 ? formatCurrency(row.debit) : "-"}</td>
                      <td className={`${theme.tdBold} text-right text-[#059669]`}>{row.credit > 0 ? formatCurrency(row.credit) : "-"}</td>
                      <td className={`${theme.tdBold} text-right text-gray-800 whitespace-nowrap`}>{formatBalance(row.balance)}</td>
                    </tr>
                  ))
                )}
                <tr className="bg-gray-50 border-t border-gray-200">
                  <td colSpan="6" className="px-4 py-4 text-right text-sm font-semibold text-gray-800 uppercase tracking-wider">Closing Balance</td>
                  <td className="px-4 py-4 text-right text-sm font-bold text-[#2e37a4] whitespace-nowrap">
                    {formatBalance(viewAccount.closingBalance)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={theme.pageContainerScroll}>
      {renderLedgerModal()}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 no-print">
        <div>
          <h1 className={theme.pageTitle}>Ledger Report</h1>
          <div className="text-sm text-gray-500 mt-1">
            View the summary of account ledgers. Click View icon for detailed transactions.
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => {
              setSelectedAccountGroup("All");
              setSelectedAccount("All");
              setStartDate("");
              setEndDate("");
              setPage(1);
            }}
            className="flex items-center justify-center w-[36px] h-[36px] border border-gray-200 bg-white rounded-sm text-gray-500 hover:bg-gray-50 hover:text-gray-800 transition-colors"
            title="Clear Filters"
          >
            <FaUndo size={14} />
          </button>

          <div className="relative" ref={groupDropdownRef}>
            <div
              onClick={() => setIsGroupDropdownOpen(!isGroupDropdownOpen)}
              className={`${theme.customSelectTrigger} w-[180px]`}
            >
              <span className="truncate">{selectedAccountGroup === "All" ? "All Groups" : selectedAccountGroup}</span>
              <FaChevronDown className={`text-gray-400 text-[10px] transition-transform ${isGroupDropdownOpen ? 'rotate-180' : ''}`} />
            </div>

            {isGroupDropdownOpen && (
              <div className={`${theme.customSelectMenu} max-h-60 overflow-y-auto`}>
                {accountGroups.map((grp, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setSelectedAccountGroup(grp);
                      setSelectedAccount("All");
                      setPage(1);
                      setIsGroupDropdownOpen(false);
                    }}
                    className={`${theme.customSelectOptionBase} ${selectedAccountGroup === grp ? theme.customSelectOptionActive : theme.customSelectOptionInactive}`}
                  >
                    {grp === "All" ? "All Groups" : grp}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="relative" ref={accountDropdownRef}>
            <div
              onClick={() => setIsAccountDropdownOpen(!isAccountDropdownOpen)}
              className={`${theme.customSelectTrigger} w-[220px]`}
            >
              <span className="truncate">{selectedAccount === "All" ? "All Accounts" : selectedAccount}</span>
              <FaChevronDown className={`text-gray-400 text-[10px] transition-transform ${isAccountDropdownOpen ? 'rotate-180' : ''}`} />
            </div>

            {isAccountDropdownOpen && (
              <div className={`${theme.customSelectMenu} max-h-60 overflow-y-auto`}>
                <div
                  onClick={() => {
                    setSelectedAccount("All");
                    setPage(1);
                    setIsAccountDropdownOpen(false);
                  }}
                  className={`${theme.customSelectOptionBase} ${selectedAccount === "All" ? theme.customSelectOptionActive : theme.customSelectOptionInactive}`}
                >
                  All Accounts
                </div>
                {accounts.map((acc, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setSelectedAccount(acc);
                      setPage(1);
                      setIsAccountDropdownOpen(false);
                    }}
                    className={`${theme.customSelectOptionBase} ${selectedAccount === acc ? theme.customSelectOptionActive : theme.customSelectOptionInactive}`}
                  >
                    {acc}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center bg-white border border-gray-200 rounded-sm px-3 h-[36px]">
            <CustomDatePicker
              value={startDate}
              onChange={val => { setStartDate(val); setPage(1); }}
              triggerClassName="text-sm font-medium text-gray-700 outline-none w-[125px] cursor-pointer flex items-center h-full"
              className="w-[125px]"
            />
            <span className="text-gray-400 mx-2 text-sm">to</span>
            <CustomDatePicker
              value={endDate}
              onChange={val => { setEndDate(val); setPage(1); }}
              triggerClassName="text-sm font-medium text-gray-700 outline-none w-[125px] cursor-pointer flex items-center h-full"
              className="w-[125px]"
            />
          </div>

          <button onClick={handlePDF} className={theme.btnPrimary}>
            <FaFilePdf size={12} /> PDF
          </button>

          <button onClick={() => window.print()} className={theme.btnPrimary}>
            <FaPrint size={12} /> Print
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#e2e8f0] rounded-sm mb-6">
        <div className="overflow-x-auto">
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Account Group</th>
                <th className={theme.th}>Ledger Name</th>
                <th className={`${theme.th} text-right`}>Debit (₹)</th>
                <th className={`${theme.th} text-right`}>Credit (₹)</th>
                <th className={`${theme.th} !text-center`}>Action</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-gray-500">
                    Loading ledger data...
                  </td>
                </tr>
              ) : ledgerSummaries.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-gray-500">
                    No ledgers found for the selected criteria.
                  </td>
                </tr>
              ) : (
                paginatedData.map((row, i) => (
                  <tr key={i} className={theme.tr}>
                    <td className={theme.td}>
                      <span className="text-gray-600 text-sm">{row.accountGroup}</span>
                    </td>
                    <td className={theme.td}>
                      <span className="font-medium text-gray-800">{row.category}</span>
                    </td>
                    <td className={`${theme.tdBold} text-right text-rose-600`}>
                      {row.totalDebit > 0 ? formatCurrency(row.totalDebit) : "-"}
                    </td>
                    <td className={`${theme.tdBold} text-right text-[#059669]`}>
                      {row.totalCredit > 0 ? formatCurrency(row.totalCredit) : "-"}
                    </td>
                    <td className={`${theme.td} text-center`}>
                      <button
                        onClick={() => setViewAccount(row)}
                        className="w-7 h-7 mx-auto flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] transition-colors"
                        title="View Transactions"
                      >
                        <FiEye className="text-[14px]" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!loading && ledgerSummaries.length > 0 && (
        <Pagination
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          totalEntries={ledgerSummaries.length}
        />
      )}
    </div>
  );
}
