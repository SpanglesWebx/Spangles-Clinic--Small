import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiX } from "react-icons/fi";
import { theme } from "../../styles/theme";

const API = import.meta.env.VITE_API_URL;

export default function ViewSupplier({ supplierId, onClose }) {
  const [supplier, setSupplier] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!supplierId) return;

    setLoading(true);
    setError(false);
    setSupplier(null);

    fetch(`${API}/api/suppliers/${supplierId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then((data) => {
        setSupplier(data);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, [supplierId]);

  if (!supplierId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#f7f8fa] rounded-lg shadow-xl border border-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between bg-white px-6 py-4 border-b border-gray-200">
          <h1 className={theme.pageTitle}>Supplier Details</h1>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 flex items-center justify-center rounded border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors"
          >
            <FiX />
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-gray-600">Loading...</div>
        ) : error || !supplier ? (
          <div className="p-8 text-red-500">Supplier not found</div>
        ) : (
          <div className="p-6">
            <div className="bg-white border border-[#e2e8f0] rounded-sm shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-[#2e37a4] font-semibold">
                    {supplier.supplierCode}
                  </p>
                  <h2 className="text-xl font-semibold text-gray-800 mt-1">
                    {supplier.supplierName}
                  </h2>
                  {supplier.companyName && (
                    <p className="text-gray-600 mt-1 text-sm">{supplier.companyName}</p>
                  )}
                </div>
                <span className={theme.badgeBlue}>Supplier</span>
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-6 text-sm">
                <Detail label="Supplier ID" value={supplier.supplierCode} />
                <Detail label="Supplier Name" value={supplier.supplierName} />
                <Detail label="Mobile Number" value={supplier.phone} />
                <Detail label="Adhaar Number" value={supplier.adhaarNumber} />
                <Detail label="Email" value={supplier.email} />
                <Detail label="Company Name" value={supplier.companyName} />
                <Detail label="Company Number" value={supplier.companyNumber} />
                <Detail label="Created On" value={fmtDate(supplier.createdAt)} />
                <div className="md:col-span-3">
                  <Detail label="Residential Address" value={supplier.address} />
                </div>
                <div className="md:col-span-3">
                  <Detail label="Company Address" value={supplier.companyAddress} />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end gap-3">
                <button type="button" onClick={onClose} className={theme.btnCancel}>
                  Close
                </button>
                <Link
                  to={`/pharmacy/suppliers/edit/${supplierId}`}
                  className={theme.btnPrimary}
                  onClick={onClose}
                >
                  Edit Supplier
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className="font-semibold text-gray-800 mt-0.5">{value || "-"}</p>
    </div>
  );
}

function fmtDate(d) {
  return d
    ? new Date(d).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";
}
