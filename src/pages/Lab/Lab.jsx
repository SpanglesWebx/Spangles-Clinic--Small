import { theme } from "../../styles/theme";
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import BackLink from "../../components/BackLink";
import PatientRequests from "./patient.jsx";
import ReportsHistory from "./Reports.jsx";
import LabCatalog from "./Catalog.jsx";
import ProfileTest from "./profile test.jsx";
import {
    FiSearch,
    FiPlus,
    FiEdit2,
    FiTrash2,
    FiActivity,
    FiFileText,
    FiCheckCircle,
    FiClock,
    FiUser,
    FiDollarSign,
    FiPrinter,
    FiArrowLeft,
    FiRefreshCw,
    FiDatabase,
    FiPlusCircle,
    FiCheck
} from "react-icons/fi";

const API = import.meta.env.VITE_API_URL;



export default function Lab({ tab }) {
    const navigate = useNavigate();

    // Navigation / Tabs
    const [activeTab, setActiveTab] = useState(tab || "requests"); // Default to requests

    useEffect(() => {
        if (tab) {
            setActiveTab(tab);
        }
    }, [tab]);

    // Persistent States (using backend API)
    const [catalog, setCatalog] = useState([]);
    const [requests, setRequests] = useState([]);

    // Load initial data
    useEffect(() => {
        fetchCatalog();
        fetchRequests();
    }, []);

    const fetchCatalog = async () => {
        try {
            const res = await fetch(`${API}/api/lab-catalog`);
            if (res.ok) {
                const data = await res.json();
                setCatalog(data);
            }
        } catch (e) {
            console.error("Failed to fetch catalog:", e);
            setCatalog([]);
        }
    };

    const fetchRequests = async () => {
        try {
            const res = await fetch(`${API}/api/lab-requests`);
            if (res.ok) {
                const data = await res.json();
                setRequests(data);
            }
        } catch (e) {
            console.error("Failed to fetch requests:", e);
            setRequests([]);
        }
    };

    // DB Sync States
    const [dbPatients, setDbPatients] = useState([]);
    const [dbLabCategories, setDbLabCategories] = useState([]);
    const [syncing, setSyncing] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    // Add/Edit Catalog Test form
    const [showCatalogModal, setShowCatalogModal] = useState(false);
    const [editingTest, setEditingTest] = useState(null);
    const [testForm, setTestForm] = useState({
        code: "",
        name: "",
        category: "",
        price: "",
        refRange: "",
        unit: "",
        sample: "Whole Blood"
    });

    // Walk-in Patient Request Form
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [requestForm, setRequestForm] = useState({
        patientType: "db", // db or custom
        patientId: "",
        patientName: "",
        age: "",
        gender: "Male",
        doctorName: "Self / Walk-in",
        testCode: ""
    });

    // Enter Result State
    const [showResultModal, setShowResultModal] = useState(false);
    const [activeRequest, setActiveRequest] = useState(null);
    const [resultForm, setResultForm] = useState({
        value: "",
        notes: "",
        subValues: {}
    });

    // Printing State
    const [activePrintRequest, setActivePrintRequest] = useState(null);

    // Sync state changes with Backend is now handled per-action.

    // Load real-time patients and sync doctor orders on mount
    useEffect(() => {
        fetchPatients();
        fetchLabCategories();
        syncDoctorLabOrders();
    }, []);

    const fetchPatients = async () => {
        try {
            const res = await fetch(`${API}/api/patients`);
            if (res.ok) {
                const data = await res.json();
                setDbPatients(data);
            }
        } catch (err) {
            console.error("Error loading patients:", err);
        }
    };

    const fetchLabCategories = async () => {
        try {
            const res = await fetch(`${API}/api/lab-categories`);
            if (res.ok) {
                const data = await res.json();
                setDbLabCategories(data.filter(d => d.status === "Active").map(d => d.name));
            }
        } catch (err) {
            console.error("Error loading lab categories:", err);
        }
    };

    // Automated Sync: Read doctor prescriptions (from appointments) and import laboratory orders
    const syncDoctorLabOrders = async () => {
        setSyncing(true);
        try {
            // Get recent appointments
            const res = await fetch(`${API}/api/appointments?sort=newest`);
            if (!res.ok) throw new Error("Failed to load appointments");

            const appointments = await res.json();

            let importedCount = 0;
            const updatedRequests = [...requests];

            // Fetch current lab requests directly from DB to prevent race condition with React state
            const reqRes = await fetch(`${API}/api/lab-requests`);
            const currentDbRequests = reqRes.ok ? await reqRes.json() : [];

            appointments.forEach((appt) => {
                // If appointment has labTests requested by doctor
                if (appt.labTests && appt.labTests.length > 0) {
                    appt.labTests.forEach((test) => {
                        // Unique identifier to prevent double importing: apptId + testName
                        const uniqueKey = `APPT-${appt._id || appt.appointmentId}-${test.testName}`;
                        const exists = currentDbRequests.some(r => r.importedId === uniqueKey);

                        if (!exists) {
                            // Match test with local catalog or create placeholder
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
                            // Backfill DB IDs and sync up if local has result but DB does not
                            const reqIndex = currentDbRequests.findIndex(r => r.importedId === uniqueKey);
                            if (reqIndex !== -1) {
                                const req = { ...currentDbRequests[reqIndex] };
                                let needsUpdate = false;
                                
                                if (!req.appointmentId || !req.labTestId) {
                                    req.appointmentId = appt._id;
                                    req.labTestId = test._id;
                                    needsUpdate = true;
                                }

                                if ((req.status === "Resulted" || req.status === "Completed" || req.status === "Sample Collected") && (!test.status || test.status === "Pending")) {
                                    fetch(`${API}/api/appointments/${appt._id}`, {
                                        method: "PUT",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({
                                            labTests: appt.labTests.map(t => {
                                                if (t._id === test._id) {
                                                    return { 
                                                        ...t, 
                                                        status: req.status, 
                                                        resultValue: req.resultValue, 
                                                        resultFlag: req.resultFlag, 
                                                        notes: req.notes,
                                                        completedDate: req.completedDate || new Date().toISOString()
                                                    };
                                                }
                                                return t;
                                            })
                                        })
                                    }).catch(e => console.error("Auto-sync backfill failed", e));
                                }

                                if (needsUpdate) {
                                    // Update backend directly
                                    fetch(`${API}/api/lab-requests/${req._id}`, {
                                        method: "PUT",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify(req)
                                    }).catch(e => console.error(e));
                                }
                            }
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

            // Always refresh from backend after sync
            const refreshRes = await fetch(`${API}/api/lab-requests`);
            if (refreshRes.ok) {
                setRequests(await refreshRes.json());
            }
        } catch (err) {
            console.error("Doctor Lab sync failed:", err);
        } finally {
            setSyncing(false);
        }
    };

    // Helper: auto-calculate result flags (Normal, High, Low) based on reference range
    const evaluateResultFlag = (value, refRange) => {
        if (!value || isNaN(value)) return "Normal";

        // Parse range like "70 - 100" or "0.45 - 4.5" or "12.0 - 17.5"
        const match = refRange.match(/([\d.]+)\s*-\s*([\d.]+)/);
        if (match) {
            const min = parseFloat(match[1]);
            const max = parseFloat(match[2]);
            const val = parseFloat(value);
            if (val < min) return "Low";
            if (val > max) return "High";
        }
        return "Normal";
    };

    // Manage Test Catalog
    const handleSaveTest = async (e) => {
        e.preventDefault();
        if (!testForm.code || !testForm.name || !testForm.price || !testForm.category) {
            alert("Please fill in code, name, category, and price.");
            return;
        }

        const priceNum = parseFloat(testForm.price) || 0;
        const testData = { ...testForm, price: priceNum, code: testForm.code.toUpperCase() };

        if (editingTest) {
            // Update
            try {
                const res = await fetch(`${API}/api/lab-catalog/${editingTest._id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(testData)
                });
                if (res.ok) {
                    const updated = await res.json();
                    setCatalog(catalog.map(t => t.code === editingTest.code ? updated : t));
                }
            } catch (err) {
                console.error("Failed to update test:", err);
            }
        } else {
            // Add
            if (catalog.some(t => t.code.toUpperCase() === testForm.code.toUpperCase())) {
                alert("A test with this code already exists.");
                return;
            }
            try {
                const res = await fetch(`${API}/api/lab-catalog`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(testData)
                });
                if (res.ok) {
                    const saved = await res.json();
                    setCatalog([...catalog, saved]);
                }
            } catch (err) {
                console.error("Failed to add test:", err);
            }
        }
        setShowCatalogModal(false);
        setEditingTest(null);
        setTestForm({ code: "", name: "", category: "", price: "", refRange: "", unit: "", sample: "Whole Blood" });
    };

    const handleEditTest = (test) => {
        setEditingTest(test);
        setTestForm({ ...test });
        setShowCatalogModal(true);
    };

    const handleDeleteTest = async (code) => {
        if (confirm("Are you sure you want to remove this test from the catalog?")) {
            const test = catalog.find(t => t.code === code);
            if (test && test._id) {
                try {
                    await fetch(`${API}/api/lab-catalog/${test._id}`, { method: "DELETE" });
                } catch (e) {
                    console.error("Delete failed:", e);
                }
            }
            setCatalog(catalog.filter(t => t.code !== code));
        }
    };

    // Manage Requests (Order Lab Test)
    const handleSaveRequest = async (e) => {
        e.preventDefault();
        const test = catalog.find(c => c.code === requestForm.testCode);
        if (!test) {
            alert("Please select a valid test.");
            return;
        }

        let pName = requestForm.patientName;
        let pId = requestForm.patientId;
        let pAge = requestForm.age;
        let pGender = requestForm.gender;

        if (requestForm.patientType === "db") {
            const dbPat = dbPatients.find(p => p.patientId === requestForm.patientId);
            if (!dbPat) {
                alert("Please select a registered patient.");
                return;
            }
            pName = dbPat.patientName;
            pId = dbPat.patientId;
            pAge = dbPat.age || "-";
            pGender = dbPat.gender || "Male";
        }

        const newReq = {
            id: `REQ-${Math.floor(1000 + Math.random() * 9000)}`,
            patientId: pId,
            patientName: pName,
            age: pAge,
            gender: pGender,
            doctorName: requestForm.doctorName || "Self",
            testCode: test.code,
            testName: test.name,
            price: test.price,
            sample: test.sample,
            status: "Pending",
            requestedDate: new Date().toISOString()
        };

        try {
            const res = await fetch(`${API}/api/lab-requests`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newReq)
            });
            if (res.ok) {
                const saved = await res.json();
                setRequests([saved, ...requests]);
            } else {
                setRequests([newReq, ...requests]);
            }
        } catch (e) {
            console.error("Error creating lab request:", e);
            setRequests([newReq, ...requests]);
        }
        
        setShowRequestModal(false);
        setRequestForm({ patientType: "db", patientId: "", patientName: "", age: "", gender: "Male", doctorName: "Self / Walk-in", testCode: "" });
    };

    const updateDbLabTest = async (appointmentId, labTestId, fields) => {
        if (!appointmentId || !labTestId) return;
        try {
            const res = await fetch(`${API}/api/appointments/${appointmentId}`);
            if (!res.ok) return;
            const appt = await res.json();
            const updatedLabTests = (appt.labTests || []).map(t => {
                if (t._id === labTestId) {
                    return { ...t, ...fields };
                }
                return t;
            });
            await fetch(`${API}/api/appointments/${appointmentId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ labTests: updatedLabTests })
            });
        } catch (err) {
            console.error("Failed to update lab test in db:", err);
        }
    };

    // Manage Enter Results
    const handleCollectSample = async (reqId) => {
        const targetReq = requests.find(r => r.id === reqId);
        if (!targetReq) return;

        const targetPatientId = targetReq.patientId;
        const targetSample = targetReq.sample;

        const isSameSampleType = (sampleA, sampleB) => {
            const a = (sampleA || "").trim().toLowerCase();
            const b = (sampleB || "").trim().toLowerCase();
            if (!a || !b) return false;
            return a === b;
        };

        const updatedRequests = requests.map(r => {
            if (r.id === reqId || (r.patientId === targetPatientId && isSameSampleType(r.sample, targetSample) && r.status === "Pending")) {
                if (r.appointmentId && r.labTestId) {
                    updateDbLabTest(r.appointmentId, r.labTestId, { status: "Sample Collected" });
                }
                if (r._id) {
                    fetch(`${API}/api/lab-requests/${r._id}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ status: "Sample Collected" })
                    }).catch(e => console.error(e));
                }
                return { ...r, status: "Sample Collected" };
            }
            return r;
        });
        setRequests(updatedRequests);
    };

    const handleOpenResultModal = (req) => {
        setActiveRequest(req);
        
        const initialSubValues = {};
        if (req.subResults && req.subResults.length > 0) {
            req.subResults.forEach(sub => {
                initialSubValues[sub.name] = sub.value || "";
            });
        }
        
        setResultForm({
            value: req.resultValue || "",
            notes: req.notes || "",
            subValues: initialSubValues
        });
        setShowResultModal(true);
    };

    const handleSaveResult = async (e) => {
        e.preventDefault();
        const testDetails = catalog.find(c => c.code === activeRequest.testCode) || { refRange: "", subTests: [] };
        const hasSubTests = testDetails.subTests && testDetails.subTests.length > 0;
        
        let flag = "Normal";
        let finalSubResults = [];

        if (hasSubTests) {
            finalSubResults = testDetails.subTests.map(sub => {
                const val = resultForm.subValues[sub.name] || "";
                return {
                    name: sub.name,
                    value: val,
                    refRange: sub.refRange,
                    unit: sub.unit,
                    flag: evaluateResultFlag(val, sub.refRange || "")
                };
            });
        } else {
            flag = evaluateResultFlag(resultForm.value, testDetails.refRange || "");
        }
        
        const completedDate = new Date().toISOString();

        const updatePayload = {
            status: "Resulted",
            resultValue: hasSubTests ? "" : resultForm.value,
            resultFlag: hasSubTests ? "" : flag,
            subResults: finalSubResults,
            completedDate: completedDate,
            notes: resultForm.notes
        };

        if (activeRequest._id) {
            try {
                await fetch(`${API}/api/lab-requests/${activeRequest._id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(updatePayload)
                });
            } catch (err) {
                console.error("Failed to update result on backend", err);
            }
        }

        setRequests(requests.map(r => {
            if (r.id === activeRequest.id) {
                if (r.appointmentId && r.labTestId) {
                    updateDbLabTest(r.appointmentId, r.labTestId, updatePayload);
                }
                return {
                    ...r,
                    ...updatePayload
                };
            }
            return r;
        }));

        setShowResultModal(false);
        setActiveRequest(null);
    };

    // Stats
    const pendingRequests = requests.filter(r => r.status === "Pending" || r.status === "Sample Collected");
    const completedRequests = requests.filter(r => r.status === "Completed" || r.status === "Resulted");
    const totalRevenue = completedRequests.reduce((sum, r) => sum + (r.price || 0), 0);

    // Search filter
    const filteredRequests = requests.filter(r => {
        const q = searchQuery.toLowerCase();
        return (
            r.patientName.toLowerCase().includes(q) ||
            r.patientId.toLowerCase().includes(q) ||
            r.testName.toLowerCase().includes(q) ||
            r.id.toLowerCase().includes(q)
        );
    });

    const filteredCatalog = catalog.filter(c => {
        const q = searchQuery.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || c.category.toLowerCase().includes(q);
    });

    const formatDate = (isoStr) => {
        if (!isoStr) return "-";
        return new Date(isoStr).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    return (
        <div className={theme.pageContainer}>
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                        <div className={`p-2 rounded-lg text-white shadow-sm ${theme.activeBg}`}>
                            <FiActivity size={22} />
                        </div>
                        Hospital Laboratory Department
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">Manage lab test catalogs, patient requests, enter analysis results, and print diagnostic reports.</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                    <BackLink to="/">Back to Dashboard</BackLink>
                    <button
                        onClick={syncDoctorLabOrders}
                        className="flex items-center gap-2 px-3 py-2 border border-[#d6e4ff] bg-white text-gray-600 rounded hover:bg-gray-50 transition-colors text-xs font-semibold"
                        title="Sync doctor prescriptions"
                    >
                        <FiRefreshCw size={15} className={syncing ? `animate-spin ${theme.activeText}` : ""} />
                        Sync Doctor Orders
                    </button>
                </div>
            </div>

            {/* 
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white border border-[#d6e4ff] rounded p-5 flex items-center gap-4 shadow-sm">
                    <div className="p-3 bg-blue-50 text-[#2e37a4] rounded">
                        <FiClock size={24} />
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Pending Orders</div>
                        <div className="text-2xl font-bold text-gray-900 mt-0.5">{pendingRequests.length}</div>
                    </div>
                </div>

                <div className="bg-white border border-[#d6e4ff] rounded p-5 flex items-center gap-4 shadow-sm">
                    <div className="p-3 bg-green-50 text-green-600 rounded">
                        <FiCheckCircle size={24} />
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Completed Reports</div>
                        <div className="text-2xl font-bold text-gray-900 mt-0.5">{completedRequests.length}</div>
                    </div>
                </div>

                <div className="bg-white border border-[#d6e4ff] rounded p-5 flex items-center gap-4 shadow-sm">
                    <div className="p-3 bg-purple-50 text-purple-600 rounded">
                        <FiDatabase size={24} />
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Catalog Tests</div>
                        <div className="text-2xl font-bold text-gray-900 mt-0.5">{catalog.length}</div>
                    </div>
                </div>

                <div className="bg-white border border-[#d6e4ff] rounded p-5 flex items-center gap-4 shadow-sm">
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded">
                        <FiDollarSign size={24} />
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Revenue</div>
                        <div className="text-2xl font-bold text-gray-900 mt-0.5">₹{totalRevenue.toLocaleString("en-IN")}</div>
                    </div>
                </div>
            </div>
            */}

            {/* Tabs Row */}
            <div className={theme.tabsContainer}>
                <span
                    onClick={() => { navigate("/lab/requests"); setSearchQuery(""); }}
                    className={activeTab === "requests" ? theme.tabActive : theme.tabInactive}
                >
                    Patient Requests ({pendingRequests.length})
                </span>
                <span
                    onClick={() => { navigate("/lab/history"); setSearchQuery(""); }}
                    className={activeTab === "results" ? theme.tabActive : theme.tabInactive}
                >
                    Reports & History
                </span>
                <span
                    onClick={() => { navigate("/lab/catalog"); setSearchQuery(""); }}
                    className={activeTab === "catalog" ? theme.tabActive : theme.tabInactive}
                >
                    Lab Tests Catalog ({catalog.length})
                </span>
                <span
                    onClick={() => { navigate("/lab/groups"); setSearchQuery(""); }}
                    className={activeTab === "groups" ? theme.tabActive : theme.tabInactive}
                >
                    Profile Test
                </span>
            </div>

            {/* Active Tab Contents */}
            {activeTab === "requests" && (
                <PatientRequests
                    pendingRequests={pendingRequests}
                    filteredRequests={filteredRequests}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    setShowRequestModal={setShowRequestModal}
                    handleOpenResultModal={handleOpenResultModal}
                    handleCollectSample={handleCollectSample}
                    formatDate={formatDate}
                    setActivePrintRequest={setActivePrintRequest}
                />
            )}

            {activeTab === "results" && (
                <ReportsHistory
                    completedRequests={completedRequests}
                    filteredRequests={filteredRequests}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    catalog={catalog}
                    formatDate={formatDate}
                    setActivePrintRequest={setActivePrintRequest}
                    handleOpenResultModal={handleOpenResultModal}
                />
            )}

            {activeTab === "catalog" && (
                <LabCatalog
                    catalog={catalog}
                    filteredCatalog={filteredCatalog}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    setShowCatalogModal={setShowCatalogModal}
                    handleEditTest={handleEditTest}
                    handleDeleteTest={handleDeleteTest}
                />
            )}

            {activeTab === "groups" && (
                <ProfileTest catalog={catalog} setCatalog={setCatalog} />
            )}

            {/* MODAL: ADD/EDIT CATALOG TEST */}
            {showCatalogModal && (
                <div className={theme.modalOverlay}>
                    <div className={theme.modalContent}>
                        <div className={theme.modalHeader}>
                            <h3 className={theme.modalTitle}>{editingTest ? "Edit Catalog Test" : "Add New Lab Test"}</h3>
                            <button onClick={() => setShowCatalogModal(false)} className={theme.modalCloseBtn}>&times;</button>
                        </div>
                        <form onSubmit={handleSaveTest} className="p-6 space-y-4 overflow-y-auto max-h-[80vh]">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Test Code</label>
                                    <input
                                        type="text"
                                        required
                                        disabled={!!editingTest}
                                        placeholder="e.g. LAB-CBC"
                                        value={testForm.code}
                                        onChange={(e) => setTestForm({ ...testForm, code: e.target.value })}
                                        className={`${theme.formInputGray} disabled:bg-gray-50`}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Category</label>
                                    <select
                                        value={testForm.category}
                                        onChange={(e) => setTestForm({ ...testForm, category: e.target.value })}
                                        className={theme.formInputGray}
                                        required
                                    >
                                        <option value="">-- Select Category --</option>
                                        {dbLabCategories.map(cat => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Test Name</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Complete Blood Count"
                                    value={testForm.name}
                                    onChange={(e) => setTestForm({ ...testForm, name: e.target.value })}
                                    className={theme.formInputGray}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Price (₹)</label>
                                    <input
                                        type="number"
                                        required
                                        placeholder="350"
                                        value={testForm.price}
                                        onChange={(e) => setTestForm({ ...testForm, price: e.target.value })}
                                        className={theme.formInputGray}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Sample Type</label>
                                    <select
                                        value={testForm.sample}
                                        onChange={(e) => setTestForm({ ...testForm, sample: e.target.value })}
                                        className={theme.formInputGray}
                                    >
                                        <option value="Whole Blood">Whole Blood</option>
                                        <option value="Serum">Serum</option>
                                        <option value="Urine">Urine</option>
                                        <option value="Swab">Swab</option>
                                        <option value="Sputum">Sputum</option>
                                        <option value="Stool">Stool</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Reference Range</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. 12.0 - 17.5"
                                        value={testForm.refRange}
                                        onChange={(e) => setTestForm({ ...testForm, refRange: e.target.value })}
                                        className={theme.formInputGray}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Unit</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. g/dL"
                                        value={testForm.unit}
                                        onChange={(e) => setTestForm({ ...testForm, unit: e.target.value })}
                                        className={theme.formInputGray}
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2 border-t mt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowCatalogModal(false)}
                                    className={theme.btnCancel}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className={theme.btnPrimary}
                                >
                                    Save Test
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL: ORDER LAB TEST (REQUEST FORM) */}
            {showRequestModal && (
                <div className={theme.modalOverlay}>
                    <div className={theme.modalContent}>
                        <div className={theme.modalHeader}>
                            <h3 className={theme.modalTitle}>Order Laboratory Test</h3>
                            <button onClick={() => setShowRequestModal(false)} className={theme.modalCloseBtn}>&times;</button>
                        </div>
                        <form onSubmit={handleSaveRequest} className="p-6 space-y-4 overflow-y-auto max-h-[80vh]">
                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Patient Source</label>
                                <div className="flex gap-4">
                                    <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                                        <input
                                            type="radio"
                                            checked={requestForm.patientType === "db"}
                                            onChange={() => setRequestForm({ ...requestForm, patientType: "db", patientId: "", patientName: "", age: "", gender: "Male" })}
                                        />
                                        Registered Patient
                                    </label>
                                    <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                                        <input
                                            type="radio"
                                            checked={requestForm.patientType === "custom"}
                                            onChange={() => setRequestForm({ ...requestForm, patientType: "custom", patientId: "WALK-IN", patientName: "", age: "", gender: "Male" })}
                                        />
                                        New Walk-in Patient
                                    </label>
                                </div>
                            </div>

                            {requestForm.patientType === "db" ? (
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Select Patient</label>
                                    <select
                                        required
                                        value={requestForm.patientId}
                                        onChange={(e) => setRequestForm({ ...requestForm, patientId: e.target.value })}
                                        className={theme.formInputGray}
                                    >
                                        <option value="">-- Choose Patient --</option>
                                        {dbPatients.map(p => (
                                            <option key={p._id} value={p.patientId}>
                                                {p.patientName} (#{p.patientId})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Patient Full Name</label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="John Doe"
                                            value={requestForm.patientName}
                                            onChange={(e) => setRequestForm({ ...requestForm, patientName: e.target.value })}
                                            className={theme.formInputGray}
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Age</label>
                                            <input
                                                type="number"
                                                required
                                                placeholder="28"
                                                value={requestForm.age}
                                                onChange={(e) => setRequestForm({ ...requestForm, age: e.target.value })}
                                                className={theme.formInputGray}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Gender</label>
                                            <select
                                                value={requestForm.gender}
                                                onChange={(e) => setRequestForm({ ...requestForm, gender: e.target.value })}
                                                className={theme.formInputGray}
                                            >
                                                <option value="Male">Male</option>
                                                <option value="Female">Female</option>
                                                <option value="Other">Other</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Select Lab Test</label>
                                <select
                                    required
                                    value={requestForm.testCode}
                                    onChange={(e) => setRequestForm({ ...requestForm, testCode: e.target.value })}
                                    className={`${theme.formInputGray} font-medium`}
                                >
                                    <option value="">-- Choose Lab Test --</option>
                                    {catalog.map(t => (
                                        <option key={t.code} value={t.code}>
                                            {t.name} (₹{t.price})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Referral Doctor</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Dr. Ramesh Gupta"
                                    value={requestForm.doctorName}
                                    onChange={(e) => setRequestForm({ ...requestForm, doctorName: e.target.value })}
                                    className={theme.formInputGray}
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2 border-t mt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowRequestModal(false)}
                                    className={theme.btnCancel}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className={theme.btnPrimary}
                                >
                                    Create Request Order
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL: ENTER TEST RESULTS */}
            {showResultModal && activeRequest && (
                <div className={theme.modalOverlay}>
                    <div className={theme.modalContent}>
                        <div className={theme.modalHeader}>
                            <h3 className={theme.modalTitle}>Enter Test Result Values</h3>
                            <button onClick={() => setShowResultModal(false)} className={theme.modalCloseBtn}>&times;</button>
                        </div>
                        <form onSubmit={handleSaveResult} className="p-6 space-y-4 overflow-y-auto max-h-[80vh]">
                            {(() => {
                                const details = catalog.find(c => c.code === activeRequest.testCode) || {};
                                const hasSubTests = details.subTests && details.subTests.length > 0;
                                return (
                                    <>
                                        <div className="bg-blue-50 border border-blue-100 rounded p-4 text-xs text-blue-900 space-y-1">
                                            <div>Patient: <b>{activeRequest.patientName}</b></div>
                                            <div>Test: <b>{activeRequest.testName}</b></div>
                                            {!hasSubTests && (
                                                <>
                                                    <div>Ref Range: <b>{details.refRange || "-"} {details.unit === "-" ? "" : details.unit}</b></div>
                                                    <div>Sample Required: <b>{details.sample || "-"}</b></div>
                                                </>
                                            )}
                                        </div>

                                        {hasSubTests ? (
                                            <div className="space-y-3">
                                                <div className="text-xs font-bold text-gray-700 uppercase border-b pb-2">Group Test Sub-Results</div>
                                                {details.subTests.map((sub, i) => (
                                                    <div key={i} className="flex flex-col gap-1">
                                                        <label className="block text-xs font-semibold text-gray-600">
                                                            {sub.name} <span className="text-gray-400 font-normal ml-1">({sub.refRange || "-"} {sub.unit === "-" ? "" : sub.unit})</span>
                                                        </label>
                                                        <input
                                                            type="text"
                                                            required
                                                            placeholder="Enter value"
                                                            value={resultForm.subValues[sub.name] || ""}
                                                            onChange={(e) => setResultForm({
                                                                ...resultForm,
                                                                subValues: { ...resultForm.subValues, [sub.name]: e.target.value }
                                                            })}
                                                            className={`${theme.formInputGray} font-bold`}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div>
                                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Observed Value ({
                                                    details.unit || "-"
                                                })</label>
                                                <input
                                                    type="text"
                                                    required
                                                    autoFocus
                                                    placeholder="e.g. 14.2 or Negative"
                                                    value={resultForm.value}
                                                    onChange={(e) => setResultForm({ ...resultForm, value: e.target.value })}
                                                    className={`${theme.formInputGray} text-base font-bold`}
                                                />
                                            </div>
                                        )}
                                    </>
                                );
                            })()}

                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Technician / Doctor Notes</label>
                                <textarea
                                    placeholder="Additional observations or remarks..."
                                    rows={3}
                                    value={resultForm.notes}
                                    onChange={(e) => setResultForm({ ...resultForm, notes: e.target.value })}
                                    className={theme.formTextarea}
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2 border-t mt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowResultModal(false)}
                                    className={theme.btnCancel}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className={theme.btnPrimary}
                                >
                                    Save Results & Approve
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* POPUP: PRINT PREVIEW MEDICAL LAB REPORT */}
            {activePrintRequest && (
                <div className={`${theme.modalOverlay} overflow-y-auto`}>
                    <div className={theme.modalContent}>
                        {/* Action Bar */}
                        <div className={theme.modalHeader + " bg-gray-900 text-white no-print"}>
                            <h3 className="font-semibold text-sm flex items-center gap-2">
                                <FiFileText /> Diagnostic Report Preview
                            </h3>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => window.print()}
                                    className={theme.btnPrimary}
                                >
                                    <FiPrinter /> Print Report
                                </button>
                                <button
                                    onClick={() => setActivePrintRequest(null)}
                                    className={theme.btnCancel + " text-white hover:text-gray-200"}
                                >
                                    Close
                                </button>
                            </div>
                        </div>

                        {/* Diagnostic Report Page Markup */}
                        <div id="lab-report-print-area" className="p-8 space-y-6 text-gray-800 bg-white min-h-[500px]">
                            {/* Report Header */}
                            <div className="flex justify-between items-start border-b-2 border-[#2e37a4] pb-5">
                                <div>
                                    <h1 className="text-xl font-extrabold text-blue-900 tracking-tight uppercase">A to Z Hospital & Diagnostics</h1>
                                    <p className="text-[10px] text-gray-500 mt-1">
                                        100 Feet Ring Road, JP Nagar 2nd Phase, Bengaluru - 560078<br />
                                        Phone: +91 80 4321 8765 | Email: lab@atozclinic.com
                                    </p>
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-bold text-gray-800">CLINICAL BIOCHEMISTRY & HAEMATOLOGY</div>
                                    <div className="text-[10px] text-gray-500 mt-1">Accredited Lab Center | ISO 9001:2015</div>
                                </div>
                            </div>

                            {/* Patient details block */}
                            <div className="grid grid-cols-2 gap-y-2 gap-x-6 text-xs bg-gray-50 p-4 border border-gray-200 rounded">
                                <div>Patient Name: <b className="text-gray-900">{activePrintRequest.patientName}</b></div>
                                <div>Lab Request ID: <b className="text-gray-900">{activePrintRequest.id}</b></div>
                                <div>Age / Gender: <b className="text-gray-900">{activePrintRequest.age} yrs / {activePrintRequest.gender}</b></div>
                                <div>Date & Time: <b className="text-gray-900">{formatDate(activePrintRequest.completedDate)}</b></div>
                                <div>Referral Doctor: <b className="text-gray-900">{activePrintRequest.doctorName}</b></div>
                                <div>Sample Source: <b className="text-gray-900">{activePrintRequest.sample}</b></div>
                            </div>

                            {/* Results table */}
                            <div className="pt-4 space-y-4">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600 border-b pb-1">Test Parameter Analysis</h3>
                                <table className="min-w-full text-xs text-gray-700 border-collapse">
                                    <thead className={theme.thead}>
                                        <tr>
                                            <th className="py-2 px-3 text-left">Test Description</th>
                                            <th className="py-2 px-3 text-center">Observed Value</th>
                                            <th className="py-2 px-3 text-center">Biological Reference Range</th>
                                            <th className="py-2 px-3 text-center">Interpretation Flag</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr className="border-b border-gray-100 font-semibold text-gray-900">
                                            <td className="py-3 text-left">{activePrintRequest.testName} {activePrintRequest.subResults && activePrintRequest.subResults.length > 0 ? "(Group)" : ""}</td>
                                            <td className="py-3 text-center text-sm font-bold">{activePrintRequest.resultValue || "-"}</td>
                                            <td className="py-3 text-center text-gray-500">{(catalog.find(c => c.code === activePrintRequest.testCode) || {}).refRange || "-"}</td>
                                            <td className="py-3 text-center">
                                                {activePrintRequest.resultFlag ? (
                                                <span className={
                                                    activePrintRequest.resultFlag === "High" ? "text-red-700 bg-red-50 border px-2 py-0.5 rounded font-bold" :
                                                        activePrintRequest.resultFlag === "Low" ? "text-[#252c80] bg-blue-50 border px-2 py-0.5 rounded font-bold" :
                                                            "text-green-700 bg-green-50 border px-2 py-0.5 rounded font-bold"
                                                }>
                                                    {activePrintRequest.resultFlag}
                                                </span>
                                                ) : "-"}
                                            </td>
                                        </tr>
                                        {activePrintRequest.subResults && activePrintRequest.subResults.length > 0 && activePrintRequest.subResults.map((sub, i) => (
                                        <tr key={i} className="border-b border-gray-50 text-gray-700">
                                            <td className="py-2 pl-6 text-left flex items-center gap-2">
                                                <div className="w-1 h-1 rounded-full bg-gray-400"></div>
                                                {sub.name}
                                            </td>
                                            <td className="py-2 text-center text-sm font-bold">{sub.value || "-"}</td>
                                            <td className="py-2 text-center text-gray-500">{sub.refRange || "-"} {sub.unit === "-" ? "" : sub.unit || ""}</td>
                                            <td className="py-2 text-center">
                                                {sub.flag ? (
                                                <span className={
                                                    sub.flag === "High" ? "text-red-700 bg-red-50 border px-1.5 py-0.5 rounded text-[10px] font-bold" :
                                                        sub.flag === "Low" ? "text-[#252c80] bg-blue-50 border px-1.5 py-0.5 rounded text-[10px] font-bold" :
                                                            "text-green-700 bg-green-50 border px-1.5 py-0.5 rounded text-[10px] font-bold"
                                                }>
                                                    {sub.flag}
                                                </span>
                                                ) : "-"}
                                            </td>
                                        </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Notes */}
                            {activePrintRequest.notes && (
                                <div className="border border-gray-100 p-3 bg-gray-50/50 rounded mt-6">
                                    <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Analysis Notes / Remarks:</h4>
                                    <p className="text-xs text-gray-700 mt-1 italic">"{activePrintRequest.notes}"</p>
                                </div>
                            )}

                            {/* Signatures */}
                            <div className="pt-16 flex justify-between items-center text-xs">
                                <div className="text-center">
                                    <div className="w-32 border-b border-gray-400 mx-auto mb-1"></div>
                                    <div className="font-bold text-gray-700">Lab Technician</div>
                                    <div className="text-[9px] text-gray-400">Authorized Signature</div>
                                </div>
                                <div className="text-center">
                                    <div className="w-32 border-b border-gray-400 mx-auto mb-1"></div>
                                    <div className="font-bold text-gray-700">Dr. Ananya Murthy, MD</div>
                                    <div className="text-[9px] text-gray-400">Consultant Pathologist</div>
                                </div>
                            </div>
                        </div>

                        {/* Print Stylesheet Hook */}
                        <style>{`
              @media print {
                body * {
                  visibility: hidden;
                }
                #lab-report-print-area, #lab-report-print-area * {
                  visibility: visible;
                }
                #lab-report-print-area {
                  position: absolute;
                  left: 0;
                  top: 0;
                  width: 100%;
                  padding: 0;
                  margin: 0;
                }
                .no-print {
                  display: none !important;
                }
              }
            `}</style>
                    </div>
                </div>
            )}
        </div>
    );
}