import React, { useState, useEffect } from "react";
import { FiDollarSign, FiSearch, FiCheckCircle, FiActivity, FiArrowRight, FiUser, FiArrowLeft } from "react-icons/fi";
import { Link } from "react-router-dom";
import { theme } from "../../styles/theme";
import BackLink from "../../components/BackLink";
import Toast from "../../components/Toast";

const getLocalYMD = (dateVal) => {
  const d = dateVal ? new Date(dateVal) : new Date();
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function Billing() {
  const [labRequests, setLabRequests] = useState([]);
  const [scanRequests, setScanRequests] = useState([]);
  const [consultationRequests, setConsultationRequests] = useState([]);
  const [pharmacyRequests, setPharmacyRequests] = useState([]);
  const [ipBillingRequests, setIpBillingRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [mainFilterDate, setMainFilterDate] = useState(getLocalYMD());
  
  // Filters for inside the patient detail view
  const [detailFilterType, setDetailFilterType] = useState("all");
  const [detailFilterDoctor, setDetailFilterDoctor] = useState("all");
  const [detailFilterDate, setDetailFilterDate] = useState(getLocalYMD());

  const [loading, setLoading] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  
  const [selectedItems, setSelectedItems] = useState([]);
  const [globalPaymentMode, setGlobalPaymentMode] = useState("Cash");
  const [globalBankAccountId, setGlobalBankAccountId] = useState("");
  const [banks, setBanks] = useState([]);

  const [syncing, setSyncing] = useState(false);
  const [toastInfo, setToastInfo] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const API = import.meta.env.VITE_API_URL;

  useEffect(() => {
    syncDoctorOrders();
    fetchBanks();
  }, []);

  const fetchBanks = async () => {
    try {
      const res = await fetch(`${API}/api/ledger/banks`);
      if (res.ok) setBanks(await res.json());
    } catch (e) {
      console.error("Failed to fetch banks", e);
    }
  };

  const syncDoctorOrders = async () => {
    setLoading(true);
    setSyncing(true);
    try {
      const [apptRes, labCatRes, scanCatRes, labReqRes, scanReqRes] = await Promise.all([
        fetch(`${API}/api/appointments?sort=newest`),
        fetch(`${API}/api/lab-catalog`),
        fetch(`${API}/api/scans/catalog`),
        fetch(`${API}/api/lab-requests`),
        fetch(`${API}/api/scans/bills`)
      ]);

      const appointments = apptRes.ok ? await apptRes.json() : [];
      const labCatalog = labCatRes.ok ? await labCatRes.json() : [];
      const scanCatalog = scanCatRes.ok ? await scanCatRes.json() : [];
      const currentLabRequests = labReqRes.ok ? await labReqRes.json() : [];
      const currentScanRequests = scanReqRes.ok ? await scanReqRes.json() : [];

      const validLabImportedIds = new Set();
      const validScanImportedIds = new Set();
      const newLabReqs = [];
      const newScanReqs = [];

      appointments.forEach((appt) => {
        if (appt.labTests && appt.labTests.length > 0) {
          appt.labTests.forEach((test) => {
            const uniqueKey = `APPT-${appt._id || appt.appointmentId}-${test.testName}`;
            validLabImportedIds.add(uniqueKey);

            if (!currentLabRequests.some(r => r.importedId === uniqueKey)) {
              const matched = labCatalog.find(
                c => c.name.toLowerCase().includes(test.testName.toLowerCase()) ||
                  test.testName.toLowerCase().includes(c.name.toLowerCase())
              );
              newLabReqs.push({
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
                ledgerCategory: matched && matched.category ? matched.category : "General Lab",
                status: "Pending Billing",
                requestedDate: appt.createdAt || new Date().toISOString(),
                importedId: uniqueKey,
                visitId: appt.visitId
              });
            }
          });
        }

        if (appt.scans && appt.scans.length > 0) {
          appt.scans.forEach((scan) => {
            const scanName = scan.name || scan.scanName || "Unknown Scan";
            const uniqueKey = `APPT-${appt._id || appt.appointmentId}-${scanName}`;
            validScanImportedIds.add(uniqueKey);

            if (!currentScanRequests.some(r => r.importedId === uniqueKey)) {
              const matched = scanCatalog.find(
                c => c.name.toLowerCase().includes(scanName.toLowerCase()) ||
                  scanName.toLowerCase().includes(c.name.toLowerCase())
              );
              newScanReqs.push({
                id: `SCAN-${Math.floor(1000 + Math.random() * 9000)}`,
                appointmentId: appt._id,
                scanId: scan._id,
                patientId: appt.patient?.patientId || "Walk-in",
                patientName: appt.patient?.patientName || "Unknown",
                age: appt.patient?.age || "-",
                gender: appt.patient?.gender || "Male",
                doctorName: appt.doctor?.doctorName || "Dr. Staff",
                scanCode: matched ? matched.code : (scan.code || "SCAN-GEN"),
                scanName: scanName,
                department: matched ? matched.department : (scan.department || appt.doctor?.department || "Radiology"),
                price: matched ? matched.price : (scan.price || 500),
                status: "Pending Billing",
                requestedDate: appt.appointmentDate || appt.createdAt || new Date().toISOString(),
                importedId: uniqueKey,
                visitId: appt.visitId
              });
            }
          });
        }
      });

      const promises = [];
      for (const req of newLabReqs) {
        promises.push(fetch(`${API}/api/lab-requests`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(req)
        }));
      }
      for (const req of newScanReqs) {
        promises.push(fetch(`${API}/api/scans/bills`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(req)
        }));
      }

      const labReqsToDelete = currentLabRequests.filter(r => 
        r.status === "Pending Billing" && 
        r.importedId && 
        r.importedId.startsWith("APPT-") && 
        !validLabImportedIds.has(r.importedId)
      );
      const scanReqsToDelete = currentScanRequests.filter(r => 
        r.status === "Pending Billing" && 
        r.importedId && 
        r.importedId.startsWith("APPT-") && 
        !validScanImportedIds.has(r.importedId)
      );

      for (const req of labReqsToDelete) {
        if (req._id) promises.push(fetch(`${API}/api/lab-requests/${req._id}`, { method: "DELETE" }));
      }
      for (const req of scanReqsToDelete) {
        if (req._id) promises.push(fetch(`${API}/api/scans/bills/${req._id}`, { method: "DELETE" }));
      }

      await Promise.all(promises);
      await fetchPendingBills(false);
    } catch (e) {
      console.error("Error syncing doctor orders:", e);
      await fetchPendingBills(false);
    } finally {
      setSyncing(false);
      setLoading(false);
    }
  };

  const fetchPendingBills = async (toggleLoading = true) => {
    if (toggleLoading) setLoading(true);
    try {
      const [labRes, scanRes, apptRes, pharmRes] = await Promise.all([
        fetch(`${API}/api/lab-requests`),
        fetch(`${API}/api/scans/bills`),
        fetch(`${API}/api/appointments?sort=newest`),
        fetch(`${API}/api/sale-bills?paymentStatus=Pending`)
      ]);

      const labData = labRes.ok ? await labRes.json() : [];
      const scanData = scanRes.ok ? await scanRes.json() : [];
      const apptData = apptRes.ok ? await apptRes.json() : [];
      const pharmData = pharmRes.ok ? await pharmRes.json() : [];

      setLabRequests(labData.filter(r => r.status === "Pending Billing"));
      setScanRequests(scanData.filter(r => r.status === "Pending Billing"));
      
      const pendingConsultations = apptData
        .filter(a => a.paymentStatus === "Pending" && a.consultationFee > 0)
        .map(a => ({
          _id: a._id,
          id: a.appointmentId || `APPT-${Math.floor(1000 + Math.random() * 9000)}`,
          patientId: a.patient?.patientId,
          patientName: a.patient?.patientName,
          age: a.patient?.age,
          gender: a.patient?.gender,
          doctorName: a.doctor?.doctorName,
          testName: "Consultation Fee",
          testCode: "CONSULT",
          price: a.consultationFee,
          status: "Pending Billing",
          requestedDate: a.appointmentDate || a.createdAt,
          visitId: a.visitId || a.appointmentId,
          type: 'consultation'
        }));
      setConsultationRequests(pendingConsultations);

      const pendingPharmacy = pharmData.map(b => ({
        _id: b._id,
        id: b.billNo,
        patientId: b.patientId || "Walk-in",
        patientName: b.patientName || "Walk-in",
        age: b.patientAge || "-",
        gender: "-",
        doctorName: "-",
        testName: "Pharmacy Bill",
        testCode: "PHARMACY",
        price: b.grandTotal,
        status: "Pending Billing",
        requestedDate: b.createdAt,
        visitId: b.billNo,
        type: 'pharmacy'
      }));
      setPharmacyRequests(pendingPharmacy);

      // Fetch IP Admissions that are pending billing
      try {
        const ipRes = await fetch(`${API}/api/ip-admissions?paymentStatus=Pending`);
        if (ipRes.ok) {
          const ipData = await ipRes.json();
          const pendingIp = ipData.map(ip => ({
            _id: ip._id,
            id: `IP-${ip._id.substring(ip._id.length - 6).toUpperCase()}`,
            patientId: ip.patient?.patientId || ip.patient?.uhid,
            patientName: ip.patient?.patientName,
            age: ip.patient?.age || "-",
            gender: ip.patient?.gender || "-",
            doctorName: "IP Ward",
            testName: "Room Charges & Discharge Bill",
            testCode: "IP-ROOM",
            price: ip.billing?.totalAmount || 0,
            status: "Pending Billing",
            requestedDate: ip.dischargeDate || ip.updatedAt,
            visitId: ip._id,
            type: 'ip-admission'
          }));
          setIpBillingRequests(pendingIp);
        }
      } catch (e) {
        console.error("Failed to fetch IP bills:", e);
      }
    } catch (e) {
      console.error("Failed to fetch billing requests:", e);
    } finally {
      if (toggleLoading) setLoading(false);
    }
  };

  const allRequests = [
    ...labRequests.map(r => ({ ...r, type: 'lab' })), 
    ...scanRequests.map(r => ({ ...r, type: 'scan' })),
    ...consultationRequests,
    ...pharmacyRequests,
    ...ipBillingRequests
  ];

  const filteredRequests = allRequests.filter((r) => {
    const q = searchQuery.toLowerCase();
    const name = r.testName || r.scanName || "";

    if (mainFilterDate) {
      if (!r.requestedDate) return false;
      if (getLocalYMD(r.requestedDate) !== mainFilterDate) return false;
    }

    return (
      (r.patientName || "").toLowerCase().includes(q) ||
      (r.patientId || "").toLowerCase().includes(q) ||
      name.toLowerCase().includes(q) ||
      (r.id || "").toLowerCase().includes(q) ||
      (r.visitId || "").toLowerCase().includes(q)
    );
  });

  const patients = Object.values(
    filteredRequests.reduce((acc, req) => {
      const pid = req.patientId;
      if (!acc[pid]) {
        acc[pid] = {
          patientId: req.patientId,
          patientName: req.patientName,
          age: req.age,
          gender: req.gender,
          requests: [],
          totalAmount: 0
        };
      }
      acc[pid].requests.push(req);
      acc[pid].totalAmount += (req.price || 0);
      return acc;
    }, {})
  );

  const handleViewPatient = (patient) => {
    setSelectedPatientId(patient.patientId);
    
    const today = getLocalYMD();
    const todayReqs = patient.requests.filter(r => {
      if (!r.requestedDate) return false;
      return getLocalYMD(r.requestedDate) === today;
    });
    
    setSelectedItems(todayReqs.map(r => r.id));
    
    const uniqueTypes = [...new Set(patient.requests.map(r => r.type))];
    if (uniqueTypes.length === 1) {
      setDetailFilterType(uniqueTypes[0]);
    } else {
      setDetailFilterType("all");
    }
    
    setDetailFilterDoctor("all");
    setDetailFilterDate(today);
  };

  const toggleSelection = (id) => {
    setSelectedItems(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleProcessPaymentClick = () => {
    if (selectedItems.length === 0) return;
    setShowConfirmModal(true);
  };

  const executePayment = async () => {
    setShowConfirmModal(false);
    setLoading(true);

    try {
      const visitId = `PAY-${Math.floor(10000 + Math.random() * 90000)}`;
      const labBaseNum = Math.floor(100 + Math.random() * 900);
      const scanBaseNum = Math.floor(100 + Math.random() * 900);
      const labOrderId = `ORD-${labBaseNum}-LAB`;
      const scanOrderId = `ORD-${scanBaseNum}-SCAN`;
      
      let hasLab = false;
      let hasScan = false;

      for (const id of selectedItems) {
        const labReq = labRequests.find(r => r.id === id);
        if (labReq && labReq._id) {
          hasLab = true;
          await fetch(`${API}/api/lab-requests/${labReq._id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              status: "Pending", 
              payId: visitId, 
              orderId: labOrderId,
              paymentMode: globalPaymentMode,
              bankAccountId: globalPaymentMode === "Cash" ? null : (globalBankAccountId || null)
            })
          });
          continue;
        }

        const scanReq = scanRequests.find(r => r.id === id);
        if (scanReq && scanReq._id) {
          hasScan = true;
          await fetch(`${API}/api/scans/bills/${scanReq._id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              status: "Pending", 
              payId: visitId, 
              orderId: scanOrderId,
              paymentMode: globalPaymentMode,
              bankAccountId: globalPaymentMode === "Cash" ? null : (globalBankAccountId || null)
            })
          });
          continue;
        }

        const consultReq = consultationRequests.find(r => r.id === id);
        if (consultReq && consultReq._id) {
          await fetch(`${API}/api/appointments/${consultReq._id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              paymentStatus: "Paid", 
              payId: visitId, 
              paymentMode: globalPaymentMode,
              bankAccountId: globalPaymentMode === "Cash" ? null : (globalBankAccountId || null)
            })
          });
          continue;
        }

        const pharmReq = pharmacyRequests.find(r => r.id === id);
        if (pharmReq && pharmReq._id) {
          await fetch(`${API}/api/sale-bills/${pharmReq._id}/pay`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              paymentStatus: "Paid", 
              payId: visitId, 
              paymentMode: globalPaymentMode,
              bankAccountId: globalPaymentMode === "Cash" ? null : (globalBankAccountId || null)
            })
          });
          continue;
        }

        const ipReq = ipBillingRequests.find(r => r.id === id);
        if (ipReq && ipReq._id) {
          await fetch(`${API}/api/ip-admissions/${ipReq._id}/pay`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              payId: visitId, 
              paymentMode: globalPaymentMode,
              bankAccountId: globalPaymentMode === "Cash" ? null : (globalBankAccountId || null)
            })
          });
          continue;
        }
      }

      await fetchPendingBills();
      setSelectedPatientId(null);
      setSelectedItems([]);
      setGlobalPaymentMode("Cash");
      setGlobalBankAccountId("");
      
      let alertMsg = `Payment processed successfully! Generated Pay ID: ${visitId}`;
      if (hasLab) alertMsg += ` | Lab Order ID: ${labOrderId}`;
      if (hasScan) alertMsg += ` | Scan Order ID: ${scanOrderId}`;
      
      setToastInfo({ type: "success", message: alertMsg });
      
    } catch (e) {
      console.error(e);
      setToastInfo({ type: "error", message: "Failed to process payment. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const selectedPatient = patients.find(p => p.patientId === selectedPatientId);
  const totalPendingAmount = filteredRequests.reduce((sum, r) => sum + (r.price || 0), 0);
  
  const patientDoctors = selectedPatient ? Array.from(new Set(selectedPatient.requests.map(r => r.doctorName).filter(Boolean))) : [];
  const patientTypes = selectedPatient ? Array.from(new Set(selectedPatient.requests.map(r => r.type).filter(Boolean))) : [];
  const visiblePatientRequests = selectedPatient ? selectedPatient.requests.filter(r => {
    if (detailFilterType !== "all" && r.type !== detailFilterType) return false;
    if (detailFilterDoctor !== "all" && r.doctorName !== detailFilterDoctor) return false;
    if (detailFilterDate) {
      if (!r.requestedDate) return false;
      if (getLocalYMD(r.requestedDate) !== detailFilterDate) return false;
    }
    return true;
  }) : [];

  let selectedTotal = 0;
  if (selectedPatient) {
    selectedTotal = visiblePatientRequests
      .filter(r => selectedItems.includes(r.id))
      .reduce((sum, r) => sum + (r.price || 0), 0);
  }

  const isAllSelected = visiblePatientRequests.length > 0 && visiblePatientRequests.every(r => selectedItems.includes(r.id));

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const allIds = visiblePatientRequests.map(r => r.id);
      setSelectedItems(prev => Array.from(new Set([...prev, ...allIds])));
    } else {
      const visibleIds = visiblePatientRequests.map(r => r.id);
      setSelectedItems(prev => prev.filter(id => !visibleIds.includes(id)));
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-[#f7f8fa] p-6 lg:p-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            Unified Billing
          </h1>
          <p className="text-gray-500 text-sm mt-1">Process payments for newly prescribed lab tests and scans.</p>
        </div>
        <div className="flex flex-col items-end gap-3">
          <BackLink to="/">Back to Dashboard</BackLink>
          {!selectedPatientId && (
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={syncDoctorOrders}
                disabled={loading || syncing}
                className={theme.btnOutline}
              >
                <FiActivity className={loading || syncing ? "animate-spin" : ""} size={15} />
                {loading || syncing ? "Syncing..." : "Sync Orders"}
              </button>
              <div className="bg-white px-4 py-2 rounded-md border border-gray-200 flex flex-row items-center gap-3">
                <span className="text-[12px] uppercase font-bold text-gray-400 tracking-wider">Total Unpaid Amount :</span>
                <span className={`text-lg font-black ${theme.activeText}`}>₹{totalPendingAmount}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className={theme.tableCard}>
        {selectedPatientId ? (
          /* Patient Detail View */
          <div>
            <div className="p-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
              <button 
                onClick={() => setSelectedPatientId(null)}
                className="flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors"
              >
                <FiArrowLeft /> Back to Patients
              </button>
              <h2 className="font-bold text-gray-700">Billing for {selectedPatient?.patientName}</h2>
            </div>
            
            <div className="p-6">
              <div className={`flex items-center gap-4 mb-6 ${theme.infoCard}`}>
                <div className={`w-12 h-12 rounded-full ${theme.activeBg} text-white flex items-center justify-center font-bold text-xl`}>
                  <FiUser />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{selectedPatient?.patientName}</h3>
                  <p className="text-sm text-gray-600">ID: {selectedPatient?.patientId} • {selectedPatient?.age}Y/{selectedPatient?.gender}</p>
                </div>
              </div>

              {visiblePatientRequests.length > 0 ? (
                <div className="mb-8">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
                    <h3 className="text-md font-bold text-gray-800 flex items-center gap-2">Pending Requests</h3>
                    
                    <div className="flex gap-2">
                      <select
                        value={detailFilterType}
                        onChange={(e) => setDetailFilterType(e.target.value)}
                        className={theme.formInputGray}
                      >
                        <option value="all">All Types</option>
                        {patientTypes.includes("consultation") && <option value="consultation">Consultation</option>}
                        {patientTypes.includes("lab") && <option value="lab">Lab Tests</option>}
                        {patientTypes.includes("scan") && <option value="scan">Scan Tests</option>}
                        {patientTypes.includes("pharmacy") && <option value="pharmacy">Pharmacy</option>}
                        {patientTypes.includes("ip-admission") && <option value="ip-admission">IP Bills</option>}
                      </select>
                      <select
                        value={detailFilterDoctor}
                        onChange={(e) => setDetailFilterDoctor(e.target.value)}
                        className={`${theme.formInputGray} max-w-[150px] truncate`}
                      >
                        <option value="all">All Doctors</option>
                        {patientDoctors.map(doc => (
                          <option key={doc} value={doc}>{doc}</option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={detailFilterDate}
                        onChange={(e) => setDetailFilterDate(e.target.value)}
                        className={theme.formInputGray}
                      />
                    </div>
                  </div>
                  <div className={theme.tableCard}>
                    <div className={theme.tableWrapper}>
                      <table className={theme.table}>
                        <thead className={theme.thead}>
                          <tr>
                            <th className={theme.th}>
                              <input 
                                type="checkbox" 
                                checked={isAllSelected}
                                onChange={handleSelectAll}
                                className="w-4 h-4 cursor-pointer accent-[#2e37a4] border border-[#2e37a4]"
                                title="Select/Deselect All"
                              />
                            </th>
                            <th className={theme.th}>Request Type</th>
                            <th className={theme.th}>Details</th>
                            <th className={theme.th}>Prescribed By</th>
                            <th className={`${theme.th} text-right`}>Amount</th>
                          </tr>
                        </thead>
                        <tbody className={theme.tbody}>
                          {visiblePatientRequests.map((req, i) => (
                            <tr key={i} className={theme.tr}>
                              <td className={theme.td}>
                                <input 
                                  type="checkbox" 
                                  checked={selectedItems.includes(req.id)}
                                  onChange={() => toggleSelection(req.id)}
                                  className="w-4 h-4 cursor-pointer accent-[#2e37a4] border border-[#2e37a4]"
                                />
                              </td>
                              <td className={theme.td}>
                                <span className="text-sm font-semibold text-[#334155]">
                                  {req.type === 'lab' ? 'Lab Test' : req.type === 'scan' ? 'Scan' : req.type === 'pharmacy' ? 'Pharmacy' : req.type === 'ip-admission' ? 'IP Room Bill' : 'Consultation'}
                                </span>
                              </td>
                              <td className={theme.td}>
                                <div className="font-semibold text-gray-900">{req.testName || req.scanName}</div>
                                <div className="text-[10px] text-gray-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                                  <span className="font-mono font-bold text-[#2e37a4] bg-blue-50 px-1.5 py-0.5 rounded">{req.id}</span>
                                  <span>•</span>
                                  <span>{req.testCode || req.scanCode}</span>
                                  {(req.sample || req.department) && (
                                    <>
                                      <span>•</span>
                                      <span>{req.sample || req.department}</span>
                                    </>
                                  )}
                                </div>
                              </td>
                              <td className={theme.td}>
                                <div className="text-sm font-medium text-gray-700">{req.doctorName}</div>
                              </td>
                              <td className={`${theme.td} text-right font-bold text-gray-900`}>
                                ₹{req.price || 0}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10 px-4 bg-gray-50 rounded-xl border border-gray-100 mb-8">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gray-200 mb-3 text-gray-500">
                    <FiSearch size={20} />
                  </div>
                  <p className="text-sm font-bold text-gray-700">No requests match these filters.</p>
                  <p className="text-xs text-gray-500 mt-1">Try changing the type, doctor, or date.</p>
                  <button 
                    onClick={() => { setDetailFilterType('all'); setDetailFilterDoctor('all'); setDetailFilterDate(''); }}
                    className="mt-4 px-3 py-1.5 bg-white border border-gray-300 text-gray-600 text-xs font-bold rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Clear Filters
                  </button>
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-gray-200 flex flex-col md:flex-row justify-between items-end gap-6">
                <div>
                  <p className="text-sm text-gray-500 mb-2">Payment Details</p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div>
                      <select 
                        value={globalPaymentMode}
                        onChange={(e) => {
                          setGlobalPaymentMode(e.target.value);
                          if (e.target.value === "Cash") setGlobalBankAccountId("");
                        }}
                        className={`${theme.formInputGray} w-full sm:w-40`}
                        disabled={selectedItems.length === 0}
                      >
                        <option value="Cash">Cash</option>
                        <option value="Card">Card</option>
                        <option value="UPI">UPI</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Cheque">Cheque</option>
                      </select>
                    </div>
                    {globalPaymentMode !== "Cash" && (
                      <div>
                        <select
                          value={globalBankAccountId}
                          onChange={(e) => setGlobalBankAccountId(e.target.value)}
                          className={`${theme.formInputGray} w-full sm:w-48`}
                          required
                          disabled={selectedItems.length === 0}
                        >
                          <option value="">-- Select Bank --</option>
                          {banks.map(b => (
                            <option key={b._id} value={b._id}>{b.bankName} - {b.accountNumber.slice(-4)}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <p className="text-sm text-gray-500">Selected Items:</p>
                      <p className="text-base font-bold text-gray-800">{selectedItems.length}</p>
                    </div>
                    <div className="w-px h-5 bg-gray-300"></div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm text-gray-500">Total Amount:</p>
                      <p className="text-2xl font-black text-gray-900 leading-none">₹{selectedTotal}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleProcessPaymentClick}
                    disabled={selectedItems.length === 0 || loading}
                    className={`${theme.btnPrimary} flex items-center justify-center gap-2`}
                  >
                    {loading ? (
                      <>
                        <FiActivity className="animate-spin" size={16} />
                        Processing...
                      </>
                    ) : (
                      "Accept & Proceed"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Patients List View */
          <>
            <div className="p-4 border-b border-gray-100 bg-gray-50 flex flex-col sm:flex-row justify-between items-center gap-4">
              <h2 className="font-bold text-gray-700 flex items-center gap-2">
                  <span className={`${theme.activeBg} inline-block text-[13px] px-3 py-1 rounded text-white font-medium`}>
                    {patients.length}
                  </span>
                Patients with Pending Bills
              </h2>
              <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search patient, ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`${theme.formInputGray} pl-9`}
                  />
                </div>
                <input
                  type="date"
                  value={mainFilterDate}
                  onChange={(e) => setMainFilterDate(e.target.value)}
                  className={`${theme.formInputGray} w-full sm:w-auto`}
                  title="Filter by Prescription Date"
                />
              </div>
            </div>

            <div className={theme.tableWrapper}>
              {patients.length === 0 ? (
                <div className="text-center py-20 px-4">
                  <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full ${theme.activeBg} text-white mb-4`}>
                    <FiCheckCircle size={32} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-800 mb-1">All Caught Up!</h3>
                  <p className="text-sm text-gray-500 max-w-sm mx-auto mb-6">There are currently no patients pending payment matching your criteria.</p>
                </div>
              ) : (
                <table className={theme.table}>
                  <thead className={theme.thead}>
                    <tr>
                      <th className={theme.th}>Patient Details</th>
                      <th className={`${theme.th} text-center`}>Pending Items</th>
                      <th className={`${theme.th} text-center`}>Total Amount</th>
                      <th className={`${theme.th} text-left`}>Action</th>
                    </tr>
                  </thead>
                  <tbody className={theme.tbody}>
                    {patients.map((patient, i) => (
                      <tr key={i} className={theme.tr}>
                        <td className={theme.td}>
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full ${theme.activeBg} text-white flex items-center justify-center font-bold`}>
                              <FiUser />
                            </div>
                            <div>
                              <div className="font-bold text-gray-900">{patient.patientName}</div>
                              <div className="text-[10px] text-gray-500 font-mono mt-0.5">{patient.patientId} • {patient.age}Y/{patient.gender}</div>
                            </div>
                          </div>
                        </td>
                        <td className={`${theme.td} text-center`}>
                          <div className="flex items-center gap-2">
                            {patient.requests.filter(r => r.type === 'lab').length > 0 && (
                              <span className="inline-flex items-center bg-[#2e37a4] px-3 py-1 text-[12px] font-semibold text-white">
                                {patient.requests.filter(r => r.type === 'lab').length} Labs
                              </span>
                            )}
                            {patient.requests.filter(r => r.type === 'scan').length > 0 && (
                              <span className="inline-flex items-center bg-[#059669] px-3 py-1 text-[12px] font-semibold text-white">
                                {patient.requests.filter(r => r.type === 'scan').length} Scans
                              </span>
                            )}
                            {patient.requests.filter(r => r.type === 'consultation').length > 0 && (
                              <span className="inline-flex items-center bg-[#f59e0b] px-3 py-1 text-[12px] font-semibold text-white">
                                {patient.requests.filter(r => r.type === 'consultation').length} Consults
                              </span>
                            )}
                            {patient.requests.filter(r => r.type === 'pharmacy').length > 0 && (
                              <span className="inline-flex items-center bg-[#9333ea] px-3 py-1 text-[12px] font-semibold text-white">
                                {patient.requests.filter(r => r.type === 'pharmacy').length} Pharmacy
                              </span>
                            )}
                            {patient.requests.filter(r => r.type === 'ip-admission').length > 0 && (
                              <span className="inline-flex items-center bg-[#e11d48] px-3 py-1 text-[12px] font-semibold text-white">
                                {patient.requests.filter(r => r.type === 'ip-admission').length} IP Bills
                              </span>
                            )}
                          </div>
                        </td>
                        <td className={`${theme.td} text-center`}>
                          <span className="font-bold text-gray-900 text-base">₹{patient.totalAmount}</span>
                        </td>
                        <td className={`${theme.td} text-right`}>
                          <button
                            onClick={() => handleViewPatient(patient)}
                            className={theme.btnOutline}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
      
      {showConfirmModal && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-[90%] max-w-md animate-slide-up">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Confirm Payment</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to process payment for the selected items? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 bg-gray-100 text-gray-700 font-bold rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={executePayment}
                className="px-4 py-2 bg-[#2e37a4] text-white font-bold rounded-lg hover:bg-[#2e37a4]/90 transition-colors shadow-lg shadow-blue-900/20"
              >
                Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {toastInfo && (
        <Toast 
          type={toastInfo.type}
          message={toastInfo.message}
          onClose={() => setToastInfo(null)}
          duration={5000}
        />
      )}
    </div>
  );
}
