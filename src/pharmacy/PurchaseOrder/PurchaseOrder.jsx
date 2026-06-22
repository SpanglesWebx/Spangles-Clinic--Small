import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { TbSquareRoundedPlus, TbSortDescending2 } from "react-icons/tb";
import { FiEye, FiEdit, FiFilter, FiList, FiGrid, FiSend, FiDownload } from "react-icons/fi";
import { IoChevronDownOutline } from "react-icons/io5";
import { FaEllipsisV, FaChevronLeft, FaChevronRight, FaRegCalendarAlt, FaTimes } from "react-icons/fa";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";



const API = import.meta.env.VITE_API_URL;

export default function PurchaseOrder() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  
  const [sort, setSort] = useState("newest");
  const [openSort, setOpenSort] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [openRow, setOpenRow] = useState(null);

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const todayIST = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const [selectedDate, setSelectedDate] = useState(todayIST);

  const sortRef = useRef(null);
  const exportRef = useRef(null);

  const [statusModal, setStatusModal] = useState(false);
  const [selectedPO, setSelectedPO] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const fetchPOAndLowStock = async () => {
      try {
        // Fetch all POs from backend
        const posRes = await fetch(`${API}/api/purchase-orders`);
        let pos = posRes.ok ? await posRes.json() : [];

        // Check for existing Auto PO
        const autoPOIndex = pos.findIndex(po => po.isAuto && po.status === "Draft");
        const existingAutoPO = autoPOIndex !== -1 ? pos[autoPOIndex] : null;

        // Fetch low stock items to see if we need to update/create an Auto PO
        const [billableRes, nonBillableRes] = await Promise.all([
          fetch(`${API}/api/stocks`),
          fetch(`${API}/api/non-bill-stocks`)
        ]);
  
        const billable = billableRes.ok ? await billableRes.json() : [];
        const nonBillable = nonBillableRes.ok ? await nonBillableRes.json() : [];
  
        const lowStockItems = [];
  
        const processStock = (stocks) => {
          stocks.forEach(stock => {
            const totalQty = (stock.batches || []).reduce((sum, b) => sum + Number(b.quantity || 0), 0);
            const lowLimit = Number(stock.lowStock || 0);
            if (totalQty <= lowLimit || totalQty === 0) {
              lowStockItems.push({
                productCode: stock.productCode,
                productName: stock.productName,
                quantity: lowLimit > 0 ? lowLimit * 2 : 10
              });
            }
          });
        };
  
        processStock(billable);
        processStock(nonBillable);

        if (existingAutoPO) {
          if (lowStockItems.length === 0) {
            await fetch(`${API}/api/purchase-orders/${existingAutoPO._id}`, { method: 'DELETE' });
            pos.splice(autoPOIndex, 1);
          } else {
            const currentCodes = (existingAutoPO.items || []).map(i => i.productCode).sort().join(',');
            const newCodes = lowStockItems.map(i => i.productCode).sort().join(',');
            
            if (currentCodes !== newCodes) {
               const updateRes = await fetch(`${API}/api/purchase-orders/${existingAutoPO._id}`, {
                 method: 'PUT',
                 headers: { 'Content-Type': 'application/json' },
                 body: JSON.stringify({ ...existingAutoPO, items: lowStockItems })
               });
               if (updateRes.ok) {
                 const updatedAutoPO = await updateRes.json();
                 pos[autoPOIndex] = updatedAutoPO;
               }
            }
          }
        } else if (lowStockItems.length > 0) {
          // Get next PO code from backend
          const nextCodeRes = await fetch(`${API}/api/purchase-orders/next-code/code`);
          const nextCodeData = nextCodeRes.ok ? await nextCodeRes.json() : { nextCode: `PO-AUTO-${Date.now()}` };

          // Create Auto PO in backend
          const autoPO = {
            poNumber: nextCodeData.nextCode + "-AUTO",
            supplier: "System Generated (Low Stock)",
            orderDate: todayIST,
            totalAmount: 0.00,
            status: "Draft",
            isAuto: true,
            items: lowStockItems
          };

          const createRes = await fetch(`${API}/api/purchase-orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(autoPO)
          });

          if (createRes.ok) {
            const createdAutoPO = await createRes.json();
            pos = [createdAutoPO, ...pos];
          }
        }
        
        setRows(pos);
      } catch (err) {
        console.error("Failed to fetch POs", err);
      }
    };

    fetchPOAndLowStock();
  }, [selectedDate]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setOpenSort(false);
      if (exportRef.current && !exportRef.current.contains(e.target)) setOpenExport(false);
      if (!e.target.closest(".action-menu-wrapper")) setOpenRow(null);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredRows = rows.filter((r) => {
    const q = search.toLowerCase();
    const poNo = (r.poNumber || "").toLowerCase();
    const supp = (r.supplier || "").toLowerCase();

    return poNo.includes(q) || supp.includes(q);
  });

  const paginatedRows = filteredRows.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage
  );

  const changeDateBy = (days) => {
    const d = new Date(selectedDate + "T00:00:00");
    d.setDate(d.getDate() + days);
    const newDate = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    setSelectedDate(newDate);
  };

  const formatDMY = (dateStr) => {
    if (!dateStr) return "";
    const datePart = dateStr.split("T")[0];
    const [y, m, d] = datePart.split("-");
    if (!y || !m || !d) return dateStr;
    return `${d}-${m}-${y}`;
  };

  const handleStatusUpdate = async (newStatus) => {
    if (!selectedPO || !selectedPO._id) return;
    setUpdating(true);

    const statusLabel = newStatus === "verified" ? "Verified" : newStatus === "sent" ? "Sent" : "Draft";

    try {
      // 1. Update Backend API
      const API = import.meta.env.VITE_API_URL;
      
      const res = await fetch(`${API}/api/purchase-orders/po/${selectedPO.poNumber}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statusLabel }),
      });

      if (!res.ok) throw new Error("Failed to update PO status backend");

      // 2. Update Local State
      const updatedRows = rows.map((r) =>
        r._id === selectedPO._id ? { ...r, status: statusLabel } : r
      );
      setRows(updatedRows);

      // If Sent, sync it to the Purchase list automatically!
      if (statusLabel === "Sent") {
        try {
          // Look up supplier ID (since AddPurchaseOrder only stores the name as a string)
          const supRes = await fetch(`${API}/api/suppliers`);
          const allSuppliers = await supRes.json();
          const matchSup = allSuppliers.find(s => s.supplierName === selectedPO.supplier);

          // Fetch stocks to get HSN and Category
          const stockRes = await fetch(`${API}/api/stocks`);
          const allStocks = await stockRes.json();

          const purchasePayload = {
            purchaseOrderNo: selectedPO.poNumber,
            supplier: matchSup ? matchSup._id : "64b1f8e2e4b0111111111111", // fallback dummy ID if completely unmatched
            supplierCode: matchSup ? matchSup.supplierCode : "UNKNOWN",
            supplierName: selectedPO.supplier,
            supplierPhone: matchSup ? matchSup.phone : "",
            invoiceNumber: "",
            invoiceDate: selectedPO.orderDate && selectedPO.orderDate !== "-" ? selectedPO.orderDate : new Date().toISOString(),
            deliveryDate: selectedPO.expectedDate && selectedPO.expectedDate !== "-" ? selectedPO.expectedDate : null,
            status: "Draft",
            billAmount: selectedPO.totalAmount || 0,
            totalItems: (selectedPO.items || []).length,
            skipStockUpdate: true,
            items: (selectedPO.items || []).map(it => {
              const matchedStock = allStocks.find(s => s.productCode === it.productCode) || {};
              return {
                productCode: it.productCode || "",
                productName: it.productName || "",
                hsn: matchedStock.hsnCode || "",
                category: matchedStock.category || "",
                unit: String(it.unit || ""),
                unitsPerStrip: Number(it.unit || 1),
                stripCount: Number(it.stripCount || 1),
                totalQty: Number(it.quantity || 1),
                purchasePrice: 0,
                totalAmount: 0
              };
            })
          };

          // Try to create the purchase. We use POST. (It may fail if purchaseOrderNo is not unique, meaning it was already sent once).
          await fetch(`${API}/api/purchases`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(purchasePayload)
          });
        } catch (err) {
          console.error("Failed to sync PO to Purchases", err);
        }
      }

      // If directly Verified, also Add Stock immediately
      if (statusLabel === "Verified" && selectedPO.items && selectedPO.items.length > 0) {
        try {
          await fetch(`${API}/api/stocks/add-grn-stock`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              items: selectedPO.items,
              receivedDate: new Date().toLocaleDateString("en-CA")
            }),
          });
        } catch (err) {
          console.error("Failed to add stock directly from PO", err);
        }
      }

      setStatusModal(false);
      setUpdating(false);
    } catch (err) {
      alert(`Status Update Failed: ${err.message}`);
      setUpdating(false);
    }
  };

  return (
    <div className={theme.pageContainer}>
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3">
          <h1 className={theme.pageTitle}>Purchase Orders</h1>
          <span className="border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] text-sm px-3 py-0.5 rounded-md font-medium">
            Total Orders : {filteredRows.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative" ref={exportRef}>
            <button
              onClick={() => setOpenExport(!openExport)}
              className={theme.btnOutline}
            >
              Export <IoChevronDownOutline />
            </button>
            {openExport && (
              <div className="absolute left-0 mt-1 min-w-[155px] bg-white border border-gray-200 rounded shadow-lg z-10 py-1">
                <button
                  onClick={() => setOpenExport(false)}
                  className="block w-full text-left px-4 py-1.5 text-[13px] hover:bg-[#f0f6ff] text-gray-700"
                >
                  Download as PDF
                </button>
                <button
                  onClick={() => setOpenExport(false)}
                  className="block w-full text-left px-4 py-1.5 text-[13px] hover:bg-[#f0f6ff] text-gray-700"
                >
                  Download as Excel
                </button>
              </div>
            )}
          </div>
          <div className="flex items-center border border-gray-200 rounded overflow-hidden bg-white h-[35px]">
            <button className="h-full px-[10px] bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors flex items-center justify-center">
              <FiList size={16} />
            </button>
            <button className="h-full px-[10px] text-gray-400 hover:bg-gray-50 transition-colors border-l border-gray-200 flex items-center justify-center">
              <FiGrid size={16} />
            </button>
          </div>
          <Link
            to="/pharmacy/purchase-order/add"
            className={theme.btnPrimary}
          >
            <TbSquareRoundedPlus className="text-lg" /> Create PO
          </Link>
        </div>
      </div>

      <div className={theme.filterSection}>
        <div className="flex items-center gap-4">
          <input
            type="text"
            placeholder="Search PO No / Supplier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={theme.searchInput}
          />

          <div className="flex items-center gap-2 border border-gray-200 bg-white text-gray-800 text-[13px] px-2 py-1.5 rounded shadow-sm">
            <button onClick={() => changeDateBy(-1)} className="flex items-center justify-center w-5 h-5 hover:bg-gray-100 rounded">
              <FaChevronLeft className="text-gray-500 text-xs" />
            </button>
            <div className="flex items-center gap-2 px-2 border-x border-gray-100">
              <span className="font-medium text-gray-700">{formatDMY(selectedDate)}</span>
              <div className="relative">
                <FaRegCalendarAlt className="text-gray-500 text-[14px] cursor-pointer hover:text-[#2e37a4] transition-colors" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  onClick={(e) => e.target.showPicker && e.target.showPicker()}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </div>
            </div>
            <button onClick={() => changeDateBy(1)} className="flex items-center justify-center w-5 h-5 hover:bg-gray-100 rounded">
              <FaChevronRight className="text-gray-500 text-xs" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className={theme.btnOutline}>
            <FiFilter /> Filters
          </button>

          <div className="relative" ref={sortRef}>
            <button
              onClick={() => setOpenSort(!openSort)}
              className={theme.btnOutline}
            >
              <TbSortDescending2 className="text-black text-lg" />
              <span className="font-medium">Sort By : {sort === "newest" ? "Newest" : "Oldest"}</span>
              <IoChevronDownOutline className="text-gray-500" />
            </button>
            {openSort && (
              <div className={theme.dropdownMenu}>
                <button
                  onClick={() => { setSort("newest"); setOpenSort(false); }}
                  className={`${theme.dropdownItem} ${sort === "newest" ? theme.dropdownItemActive : theme.dropdownItemInactive}`}
                >
                  Newest
                </button>
                <button
                  onClick={() => { setSort("oldest"); setOpenSort(false); }}
                  className={`${theme.dropdownItem} ${sort === "oldest" ? theme.dropdownItemActive : theme.dropdownItemInactive}`}
                >
                  Oldest
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>PO Number</th>
                <th className={theme.th}>Supplier</th>
                <th className={theme.th}>Order Date</th>
                <th className={theme.th}>Expected Delivery</th>
                <th className={theme.th}>Total Items</th>
                <th className={theme.th}>Status</th>
                <th className={theme.th}></th>
              </tr>
            </thead>

            <tbody className={theme.tbody}>
              {paginatedRows.map((r) => (
                <tr key={r._id} className={`${theme.tr} ${
                  r.status === "Verified" ? "bg-green-50/60 hover:bg-green-50" :
                  r.status === "Sent" ? "bg-white hover:bg-gray-50" :
                  r.isAuto ? "bg-amber-50 hover:bg-amber-100" : "bg-white hover:bg-gray-50"
                }`}>
                  <td className={`${theme.td} font-mono font-bold text-[#2e37a4]`}>
                    {r.poNumber}
                    {r.isAuto && <span className="ml-2 text-[10px] bg-amber-200 text-amber-800 px-1.5 py-0.5 rounded-sm">AUTO</span>}
                  </td>
                  <td className={theme.td}><span className={theme.tdBold}>{r.supplier}</span></td>
                  <td className={theme.td}>{formatDMY(r.orderDate)}</td>
                  <td className={theme.td}>{formatDMY(r.expectedDate)}</td>
                  <td className={`${theme.td} font-semibold`}>
                    {r.items?.length || 0}
                  </td>
                  <td className={theme.td}>
                    <button
                      onClick={() => {
                        if (r.status !== "Verified") {
                          setSelectedPO(r);
                          setStatusModal(true);
                        }
                      }}
                      className={`${
                        r.status === "Verified" ? theme.badgeGreen 
                        : r.status === "Sent" ? theme.badgeBlue 
                        : theme.badgeGray
                      } transition-all ${r.status !== "Verified" ? "hover:scale-105 cursor-pointer" : "cursor-default"}`}
                    >
                      {r.status}
                    </button>
                  </td>
                  <td className={theme.td}>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/pharmacy/purchase-order/${r._id}`}
                        state={{ poData: r }}
                        className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] transition-colors"
                        title="View PO"
                      >
                        <FiEye className="text-[14px]" />
                      </Link>
                      {r.status !== "Verified" && (
                        <Link
                          to={`/pharmacy/purchase-order/edit/${r._id}`}
                          state={{ poData: r }}
                          className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] transition-colors"
                          title="Edit PO"
                        >
                          <FiEdit className="text-[14px]" />
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {!rows.length && (
                <tr>
                  <td className="px-6 py-8 text-center text-gray-500" colSpan={7}>
                    No Purchase Orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        totalEntries={filteredRows.length}
      />

      {statusModal && (
        <div className={theme.modalOverlay}>
          <div className={`${theme.modalContent} w-[500px]`}>
            <div className={theme.modalHeader}>
              <h2 className={theme.modalTitle}>Change Status</h2>
              <button onClick={() => setStatusModal(false)} className={theme.modalCloseBtn}>
                <FaTimes size={18} />
              </button>
            </div>

            <div className={`${theme.modalBody} space-y-4`}>
              <div className="text-[14px] text-gray-700">
                Select a new status for <span className="font-bold text-gray-800">{selectedPO?.poNumber}</span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <button
                  onClick={() => handleStatusUpdate("draft")}
                  disabled={updating}
                  className={`flex items-center justify-center gap-1.5 py-3 px-2 rounded-md border transition-all select-none ${
                    selectedPO?.status === "Draft" 
                      ? theme.selectCardActive
                      : theme.selectCardInactive
                  }`}
                >
                  {selectedPO?.status === "Draft" && <span className="font-bold">✓</span>}
                  <span className="font-semibold text-[13px]">Draft</span>
                </button>

                <button
                  onClick={() => handleStatusUpdate("sent")}
                  disabled={updating}
                  className={`flex items-center justify-center gap-1.5 py-3 px-2 rounded-md border transition-all select-none ${
                    selectedPO?.status === "Sent"
                      ? theme.selectCardActive
                      : theme.selectCardInactive
                  }`}
                >
                  {selectedPO?.status === "Sent" && <span className="font-bold">✓</span>}
                  <span className="font-semibold text-[13px]">Sent</span>
                </button>
                
                <button
                  onClick={() => handleStatusUpdate("verified")}
                  disabled={updating}
                  className={`flex items-center justify-center gap-1.5 py-3 px-2 rounded-md border transition-all select-none ${
                    selectedPO?.status === "Verified"
                      ? theme.selectCardActive
                      : theme.selectCardInactive
                  }`}
                >
                  {selectedPO?.status === "Verified" && <span className="font-bold">✓</span>}
                  <span className="font-semibold text-[13px]">Verified</span>
                </button>
              </div>
            </div>

            <div className={theme.modalFooter}>
              <button onClick={() => setStatusModal(false)} className={theme.btnCancel}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
