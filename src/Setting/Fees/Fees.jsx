import React, { useState, useEffect } from "react";
import { FaEdit, FaTrash, FaPlus, FaTimes, FaLock, FaLockOpen } from "react-icons/fa";
import { theme } from "../../styles/theme";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

export default function Fees() {
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [currentFeeId, setCurrentFeeId] = useState(null);
  
  const [lockId, setLockId] = useState(null);
  const [unlockId, setUnlockId] = useState(null);

  // Form State
  const [name, setName] = useState("");
  const [type, setType] = useState("Anesthesia Drug");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState("Active");
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");

  useEffect(() => {
    fetchFees();
  }, []);

  const fetchFees = async () => {
    try {
      const res = await fetch(`${API}/api/fees`);
      const data = await res.json();
      setFees(data);
    } catch (error) {
      console.error("Error fetching fees:", error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setName("");
    setType("Anesthesia Drug");
    setAmount("");
    setStatus("Active");
    setIsEdit(false);
    setCurrentFeeId(null);
  };

  const handleOpenAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (fee) => {
    setName(fee.name);
    setType(fee.type);
    setAmount(fee.amount);
    setStatus(fee.status);
    setCurrentFeeId(fee._id);
    setIsEdit(true);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { name, type, amount: Number(amount), status };
      const url = isEdit ? `${API}/api/fees/${currentFeeId}` : `${API}/api/fees`;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to save fee");
      }

      setToastType("success");
      setToastMsg(`Fee successfully ${isEdit ? "updated" : "added"}!`);
      setIsModalOpen(false);
      fetchFees();
    } catch (error) {
      setToastType("error");
      setToastMsg(error.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this fee?")) return;
    try {
      const res = await fetch(`${API}/api/fees/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete fee");
      setToastType("success");
      setToastMsg("Fee deleted successfully!");
      fetchFees();
    } catch (error) {
      setToastType("error");
      setToastMsg(error.message);
    }
  };

  const toggleStatus = async (id) => {
    const fee = fees.find(f => f._id === id);
    if (!fee) return;
    const newStatus = fee.status === 'Active' ? 'Inactive' : 'Active';
    try {
      const res = await fetch(`${API}/api/fees/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fee, status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      setToastType("success");
      setToastMsg("Status updated successfully!");
      fetchFees();
    } catch (error) {
      setToastType("error");
      setToastMsg(error.message);
    }
  };

  return (
    <div className={theme.pageContainerScroll}>
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      <div className={theme.pageHeader}>
        <h1 className={theme.pageTitle}>Manage Fees & Drugs</h1>
        <button onClick={handleOpenAddModal} className={theme.btnPrimary}>
          <FaPlus /> Add Fee / Drug
        </button>
      </div>

      <div className={theme.tableCard}>
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : (
          <div className={theme.tableWrapper}>
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={theme.th}>Name</th>
                  <th className={theme.th}>Type</th>
                  <th className={theme.th}>Amount (₹)</th>
                  <th className={theme.th}>Status</th>
                  <th className={`${theme.th} text-center w-24`}>Action</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {fees.map((fee) => (
                  <tr key={fee._id} className={theme.tr}>
                    <td className={theme.tdBold}>{fee.name}</td>
                    <td className={theme.td}>{fee.type}</td>
                    <td className={theme.tdBold}>{fee.amount}</td>
                    <td className={theme.td}>
                      <span className={fee.status === 'Active' ? theme.badgeGreen : theme.badgeRed}>
                        {fee.status}
                      </span>
                    </td>
                    <td className={`${theme.td} text-center`}>
                      <button
                        onClick={() => {
                          if (fee.status === "Active") {
                            setLockId(fee._id);
                          } else {
                            setUnlockId(fee._id);
                          }
                        }}
                        className="p-1.5 rounded-md hover:bg-gray-100 cursor-pointer"
                        title={fee.status === "Active" ? "Deactivate Fee" : "Activate Fee"}
                      >
                        {fee.status === "Active" ? (
                          <FaLockOpen className="text-[#059669]" />
                        ) : (
                          <FaLock className="text-[#dc2626]" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
                {fees.length === 0 && (
                  <tr>
                    <td colSpan="4" className="px-4 py-6 text-center text-gray-500">
                      No fees or drugs found. Click 'Add Fee / Drug' to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className={theme.modalOverlay}>
          <div className={`${theme.modalContent} w-full max-w-md`}>
            <div className={theme.modalHeader}>
              <h2 className={theme.modalTitle}>{isEdit ? "Edit Fee / Drug" : "Add Fee / Drug"}</h2>
              <button onClick={() => setIsModalOpen(false)} className={theme.modalCloseBtn}>
                <FaTimes size={18} />
              </button>
            </div>
            
            <div className={theme.modalBody}>
              <form id="fee-form" onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className={theme.formLabel}>Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={theme.formInputGray}
                    placeholder="e.g. Propofol / Xylocaine"
                  />
                </div>
                
                <div>
                  <label className={theme.formLabel}>Type <span className="text-red-500">*</span></label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className={theme.formInputGray}
                  >
                    <option value="Anesthesia Drug">Anesthesia Drug</option>
                    <option value="OT Room Charge">OT Room Charge</option>
                    <option value="Consumable">Consumable</option>
                    <option value="Surgery">Surgery</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                
                <div>
                  <label className={theme.formLabel}>Amount (₹) <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className={theme.formInputGray}
                    placeholder="0.00"
                  />
                </div>
                
                <div>
                  <label className={theme.formLabel}>Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className={theme.formInputGray}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </form>
            </div>
            
            <div className={theme.modalFooter}>
              <button onClick={() => setIsModalOpen(false)} className={theme.btnCancel}>
                Cancel
              </button>
              <button type="submit" form="fee-form" className={theme.btnPrimary}>
                {isEdit ? "Update" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lock Confirm Modal */}
      {lockId && (
        <div className={theme.modalOverlay}>
          <div className={`${theme.modalContent} w-[400px]`}>
            <div className={theme.modalHeader}>
              <h2 className={theme.modalTitle}>Confirm Lock</h2>
              <button className={theme.modalCloseBtn} onClick={() => setLockId(null)}>
                <FaTimes />
              </button>
            </div>
            <div className={theme.modalBody}>
              <p className="text-[14px] text-gray-700">
                Are you sure you want to deactivate this fee? It will no longer be available for selection.
              </p>
            </div>
            <div className={theme.modalFooter}>
              <button className={theme.btnCancel} onClick={() => setLockId(null)}>
                Cancel
              </button>
              <button
                className={theme.btnPrimary}
                onClick={async () => {
                  await toggleStatus(lockId);
                  setLockId(null);
                }}
              >
                Yes, Deactivate Fee
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unlock Confirm Modal */}
      {unlockId && (
        <div className={theme.modalOverlay}>
          <div className={`${theme.modalContent} w-[400px]`}>
            <div className={theme.modalHeader}>
              <h2 className={theme.modalTitle}>Confirm Unlock</h2>
              <button className={theme.modalCloseBtn} onClick={() => setUnlockId(null)}>
                <FaTimes />
              </button>
            </div>
            <div className={theme.modalBody}>
              <p className="text-[14px] text-gray-700">
                Are you sure you want to activate this fee? It will become available for selection again.
              </p>
            </div>
            <div className={theme.modalFooter}>
              <button className={theme.btnCancel} onClick={() => setUnlockId(null)}>
                Cancel
              </button>
              <button
                className={theme.btnPrimary}
                onClick={async () => {
                  await toggleStatus(unlockId);
                  setUnlockId(null);
                }}
              >
                Yes, Activate Fee
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
