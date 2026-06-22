/*
import { theme } from "../../styles/theme";
import React, { useState, useEffect } from "react";
import { FiDollarSign, FiSearch, FiCheckCircle, FiActivity, FiArrowRight, FiUser } from "react-icons/fi";
import { Link } from "react-router-dom";

export default function LabBilling() {
  const [requests, setRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [syncing, setSyncing] = useState(false);
  const API = import.meta.env.VITE_API_URL;

  useEffect(() => {
    syncDoctorLabOrders();
  }, []);

  const syncDoctorLabOrders = async () => {
    setSyncing(true);
    try {
      const catalogRes = await fetch(`${API}/api/lab-catalog`);
      const catalog = catalogRes.ok ? await catalogRes.json() : [];

      const requestsRes = await fetch(`${API}/api/lab-requests`);
      const currentRequests = requestsRes.ok ? await requestsRes.json() : [];
      const updatedRequests = [...currentRequests];

      const res = await fetch(`${API}/api/appointments?sort=newest`);
      if (!res.ok) throw new Error("Failed to load appointments");
      const appointments = await res.json();

      let importedCount = 0;

      appointments.forEach((appt) => {
        if (appt.labTests && appt.labTests.length > 0) {
          appt.labTests.forEach((test) => {
            const uniqueKey = `APPT-${appt._id || appt.appointmentId}-${test.testName}`;
            const exists = currentRequests.some(r => r.importedId === uniqueKey);

            if (!exists) {
              const matched = catalog.find(
                c => c.name.toLowerCase().includes(test.testName.toLowerCase()) ||
                  test.testName.toLowerCase().includes(c.name.toLowerCase())
              );

              const newReq = {
                id: `REQ-${Math.floor(1000 + Math.random() * 9000)}`,
                appointmentId: appt._id,
                labTestId: test._id,
                patientId: appt.patient?.patientId || "Walk-in",
                patientName: appt.patient?.patientName || "Unknown",
                age: appt.patient?.age || "-",
                gender: appt.patient?.gender || "Male",
                doctorName: appt.doctor?.doctorName || "Dr. Staff",
                testCode: matched ? matched.code : "LAB-GEN",
                testName: test.testName,
                price: matched ? matched.price : 200,
                sample: matched ? matched.sample : (() => {
                  const name = (test.testName || "").toLowerCase();
                  if (name.includes("urine")) return "Urine";
                  if (name.includes("stool")) return "Stool";
                  if (name.includes("sputum")) return "Sputum";
                  if (name.includes("x-ray") || name.includes("xray") || name.includes("usg") || name.includes("ultrasound") || name.includes("ecg")) return "-";
                  return "Whole Blood";
                })(),
                status: "Pending Billing",
                requestedDate: appt.createdAt || new Date().toISOString(),
                importedId: uniqueKey
              };

              updatedRequests.unshift(newReq);
              importedCount++;
            }
          });
        }
      });

      if (importedCount > 0) {
        // Send new requests to backend
        const newRequests = updatedRequests.slice(0, importedCount);
        for (const req of newRequests) {
          try {
            await fetch(`${API}/api/lab-requests`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(req)
            });
          } catch (e) {
            console.error(e);
          }
        }
      }
      
      // Refresh requests from backend
      const refreshRes = await fetch(`${API}/api/lab-requests`);
      if (refreshRes.ok) {
        setRequests(await refreshRes.json());
      } else {
        setRequests(updatedRequests);
      }
    } catch (error) {
      console.error("Error syncing doctor lab orders:", error);
    } finally {
      setSyncing(false);
    }
  };

  // Filter for Pending Billing tests
  const pendingBillingRequests = requests.filter((r) => r.status === "Pending Billing");

  // Search functionality
  const filteredRequests = pendingBillingRequests.filter((r) => {
    const q = searchQuery.toLowerCase();
    return (
      (r.patientName || "").toLowerCase().includes(q) ||
      (r.patientId || "").toLowerCase().includes(q) ||
      (r.testName || "").toLowerCase().includes(q) ||
      (r.id || "").toLowerCase().includes(q)
    );
  });

  const handleProcessPayment = async (requestId) => {
    if (!window.confirm("Confirm payment received for this test?")) return;

    const targetReq = requests.find(r => r.id === requestId);
    if (targetReq && targetReq._id) {
        try {
            await fetch(`${API}/api/lab-requests/${targetReq._id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: "Pending" })
            });
        } catch (e) {
            console.error(e);
        }
    }

    const updatedRequests = requests.map((r) => {
      if (r.id === requestId) {
        return { ...r, status: "Pending" }; // Move it to pending for laboratory
      }
      return r;
    });

    setRequests(updatedRequests);
  };

  const totalPendingAmount = pendingBillingRequests.reduce((sum, r) => sum + (r.price || 0), 0);

  return (
    <div className="h-full overflow-y-auto bg-[#f7f8fa] p-6 lg:p-8">
  
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <div className="p-2 bg-emerald-600 rounded-lg text-white shadow-sm">
              <FiDollarSign size={22} />
            </div>
            Laboratory Billing
          </h1>
          <p className="text-gray-500 text-sm mt-1">Process payments for newly prescribed lab tests before they enter the laboratory queue.</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={syncDoctorLabOrders}
            disabled={syncing}
            className="flex items-center gap-2 px-3 py-2 border border-emerald-100 bg-white text-emerald-600 rounded-xl hover:bg-emerald-50 transition-colors text-xs font-bold disabled:opacity-50 shadow-sm"
          >
            <FiActivity className={syncing ? "animate-spin" : ""} size={15} />
            {syncing ? "Syncing..." : "Sync Prescriptions"}
          </button>
          <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-emerald-100 flex flex-col items-end">
            <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Unpaid Amount</span>
            <span className="text-lg font-black text-emerald-600">₹{totalPendingAmount}</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50 flex flex-col sm:flex-row justify-between items-center gap-4">
          <h2 className="font-bold text-gray-700 flex items-center gap-2">
            <span className="bg-emerald-100 text-emerald-700 py-0.5 px-2 rounded-full text-xs">{pendingBillingRequests.length}</span>
            Pending Invoices
          </h2>
          <div className="relative w-full sm:w-64">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search patient, test, ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`${theme.searchInput} w-full pl-9 rounded-xl`}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {filteredRequests.length === 0 ? (
            <div className="text-center py-20 px-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 mb-4 text-emerald-500">
                <FiCheckCircle size={32} />
              </div>
              <h3 className="text-lg font-bold text-gray-800 mb-1">All Caught Up!</h3>
              <p className="text-sm text-gray-500 max-w-sm mx-auto mb-6">There are currently no lab tests pending payment. When doctors prescribe new tests, they will appear here.</p>
              <Link to="/lab/requests" className={`inline-flex items-center gap-2 text-sm font-bold ${theme.activeText} hover:opacity-80`}>
                Go to Patient Requests <FiArrowRight />
              </Link>
            </div>
          ) : (
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="bg-gray-50/50 text-gray-500 uppercase text-[10px] font-black tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4">Patient Details</th>
                  <th className="px-6 py-4">Test Request</th>
                  <th className="px-6 py-4">Prescribed By</th>
                  <th className="px-6 py-4 text-center">Amount</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRequests.map((req, i) => (
                  <tr key={i} className="hover:bg-emerald-50/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full bg-blue-50 ${theme.activeText} flex items-center justify-center font-bold shadow-sm border border-blue-100`}>
                          <FiUser />
                        </div>
                        <div>
                          <div className="font-bold text-gray-900">{req.patientName}</div>
                          <div className="text-[10px] text-gray-500 font-mono mt-0.5">{req.patientId} • {req.age}Y/{req.gender}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-[#252c80]">{req.testName}</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">REQ: {req.id}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-700">{req.doctorName}</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">
                        {req.requestedDate ? new Date(req.requestedDate).toLocaleDateString("en-GB") : "-"}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-bold text-gray-900 text-base">₹{req.price || 0}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleProcessPayment(req.id)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm shadow-emerald-200 transition-all active:scale-95"
                      >
                        <FiDollarSign size={14} /> Process Payment
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
}
*/
// export default function LabBilling() { return null; }
