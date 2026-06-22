import React, { useEffect, useState, useMemo } from "react";
import { FaPrint, FaFilePdf } from "react-icons/fa";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import BackLink from "../../components/BackLink";
import Pagination from "../../components/Pagination";
import { theme } from "../../styles/theme";
import { CustomDatePicker } from "../../components/CustomDatePicker";

const API = import.meta.env.VITE_API_URL;

export default function SalesReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  useEffect(() => {
    fetch(`${API}/api/reports/sales-report`)
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load sales report:", err);
        setLoading(false);
      });
  }, []);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const filteredData = useMemo(() => {
    let filtered = data;
    if (startDate) {
      const sDate = new Date(startDate);
      sDate.setHours(0, 0, 0, 0);
      filtered = filtered.filter(item => {
        const itemDate = new Date(item.billDate);
        return itemDate >= sDate;
      });
    }
    if (endDate) {
      const eDate = new Date(endDate);
      eDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(item => {
        const itemDate = new Date(item.billDate);
        return itemDate <= eDate;
      });
    }
    return filtered;
  }, [data, startDate, endDate]);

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
    doc.text("SALES REPORT", 148, 15, { align: "center" });
    
    doc.setTextColor(0, 0, 0);
    let periodText = "All Time";
    if (startDate && endDate) {
      periodText = `${formatDate(startDate)} to ${formatDate(endDate)}`;
    }
    doc.setFontSize(10);
    doc.text(`Period: ${periodText}`, 148, 22, { align: "center" });

    const tableColumn = [
      { content: "Bill Date", styles: { halign: 'left' } },
      { content: "Bill No", styles: { halign: 'left' } },
      { content: "Patient Name", styles: { halign: 'left' } },
      { content: "Product Name", styles: { halign: 'left' } },
      { content: "Batch No", styles: { halign: 'left' } },
      { content: "Qty", styles: { halign: 'center' } },
      { content: "Value", styles: { halign: 'right' } },
      { content: "Pay Mode", styles: { halign: 'center' } },
      { content: "Status", styles: { halign: 'center' } }
    ];
    const tableRows = [];

    filteredData.forEach(t => {
      tableRows.push([
        formatDate(t.billDate),
        t.billNo || "-",
        t.patientName || "-",
        t.productName || "-",
        t.batchNumber || "-",
        t.quantity || 0,
        t.value ? formatCurrency(t.value).replace('₹', 'Rs ') : "0",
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
        5: { halign: 'center' },
        6: { halign: 'right' },
        7: { halign: 'center' },
        8: { halign: 'center' }
      }
    });

    doc.save(`Sales_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className={theme.pageContainerScroll}>
      {/* Page Header with Filters */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 no-print">
        <div>
          <h1 className={theme.pageTitle}>Sales Report</h1>
          <div className="text-sm text-gray-500 mt-1">
            Analyze billed sales, revenue metrics, and product dispatch details.
          </div>
        </div>
        
        <div className="flex items-center gap-3 flex-wrap">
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
          
          <button onClick={() => setPage(1)} className={theme.btnPrimary}>
            Search
          </button>
          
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
                <th className={theme.th}>Bill Date</th>
                <th className={theme.th}>Bill No</th>
                <th className={theme.th}>Patient Name</th>
                <th className={theme.th}>Product Name</th>
                <th className={theme.th}>Batch No</th>
                <th className={`${theme.th} text-right`}>Qty</th>
                <th className={`${theme.th} text-right`}>Item Value (₹)</th>
                <th className={`${theme.th} !text-center`}>Payment Mode</th>
                <th className={`${theme.th} !text-center`}>Payment Status</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {loading ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center text-gray-500">
                    Loading sales data...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center text-gray-500">
                    No sales available.
                  </td>
                </tr>
              ) : (
                paginatedData.map((row, i) => (
                  <tr key={i} className={theme.tr}>
                    <td className={theme.td}>
                      {formatDate(row.billDate)}
                    </td>
                    <td className={theme.td}>
                      <span className="font-medium text-gray-800">{row.billNo}</span>
                    </td>
                    <td className={theme.td}>
                      {row.patientName}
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
                    <td className={`${theme.tdBold} text-right text-[#2e37a4]`}>
                      {formatCurrency(row.value)}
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
