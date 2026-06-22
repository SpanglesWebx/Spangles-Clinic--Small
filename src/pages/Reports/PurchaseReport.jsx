import React, { useEffect, useState, useMemo, useRef } from "react";
import { FaPrint, FaFilePdf, FaChevronDown, FaUndo } from "react-icons/fa";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import BackLink from "../../components/BackLink";
import Pagination from "../../components/Pagination";
import { theme } from "../../styles/theme";
import { CustomDatePicker } from "../../components/CustomDatePicker";

const API = import.meta.env.VITE_API_URL;

export default function PurchaseReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  useEffect(() => {
    fetch(`${API}/api/reports/purchase-report`)
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load purchase report:", err);
        setLoading(false);
      });
  }, []);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [companyFilter, setCompanyFilter] = useState("All");
  const [isCompanyDropdownOpen, setIsCompanyDropdownOpen] = useState(false);
  const companyDropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (companyDropdownRef.current && !companyDropdownRef.current.contains(event.target)) {
        setIsCompanyDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const companyOptions = useMemo(() => {
    const companies = data.map(item => item.companyName).filter(Boolean);
    const unique = [...new Set(companies)].sort();
    return ["All", ...unique];
  }, [data]);

  const filteredData = useMemo(() => {
    let filtered = data;
    if (companyFilter !== "All") {
      filtered = filtered.filter(item => item.companyName === companyFilter);
    }
    if (startDate) {
      const sDate = new Date(startDate);
      sDate.setHours(0, 0, 0, 0);
      filtered = filtered.filter(item => {
        const itemDate = new Date(item.invoiceDate);
        return itemDate >= sDate;
      });
    }
    if (endDate) {
      const eDate = new Date(endDate);
      eDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(item => {
        const itemDate = new Date(item.invoiceDate);
        return itemDate <= eDate;
      });
    }
    return filtered;
  }, [data, startDate, endDate, companyFilter]);

  const paginatedData = useMemo(() => {
    const startIndex = (page - 1) * rowsPerPage;
    return filteredData.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredData, page, rowsPerPage]);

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
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(val || 0);
  };

  const handlePDF = () => {
    const doc = new jsPDF("landscape");
    doc.setTextColor(46, 55, 164);
    doc.setFontSize(16);
    doc.text("PURCHASE REPORT", 148, 15, { align: "center" });
    
    doc.setTextColor(0, 0, 0);
    let periodText = "All Time";
    if (startDate && endDate) {
      periodText = `${formatDate(startDate)} to ${formatDate(endDate)}`;
    }
    doc.setFontSize(10);
    doc.text(`Period: ${periodText}`, 148, 22, { align: "center" });

    const tableColumn = [
      { content: "Invoice Date", styles: { halign: 'left' } },
      { content: "Invoice No", styles: { halign: 'left' } },
      { content: "Supplier Name", styles: { halign: 'left' } },
      { content: "Company Name", styles: { halign: 'left' } },
      { content: "Product Name", styles: { halign: 'left' } },
      { content: "Batch No", styles: { halign: 'left' } },
      { content: "Qty", styles: { halign: 'center' } },
      { content: "Item Value", styles: { halign: 'right' } },
      { content: "Balance Due", styles: { halign: 'right' } },
      { content: "Pay Mode", styles: { halign: 'center' } },
      { content: "Status", styles: { halign: 'center' } }
    ];
    const tableRows = [];

    filteredData.forEach(t => {
      tableRows.push([
        formatDate(t.invoiceDate),
        t.invoiceNumber || "-",
        t.supplierName || "-",
        t.companyName || "-",
        t.productName || "-",
        t.batchNumber || "-",
        t.quantity || 0,
        t.value ? formatCurrency(t.value).replace('₹', 'Rs ') : "0",
        t.balanceAmount ? formatCurrency(t.balanceAmount).replace('₹', 'Rs ') : "0",
        t.paymentMode || "-",
        t.paymentStatus || "-"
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
        2: { halign: 'left' },
        3: { halign: 'left' },
        4: { halign: 'left' },
        5: { halign: 'left' },
        6: { halign: 'center' },
        7: { halign: 'right' },
        8: { halign: 'right' },
        9: { halign: 'center' },
        10: { halign: 'center' }
      }
    });

    doc.save(`Purchase_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className={theme.pageContainerScroll}>
      {/* Page Header with Filters */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 no-print">
        <div>
          <h1 className={theme.pageTitle}>Purchase Report</h1>
          <div className="text-sm text-gray-500 mt-1">
            Review detailed purchase invoices and track stock inward records.
          </div>
        </div>
        
        <div className="flex items-center gap-3 flex-wrap">
          <button 
            onClick={() => {
              setCompanyFilter("All");
              setStartDate("");
              setEndDate("");
              setPage(1);
            }} 
            className="flex items-center justify-center w-[36px] h-[36px] border border-gray-200 bg-white rounded-sm text-gray-500 hover:bg-gray-50 hover:text-gray-800 transition-colors"
            title="Clear Filters"
          >
            <FaUndo size={14} />
          </button>

          <div className="relative" ref={companyDropdownRef}>
            <div 
              onClick={() => setIsCompanyDropdownOpen(!isCompanyDropdownOpen)}
              className={`${theme.customSelectTrigger} w-[180px]`}
            >
              <span className="truncate">{companyFilter === "All" ? "All Companies" : companyFilter}</span>
              <FaChevronDown className={`text-gray-400 text-[10px] transition-transform ${isCompanyDropdownOpen ? 'rotate-180' : ''}`} />
            </div>
            
            {isCompanyDropdownOpen && (
              <div className={`${theme.customSelectMenu} max-h-60 overflow-y-auto`}>
                {companyOptions.map((comp, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setCompanyFilter(comp);
                      setPage(1);
                      setIsCompanyDropdownOpen(false);
                    }}
                    className={`${theme.customSelectOptionBase} ${companyFilter === comp ? theme.customSelectOptionActive : theme.customSelectOptionInactive}`}
                  >
                    {comp === "All" ? "All Companies" : comp}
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
          

          <button onClick={handlePDF} className={`${theme.btnPrimary} h-[36px]`}>
             <FaFilePdf size={12}/> PDF
          </button>
          
          <button onClick={() => window.print()} className={`${theme.btnPrimary} h-[36px]`}>
             <FaPrint size={12}/> Print
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#e2e8f0] rounded-sm mb-6">
        <div className="overflow-x-auto">
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Invoice Date</th>
                <th className={theme.th}>Invoice No</th>
                <th className={theme.th}>Supplier Name</th>
                <th className={theme.th}>Company Name</th>
                <th className={theme.th}>Product Name</th>
                <th className={theme.th}>Batch No</th>
                <th className={`${theme.th} text-right`}>Qty</th>
                <th className={`${theme.th} text-right`}>Item Value (₹)</th>
                <th className={`${theme.th} text-right`}>Balance to Pay (₹)</th>
                <th className={`${theme.th} !text-center`}>Payment Mode</th>
                <th className={`${theme.th} !text-center`}>Payment Status</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {loading ? (
                <tr>
                  <td colSpan="11" className="px-4 py-8 text-center text-gray-500">
                    Loading purchase data...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan="11" className="px-4 py-8 text-center text-gray-500">
                    No purchases available.
                  </td>
                </tr>
              ) : (
                paginatedData.map((row, i) => (
                  <tr key={i} className={theme.tr}>
                    <td className={theme.td}>
                      {formatDate(row.invoiceDate)}
                    </td>
                    <td className={theme.td}>
                      <span className="font-medium text-gray-800">{row.invoiceNumber || "-"}</span>
                    </td>
                    <td className={theme.td}>
                      {row.supplierName}
                    </td>
                    <td className={theme.td}>
                      {row.companyName}
                    </td>
                    <td className={theme.td}>
                      <span className="font-medium text-gray-800">{row.productName}</span>
                    </td>
                    <td className={theme.td}>
                      <span className="text-[13px]">{row.batchNumber}</span>
                    </td>
                    <td className={`${theme.td} text-right font-medium`}>
                      {row.quantity}
                    </td>
                    <td className={`${theme.tdBold} text-right text-gray-800`}>
                      {formatCurrency(row.value)}
                    </td>
                    <td className={`${theme.tdBold} text-right ${row.balanceAmount > 0 ? 'text-rose-600' : 'text-[#059669]'}`}>
                      {formatCurrency(row.balanceAmount)}
                    </td>
                    <td className={`${theme.td} !text-center`}>
                      {row.paymentMode}
                    </td>
                    <td className={`${theme.td} !text-center`}>
                      <span className={row.paymentStatus === 'Paid' ? theme.badgeGreen : theme.badgeYellow}>
                        {row.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!loading && filteredData.length > 0 && (
        <Pagination
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          totalEntries={filteredData.length}
        />
      )}
    </div>
  );
}
