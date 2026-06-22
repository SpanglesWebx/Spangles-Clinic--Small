import React, { useEffect, useState, useMemo } from "react";
import { FaPrint, FaFilePdf, FaUndo } from "react-icons/fa";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Pagination from "../../components/Pagination";
import { theme } from "../../styles/theme";
import { CustomDatePicker } from "../../components/CustomDatePicker";

const API = import.meta.env.VITE_API_URL;

export default function ProductReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  useEffect(() => {
    fetch(`${API}/api/reports/product-report`)
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load product report:", err);
        setLoading(false);
      });
  }, []);

  const today = new Date().toISOString().split("T")[0];
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [productFilter, setProductFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");

  const aggregatedData = useMemo(() => {
    let baseData = data;

    if (productFilter.trim() !== "") {
      baseData = baseData.filter(item =>
        (item.productName || "").toLowerCase().startsWith(productFilter.toLowerCase())
      );
    }
    if (batchFilter.trim() !== "") {
      baseData = baseData.filter(item =>
        (item.batchNumber || "").toLowerCase().startsWith(batchFilter.toLowerCase())
      );
    }

    const sorted = [...baseData].sort((a, b) => new Date(a.date) - new Date(b.date));

    const sDate = startDate ? new Date(startDate) : null;
    if (sDate) sDate.setHours(0, 0, 0, 0);
    const eDate = endDate ? new Date(endDate) : null;
    if (eDate) eDate.setHours(23, 59, 59, 999);

    const map = {};

    sorted.forEach(t => {
      const key = `${t.productName}_${t.batchNumber}`;
      if (!map[key]) {
        map[key] = {
          productName: t.productName,
          batchNumber: t.batchNumber,
          expiryDate: t.expiryDate,
          openingStock: t.openingStock || 0,
          inwardQty: 0,
          freeQty: 0,
          outwardQty: 0,
          balanceStock: t.openingStock || 0,
          rate: t.rate || 0,
          hasTransactions: false,
          initialDate: t.date,
        };
      }

      const tDate = new Date(t.date);

      if (!eDate || tDate <= eDate) {
        if (t.rate) map[key].rate = t.rate;
      }

      const isBeforeStart = sDate && tDate < sDate;
      const isAfterEnd = eDate && tDate > eDate;

      if (isBeforeStart) {
        map[key].openingStock = t.balanceStock || 0;
        map[key].balanceStock = t.balanceStock || 0;
      } else if (!isAfterEnd) {
        map[key].hasTransactions = true;
        map[key].inwardQty += (t.inwardQty || 0);
        map[key].freeQty += (t.freeQty || 0);
        map[key].outwardQty += (t.outwardQty || 0);
        map[key].balanceStock = t.balanceStock || 0;
      }
    });

    const result = Object.values(map).filter(item => 
      item.balanceStock !== 0 || item.hasTransactions || item.openingStock !== 0
    );

    return result.sort((a, b) => (a.productName || "").localeCompare(b.productName || ""));
  }, [data, startDate, endDate, productFilter, batchFilter]);

  const paginatedData = useMemo(() => {
    const startIndex = (page - 1) * rowsPerPage;
    return aggregatedData.slice(startIndex, startIndex + rowsPerPage);
  }, [aggregatedData, page, rowsPerPage]);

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
    doc.text("STOCK SUMMARY REPORT", 148, 15, { align: "center" });

    doc.setTextColor(0, 0, 0);
    let periodText = "All Time";
    if (startDate && endDate) {
      periodText = `${formatDate(startDate)} to ${formatDate(endDate)}`;
    }
    doc.setFontSize(10);
    doc.text(`Period: ${periodText}`, 148, 22, { align: "center" });

    const tableColumn = [
      { content: "Date", styles: { halign: 'left' } },
      { content: "Product", styles: { halign: 'left' } },
      { content: "Batch", styles: { halign: 'left' } },
      { content: "Opening", styles: { halign: 'center' } },
      { content: "Inward", styles: { halign: 'center' } },
      { content: "Outward", styles: { halign: 'center' } },
      { content: "Balance", styles: { halign: 'center' } },
      { content: "Rate", styles: { halign: 'right' } },
      { content: "Stock Value", styles: { halign: 'right' } }
    ];
    const tableRows = [];

    aggregatedData.forEach(t => {
      tableRows.push([
        formatDate(t.initialDate),
        t.productName || "-",
        t.batchNumber || "-",
        t.openingStock || 0,
        (t.inwardQty > 0 ? t.inwardQty : "-") + (t.freeQty > 0 ? ` (+${t.freeQty})` : ""),
        t.outwardQty > 0 ? t.outwardQty : "-",
        t.balanceStock || 0,
        t.rate ? formatCurrency(t.rate).replace('₹', 'Rs ') : "0",
        formatCurrency((t.balanceStock || 0) * (t.rate || 0)).replace('₹', 'Rs ')
      ]);
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 30,
      margin: { left: 10, right: 10 },
      styles: { fontSize: 9, fillColor: [255, 255, 255] },
      headStyles: { fillColor: [46, 55, 164] },
      columnStyles: {
        0: { halign: 'left' },
        1: { halign: 'left' },
        2: { halign: 'left' },
        3: { halign: 'center' },
        4: { halign: 'center' },
        5: { halign: 'center' },
        6: { halign: 'center' },
        7: { halign: 'right' },
        8: { halign: 'right' }
      }
    });

    doc.save(`Stock_Summary_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className={theme.pageContainerScroll}>
      {/* Page Header with Filters */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 no-print">
        <div>
          <h1 className={theme.pageTitle}>Stock Summary Report</h1>
          <div className="text-sm text-gray-500 mt-1">
            Track batch-wise stock levels and valuation.
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => {
              setProductFilter("");
              setBatchFilter("");
              setStartDate(today);
              setEndDate(today);
              setPage(1);
            }}
            className="flex items-center justify-center w-[36px] h-[36px] border border-gray-200 bg-white rounded-sm text-gray-500 hover:bg-gray-50 hover:text-gray-800 transition-colors"
            title="Clear Filters"
          >
            <FaUndo size={14} />
          </button>

          <input
            type="text"
            placeholder="Search Product..."
            value={productFilter}
            onChange={(e) => { setProductFilter(e.target.value); setPage(1); }}
            className="border border-gray-200 rounded-sm px-3 h-[36px] text-sm text-gray-700 outline-none w-[160px] bg-white placeholder:text-gray-400 focus:border-[#2e37a4] transition-colors"
          />

          <input
            type="text"
            placeholder="Search Batch..."
            value={batchFilter}
            onChange={(e) => { setBatchFilter(e.target.value); setPage(1); }}
            className="border border-gray-200 rounded-sm px-3 h-[36px] text-sm text-gray-700 outline-none w-[140px] bg-white placeholder:text-gray-400 focus:border-[#2e37a4] transition-colors"
          />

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
            <FaFilePdf size={12} /> PDF
          </button>

          <button onClick={() => window.print()} className={`${theme.btnPrimary} h-[36px]`}>
            <FaPrint size={12} /> Print
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#e2e8f0] rounded-sm mb-6">
        <div className="overflow-x-auto">
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Date</th>
                <th className={theme.th}>Product Name</th>
                <th className={theme.th}>Batch & Expiry</th>
                <th className="px-4 py-3 text-center text-[13px] font-semibold whitespace-nowrap">Opening</th>
                <th className="px-4 py-3 text-center text-[13px] font-semibold whitespace-nowrap">Inward</th>
                <th className="px-4 py-3 text-center text-[13px] font-semibold whitespace-nowrap">Outward</th>
                <th className="px-4 py-3 text-center text-[13px] font-semibold whitespace-nowrap">Balance</th>
                <th className="px-4 py-3 text-right text-[13px] font-semibold whitespace-nowrap">Rate (₹)</th>
                <th className="px-4 py-3 text-right text-[13px] font-semibold whitespace-nowrap">Stock Value (₹)</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {loading ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center text-gray-500">
                    Loading stock data...
                  </td>
                </tr>
              ) : aggregatedData.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center text-gray-500">
                    No stock data available.
                  </td>
                </tr>
              ) : (
                paginatedData.map((row, i) => (
                  <tr key={i} className={theme.tr}>
                    <td className="px-4 py-3 text-left text-[13px] align-middle text-gray-600 font-medium whitespace-nowrap">
                      {formatDate(row.initialDate)}
                    </td>
                    <td className={theme.td}>
                      <div className="font-medium text-gray-800">{row.productName}</div>
                    </td>
                    <td className={theme.td}>
                      <div className="text-sm text-gray-800 font-medium">{row.batchNumber || "-"}</div>
                      <div className="text-xs text-gray-400 mt-1">{row.expiryDate ? formatDate(row.expiryDate) : "-"}</div>
                    </td>
                    <td className="px-4 py-3 text-center text-[13px] align-middle text-gray-700 font-medium">
                      {row.openingStock}
                    </td>
                    <td className="px-4 py-3 text-center text-[13px] align-middle text-gray-700 font-medium">
                      {row.inwardQty > 0 ? row.inwardQty : "-"}
                      {row.freeQty > 0 && <span className="text-xs text-gray-500 ml-1 block">(+{row.freeQty} free)</span>}
                    </td>
                    <td className="px-4 py-3 text-center text-[13px] align-middle text-gray-700 font-medium">
                      {row.outwardQty > 0 ? row.outwardQty : "-"}
                    </td>
                    <td className="px-4 py-3 text-center text-[13px] align-middle font-semibold text-[#2e37a4]">
                      {row.balanceStock}
                    </td>
                    <td className="px-4 py-3 text-right text-[13px] align-middle text-gray-600 font-medium">
                      {formatCurrency(row.rate)}
                    </td>
                    <td className="px-4 py-3 text-right text-[13px] align-middle font-semibold text-[#2e37a4]">
                      {formatCurrency((row.balanceStock || 0) * (row.rate || 0))}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!loading && aggregatedData.length > 0 && (
        <Pagination
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          totalEntries={aggregatedData.length}
        />
      )}
    </div>
  );
}
