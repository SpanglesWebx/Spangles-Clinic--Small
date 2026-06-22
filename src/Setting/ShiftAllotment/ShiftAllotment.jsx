import React, { useState, useEffect } from "react";
import { theme } from "../../styles/theme";
import { FaTrash, FaPlus, FaTimes } from "react-icons/fa";
import { FiEdit } from "react-icons/fi";

const DEFAULT_SHIFTS = [];

const STORAGE_KEY = "clinic_shifts_v1";

export default function ShiftAllotment() {
  const [shifts, setShifts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ label: "", time: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setShifts(JSON.parse(saved));
      } else {
        setShifts(DEFAULT_SHIFTS);
      }
    } catch(e) {
      setShifts(DEFAULT_SHIFTS);
    }
  }, []);

  const handleSave = (updatedShifts) => {
    setShifts(updatedShifts);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedShifts));
    // Trigger storage event to update other tabs
    window.dispatchEvent(new Event("storage"));
  };

  const openModal = (shift = null) => {
    setError("");
    if (shift) {
      setEditingId(shift.id);
      setFormData({ label: shift.label, time: shift.time });
    } else {
      setEditingId(null);
      setFormData({ label: "", time: "" });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({ label: "", time: "" });
    setError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.label || !formData.time) {
      setError("Please fill all fields.");
      return;
    }

    if (editingId) {
      const updated = shifts.map(s => {
        if (s.id === editingId) {
          return { ...s, label: formData.label, time: formData.time };
        }
        return s;
      });
      handleSave(updated);
    } else {
      const id = formData.label.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!id) {
        setError("Invalid shift name.");
        return;
      }
      if (shifts.some(s => s.id === id)) {
        setError("A shift with this name already exists.");
        return;
      }
      const updated = [...shifts, { id, label: formData.label, time: formData.time }];
      handleSave(updated);
    }
    closeModal();
  };

  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this shift? Note: It will no longer be available for nurse duty allocation.")) {
      handleSave(shifts.filter(s => s.id !== id));
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className={theme.pageTitle}>Shift Allotment</h1>
          <p className={theme.pageSubtitle}>Manage nurse duty shifts and their time periods</p>
        </div>
        <button onClick={() => openModal()} className={theme.btnPrimary}>
          <FaPlus className="mr-2 inline" /> Add Shift
        </button>
      </div>

      {/* Table Card */}
      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={`${theme.th} text-center w-16`}>S.No</th>
                <th className={`${theme.th} w-[20%]`}>Shift ID</th>
                <th className={`${theme.th} w-[30%]`}>Shift Name</th>
                <th className={`${theme.th} w-[30%]`}>Time Period</th>
                <th className={`${theme.th} text-left w-24`}>Action</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {shifts.map((shift, i) => (
                <tr key={shift.id} className={theme.tr}>
                  <td className={`${theme.td} text-center`}>{i + 1}</td>
                  <td className={`${theme.td} font-bold text-gray-800`}>{shift.id}</td>
                  <td className={`${theme.td} font-medium`}>{shift.label}</td>
                  <td className={`${theme.td} text-gray-500`}>{shift.time}</td>
                  <td className={`${theme.td} text-left`}>
                    <div className="flex items-center justify-start gap-2">
                      <button
                        onClick={() => openModal(shift)}
                        className="border border-gray-200 text-gray-500 p-1.5 rounded hover:text-[#2e37a4] hover:border-[#2e37a4] transition-colors"
                        title="Edit Shift"
                      >
                        <FiEdit />
                      </button>
                      <button
                        onClick={() => handleDelete(shift.id)}
                        className="border border-gray-200 text-gray-500 p-1.5 rounded hover:text-[#2e37a4] hover:border-[#2e37a4] transition-colors"
                        title="Delete Shift"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {shifts.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500 font-medium">
                    No shifts configured. Add a shift to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className={theme.modalOverlay}>
          <div className={`${theme.modalContent} w-[500px]`}>
            <div className={theme.modalHeader}>
              <h2 className={theme.pageTitle}>{editingId ? "Edit Shift" : "Add New Shift"}</h2>
              <button onClick={closeModal} className={theme.modalCloseBtn}>
                <FaTimes size={18} />
              </button>
            </div>
            
            <div className={`${theme.modalBody} space-y-4`}>
              {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
                  {error}
                </div>
              )}
              
              <form id="shift-form" onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className={theme.formLabel}>
                    Shift Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Morning"
                    value={formData.label}
                    onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                    className={theme.formInputGray}
                    required
                  />
                </div>
                
                <div>
                  <label className={theme.formLabel}>
                    Time Period <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 07:00 – 15:00"
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    className={theme.formInputGray}
                    required
                  />
                </div>
              </form>
            </div>

            <div className={theme.modalFooter}>
              <button type="button" onClick={closeModal} className={theme.btnCancel}>
                Cancel
              </button>
              <button type="submit" form="shift-form" className={theme.btnPrimary}>
                {editingId ? "Save Changes" : "Create Shift"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
