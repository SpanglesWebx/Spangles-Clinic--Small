import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination.jsx";
import {
  FiSearch,
  FiAlertTriangle,
  FiAlertCircle,
  FiInfo,
  FiRefreshCw,
  FiActivity,
  FiEye,
  FiEdit
} from "react-icons/fi";

const API = import.meta.env.VITE_API_URL;

export default function LowStocks() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All"); // All, OutOfStock, LowStock, Billable, NonBillable
  const [typeFilter, setTypeFilter] = useState("All"); // All, Billable, Non-Billable
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [billableRes, nonBillableRes] = await Promise.all([
        fetch(`${API}/api/stocks`),
        fetch(`${API}/api/non-bill-stocks`)
      ]);

      const billable = billableRes.ok ? await billableRes.json() : [];
      const nonBillable = nonBillableRes.ok ? await nonBillableRes.json() : [];

      const list = [];

      // Process Billable Stocks
      billable.forEach(stock => {
        const totalQty = (stock.batches || []).reduce((sum, b) => sum + Number(b.quantity || 0), 0);
        const lowLimit = Number(stock.lowStock || 0);

        if (totalQty <= lowLimit || totalQty === 0) {
          list.push({
            _id: stock._id,
            productCode: stock.productCode,
            productName: stock.productName,
            genericName: stock.genericName || "-",
            category: stock.category || "-",
            stockType: "Billable",
            lowStock: lowLimit,
            inStock: totalQty,
            unitsPerStrip: stock.unitsPerStrip || 1,
            unit: stock.unit || "-",
            status: stock.status || "Active",
          });
        }
      });

      // Process Non-Billable Stocks
      nonBillable.forEach(stock => {
        const totalQty = (stock.batches || []).reduce((sum, b) => sum + Number(b.quantity || 0), 0);
        const lowLimit = Number(stock.lowStock || 0);

        if (totalQty <= lowLimit || totalQty === 0) {
          list.push({
            _id: stock._id,
            productCode: stock.productCode,
            productName: stock.productName,
            genericName: stock.genericName || "-",
            category: stock.category || "-",
            stockType: "Non-Billable",
            lowStock: lowLimit,
            inStock: totalQty,
            unitsPerStrip: stock.unitsPerStrip || 1,
            unit: stock.unit || "-",
            status: stock.status || "Active",
          });
        }
      });

      setItems(list);
    } catch (err) {
      console.error("Error loading low stock data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Stats calculations
  const outOfStockCount = items.filter(item => item.inStock === 0).length;
  const lowStockCount = items.filter(item => item.inStock > 0 && item.inStock <= item.lowStock).length;
  const billableAlertsCount = items.filter(item => item.stockType === "Billable").length;
  const nonBillableAlertsCount = items.filter(item => item.stockType === "Non-Billable").length;

  // Filter items
  const filteredItems = items.filter(item => {
    // Search filter
    const matchesSearch =
      item.productName.toLowerCase().includes(search.toLowerCase()) ||
      item.productCode.toLowerCase().includes(search.toLowerCase()) ||
      item.genericName.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    // Type filter (dropdown)
    if (typeFilter !== "All" && item.stockType !== typeFilter) return false;

    // Tab filter
    if (statusFilter === "OutOfStock" && item.inStock > 0) return false;
    if (statusFilter === "LowStock" && (item.inStock === 0 || item.inStock > item.lowStock)) return false;
    if (statusFilter === "Billable" && item.stockType !== "Billable") return false;
    if (statusFilter === "NonBillable" && item.stockType !== "Non-Billable") return false;

    return true;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredItems.length / rowsPerPage);
  const startIndex = (page - 1) * rowsPerPage;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + rowsPerPage);

  const formatQty = (qty, ups) => {
    if (!qty) return "0";
    if (!ups || ups <= 1) return `${qty}`;
    const strips = Math.floor(qty / ups);
    const units = qty % ups;
    const parts = [];
    if (strips > 0) parts.push(`${strips} Strip${strips > 1 ? "s" : ""}`);
    if (units > 0) parts.push(`${units} Unit${units > 1 ? "s" : ""}`);
    return parts.join(" ");
  };

  return (
    <div className={theme.pageContainerScroll}>
      {/* Header */}
      <div className={theme.pageHeader}>
        <div>
          <h1 className={`${theme.pageTitle} flex items-center gap-3`}>
            <div className={`p-2 ${theme.activeBg} rounded-lg text-white shadow-sm`}>
              <FiAlertCircle size={22} />
            </div>
            Low Stock Alerts
          </h1>
          <p className="text-gray-500 text-sm mt-1">Monitor pharmacy products that have fallen below minimum safety stock levels</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className={theme.btnOutline}
            title="Refresh Data"
          >
            <FiRefreshCw size={18} className={loading ? `animate-spin ${theme.activeText}` : ""} />
            Refresh
          </button>
          <BackLink to="/">Back to Dashboard</BackLink>
        </div>
      </div>



      {/* List Area */}
      <div className="bg-white border border-gray-200 rounded-sm">
        {/* Table Filters & Search */}
        <div className="p-5 border-b border-gray-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex flex-wrap gap-1 bg-gray-100 p-1 rounded max-w-max">
            {[
              { id: "All", label: `All Alerts (${items.length})` },
              { id: "OutOfStock", label: `Out of Stock (${outOfStockCount})` },
              { id: "LowStock", label: `Low Stock (${lowStockCount})` },
              { id: "Billable", label: `Billable (${billableAlertsCount})` },
              { id: "NonBillable", label: `Non-Billable (${nonBillableAlertsCount})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-4 py-1.5 text-xs font-semibold rounded transition-colors ${statusFilter === tab.id
                    ? "bg-white text-[#2e37a4] shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {/* Stock Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="border border-gray-200 rounded px-3 py-1.5 text-[14px] bg-white text-gray-700 outline-none focus:border-[#2e37a4] transition-colors h-[34px]"
            >
              <option value="All">All Stock Types</option>
              <option value="Billable">Billable Only</option>
              <option value="Non-Billable">Non-Billable Only</option>
            </select>

            {/* Search */}
            <div className="relative w-64">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search code, name, generic..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`${theme.searchInput} pl-9 h-[34px]`}
              />
            </div>
          </div>
        </div>

        {/* Table list */}
        {loading ? (
          <div className="p-12 text-center text-gray-500">
            <FiRefreshCw size={32} className={`animate-spin ${theme.activeText} mx-auto mb-2`} />
            Loading stock alert details...
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={theme.th}>Product Code</th>
                  <th className={theme.th}>Medicine Name</th>
                  <th className={theme.th}>Stock Type</th>
                  <th className={theme.th}>Category</th>
                  <th className={theme.th}>Low Stock Limit</th>
                  <th className={theme.th}>Current In Stock</th>
                  <th className={theme.th}>Status</th>
                  <th className={theme.th}>Action</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {paginatedItems.map((item, idx) => {
                  const isOutOfStock = item.inStock === 0;
                  return (
                    <tr key={`${item._id}-${idx}`} className={theme.tr}>
                      <td className={theme.td}>#{item.productCode}</td>
                      <td className={`${theme.td} font-medium`}>
                        <div>
                          <div>{item.productName}</div>
                          <span className="text-[10px] text-gray-400">{item.genericName}</span>
                        </div>
                      </td>
                      <td className={theme.td}>
                        <span className={item.stockType === "Billable" ? theme.badgeBlue : theme.badgeGreen}>
                          {item.stockType}
                        </span>
                      </td>
                      <td className={theme.td}>{item.category}</td>
                      <td className={`${theme.td} font-semibold`}>
                        {item.lowStock} Units
                      </td>
                      <td className={theme.td}>
                        <span className={isOutOfStock ? theme.badgeRed : theme.badgeYellow}>
                          {isOutOfStock ? "Out of Stock" : formatQty(item.inStock, item.unitsPerStrip)}
                        </span>
                      </td>
                      <td className={theme.td}>
                        <span className={item.status === "Active" ? theme.badgeGreen : theme.badgeGray}>
                          {item.status}
                        </span>
                      </td>
                      <td className={theme.td}>
                        <div className="flex items-center justify-start gap-1">
                          <Link
                            to={item.stockType === "Billable"
                              ? `/pharmacy/stocks/${item._id}`
                              : `/pharmacy/non-bill-stocks/view/${item._id}`
                            }
                            className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] transition-colors"
                            title="View Details"
                          >
                            <FiEye className="text-[14px]" />
                          </Link>
                          <Link
                            to={item.stockType === "Billable"
                              ? `/pharmacy/stocks/edit/${item._id}`
                              : `/pharmacy/non-bill-stocks/edit/${item._id}`
                            }
                            className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] transition-colors"
                            title="Edit Stock"
                          >
                            <FiEdit className="text-[14px]" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan="8" className="px-4 py-12 text-center text-gray-500 font-medium">
                      <FiAlertTriangle size={40} className="text-gray-300 mx-auto mb-2" />
                      No products matched your alert filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        totalEntries={filteredItems.length}
      />
    </div>
  );
}
