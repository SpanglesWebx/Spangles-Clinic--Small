import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { FiArrowLeft, FiPhone, FiHome, FiFileText } from "react-icons/fi";
import { IoIosArrowDown, IoIosArrowForward } from "react-icons/io";
import { theme } from "../../styles/theme";

const API = import.meta.env.VITE_API_URL;

export default function ViewSupplierBalance() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [supplier, setSupplier] = useState(location.state?.supplier || null);
  const [loading, setLoading] = useState(!location.state?.supplier);
  const [expandedBills, setExpandedBills] = useState({});

  const toggleBill = (idx) => {
    setExpandedBills((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  useEffect(() => {
    fetchSupplier();
  }, [id]);

  const fetchSupplier = async () => {
    try {
      if (!supplier) setLoading(true); // Only show loading spinner if we don't have initial state
      const res = await fetch(`${API}/api/ledger/supplier-balances`);
      const data = await res.json();
      const found = data.find((s) => String(s.supplierId) === String(id) || String(s.name) === String(id));
      if (found) {
        setSupplier(found);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-gray-600">Loading supplier data...</div>;
  }

  if (!supplier) {
    return (
      <div className="p-8">
        <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-2 text-sm text-gray-700 hover:text-gray-900 transition-colors">
          <FiArrowLeft /> Back
        </button>
        <div className="bg-white p-6 rounded shadow-sm border border-gray-200">No supplier found for this ID.</div>
      </div>
    );
  }

  return (
    <div className={theme.pageContainer}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="w-8 h-8 flex items-center justify-center rounded bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors shadow-sm"
          >
            <FiArrowLeft />
          </button>
          <div>
            <h1 className={theme.pageTitle}>View Supplier Balance</h1>
            <p className="text-sm text-gray-500 mt-1">Detailed view of outstanding bills for {supplier.name}</p>
          </div>
        </div>
      </div>

      {/* Hero Card */}
      <div className={theme.patientHeroCard}>
        <div className="p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 text-2xl font-bold border border-blue-100">
                {supplier.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800">{supplier.name}</h2>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className={theme.badgeGray}>{supplier.companyName || "N/A"}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-6 items-center">
              <div className="flex flex-col items-start md:items-end">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Billed</span>
                <span className="text-lg font-bold text-gray-700">₹{supplier.totalBilled?.toLocaleString()}</span>
              </div>
              <div className="flex flex-col items-start md:items-end border-l pl-6 border-gray-200">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Paid</span>
                <span className="text-lg font-bold text-[#059669]">₹{supplier.totalPaid?.toLocaleString()}</span>
              </div>
              <div className="flex flex-col items-start md:items-end border-l pl-6 border-gray-200">
                <span className="text-xs font-semibold text-red-500 uppercase tracking-wide">Balance Due</span>
                <span className="text-xl font-black text-red-600">₹{supplier.totalDue?.toLocaleString()}</span>
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-500">
                <FiPhone />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500">Phone Number</p>
                <p className="text-sm font-medium text-gray-800">{supplier.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-500">
                <FiHome />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500">Company Name</p>
                <p className="text-sm font-medium text-gray-800">{supplier.companyName || "N/A"}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Details Card */}
      <div className={theme.infoCard}>
        <h3 className={theme.infoCardTitle}>
          <FiFileText className="text-[#2e37a4]" /> Outstanding Purchase Bills
        </h3>
        
        <div className="overflow-hidden border border-gray-200 rounded-sm">
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th + " w-10"}></th>
                <th className={theme.th}>Date</th>
                <th className={theme.th}>Invoice No</th>
                <th className={`${theme.th} text-right`}>Billed Amount (₹)</th>
                <th className={`${theme.th} text-right`}>Paid Amount (₹)</th>
                <th className={`${theme.th} text-right`}>Due Amount (₹)</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {supplier.bills && supplier.bills.length > 0 ? (
                supplier.bills.map((bill, idx) => (
                  <React.Fragment key={idx}>
                    <tr className={theme.tr + " cursor-pointer hover:bg-blue-50 transition-colors"} onClick={() => toggleBill(idx)}>
                      <td className={theme.td + " text-center"}>
                        {expandedBills[idx] ? <IoIosArrowDown className="text-gray-500" /> : <IoIosArrowForward className="text-gray-500" />}
                      </td>
                      <td className={`${theme.td} font-medium text-gray-600`}>
                        {new Date(bill.date).toLocaleDateString()}
                      </td>
                      <td className={`${theme.td} font-bold text-gray-800`}>
                        {bill.invoiceNo || bill.billNo || "N/A"}
                      </td>
                      <td className={`${theme.td} text-right font-medium text-gray-700`}>
                        {Number(bill.billed || bill.amount || 0).toLocaleString()}
                      </td>
                      <td className={`${theme.td} text-right font-medium text-[#059669]`}>
                        {Number(bill.paid || 0).toLocaleString()}
                      </td>
                      <td className={`${theme.td} text-right font-bold text-red-600`}>
                        {Number(bill.due || 0).toLocaleString()}
                      </td>
                    </tr>
                    {expandedBills[idx] && (
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <td colSpan="6" className="p-4">
                          <div className="bg-white border border-gray-200 rounded-sm overflow-hidden">
                            <table className="min-w-full text-xs text-gray-700">
                              <thead className="bg-gray-100 border-b border-gray-200">
                                <tr>
                                  <th className="px-3 py-2 text-left font-semibold">Product Name</th>
                                  <th className="px-3 py-2 text-left font-semibold">Batch No</th>
                                  <th className="px-3 py-2 text-left font-semibold">Expiry</th>
                                  <th className="px-3 py-2 text-right font-semibold">Qty</th>
                                  <th className="px-3 py-2 text-right font-semibold">Rate (₹)</th>
                                </tr>
                              </thead>
                              <tbody>
                                {bill.items && bill.items.length > 0 ? (
                                  bill.items.map((item, iIdx) => (
                                    <tr key={iIdx} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                                      <td className="px-3 py-2 font-medium">{item.productName || item.productCode || "Unknown"}</td>
                                      <td className="px-3 py-2 text-gray-500">{item.batchNumber || "-"}</td>
                                      <td className="px-3 py-2 text-gray-500">{item.expiryDate ? new Date(item.expiryDate).toLocaleDateString() : "-"}</td>
                                      <td className="px-3 py-2 text-right font-medium">{item.totalQty || item.qty || 0}</td>
                                      <td className="px-3 py-2 text-right text-gray-600">{Number(item.purchasePrice || 0).toLocaleString()}</td>
                                    </tr>
                                  ))
                                ) : (
                                  <tr>
                                    <td colSpan="5" className="px-3 py-4 text-center text-gray-400">No items recorded for this bill.</td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-gray-400">
                    No outstanding bills found.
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
