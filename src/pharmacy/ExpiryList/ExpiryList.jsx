import React, { useEffect, useState } from "react";
import BackLink from "../../components/BackLink";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination.jsx";
import {
  FiSearch,
  FiCalendar,
  FiAlertTriangle,
  FiClock,
  FiInfo,
  FiTrash2,
  FiRefreshCw,
  FiActivity
} from "react-icons/fi";

const API = import.meta.env.VITE_API_URL;
const DEFAULT_ROLES = ["OP Nurse", "Ward Nurse", "Head Nurse", "Assistant Nurse"];

const calculateDiffDays = (expiryDate) => {
  if (!expiryDate) return 999;
  const expDate = new Date(expiryDate);
  const expUTC = Date.UTC(expDate.getUTCFullYear(), expDate.getUTCMonth(), expDate.getUTCDate());
  
  const todayDate = new Date();
  const todayUTC = Date.UTC(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  
  const diffTime = expUTC - todayUTC;
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
};

export default function ExpiryList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Expired"); // Active, Expired, Critical, Nearing, Safe, Written Off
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
        if (stock.batches) {
          stock.batches.forEach(b => {
            if (!b.batchNumber) return; // skip dummy placeholders
            list.push({
              _id: stock._id,
              productCode: stock.productCode,
              productName: stock.productName,
              genericName: stock.genericName || "-",
              category: stock.category || "-",
              stockType: "Billable",
              batchNumber: b.batchNumber,
              expiryDate: b.expiryDate,
              quantity: b.quantity || 0,
              mrp: b.mrp || 0,
              salesPrice: b.salesPrice || 0,
              status: b.status || "Active",
              originalBatch: b,
              originalStock: stock
            });
          });
        }
      });

      // Process Non-Billable Stocks
      nonBillable.forEach(stock => {
        if (stock.batches) {
          stock.batches.forEach(b => {
            if (!b.batchNumber) return; // skip dummy placeholders
            list.push({
              _id: stock._id,
              productCode: stock.productCode,
              productName: stock.productName,
              genericName: stock.genericName || "-",
              category: stock.category || "-",
              stockType: "Non-Billable",
              batchNumber: b.batchNumber,
              expiryDate: b.expiryDate,
              quantity: b.quantity || 0,
              mrp: b.mrp || 0,
              salesPrice: b.salesPrice || 0,
              status: b.status || "Active",
              originalBatch: b,
              originalStock: stock
            });
          });
        }
      });

      setItems(list);
    } catch (err) {
      console.error("Error loading expiration data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getExpiryInfo = (expiryDate) => {
    if (!expiryDate) return { label: "No Expiry", color: theme.badgeGray, days: 999 };
    const diffDays = calculateDiffDays(expiryDate);

    if (diffDays <= 0) {
      return { label: "Expired", color: theme.badgeRed, days: diffDays };
    } else if (diffDays <= 30) {
      return { label: `Expiring (${diffDays}d)`, color: "px-2 py-0.5 rounded text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200 animate-pulse", days: diffDays };
    } else if (diffDays <= 90) {
      return { label: `Near Expiry (${diffDays}d)`, color: theme.badgeYellow, days: diffDays };
    } else {
      return { label: `Safe (${diffDays}d)`, color: theme.badgeGreen, days: diffDays };
    }
  };

  const handleWriteOff = async (item) => {
    const confirmMsg = `Are you sure you want to write off batch ${item.batchNumber} of ${item.productName}? This will set its status to Inactive.`;
    if (!confirm(confirmMsg)) return;

    try {
      const isBillable = item.stockType === "Billable";
      const endpoint = isBillable
        ? `${API}/api/stocks/${item._id}`
        : `${API}/api/non-bill-stocks/${item._id}`;

      // Set the status of the target batch to "Inactive"
      const updatedBatches = item.originalStock.batches.map(b => {
        if (b.batchNumber === item.batchNumber) {
          return { ...b, status: "Inactive" };
        }
        return b;
      });

      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batches: updatedBatches })
      });

      if (!res.ok) throw new Error("Failed to write off batch");

      // Refresh list
      fetchData();
    } catch (err) {
      alert("Error writing off batch: " + err.message);
    }
  };

  // Stats calculations (active items only)
  const activeItems = items.filter(item => item.status !== "Inactive");
  const expiredCount = activeItems.filter(item => getExpiryInfo(item.expiryDate).days <= 0).length;
  const criticalCount = activeItems.filter(item => {
    const days = getExpiryInfo(item.expiryDate).days;
    return days > 0 && days <= 30;
  }).length;
  const nearingCount = activeItems.filter(item => {
    const days = getExpiryInfo(item.expiryDate).days;
    return days > 30 && days <= 90;
  }).length;
  const writtenOffCount = items.filter(item => item.status === "Inactive").length;

  // Filter items
  const filteredItems = items.filter(item => {
    // Search filter
    const matchesSearch =
      item.productName.toLowerCase().includes(search.toLowerCase()) ||
      item.productCode.toLowerCase().includes(search.toLowerCase()) ||
      item.batchNumber.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    // Type filter
    if (typeFilter !== "All" && item.stockType !== typeFilter) return false;

    // Expiry status filter
    const info = getExpiryInfo(item.expiryDate);
    if (statusFilter === "Written Off") {
      return item.status === "Inactive";
    } else {
      // Must be active to show in other tabs
      if (item.status === "Inactive") return false;

      // Exclude safe items (days > 90) completely from active views
      if (info.days > 90) return false;

      if (statusFilter === "Expired" && info.days > 0) return false;
      if (statusFilter === "Critical" && (info.days <= 0 || info.days > 30)) return false;
      if (statusFilter === "Nearing" && (info.days <= 30 || info.days > 90)) return false;
    }

    return true;
  });

  const paginatedItems = filteredItems.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  const fmt = (d) =>
    d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "-";

  return (
    <div className={theme.pageContainerScroll}>
      {/* Header */}
      <div className={theme.pageHeader}>
        <div>
          <h1 className={`${theme.pageTitle} flex items-center gap-3`}>
            <div className={`p-2 ${theme.activeBg} text-white rounded shadow-sm`}>
              <FiCalendar size={22} />
            </div>
            Expiry & Batch Tracking
          </h1>
          <p className="text-gray-500 text-sm mt-1">Monitor, filter, and write off pharmacy stocks nearing their expiration date</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className={theme.btnOutline}
            title="Refresh Data"
          >
            <FiRefreshCw size={18} className={loading ? `animate-spin ${theme.activeText}` : "text-gray-600"} />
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
              { id: "Active", label: "All Active" },
              { id: "Expired", label: `Expired (${expiredCount})` },
              { id: "Critical", label: `Critical (${criticalCount})` },
              { id: "Nearing", label: `Nearing (${nearingCount})` },
              { id: "Written Off", label: `Written Off (${writtenOffCount})` }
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
                placeholder="Search code, name, batch..."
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
            Loading expiration details...
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={theme.th}>Product Code</th>
                  <th className={theme.th}>Medicine Name</th>
                  <th className={theme.th}>Batch No</th>
                  <th className={theme.th}>Stock Type</th>
                  <th className={theme.th}>Expiry Date</th>
                  <th className={theme.th}>Status Alert</th>
                  <th className={theme.th}>Quantity</th>
                  <th className={theme.th}>MRP (₹)</th>
                  <th className={theme.th}>Action</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {paginatedItems.map((item, idx) => {
                  const info = getExpiryInfo(item.expiryDate);
                  return (
                    <tr key={`${item._id}-${item.batchNumber}-${idx}`} className={theme.tr}>
                      <td className={theme.td}>#{item.productCode}</td>
                      <td className={`${theme.td} font-medium`}>
                        <div>
                          <div>{item.productName}</div>
                          <span className="text-[10px] text-gray-400">{item.genericName}</span>
                        </div>
                      </td>
                      <td className={`${theme.td} font-semibold`}>{item.batchNumber}</td>
                      <td className={theme.td}>
                        <span className={item.stockType === "Billable" ? theme.badgeBlue : theme.badgeGreen}>
                          {item.stockType}
                        </span>
                      </td>
                      <td className={theme.td}>{fmt(item.expiryDate)}</td>
                      <td className={theme.td}>
                        <span className={info.color}>
                          {info.label}
                        </span>
                      </td>
                      <td className={`${theme.td} font-bold`}>{item.quantity}</td>
                      <td className={theme.td}>₹{Number(item.mrp || 0).toFixed(2)}</td>
                      <td className={theme.td}>
                        {item.status !== "Inactive" ? (
                          <button
                            onClick={() => handleWriteOff(item)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors flex items-center justify-center gap-1 mx-auto"
                            title="Write off expired/damaged batch"
                          >
                            <FiTrash2 size={15} />
                            <span className="text-[10px] font-semibold">Write Off</span>
                          </button>
                        ) : (
                          <span className={theme.badgeGray}>Written Off</span>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan="9" className="px-4 py-12 text-center text-gray-500 font-medium">
                      <FiCalendar size={40} className="text-gray-300 mx-auto mb-2" />
                      No items matched your current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-4">
        <Pagination
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          totalEntries={filteredItems.length}
        />
      </div>
    </div>
  );
}
