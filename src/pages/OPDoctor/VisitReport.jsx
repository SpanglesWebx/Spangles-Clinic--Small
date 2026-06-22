import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FiArrowLeft, FiPrinter } from "react-icons/fi";
import { TbReportAnalytics } from "react-icons/tb";

const API = import.meta.env.VITE_API_URL;

export function VisitReportContent({ appointmentId, onBack }) {
  const [appt, setAppt] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAppt = async () => {
      try {
        const [apptRes, catalogRes] = await Promise.all([
          fetch(`${API}/api/appointments/${appointmentId}`),
          fetch(`${API}/api/lab-catalog`)
        ]);
        if (!apptRes.ok) throw new Error("Failed to fetch appointment data");
        const data = await apptRes.json();
        setAppt(data);
        if (catalogRes.ok) {
          const catalogData = await catalogRes.json();
          setCatalog(catalogData);
        }
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAppt();
  }, [appointmentId]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="h-full overflow-y-auto flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#2e37a4]"></div>
      </div>
    );
  }

  if (error || !appt) {
    return (
      <div className="h-full overflow-y-auto flex flex-col items-center justify-center bg-gray-50 p-6">
        <p className="text-red-500 font-bold mb-4">{error || "Visit data not found"}</p>
        <button onClick={onBack} className="px-4 py-2 bg-[#2e37a4] text-white rounded-lg">Go Back</button>
      </div>
    );
  }

  const { patient, doctor, vitals, diagnosis, labTests, prescriptions } = appt;

  return (
    <div className="h-full overflow-y-auto bg-[#f5f7fb] p-4 md:p-8 print:bg-white print:p-0">
      {/* Action Header - Hidden on Print */}
      <div className="max-w-6xl mx-auto flex items-center justify-between mb-6 print:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 hover:bg-white rounded-full transition-colors text-gray-600"
          >
            <FiArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <TbReportAnalytics className="text-[#2e37a4]" />
            Visit Summary Report
          </h1>
        </div>
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 px-6 py-2.5 bg-[#2e37a4] text-white rounded-lg font-bold shadow-lg hover:bg-[#252c80] transition-all transform active:scale-95"
        >
          <FiPrinter /> Print Report
        </button>
      </div>

      {/* Main Report Container */}
      <div className="max-w-6xl mx-auto bg-white shadow-2xl rounded-2xl overflow-hidden border border-gray-100 print:shadow-none print:border-none print:rounded-none">
        
        {/* Clinic Header */}
        <div className="bg-[#2e37a4] p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-3xl font-black tracking-tighter uppercase mb-1">Clinic Spangles</h2>
            <p className="opacity-80 text-sm font-medium">Modern Clinical Care & Diagnostics</p>
          </div>
          <div className="text-left md:text-right">
            <p className="font-bold uppercase tracking-widest text-[10px] opacity-70 mb-1">Visit ID</p>
            <p className="text-xl font-black">#{appt.appointmentId}</p>
          </div>
        </div>

        <div className="p-8 space-y-10">
          
          {/* Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-b border-gray-100 pb-8">
            <div className="space-y-3">
              <h3 className="text-[12px] font-black uppercase text-gray-400 tracking-widest">Patient Details</h3>
              <div className="space-y-2">
                <p className="text-lg font-bold text-gray-900">{patient.patientName}</p>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600">
                  <span><b className="text-gray-400">ID:</b> {patient.patientId}</span>
                  <span><b className="text-gray-400">Age:</b> {(() => {
                    if (!patient.dob) return `${patient.age}y`;
                    const birth = new Date(patient.dob);
                    const today = new Date();
                    let years = today.getFullYear() - birth.getFullYear();
                    let months = today.getMonth() - birth.getMonth();
                    let days = today.getDate() - birth.getDate();
                    if (days < 0) {
                      months--;
                      const lastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
                      days += lastMonth.getDate();
                    }
                    if (months < 0) {
                      years--;
                      months += 12;
                    }
                    if (years >= 1) return years;
                    if (months > 0) return `${months}M ${days}D`;
                    return `${days}D`;
                  })()}</span>
                  <span><b className="text-gray-400">Gender:</b> {patient.gender}</span>
                </div>
                <p className="text-sm text-gray-600"><b className="text-gray-400">Mobile:</b> {patient.mobile}</p>
              </div>
            </div>
            <div className="space-y-4 md:text-right flex flex-col justify-between">
              <div>
                <h3 className="text-[12px] font-black uppercase text-gray-400 tracking-widest">Consultation Info</h3>
                <div className="space-y-2">
                  <p className="text-lg font-bold text-[#2e37a4]">Dr. {doctor.doctorName}</p>
                  <p className="text-sm text-gray-600 uppercase font-bold tracking-wider">{doctor.department}</p>
                </div>
              </div>
              <div className="flex flex-col md:items-end gap-2 text-sm text-gray-600">
                <span><b className="text-gray-400">Date:</b> {new Date(appt.appointmentDate).toLocaleDateString()}</span>
                <span><b className="text-gray-400">Token:</b> {appt.tokenNo}</span>
              </div>
            </div>
          </div>

          {/* Vitals Section */}
          {vitals && (
            <div className="space-y-4">
              <h3 className="text-[12px] font-black uppercase text-gray-400 tracking-widest">Clinical Vitals</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {[
                  { label: "Temp", val: vitals.temperatureValue, unit: "°" + (vitals.temperatureUnit || "F") },
                  { label: "Pulse", val: vitals.pulseRate, unit: "bpm" },
                  { label: "BP", val: vitals.bloodPressure, unit: "" },
                  { label: "Height", val: vitals.heightValue, unit: "cm" },
                  { label: "Weight", val: vitals.weightValue, unit: "kg" },
                ].map((v, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-3 border border-gray-100 text-center">
                    <p className="text-[10px] font-black text-gray-400 uppercase mb-1">{v.label}</p>
                    <p className="text-lg font-black text-gray-800">{v.val || "-"}<small className="text-[10px] ml-0.5 opacity-50">{v.unit}</small></p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* Diagnosis */}
            <div className="space-y-4">
              <h3 className="text-[12px] font-black uppercase text-gray-400 tracking-widest">Clinical Diagnosis</h3>
              <div className="space-y-2">
                {diagnosis && diagnosis.length > 0 ? (
                  diagnosis.map((d, i) => (
                    <div key={i} className="flex gap-3 items-start p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                      <span className="w-5 h-5 bg-[#2e37a4] text-white rounded-full flex items-center justify-center text-[10px] font-bold mt-0.5 shrink-0">{i+1}</span>
                      <div>
                        <p className="font-bold text-gray-800 text-[15px]">{d.type}</p>
                        {d.notes && <p className="text-sm text-gray-500 mt-1">{d.notes}</p>}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-400 italic text-sm">No diagnosis recorded.</p>
                )}
              </div>
            </div>

            {/* Lab Tests */}
            <div className="space-y-4">
              <h3 className="text-[12px] font-black uppercase text-gray-400 tracking-widest">Ordered Lab Tests</h3>
              <div className="space-y-2">
                {labTests && labTests.length > 0 ? (
                  labTests.map((l, i) => {
                    const testDetails = catalog.find(c => (c.name || "").toLowerCase() === (l.testName || "").toLowerCase());
                    const hasSubTests = testDetails && testDetails.subTests && testDetails.subTests.length > 0;
                    
                    return (
                    <div key={i} className="p-3 bg-gray-50 rounded-lg border border-gray-100 flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <span className="w-2 h-2 bg-[#2e37a4] rounded-full shrink-0"></span>
                        <p className="font-bold text-gray-800 text-[15px]">{l.testName} {hasSubTests && "(Group)"}</p>
                      </div>
                      
                      {!hasSubTests ? (
                        l.resultValue ? (
                          <div className="pl-5 flex flex-wrap items-center gap-2 text-xs">
                            <span className="text-gray-400 font-bold uppercase tracking-wider">Result:</span>
                            <span className={`px-2 py-0.5 font-black rounded border ${
                              l.resultFlag === "High" ? "bg-red-50 text-red-700 border-red-200" :
                              l.resultFlag === "Low" ? "bg-blue-50 text-[#252c80] border-blue-200" :
                              "bg-green-50 text-green-700 border-green-200"
                            }`}>
                              {l.resultValue} {testDetails?.unit !== "-" ? testDetails?.unit : ""} {l.resultFlag && `(${l.resultFlag})`}
                            </span>
                            {testDetails && testDetails.refRange && (
                              <span className="text-gray-500 italic ml-2 border-l border-gray-300 pl-2">
                                Ref: {testDetails.refRange} {testDetails.unit !== "-" ? testDetails.unit : ""}
                              </span>
                            )}
                            {l.notes && <span className="text-gray-400 font-semibold italic ml-2">Notes: {l.notes}</span>}
                          </div>
                        ) : (
                          <div className="pl-5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                            {l.status || "Pending"}
                          </div>
                        )
                      ) : (
                        <div className="pl-5 mt-1 space-y-2">
                          {l.subResults && l.subResults.length > 0 ? (
                            <table className="w-full text-left mt-2">
                              <tbody>
                                {l.subResults.map((sub, subIdx) => (
                                  <tr key={subIdx} className="border-b border-gray-50 last:border-0">
                                    <td className="py-2 pr-4 flex items-center gap-2 text-xs">
                                      <div className="w-1.5 h-1.5 rounded-full bg-gray-400 shrink-0"></div>
                                      <span className="font-semibold text-gray-700">{sub.name}</span>
                                    </td>
                                    <td className="py-2 px-4 text-center">
                                      <span className={`px-2 py-0.5 font-bold rounded border text-[10px] ${
                                        sub.flag === "High" ? "bg-red-50 text-red-700 border-red-200" :
                                        sub.flag === "Low" ? "bg-blue-50 text-[#252c80] border-blue-200" :
                                        "bg-green-50 text-green-700 border-green-200"
                                      }`}>
                                        {sub.value || "-"} {sub.unit !== "-" ? sub.unit : ""} {sub.flag && `(${sub.flag})`}
                                      </span>
                                    </td>
                                    <td className="py-2 text-right text-gray-500 italic text-[10px]">
                                      {sub.refRange && `Ref: ${sub.refRange} ${sub.unit !== "-" ? sub.unit : ""}`}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          ) : (
                            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                              {l.status || "Pending"}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )})
                ) : (
                  <p className="text-gray-400 italic text-sm">No lab tests ordered.</p>
                )}
              </div>
            </div>
          </div>

          {/* Prescriptions */}
          <div className="space-y-4">
            <h3 className="text-[12px] font-black uppercase text-gray-400 tracking-widest">Prescriptions</h3>
            {prescriptions && prescriptions.length > 0 ? (
              <div className="overflow-hidden border border-gray-100 rounded-xl">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-50 text-[11px] font-black text-gray-400 uppercase tracking-widest">
                      <th className="px-4 py-3 w-[35%]">Medicine</th>
                      <th className="px-4 py-3 w-[20%]">Routine</th>
                      <th className="px-4 py-3 w-[15%]">Dosage</th>
                      <th className="px-4 py-3 w-[15%]">Timing</th>
                      <th className="px-4 py-3 w-[15%]">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {prescriptions.map((p, i) => (
                      <tr key={i} className="text-sm hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 font-bold text-gray-800">{p.medicineName}</td>
                        <td className="px-4 py-3">
                          {p.routine ? (
                            <span className="px-2 py-0.5 bg-blue-50 text-[#2e37a4] rounded text-[10px] font-bold uppercase">{p.routine}</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[#2e37a4] font-bold">
                          {p.custom ? `${p.custom.morning}-${p.custom.afternoon}-${p.custom.night}${p.custom.evening ? `-${p.custom.evening}` : ""}` : "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-600 font-medium">
                          {p.duration?.timing || "-"}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-500">
                          {(() => {
                            if (!p.duration) return "-";
                            if (typeof p.duration === "string" || typeof p.duration === "number") return `${p.duration} Days`;
                            if (p.duration.days) return `${p.duration.days} Days`;
                            return "-";
                          })()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-gray-400 italic text-sm">No prescriptions recorded.</p>
            )}
          </div>

          {/* Footer */}
          <div className="pt-10 flex justify-between items-end border-t border-gray-100">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Report Generated On</p>
              <p className="text-sm font-bold text-gray-600">{new Date().toLocaleString()}</p>
            </div>
            <div className="text-right space-y-4">
              <div className="h-16 w-40 border-b border-gray-200"></div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Doctor's Signature</p>
            </div>
          </div>
        </div>
      </div>

      {/* Print Instructions - Hidden on screen */}
      <div className="hidden print:block text-center mt-8 text-[10px] text-gray-400 italic">
        This is a computer-generated medical report and does not require a physical signature unless specified.
      </div>
    </div>
  );
}

export default function VisitReport() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  return <VisitReportContent appointmentId={appointmentId} onBack={() => navigate(-1)} />;
}
