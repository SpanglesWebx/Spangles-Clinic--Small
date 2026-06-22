import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { HiOutlinePrinter, HiArrowLeft } from "react-icons/hi";
import { HiOutlineDocumentText } from "react-icons/hi";
import { theme } from "../../styles/theme";

const API = import.meta.env.VITE_API_URL;

export default function ViewPurchase() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/purchases/${id}`).then((r) => r.json()),
      fetch(`${API}/api/stocks`).then((r) => r.json())
    ])
      .then(([purchaseData, stocksData]) => {
        setData(purchaseData);
        setStocks(stocksData);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="p-8 text-gray-600">Loading Purchase Details...</div>;
  if (!data) return <div className="p-8 text-red-500 font-bold">Purchase Order not found.</div>;

  const totalItems = data.items?.length || 0;
  const billAmount = data.billAmount || 0;

  const fmt = (d) =>
    d
      ? new Date(d).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "-";

  return (
    <div className={theme.pageContainerScroll}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className={theme.pageTitle}>View Purchase</h1>
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            className={theme.btnOutline}
          >
            <HiOutlinePrinter className="text-lg" /> Print Invoice
          </button>
          <Link to="/pharmacy/purchase" className={theme.btnOutline}>
            <HiArrowLeft className="text-lg" /> Back to List
          </Link>
        </div>
      </div>

      {/* Combined Hero & Details Card */}
      <div className={`${theme.patientHeroCard} mb-6`}>
        <div className="relative z-10 flex flex-col md:flex-row items-center w-full p-6">
          {/* Left Side: Supplier & Basic PO Info */}
          <div className="w-full md:w-[30%] flex items-center gap-6 mb-6 md:mb-0">
            <div className="w-20 h-20 rounded-md bg-white flex items-center justify-center overflow-hidden border border-gray-200 shrink-0 text-gray-400">
              <HiOutlineDocumentText className="w-10 h-10" />
            </div>
            
            <div>
              <div className="flex items-center gap-3 mb-1">
                <p className={`text-sm font-medium ${theme.activeText}`}>#{data.purchaseOrderNo}</p>
                <span className={data.invoiceNumber ? theme.badgeBlue : theme.badgeGray}>
                  Inv: {data.invoiceNumber || "N/A"}
                </span>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2 truncate max-w-[200px]" title={data.supplierName}>
                {data.supplierName || "N/A"}
              </h2>
              <p className="text-gray-600 text-sm font-medium">
                Supplier ID: {data.supplierCode || "N/A"}
              </p>
            </div>
          </div>

          {/* Right Side: Details Grid */}
          <div className="w-full md:w-[70%] grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 md:border-l md:border-gray-200 md:pl-8">
            <div>
              <p className="text-xs text-gray-400 mb-1">Mobile Number</p>
              <p className="text-[14px] font-medium text-gray-800">{data.supplierPhone || "-"}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Invoice Date</p>
              <p className="text-[14px] font-medium text-gray-800">{fmt(data.invoiceDate)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Delivery Date</p>
              <p className="text-[14px] font-medium text-gray-800">{fmt(data.deliveryDate)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Total Items</p>
              <p className="text-[16px] font-bold text-gray-800">{totalItems}</p>
            </div>
            <div className="col-span-2 lg:col-span-4 lg:mt-2">
              <p className="text-xs text-gray-400 mb-1">Grand Total</p>
              <p className={`text-[20px] font-bold ${theme.activeText}`}>
                ₹ {billAmount.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ITEMS TABLE */}
      <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
        Purchased Items
      </h3>
      
      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>#</th>
                <th className={theme.th}>Medicine Name</th>
                <th className={theme.th}>Batch</th>
                <th className={theme.th}>Expiry</th>
                <th className={theme.th}>Strip Qty</th>
                <th className={theme.th}>Free</th>
                <th className={theme.th}>Total Qty</th>
                <th className={theme.th}>Purchase Rate</th>
                <th className={theme.th}>Sale / Strip</th>
                <th className={theme.th}>Tablet Price</th>
                <th className={theme.th}>MRP</th>
                <th className={theme.th}>Dis %</th>
                <th className={theme.th}>GST %</th>
                <th className={`${theme.th} ${theme.activeText}`}>Total</th>
              </tr>
            </thead>

            <tbody className={theme.tbody}>
              {data.items && data.items.length > 0 ? (
                data.items.map((item, i) => (
                  <tr key={i} className={theme.tr}>
                    <td className={theme.td}>{i + 1}</td>
                    <td className={theme.td}>
                      <span className={theme.tdBold}>{item.productName}</span>
                      <p className="text-[10px] text-gray-400">{item.productCode}</p>
                    </td>
                    <td className={`${theme.td} font-medium ${theme.activeText}`}>{item.batchNumber}</td>
                    <td className={theme.td}>{fmt(item.expiryDate)}</td>
                    <td className={`${theme.td} ${theme.tdBold}`}>{item.stripCount || 0}</td>
                    <td className={theme.td}>{item.free || 0}</td>
                    <td className={`${theme.td} font-semibold text-gray-700`}>{item.totalQty || 0}</td>
                    <td className={theme.td}>₹ {Number(item.purchasePrice || 0).toFixed(2)}</td>
                    <td className={`${theme.td} text-green-700 font-semibold`}>₹ {Number(item.salePrice || 0).toFixed(2)}</td>
                    <td className={`${theme.td} text-blue-700 font-semibold`}>₹ {Number(item.tabletRate || 0).toFixed(2)}</td>
                    <td className={theme.td}>₹ {Number(item.mrp || 0).toFixed(2)}</td>
                    <td className={theme.td}>{item.discount || 0}%</td>
                    <td className={theme.td}>{item.gstPercent || 0}%</td>
                    <td className={`${theme.td} font-bold ${theme.activeText}`}>₹ {Number(item.totalAmount || 0).toFixed(2)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="14" className="px-4 py-8 text-center text-gray-500">
                    No items found in this purchase order.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="bg-gray-50 border-t border-gray-200 font-bold">
              <tr>
                <td colSpan="4" className="px-4 py-3 text-right">TOTALS</td>
                <td className="px-4 py-3 text-left">{data.items?.reduce((s, it) => s + (it.stripCount || 0), 0)}</td>
                <td className="px-4 py-3 text-left">{data.items?.reduce((s, it) => s + (it.free || 0), 0)}</td>
                <td className="px-4 py-3 text-left font-bold">{data.items?.reduce((s, it) => s + (it.totalQty || 0), 0)}</td>
                <td colSpan="6"></td>
                <td className={`px-4 py-3 text-left text-lg ${theme.activeText}`}>₹ {billAmount.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
