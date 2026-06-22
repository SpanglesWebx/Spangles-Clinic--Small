import React, { useState } from "react";
import { FaTimes } from "react-icons/fa";
import { theme } from "../styles/theme";

const API = import.meta.env.VITE_API_URL;

export default function OTModal({ isOpen, onClose, patientId, patientName, patientType, referenceId }) {
  const [surgeryName, setSurgeryName] = useState("");
  const [preOpNotes, setPreOpNotes] = useState("");
  const [loading, setLoading] = useState(false);
  
  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);

    try {
      const payload = {
        patientId,
        patientName,
        patientType,
        referenceId,
        surgeonId: [],
        surgeonName: [],
        anesthetistId: [],
        anesthetistName: [],
        surgeryFee: 0,
        anesthesiaFee: 0,
        surgeryName,
        isAppointmentNeeded: false,
        preOpNotes,
        status: "Requested"
      };

      const res = await fetch(`${API}/api/ot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error("Failed to request surgery");
      }

      alert("Surgery requested successfully!");
      onClose();
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={theme.modalOverlay}>
      <div className={`${theme.modalContent} w-full max-w-2xl`}>
        <div className={theme.modalHeader}>
          <h2 className={theme.modalTitle}>Request OT Surgery</h2>
          <button onClick={onClose} className={theme.modalCloseBtn}>
            <FaTimes size={18} />
          </button>
        </div>

        <div className={theme.modalBody}>
          <form id="ot-form" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={theme.formLabel}>Surgery Name <span className="text-red-500">*</span></label>
              <input
                type="text"
                required
                className={theme.formInputGray}
                value={surgeryName}
                onChange={(e) => setSurgeryName(e.target.value)}
                placeholder="e.g. Appendectomy"
              />
            </div>

            <div>
              <label className={theme.formLabel}>Pre-Op Notes</label>
              <textarea
                className={theme.formTextarea}
                rows={3}
                value={preOpNotes}
                onChange={(e) => setPreOpNotes(e.target.value)}
                placeholder="Initial diagnosis, conditions..."
              />
            </div>
          </form>
        </div>

        <div className={theme.modalFooter}>
          <button type="button" onClick={onClose} className={theme.btnOutline}>
            Cancel
          </button>
          <button type="submit" form="ot-form" disabled={loading} className={theme.btnPrimary}>
            {loading ? "Requesting..." : "Request Surgery"}
          </button>
        </div>
      </div>
    </div>
  );
}
