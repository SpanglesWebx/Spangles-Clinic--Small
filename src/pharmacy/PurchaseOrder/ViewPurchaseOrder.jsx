import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { HiArrowLeft } from "react-icons/hi";
import { FiShoppingCart, FiCalendar, FiBox, FiDollarSign } from "react-icons/fi";
import { theme } from "../../styles/theme";

const getDummyPO = (id) => ({
  _id: id,
  poNumber: `PO-104${id}`,
  supplier: "MedLife Suppliers",
  orderDate: "2026-05-18",
  expectedDate: "2026-05-20",
  totalAmount: 45000.00,
  status: id === "2" ? "Draft" : id === "4" ? "Received" : "Sent",
  notes: "Please deliver before 5 PM. Contact warehouse manager upon arrival.",
  items: [
    { id: 1, productName: "Paracetamol 500mg Strip", quantity: 100, rate: 25.00, total: 2500.00 },
    { id: 2, productName: "Amoxicillin 250mg Cap", quantity: 50, rate: 40.00, total: 2000.00 },
    { id: 3, productName: "Cough Syrup 100ml", quantity: 200, rate: 85.00, total: 17000.00 }
  ]
});

export default function ViewPurchaseOrder() {
  const { id } = useParams();
  const [po, setPo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPO = async () => {
      try {
        const API = import.meta.env.VITE_API_URL;
        const res = await fetch(`${API}/api/purchase-orders/${id}`);
        if (res.ok) {
          const data = await res.json();
          setPo(data);
        } else {
          setPo(getDummyPO(id));
        }
      } catch (err) {
        console.error("Failed to fetch PO", err);
        setPo(getDummyPO(id));
      } finally {
        setLoading(false);
      }
    };
    fetchPO();
  }, [id]);

  const fmt = (d) => d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "-";

  if (loading) return <div className="p-8 text-gray-600">Loading PO details...</div>;
  if (!po) return <div className="p-8 text-red-500">Purchase Order not found</div>;

  return (
    <div className={theme.pageContainerScroll}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className={theme.pageTitle}>View Purchase Order</h1>
        <div className="flex items-center gap-3">
          {po.status !== "Verified" && (
            <Link to={`/pharmacy/purchase-order/edit/${id}`} className={theme.btnPrimary}>
              Edit PO
            </Link>
          )}
          <Link to="/pharmacy/purchase-order" className="inline-flex items-center text-sm font-semibold text-gray-600 hover:text-[#2e37a4] transition-colors bg-white px-3 py-1.5 rounded border border-gray-200">
            <HiArrowLeft className="mr-2 text-lg" /> Back to Orders
          </Link>
        </div>
      </div>

      <div className={`${theme.patientHeroCard} mb-6`}>
        <div className="absolute right-0 top-0 h-full w-[40%] bg-gradient-to-l from-[#e6f0fa] to-transparent opacity-60 pointer-events-none transform -skew-x-12 translate-x-10"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center w-full p-6">
          <div className="w-full md:w-[30%] flex items-center gap-6 mb-6 md:mb-0">
            <div className="w-20 h-20 rounded-md bg-white flex items-center justify-center overflow-hidden border border-gray-200 shrink-0 text-gray-400">
              <FiShoppingCart className="w-10 h-10 text-[#2e37a4]" />
            </div>
            
            <div>
              <div className="flex items-center gap-3 mb-1">
                <span className={
                  po.status === "Verified" ? theme.badgeGreen : 
                  po.status === "Sent" ? theme.badgeBlue : theme.badgeGray
                }>
                  {po.status}
                </span>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">{po.poNumber}</h2>
              <p className="text-gray-600 text-sm font-medium">
                Est. Total: <span className="text-[#2e37a4] font-bold">₹ {Number(po.totalAmount || 0).toFixed(2)}</span>
              </p>
            </div>
          </div>

          <div className="w-full md:w-[70%] grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 md:border-l md:border-gray-200 md:pl-8">
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiBox className="text-gray-500" /> Supplier</p>
              <p className="text-[15px] font-bold text-gray-800">{po.supplier}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiCalendar className="text-gray-500" /> Order Date</p>
              <p className="text-[14px] font-medium text-gray-800">{fmt(po.orderDate)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiCalendar className="text-gray-500" /> Expected Delivery</p>
              <p className="text-[14px] font-medium text-gray-800">{fmt(po.expectedDate)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Notes</p>
              <p className="text-[13px] text-gray-600 leading-tight italic truncate max-w-xs">{po.notes || "-"}</p>
            </div>
          </div>
        </div>
      </div>

      <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
        Requested Items
      </h3>
      
      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Sl.No.</th>
                <th className={theme.th}>Product Description</th>
                <th className={theme.th}>Unit</th>
                <th className={theme.th}>Strip Qty</th>
                <th className={theme.th}>Total Qty</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {po.items && po.items.length > 0 ? (
                po.items.map((item, idx) => (
                  <tr key={idx} className={theme.tr}>
                    <td className={theme.td}>{idx + 1}</td>
                    <td className={`${theme.td} ${theme.tdBold}`}>{item.productName}</td>
                    <td className={theme.td}>{item.unit || "-"}</td>
                    <td className={theme.td}>{item.stripCount || "-"}</td>
                    <td className={`${theme.td} font-semibold`}>{item.quantity}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-gray-500">
                    No items requested in this PO.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
