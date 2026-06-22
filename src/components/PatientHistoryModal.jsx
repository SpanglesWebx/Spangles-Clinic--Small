import React from "react";
import { FaTimes, FaUserMd, FaHeartbeat, FaAllergies, FaNotesMedical } from "react-icons/fa";
import { BsGenderAmbiguous, BsDropletFill, BsCalendarCheck } from "react-icons/bs";
import { MdOutlineSick } from "react-icons/md";
import { theme } from "../styles/theme";
import { VisitReportContent } from "../pages/OPDoctor/VisitReport";

export default function PatientHistoryModal({ isOpen, onClose, patientData, visitHistory, currentAdmission }) {
  const [selectedVisitId, setSelectedVisitId] = React.useState(null);

  React.useEffect(() => {
    if (!isOpen) {
      setSelectedVisitId(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isLoading = !patientData;
  const visits = visitHistory || [];

  const InfoRow = ({ label, value, highlight }) => (
    <div>
      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-0.5">{label}</p>
      <p className={`text-sm font-semibold ${highlight ? "text-rose-600" : "text-gray-800"}`}>{value || "—"}</p>
    </div>
  );

  return (
    <div className={theme.modalOverlay}>
      <div className={`${theme.modalContent}`} style={{ width: "70vw", maxWidth: "95vw" }}>
        <div className={theme.modalHeader}>
          <div>
            <h2 className={theme.modalTitle}>
              {selectedVisitId ? "Visit Summary Report" : "Patient Medical History"}
            </h2>
            {!selectedVisitId && patientData && (
              <p className="text-xs text-gray-400 mt-0.5">
                {patientData.patientId} • Last updated on {new Date(patientData.updatedAt || Date.now()).toLocaleDateString("en-GB")}
              </p>
            )}
          </div>
          <button onClick={onClose} className={theme.modalCloseBtn}>
            <FaTimes size={18} />
          </button>
        </div>

        <div className={`${theme.modalBody} space-y-6`}>

          {isLoading && !selectedVisitId && (
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <div className="w-8 h-8 border-4 border-[#2e37a4] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-gray-500 text-sm">Loading patient data...</p>
              </div>
            </div>
          )}

          {selectedVisitId ? (
            <div className="h-[70vh]">
              <VisitReportContent 
                appointmentId={selectedVisitId} 
                onBack={() => setSelectedVisitId(null)} 
              />
            </div>
          ) : !isLoading && (
            <>
              {/* Alert Banner */}
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start gap-3">
                <div className="text-amber-600 mt-0.5 text-lg">⚠️</div>
                <div>
                  <p className="font-bold text-amber-800 text-sm">Review Before Prescribing</p>
                  <p className="text-xs text-amber-700 mt-0.5">
                    Check allergies and past conditions carefully before adding new medicines or procedures.
                  </p>
                </div>
              </div>


              {/* Current Admission */}
              {currentAdmission && (
                <div className={theme.formCard}>
                  <div className={theme.formCardHeader}>
                    <h3 className={`${theme.formCardTitle} text-black`}>Current Admission</h3>
                  </div>
                  <div className={`${theme.formCardBody} w-full`}> 
                    <div className="grid w-full min-w-0 grid-cols-[110px_1.4fr_1fr_1fr_1fr_1fr_1.4fr] gap-5">
                      <div className="col-span-1 min-w-0">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">IP Number</p>
                        <p className="text-[13px] font-medium text-gray-800 whitespace-normal">{currentAdmission.ipNumber || '—'}</p>
                      </div>
                      <div className="col-span-1 min-w-0">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Ward / Room</p>
                        <p className="text-[13px] font-medium text-gray-800 whitespace-normal">{`${currentAdmission.ward} • Room ${currentAdmission.roomNo}`}</p>
                      </div>
                      <div className="col-span-1 min-w-0">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Admitted D&T</p>
                        <p className="text-[13px] font-medium text-gray-800 whitespace-normal">{`${currentAdmission.admitDate} ${currentAdmission.admitTime}`}</p>
                      </div>
                      <div className="col-span-1 min-w-0">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Assigned Doctor</p>
                        <p className="text-[13px] font-medium text-gray-800 whitespace-normal">{currentAdmission.doctor || '—'}</p>
                      </div>
                      <div className="col-span-1 min-w-0">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Department</p>
                        <p className="text-[13px] font-medium text-gray-800 whitespace-normal">{currentAdmission.department || '—'}</p>
                      </div>
                      <div className="col-span-1 min-w-0">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Reason</p>
                        <p className="text-[13px] font-medium text-gray-800 whitespace-normal">{currentAdmission.reason || '—'}</p>
                      </div>
                      <div className="col-span-1 min-w-0">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Initial Diagnosis</p>
                        <p className="text-[13px] font-medium text-gray-800 whitespace-normal">{currentAdmission.diagnosis || '—'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Discretion / Notes */}
              {patientData.discretion && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4">
                  <h3 className="text-xs font-black text-rose-600 uppercase tracking-widest mb-2 flex items-center gap-2">
                    <FaAllergies /> Clinical Notes / Discretion
                  </h3>
                  <p className="text-sm text-rose-800 font-semibold">{patientData.discretion}</p>
                </div>
              )}

              {/* Visit History */}
              <div>
                <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <FaHeartbeat className="text-[#2e37a4]" /> Previous Visit History ({visits.length})
                </h3>
                {visits.length === 0 ? (
                  <p className="text-gray-400 text-sm italic text-center py-4">No previous visit records found.</p>
                ) : (
                  <div className="space-y-2 pr-1">
                    {visits.map((v, i) => (
                      <div 
                        key={i} 
                        onClick={() => setSelectedVisitId(v._id)}
                        className="bg-white border border-gray-200 rounded-lg px-4 py-3 flex items-center justify-between hover:border-[#2e37a4] hover:shadow-sm transition-all cursor-pointer group"
                      >
                        <div>
                          <p className="text-sm font-semibold text-gray-800 group-hover:text-[#2e37a4] transition-colors">
                            {v.doctor?.doctorName || "Unknown Doctor"}
                            <span className="ml-2 text-xs text-gray-400 font-normal">
                              {v.doctor?.department || ""}
                            </span>
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {v.reason?.join(", ") || "No reason recorded"}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold text-[#2e37a4]">
                            {v.createdAt ? new Date(v.createdAt).toLocaleDateString("en-GB") : "—"}
                          </p>
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                            v.patient?.patientType === "In Patient"
                              ? "bg-indigo-100 text-indigo-600"
                              : "bg-green-100 text-green-600"
                          }`}>
                            {v.patient?.patientType || "OP"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {!selectedVisitId && (
          <div className={theme.modalFooter}>
            <button onClick={onClose} className={theme.btnPrimary}>
              Acknowledge & Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
