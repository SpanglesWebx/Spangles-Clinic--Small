
// import React, { useEffect, useState } from "react";
import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  FiArrowLeft,
  FiUser,
  FiActivity,
  FiThermometer,
  FiHeart,
  FiDroplet,
  FiEye,
  FiX,
  FiEdit3,
  FiCalendar,
  FiPrinter,
} from "react-icons/fi";
import { FaHistory } from "react-icons/fa";
import { TbRulerMeasure2, TbStethoscope, TbSettingsPlus, TbMedicineSyrup, TbReportAnalytics } from "react-icons/tb";
import { GiWeightScale } from "react-icons/gi";
import { CiCalendar } from "react-icons/ci";
import { MdOutlineSick } from "react-icons/md";
import { GrTest, GrNotes } from "react-icons/gr";
import { BsPrescription2, BsCloudMoonFill, BsCapsule } from "react-icons/bs";
import { HiTrash, HiOutlinePencilAlt } from "react-icons/hi";
import { LuSyringe, LuSunrise, LuSun, LuSunset, LuScan } from "react-icons/lu";
import { IoIosArrowDown, IoIosArrowForward, IoIosArrowBack } from "react-icons/io";
import { theme } from "../../styles/theme";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

export default function ViewOPDoctor() {

  const [activeTab, setActiveTab] = useState("Prescription");

  const [diagnosisList, setDiagnosisList] = useState([]);
  const [labList, setLabList] = useState([]);
  const [scanList, setScanList] = useState([]);
  const [prescriptionList, setPrescriptionList] = useState([]);

  const [inputNotes, setInputNotes] = useState("");


  const [prevVisitsOpen, setPrevVisitsOpen] = useState(false);

  const [allLabResultsModalOpen, setAllLabResultsModalOpen] = useState(false);
  const [activeReportRequest, setActiveReportRequest] = useState(null);

  const { id: patientId } = useParams();
  const nav = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [appt, setAppt] = useState(null);
  const [loading, setLoading] = useState(true);

  const [editingDiagId, setEditingDiagId] = useState(null);
  const [editingLabId, setEditingLabId] = useState(null);
  const [editingScanId, setEditingScanId] = useState(null);


  const [draftDiagnosis, setDraftDiagnosis] = useState(null);
  const [draftLabTests, setDraftLabTests] = useState(null);
  const [draftScanTests, setDraftScanTests] = useState(null);
  const [draftPrescriptions, setDraftPrescriptions] = useState([]);
  const [nextVisitDate, setNextVisitDate] = useState("");
  const [nextVisitNotes, setNextVisitNotes] = useState("");

  const [currentVisitIndex, setCurrentVisitIndex] = useState(0);
  // OP/IP toggle
  const [patientType, setPatientType] = useState("OP");

  const [vitals, setVitals] = useState({
    temperatureValue: "",
    temperatureUnit: "F",
    pulseRate: "",
    bloodPressure: "",
    heightValue: "",
    weightValue: "",
    symptoms: [],
  });

  const [vitalsModalOpen, setVitalsModalOpen] = useState(false);
  const [tempVitals, setTempVitals] = useState({
    temperatureValue: "",
    temperatureUnit: "F",
    pulseRate: "",
    bloodPressure: "",
    heightValue: "",
    weightValue: "",
  });

  // const [activeTab, setActiveTab] = useState("Diagnosis");
  const [tabContent, setTabContent] = useState({
    Diagnosis: "",
    "Lab Testing": "",
    Prescription: "",
    Reports: "",
    Services: "",
  });

  // Diagnosis UI state
  const DIAG_TYPES = [
    "Clinical Diagnosis",
    "Provisional Diagnosis",
    "Laboratory Diagnosis",
    "Radiological Diagnosis",
    "Histopathological Diagnosis",
    "Retrospective Diagnosis",
  ];
  const LAB_TESTS = [
    "Complete Blood Count (CBC)",
    "Basic Metabolic Panel",
    "Liver Function tests",
    "Lipid Panel",
    "Thyroid Function tests",
  ];

  const SCAN_TESTS = [
    { name: "Chest X-Ray PA View", department: "Radiology", code: "SCAN-RAD-001", price: 400 },
    { name: "Chest X-Ray Lateral", department: "Radiology", code: "SCAN-RAD-002", price: 450 },
    { name: "Abdomen X-Ray", department: "Radiology", code: "SCAN-RAD-003", price: 350 },
    { name: "Pelvis X-Ray", department: "Radiology", code: "SCAN-RAD-004", price: 350 },
    { name: "Lumbar Spine", department: "Radiology", code: "SCAN-RAD-005", price: 500 },
    { name: "Cervical Spine", department: "Radiology", code: "SCAN-RAD-006", price: 450 },
    { name: "Abdomen Ultrasound", department: "Ultrasound", code: "SCAN-USG-001", price: 1200 },
    { name: "Obstetric Ultrasound", department: "Ultrasound", code: "SCAN-USG-002", price: 1500 },
    { name: "Thyroid Ultrasound", department: "Ultrasound", code: "SCAN-USG-003", price: 800 },
    { name: "CT Chest", department: "CT Scan", code: "SCAN-CT-001", price: 3500 },
    { name: "CT Abdomen & Pelvis", department: "CT Scan", code: "SCAN-CT-002", price: 4000 },
    { name: "MRI Brain", department: "MRI", code: "SCAN-MRI-001", price: 5000 },
    { name: "MRI Spine", department: "MRI", code: "SCAN-MRI-002", price: 5500 },
  ];

  const SCAN_DEPARTMENTS = ["Radiology", "Ultrasound", "CT Scan", "MRI"];
  const [scanDepartments, setScanDepartments] = useState(SCAN_DEPARTMENTS);
  const [fullLabCatalog, setFullLabCatalog] = useState([]);
  const [fullScanCatalog, setFullScanCatalog] = useState([]);
  const [scanDepartment, setScanDepartment] = useState("");
  const [newScanName, setNewScanName] = useState("");
  const [newScanCode, setNewScanCode] = useState("");
  const [newScanDepartment, setNewScanDepartment] = useState("");
  const [newScanPrice, setNewScanPrice] = useState("");
  const [newScanNotes, setNewScanNotes] = useState("");

  useEffect(() => {
    const loadLabCatalog = async () => {
      try {
        const res = await fetch(`${API}/api/lab-catalog`);
        if (res.ok) {
          const data = await res.json();
          setFullLabCatalog(data || []);
        }
      } catch (err) {
        console.error("Failed to load lab catalog:", err);
      }
    };

    const loadScanCatalog = async () => {
      try {
        const res = await fetch(`${API}/api/scans/catalog`);
        if (res.ok) {
          const data = await res.json();
          setFullScanCatalog(data.data || data || []);
        }
      } catch (err) {
        console.error("Failed to load scan catalog:", err);
      }
    };

    const loadDepartments = async () => {
      try {
        const res = await fetch(`${API}/api/doctor-departments`);
        if (!res.ok) throw new Error("Failed to load departments");
        const data = await res.json();
        const active = Array.isArray(data)
          ? data
            .filter((item) => item.status === "Active" || !item.status)
            .map((item) => item.name)
            .filter(Boolean)
          : [];
        if (active.length) {
          setScanDepartments(active);
          if (!newScanDepartment && active.length) setNewScanDepartment(active[0]);
        }
      } catch {
        setScanDepartments(SCAN_DEPARTMENTS);
      }
    };

    loadDepartments();
    loadLabCatalog();
    loadScanCatalog();
  }, []);

  const DOSE_OPTIONS = [
    { value: "", label: "-" },
    { value: "0.5", label: "½ (Half tablet)" },
    { value: "1", label: "1 (One tablet)" },
    { value: "1.5", label: "1½ (One and a half tablet)" },
    { value: "2", label: "2 (two tablet)" },
  ];
  const [diagTypeOpen, setDiagTypeOpen] = useState(false);


  const prevPanelRef = useRef(null);

  const diagDropdownRef = useRef(null);
  const labDropdownRef = useRef(null);
  const timingDropdownRef = useRef(null);
  const doseRoutineDropdownRef = useRef(null);

  const [selectedDiagType, setSelectedDiagType] = useState("");
  const [diagNotes, setDiagNotes] = useState("");
  // const [diagnosisList, setDiagnosisList] = useState([]); // ordered list from DB
  const [editDiagOpen, setEditDiagOpen] = useState(false);
  const [editDiag, setEditDiag] = useState({ _id: "", type: "", notes: "" });
  const [editDiagTypeOpen, setEditDiagTypeOpen] = useState(false);
  const [editDiagSearch, setEditDiagSearch] = useState("");
  const [deleteDiagOpen, setDeleteDiagOpen] = useState(false);
  const [deleteDiagId, setDeleteDiagId] = useState(null);


  // Lab Testing UI state
  const [labOpen, setLabOpen] = useState(false);
  const [labSearch, setLabSearch] = useState("");
  const [labTypeOpen, setLabTypeOpen] = useState(false); // for dropdown if you want
  const [selectedLabTest, setSelectedLabTest] = useState("");
  const [labNotes, setLabNotes] = useState("");
  // const [labList, setLabList] = useState([]); // appointment.labTests
  const [editLabOpen, setEditLabOpen] = useState(false);
  const [editLab, setEditLab] = useState({ _id: "", testName: "", notes: "" });
  const [editLabTypeOpen, setEditLabTypeOpen] = useState(false);
  const [editLabSearch, setEditLabSearch] = useState("");
  const [deleteLabOpen, setDeleteLabOpen] = useState(false);
  const [deleteLabIdLocal, setDeleteLabIdLocal] = useState(null);

  // Scan Testing UI state
  const [scanOpen, setScanOpen] = useState(false);
  const [scanSearch, setScanSearch] = useState("");
  const [selectedScanTest, setSelectedScanTest] = useState(null);
  const [scanNotes, setScanNotes] = useState("");
  const [editScanOpen, setEditScanOpen] = useState(false);
  const [editScan, setEditScan] = useState({ _id: "", scanName: "", department: "", code: "", price: "", notes: "" });
  const [editScanTypeOpen, setEditScanTypeOpen] = useState(false);
  const [editScanSearch, setEditScanSearch] = useState("");
  const [deleteScanOpen, setDeleteScanOpen] = useState(false);
  const [deleteScanIdLocal, setDeleteScanIdLocal] = useState(null);



  const [prescCategory, setPrescCategory] = useState("Tablet");
  const [medicineName, setMedicineName] = useState("");

  const [durationValue, setDurationValue] = useState("");
  const [durationUnit, setDurationUnit] = useState("");
  const [doseRoutine, setDoseRoutine] = useState("");
  const [customOn, setCustomOn] = useState(false);
  const [isStatEnabled, setIsStatEnabled] = useState(false);
  const [viewMoreOpen, setViewMoreOpen] = useState(false);
  const [viewMoreSearch, setViewMoreSearch] = useState("");
  const [viewMoreScansOpen, setViewMoreScansOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState('success');
  const [viewMoreScanSearch, setViewMoreScanSearch] = useState("");
  const [selectedLabCategory, setSelectedLabCategory] = useState("All");
  const [customPreset, setCustomPreset] = useState("");
  const [doseMorning, setDoseMorning] = useState("");
  const [doseAfternoon, setDoseAfternoon] = useState("");
  const [doseEvening, setDoseEvening] = useState("");
  const [doseNight, setDoseNight] = useState("");
  // const [prescriptionList, setPrescriptionList] = useState([]);
  const [timingOpen, setTimingOpen] = useState(false);
  const [doseRoutineOpen, setDoseRoutineOpen] = useState(false);

  // 🔹 Medicine Autocomplete States
  const [allMedicines, setAllMedicines] = useState([]);
  const [medicineSuggestions, setMedicineSuggestions] = useState([]);
  const [showMedicineSuggestions, setShowMedicineSuggestions] = useState(false);
  const medicineDropdownRef = useRef(null);

  // Edit / Delete state for prescriptions
  const [editPrescOpen, setEditPrescOpen] = useState(false);
  const [editPresc, setEditPresc] = useState({
    _id: "",
    category: "Tablet",
    medicineName: "",
    strength: "",
    duration: "",
    routine: "",
    custom: null,
  });
  const [deletePrescId, setDeletePrescId] = useState(null);
  const [deletePrescOpen, setDeletePrescOpen] = useState(false);
  const [editTimingOpen, setEditTimingOpen] = useState(false);
  const [editRoutineOpen, setEditRoutineOpen] = useState(false);


  // Services state
  const [serviceName, setServiceName] = useState("");
  const [serviceFee, setServiceFee] = useState("");
  const [serviceList, setServiceList] = useState([]);
  // const [editServiceOpen, setEditServiceOpen] = useState(false);
  // const [editService, setEditService] = useState({ _id: "", serviceName: "", fee: "" });
  const [deleteServiceOpen, setDeleteServiceOpen] = useState(false);
  const [deleteServiceId, setDeleteServiceId] = useState(null);
  const [editServiceOpen, setEditServiceOpen] = useState(false);
  const [editService, setEditService] = useState(null);
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [fullPatient, setFullPatient] = useState(null);
  const [patientLoading, setPatientLoading] = useState(false);
  const [selectedModalVisitId, setSelectedModalVisitId] = useState(null);
  const [saveModal, setSaveModal] = useState({ isOpen: false, type: '', message: '' });

  const openPatientModal = async () => {
    setPatientModalOpen(true);
    setPatientLoading(true);
    setFullPatient(null); // Clear previous data
    try {
      const res = await fetch(`${API}/api/patients/${appt.patient.patientId}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to fetch patient");
      }

      setFullPatient(data);
    } catch (err) {
      console.error("Fetch patient info error:", err);
      setFullPatient(null);
    } finally {
      setPatientLoading(false);
    }
  };

  const handlePatientTypeChange = async (type) => {
    const formattedType = type === "IP" ? "In Patient" : "Out Patient";
    setPatientType(type);

    try {
      const res = await fetch(`${API}/api/appointments/${appt._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient: { ...appt.patient, patientType: formattedType }
        })
      });

      if (!res.ok) throw new Error("Failed to save patient type");

      // Removed automatic navigation as per request. Selection is now saved while staying on page.
    } catch (err) {
      console.error("Save patient type error:", err);
      alert("Error saving patient type selection.");
    }
  };






  const getCategoryIcon = (category) => {
    if (!category) return <BsCapsule />;

    if (/tablet|cap/i.test(category)) return <BsCapsule />;
    if (/syrup|syp|oral|liquid/i.test(category)) return <TbMedicineSyrup />;
    if (/injection|inj|vial|amp/i.test(category)) return <LuSyringe />;

    return <BsCapsule />;
  };

  const formatTime = (iso) => {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return "";
    }
  };

  const calculateAge = (dob) => {
    if (!dob) return "-";
    const birth = new Date(dob);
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
  };




  const [reportList, setReportList] = useState([]);

  const groupClinicalByTime = (diagnosis, labs, scans, prescriptions) => {
    const groups = {};
    const drafts = { diagnosis: [], labs: [], scans: [], prescriptions: [] };

    // helper to normalize to minute
    const normalize = (t) => {
      const d = new Date(t);
      d.setSeconds(0, 0);
      return d.toISOString();
    };

    // Diagnosis
    (diagnosis || []).forEach(d => {
      if (d.uploadedTime) {
        const key = normalize(d.uploadedTime);
        if (!groups[key]) groups[key] = { diagnosis: [], labs: [], scans: [], prescriptions: [] };
        groups[key].diagnosis.push(d);
      } else {
        drafts.diagnosis.push(d);
      }
    });

    // Lab
    (labs || []).forEach(l => {
      if (l.uploadedTime) {
        const key = normalize(l.uploadedTime);
        if (!groups[key]) groups[key] = { diagnosis: [], labs: [], scans: [], prescriptions: [] };
        groups[key].labs.push(l);
      } else {
        drafts.labs.push(l);
      }
    });

    // Scans
    (scans || []).forEach(s => {
      if (s.uploadedTime) {
        const key = normalize(s.uploadedTime);
        if (!groups[key]) groups[key] = { diagnosis: [], labs: [], scans: [], prescriptions: [] };
        groups[key].scans.push(s);
      } else {
        drafts.scans.push(s);
      }
    });

    // Prescription
    (prescriptions || []).forEach(p => {
      if (p.uploadedTime) {
        const key = normalize(p.uploadedTime);
        if (!groups[key]) groups[key] = { diagnosis: [], labs: [], scans: [], prescriptions: [] };
        groups[key].prescriptions.push(p);
      } else {
        drafts.prescriptions.push(p);
      }
    });

    const saved = Object.entries(groups)
      .sort(([a], [b]) => new Date(a) - new Date(b))
      .map(([time, data]) => ({
        time,
        ...data,
      }));

    return { saved, drafts };
  };


  const [viewAllOpen, setViewAllOpen] = useState(false);

  const openVisitFromList = (visit) => {
    setAppt(visit);
    setDiagnosisList(visit.diagnosis || []);
    // If vitals or patientType should update live:
    const v = visit.vitals || {};
    setVitals({
      temperatureValue: v.temperatureValue || "",
      temperatureUnit: v.temperatureUnit || "F",
      pulseRate: v.pulseRate || "",
      bloodPressure: v.bloodPressure || "",
      heightValue: v.heightValue || "",
      weightValue: v.weightValue || "",
      symptoms: v.symptoms || [],
    });
    const dbType = visit.patient?.patientType;
    setPatientType(dbType === "In Patient" ? "IP" : "OP");

    setViewAllOpen(false);
  };

  useEffect(() => {
    if (!patientId) return;
    loadPatientAppointments(patientId);
  }, [patientId]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (diagDropdownRef.current && !diagDropdownRef.current.contains(e.target)) {
        setDiagTypeOpen(false);
      }

      if (labDropdownRef.current && !labDropdownRef.current.contains(e.target)) {
        setLabOpen(false);
      }

      if (timingDropdownRef.current && !timingDropdownRef.current.contains(e.target)) {
        setTimingOpen(false);
      }

      if (
        doseRoutineDropdownRef.current &&
        !doseRoutineDropdownRef.current.contains(e.target)
      ) {
        setDoseRoutineOpen(false);
      }

      if (medicineDropdownRef.current && !medicineDropdownRef.current.contains(e.target)) {
        setShowMedicineSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);


  useEffect(() => {
    // -------- DIAGNOSIS --------
    if (activeTab === "Diagnosis") {
      if (draftDiagnosis) {
        setInputNotes(draftDiagnosis.type || "");
      } else {
        setInputNotes("");
      }
    }

    // -------- LAB TESTING --------
    if (activeTab === "Lab Testing") {
      if (draftLabTests) {
        setInputNotes(draftLabTests.testName || "");
      } else {
        setInputNotes("");
      }
    }

    // -------- RESET --------
    if (activeTab !== "Diagnosis" && activeTab !== "Lab Testing") {
      setInputNotes("");
    }
  }, [activeTab]);


  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (
        prevVisitsOpen &&
        prevPanelRef.current &&
        !prevPanelRef.current.contains(e.target)
      ) {
        setPrevVisitsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [prevVisitsOpen]);


  useEffect(() => {
    // when switching visit, clear drafts
    setDraftDiagnosis(null);
    setDraftLabTests(null);
    setDraftScanTests(null);
    setDraftPrescriptions([]);
    setNextVisitDate("");
    setNextVisitNotes("");
    setActiveTab("Prescription");
    setInputNotes("");
    setEditingDiagId(null);
    setEditingLabId(null);
  }, [appt?._id]);


  const loadPatientAppointments = async (pid) => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/opdoctor/patient/${encodeURIComponent(pid)}`);
      const list = await res.json();
      setAppointments(list || []);

      if (list && list.length > 0) {
        setAppointments(list);

        // --- Prioritize the selected appointment if apptId is in URL ---
        const searchParams = new URLSearchParams(window.location.search);
        const apptId = searchParams.get("apptId");

        let initialAppt = list[0];
        let initialIndex = 0;

        if (apptId) {
          const found = list.find((a) => String(a._id) === String(apptId));
          if (found) {
            initialAppt = found;
            initialIndex = list.indexOf(found);
          }
        }

        setAppt(initialAppt);
        setCurrentVisitIndex(initialIndex);

        // Load OP/IP toggle from DB patient.patientType
        const dbType = initialAppt.patient?.patientType;
        setPatientType(dbType === "In Patient" ? "IP" : "OP");

        const v = initialAppt.vitals || {};
        setVitals({
          temperatureValue: v.temperatureValue || "",
          temperatureUnit: v.temperatureUnit || "F",
          pulseRate: v.pulseRate || "",
          bloodPressure: v.bloodPressure || "",
          heightValue: v.heightValue || "",
          weightValue: v.weightValue || "",
          symptoms: v.symptoms || [],
        });

        // Diagnosis list from DB (if any)
        setDiagnosisList(initialAppt.diagnosis || []);
        setLabList(initialAppt.labTests || []);
        setScanList(initialAppt.scans || []);
        setPrescriptionList(initialAppt.prescriptions || []);
        setReportList(initialAppt.reports || []);
        setServiceList(initialAppt.services || []);

        // --- Update status to "On Consultation" when doctor opens the view ---
        if (
          initialAppt.status !== "Consulted" &&
          initialAppt.status !== "On Consultation"
        ) {
          try {
            await fetch(`${API}/api/appointments/${initialAppt._id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: "On Consultation" }),
            });
            // Update local appt state
            setAppt((prev) => ({ ...prev, status: "On Consultation" }));
          } catch (err) {
            console.error("Failed to update status to On Consultation:", err);
          }
        }
      } else {
        setAppt(null);
        setDiagnosisList([]);
      }
    } catch (err) {
      console.error("Load patient appointments:", err);
      setAppt(null);
      setDiagnosisList([]);
    } finally {
      setLoading(false);
    }
  };

  // 🔹 Fetch All Medicines (Stock + Non-Stock)
  useEffect(() => {
    const fetchAllMedicines = async () => {
      try {
        const [stocksRes, nonBillRes] = await Promise.all([
          fetch(`${API}/api/stocks`),
          fetch(`${API}/api/non-bill-stocks`)
        ]);
        const stocks = await stocksRes.json();
        const nonBill = await nonBillRes.json();

        const calculateTotal = (batches = []) => batches.reduce((sum, b) => sum + (Number(b.quantity) || 0), 0);

        // Normalize and aggregate quantities
        const combined = [...stocks, ...nonBill].map(item => ({
          productName: item.productName || item.productCode || "Unknown",
          category: item.category || "Other",
          totalQty: calculateTotal(item.batches),
          stockType: item.productCode?.startsWith("PRD") ? "Billable" : "Non-Billable"
        }));

        setAllMedicines(combined);
      } catch (err) {
        console.error("Failed to fetch medicines for suggestions:", err);
      }
    };
    fetchAllMedicines();
  }, []);

  // 🔹 Filter Medicines based on Category and Input
  const handleMedicineChange = (val) => {
    setMedicineName(val);
    if (!val) {
      setMedicineSuggestions([]);
      setShowMedicineSuggestions(false);
      return;
    }

    const search = val.toLowerCase();
    const cat = prescCategory.toLowerCase(); // "tablet", "syrup", "injection"

    // Mapping for inclusive filtering
    const categoryMap = {
      tablet: ["tablet", "tab", "capsule", "cap"],
      syrup: ["syrup", "syp", "oral", "liquid", "suspension"],
      injection: ["injection", "inj", "vial", "ampoule", "iv", "im"]
    };

    const allowedTerms = categoryMap[cat] || [cat];

    const filtered = allMedicines.filter(m => {
      const nameMatch = m.productName.toLowerCase().startsWith(search);
      const mCat = (m.category || "").toLowerCase();

      // Check if the medicine category matches any of the allowed terms for the selected tab
      const categoryMatch = allowedTerms.some(term => mCat.includes(term));

      return nameMatch && categoryMatch;
    });

    setMedicineSuggestions(filtered.slice(0, 50));
    setShowMedicineSuggestions(true);
  };

  if (loading) {
    return <div className="p-8 text-gray-600">Loading...</div>;
  }
  if (!appt) {
    return (
      <div className="p-8">
        <button onClick={() => nav(-1)} className="mb-4 inline-flex items-center gap-2 text-sm text-gray-700">
          <FiArrowLeft /> Back
        </button>
        <div className="bg-white p-6 rounded ">No appointment found for patient ID: {patientId}</div>
      </div>
    );
  }

  const openVitalsModal = () => {
    setTempVitals({
      temperatureValue: vitals.temperatureValue || "",
      temperatureUnit: vitals.temperatureUnit || "F",
      pulseRate: vitals.pulseRate || "",
      bloodPressure: vitals.bloodPressure || "",
      heightValue: vitals.heightValue || "",
      weightValue: vitals.weightValue || "",
    });
    setVitalsModalOpen(true);
  };

  const handleUpdateVitals = async () => {
    try {
      const res = await fetch(`${API}/api/appointments/${appt._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vitals: tempVitals }),
      });

      if (!res.ok) throw new Error("Update failed");

      const updated = await res.json();
      setVitals(updated.vitals || tempVitals);
      setVitalsModalOpen(false);
    } catch (err) {
      console.error("Update vitals error:", err);
      alert("Failed to update vitals");
    }
  };

  const handleSave = async () => {
    try {
      const uploadedTime = new Date(); // ⭐ single save time

      const payload = {
        diagnosis: [
          ...(draftDiagnosis
            ? [{ type: draftDiagnosis.type, uploadedTime }]
            : []),
          ...diagnosisList,
        ],

        labTests: [
          ...(draftLabTests
            ? [{ testName: draftLabTests.testName, uploadedTime }]
            : []),
          ...labList,
        ],
        labDescription: appt.labDescription || "",
        scans: [
          ...(draftScanTests
            ? [{ name: draftScanTests.name, uploadedTime }]
            : []),
          ...scanList,
        ],
        prescriptions: [
          ...draftPrescriptions.map(({ _id, ...p }) => ({
            ...p,
            uploadedTime,
          })),
          ...prescriptionList,
        ],
        nextVisit: {
          date: nextVisitDate,
          notes: nextVisitNotes,
        },
        status: "Consulted", // --- Update status to Consulted on save ---
      };

      const res = await fetch(`${API}/api/appointments/${appt._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Appointment save failed");

      // --- Also save to dedicated Prescription collection ---
      if (draftPrescriptions.length > 0) {
        const prescPayload = {
          prescriptions: draftPrescriptions.map(p => ({
            appointmentId: appt._id,
            patientId: appt.patient._id,
            doctorId: appt.doctor._id,
            medicineName: p.medicineName,
            category: p.category,
            duration: p.duration,
            routine: p.routine,
            custom: p.custom,
            status: "Pending"
          }))
        };

        await fetch(`${API}/api/prescriptions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(prescPayload),
        });
      }

      const updated = await res.json();

      // ✅ refresh saved data
      setDiagnosisList(updated.diagnosis || []);
      setLabList(updated.labTests || []);
      setScanList(updated.scans || []);
      setPrescriptionList(updated.prescriptions || []);

      // ✅ clear drafts
      setDraftDiagnosis(null);
      setDraftLabTests(null);
      setDraftScanTests(null);
      setDraftPrescriptions([]);
      setNextVisitDate("");
      setNextVisitNotes("");

      setToastType('success');
      setToastMsg('Saved successfully');

      // Removed automatic navigation. Data is saved and user stays on page.
    } catch (err) {
      console.error(err);
      setToastType('error');
      setToastMsg('Save failed');
    }
  };


  const deleteDiagnosis = async (diagId) => {
    if (!confirm("Delete this diagnosis entry?")) return;
    try {
      const res = await fetch(`${API}/api/appointments/${appt._id}/diagnosis/${diagId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      const updated = await res.json();
      setDiagnosisList(updated.diagnosis || []);
    } catch (err) {
      console.error("Delete diagnosis", err);
      alert("Failed to delete");
    }
  };

  const openEditDiagnosis = (diag) => {
    setEditDiag({ _id: diag._id, type: diag.type || "", notes: diag.notes || "" });
    setEditDiagOpen(true);
  };

  const closeEditDiagnosis = () => {
    setEditDiag({ _id: "", type: "", notes: "" });
    setEditDiagTypeOpen(false);
    setEditDiagSearch("");
    setEditDiagOpen(false);
  };


  const saveEditedDiagnosis = async () => {
    if (!editDiag.type) return alert("Select diagnosis type");

    try {
      // Create updated diagnosis array (replace the edited item)
      const updated = (diagnosisList || []).map((d) =>
        String(d._id) === String(editDiag._id)
          ? { ...d, type: editDiag.type, notes: editDiag.notes, createdAt: d.createdAt || new Date() }
          : d
      );

      // Send only diagnosis field to backend (updateAppointment will merge)
      const res = await fetch(`${API}/api/appointments/${appt._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ diagnosis: updated }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Update failed");
      }

      const updatedAppt = await res.json();

      // update UI list (the controller returns the whole appointment doc)
      setDiagnosisList(updatedAppt.diagnosis || updated);

      closeEditDiagnosis();
    } catch (err) {
      console.error("Save edited diagnosis error:", err);
      alert("Failed to save diagnosis");
    }
  };

  const confirmDeleteDiagnosis = async () => {
    if (!deleteDiagId) return;
    try {
      const res = await fetch(`${API}/api/appointments/${appt._id}/diagnosis/${deleteDiagId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Delete failed");
      }
      const updated = await res.json(); // { diagnosis: [...] }
      setDiagnosisList(updated.diagnosis || []);
      // close modal + clear id
      setDeleteDiagOpen(false);
      setDeleteDiagId(null);
    } catch (err) {
      console.error("Delete diagnosis error:", err);
      alert("Failed to delete");
    }
  };


  const openEditLabTest = (lab) => {
    setEditLab({ _id: lab._id, testName: lab.testName || "", notes: lab.notes || "" });
    setEditLabOpen(true);
  };

  const closeEditLabTest = () => {
    setEditLab({ _id: "", testName: "", notes: "" });
    setEditLabTypeOpen(false);
    setEditLabSearch("");
    setEditLabOpen(false);
  };


  const saveEditedLabTest = async () => {
    if (!editLab.testName) return alert("Select a test");
    try {
      const updatedArray = (labList || []).map((l) =>
        String(l._id) === String(editLab._id) ? { ...l, testName: editLab.testName, notes: editLab.notes, createdAt: l.createdAt || new Date() } : l
      );

      const res = await fetch(`${API}/api/appointments/${appt._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ labTests: updatedArray }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Update failed");
      }
      const updatedAppt = await res.json();
      setLabList(updatedAppt.labTests || updatedArray);
      closeEditLabTest();
    } catch (err) {
      console.error("Save edited lab error:", err);
      alert("Failed to save lab test");
    }
  };

  const confirmDeleteLabTest = async () => {
    if (!deleteLabIdLocal) return;
    try {
      const res = await fetch(`${API}/api/appointments/${appt._id}/lab/${deleteLabIdLocal}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Delete failed");
      }
      const updated = await res.json();
      setLabList(updated.labTests || []);
      setDeleteLabOpen(false);
      setDeleteLabIdLocal(null);
    } catch (err) {
      console.error("Delete lab error:", err);
      alert("Failed to delete lab test");
    }
  };

  const resetLabInputs = () => {
    setSelectedLabTest("");
    setLabNotes("");
    setLabTypeOpen(false);
  };

  const resetPrescriptionInputs = () => {
    setPrescCategory("Tablet");
    setMedicineName("");

    setDurationValue("");
    setDurationUnit("");
    setDoseRoutine("");
    setCustomOn(false);
    setCustomPreset("");
    setDoseMorning("");
    setDoseAfternoon("");
    setDoseEvening("");
    setDoseNight("");
  };

  const isTypingNewDiagnosis = activeTab === "Diagnosis" && inputNotes && !editingDiagId;
  const isEditingExisting = activeTab === "Diagnosis" && editingDiagId;

  const combinedDiagnosis = [
    ...(draftDiagnosis && !isTypingNewDiagnosis ? [draftDiagnosis] : []),
    ...(isTypingNewDiagnosis ? [{ type: inputNotes }] : []),
    ...diagnosisList.map(d => (d._id === editingDiagId && isEditingExisting ? { ...d, type: inputNotes } : d)),
  ];

  const combinedLabTests = [
    ...(draftLabTests ? [draftLabTests] : []),
    ...labList,
  ];

  const combinedScans = [
    ...(draftScanTests ? [draftScanTests] : []),
    ...scanList,
  ];

  const combinedPrescriptions = [...draftPrescriptions, ...prescriptionList];




  const addPrescription = async () => {
    if (!medicineName) return alert("Enter medicine name");

    const payload = {
      category: prescCategory,
      medicineName,
      duration: {
        days: durationValue,
        timing: durationUnit
      },
      routine: doseRoutine,
      custom: customOn ? {
        morning: doseMorning,
        afternoon: doseAfternoon,
        evening: doseEvening,
        night: doseNight
      } : null
    };

    try {
      setDraftPrescriptions(prev => [
        {
          category: prescCategory,
          medicineName,
          duration: {
            days: durationValue,
            timing: durationUnit,
          },
          routine: doseRoutine,
          custom: customOn
            ? {
              morning: doseMorning,
              afternoon: doseAfternoon,
              evening: doseEvening,
              night: doseNight,
            }
            : null,
        },
        ...prev,
      ]);


      resetPrescriptionInputs();

    } catch (err) {
      console.error("addPrescription error:", err);
      alert("Failed to add prescription");
    }
  };


  const deletePrescriptionFrontend = async (prescId) => {
    if (!confirm("Delete this prescription?")) return;
    try {
      const res = await fetch(`${API}/api/appointments/${appt._id}/prescription/${prescId}`, {
        method: "DELETE"
      });
      if (!res.ok) throw new Error("Delete failed");
      const updated = await res.json();
      setPrescriptionList(updated.prescriptions || []);
    } catch (err) {
      console.error("deletePrescription error:", err);
      alert("Failed to delete prescription");
    }
  };

  // open Edit modal populated with record
  const openEditPrescription = (p) => {
    // normalize duration
    let days = "";
    let timing = "";

    if (typeof p.duration === "string") {
      // backward compatibility
      const parts = p.duration.split("(");
      days = parts[0]?.replace(/\D/g, "") || "";
      timing = parts[1]?.replace(")", "") || "";
    } else if (p.duration && typeof p.duration === "object") {
      days = p.duration.days || "";
      timing = p.duration.timing || "";
    }

    setEditPresc({
      _id: p._id,
      category: p.category || "Tablet",
      medicineName: p.medicineName || "",
      strength: p.strength || "",
      duration: { days, timing },
      routine: p.routine || "",
      custom: p.custom || null,
    });

    setEditPrescOpen(true);
  };

  // close edit
  const closeEditPrescription = () => {
    setEditPresc({
      _id: "",
      category: "Tablet",
      medicineName: "",
      strength: "",
      duration: "",
      routine: "",
      custom: null,
    });
    setEditPrescOpen(false);
  };

  // save edited prescription
  const saveEditedPrescription = async () => {
    if (!editPresc.medicineName) return alert("Enter medicine name");

    try {
      const payload = {
        category: editPresc.category,
        medicineName: editPresc.medicineName,
        strength: editPresc.strength,
        duration: {
          days: editPresc.duration?.days || "",
          timing: editPresc.duration?.timing || ""
        },
        routine: editPresc.routine,
        custom: editPresc.custom,
      };

      const res = await fetch(`${API}/api/appointments/${appt._id}/prescription/${editPresc._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Failed to update prescription");
      }
      const updated = await res.json(); // { prescriptions: [...] }
      setPrescriptionList(updated.prescriptions || []);
      closeEditPrescription();
    } catch (err) {
      console.error("saveEditedPrescription error:", err);
      alert("Failed to save prescription");
    }
  };

  // open delete modal
  const openDeletePrescription = (prescId) => {
    setDeletePrescId(prescId);
    setDeletePrescOpen(true);
  };

  // confirm delete
  const confirmDeletePrescription = async () => {
    if (!deletePrescId) return;
    try {
      const res = await fetch(`${API}/api/appointments/${appt._id}/prescription/${deletePrescId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Delete failed");
      }
      const updated = await res.json(); // { prescriptions: [...] }
      setPrescriptionList(updated.prescriptions || []);
      setDeletePrescOpen(false);
      setDeletePrescId(null);
    } catch (err) {
      console.error("confirmDeletePrescription error:", err);
      alert("Failed to delete prescription");
    }
  };


  // helper to map tokens like "½" -> "0.5", "1" -> "1", "2" -> "2"
  const tokenToValue = (tok) => {
    if (!tok) return "";
    const t = String(tok).trim();
    if (t === "½" || t === "½" || t === "1/2") return "0.5";
    if (t === "¼") return "0.25";
    // numeric tokens like "1", "2" -> keep
    if (/^\d+(\.\d+)?$/.test(t)) return t;
    // fallback: try to extract numeric part
    const maybeNum = t.match(/[\d\.]+/);
    return maybeNum ? maybeNum[0] : "";
  };

  // apply preset to the dose state fields (morning/afternoon/evening/night)
  const applyPresetToDoseFields = (preset) => {
    const parts = preset.split(/[–-]/).map(s => s.trim());
    setCustomPreset(preset);

    // Reset all first
    setDoseMorning("");
    setDoseAfternoon("");
    setDoseEvening("");
    setDoseNight("");

    const val = (idx) => tokenToValue(parts[idx] || "");

    if (doseRoutine === "Once Daily" || doseRoutine === "As Needed") {
      setDoseMorning(val(0));
      setDoseAfternoon(val(1));
      setDoseNight(val(2));
    } else if (doseRoutine === "Twice Daily") {
      setDoseMorning(val(0));
      setDoseAfternoon(val(1));
      setDoseNight(val(2));
    } else if (doseRoutine === "Thrice Daily") {
      setDoseMorning(val(0));
      setDoseAfternoon(val(1));
      setDoseNight(val(2));
    } else if (doseRoutine === "Four Times Daily") {
      setDoseMorning(val(0));
      setDoseAfternoon(val(1));
      setDoseEvening(val(2));
      setDoseNight(val(3));
    } else {
      // Default fallback
      if (parts.length === 1) setDoseMorning(val(0));
      else if (parts.length === 2) { setDoseMorning(val(0)); setDoseNight(val(1)); }
      else if (parts.length === 3) { setDoseMorning(val(0)); setDoseAfternoon(val(1)); setDoseNight(val(2)); }
      else {
        setDoseMorning(val(0));
        setDoseAfternoon(val(1));
        setDoseEvening(val(2));
        setDoseNight(val(3));
      }
    }
  };


  // helper for edit modal: set editPresc.custom morning/afternoon/evening/night based on preset
  const applyPresetToEditPresc = (preset) => {
    const tokenToValue = (tok) => {
      if (!tok) return "";
      const t = String(tok).trim();
      if (t === "½") return "0.5";
      if (t === "¼") return "0.25";
      if (/^\d+(\.\d+)?$/.test(t)) return t;
      const m = t.match(/[\d\.]+/);
      return m ? m[0] : "";
    };

    const parts = preset.split(/–|-/).map(s => s.trim());

    let m = "", a = "", e = "", n = "";

    if (parts.length === 3) {
      m = tokenToValue(parts[0]);
      a = tokenToValue(parts[1]);
      n = tokenToValue(parts[2]);
      e = "";
    } else {
      m = tokenToValue(parts[0] || "");
      a = tokenToValue(parts[1] || "");
      e = tokenToValue(parts[2] || "");
      n = tokenToValue(parts[3] || "");
    }

    setEditPresc(s => ({
      ...s,
      custom: {
        preset, // UI only
        morning: m,
        afternoon: a,
        evening: e,
        night: n
      }
    }));
  };


  const buildDosePattern = (custom) => {
    if (!custom) return "";

    const { morning, afternoon, evening, night } = custom;

    const rawVals = [morning, afternoon, evening, night]
      .filter(v => v !== "" && v != null);

    if (rawVals.length === 0) return "";

    const formatted = rawVals.map(formatDoseValue);

    return `(${formatted.join("–")})`;
  };



  const formatDoseValue = (v) => {
    if (v === "" || v == null) return "";

    const n = Number(v);

    if (n === 0.25) return "¼";
    if (n === 0.5) return "½";
    if (n === 0.75) return "¾";
    if (n === 1.5) return "1½";
    if (n === 2.5) return "2½";

    // fallback (1, 2, 3, etc.)
    return String(v);
  };


  const buildEditDosePattern = (custom) => {
    if (!custom) return "";

    const vals = [
      custom.morning,
      custom.afternoon,
      custom.evening,
      custom.night,
    ];

    const cleaned = vals.filter(v => v !== "" && v != null);
    if (cleaned.length === 0) return "";

    return cleaned.map(formatDoseValue).join("–");
  };









  const addService = async () => {
    if (!serviceName) return alert("Enter service name");

    const res = await fetch(`${API}/api/appointments/${appt._id}/service`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceName, fee: serviceFee }),
    });

    const data = await res.json();
    setServiceList(data.services || []);
    setServiceName("");
    setServiceFee("");
  };





  const saveEditedService = async () => {
    const updated = serviceList.map(s =>
      s._id === editService._id
        ? { ...s, serviceName: editService.serviceName, fee: editService.fee }
        : s
    );

    const res = await fetch(`${API}/api/appointments/${appt._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ services: updated }),
    });

    const data = await res.json();
    setServiceList(data.services || updated);
    setEditServiceOpen(false);
  };

  const updateService = async () => {
    try {
      await fetch(`${API}/services/${editService._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceName: editService.serviceName,
          fee: editService.fee,
        }),
      });

      setServiceList((prev) =>
        prev.map((s) => (s._id === editService._id ? editService : s))
      );

      setEditServiceOpen(false);
    } catch (err) {
      console.error(err);
    }
  };



  const confirmDeleteService = async () => {
    try {
      await fetch(`${API}/services/${deleteServiceId}`, {
        method: "DELETE",
      });

      setServiceList((prev) =>
        prev.filter((s) => s._id !== deleteServiceId)
      );

      setDeleteServiceOpen(false);
      setDeleteServiceId(null);
    } catch (err) {
      console.error(err);
    }
  };

  const totalServiceAmount = serviceList.reduce(
    (sum, s) => sum + Number(s.fee || 0),
    0
  );












  // Tab configuration (kept from your earlier code)
  const TAB_DEFS = [
    { key: "Diagnosis", label: "Diagnosis", icon: <TbStethoscope className="text-[15px]" /> },
    { key: "Lab Testing", label: "Lab Testing", icon: <GrTest className="text-[15px]" /> },
    { key: "Prescription", label: "Prescription", icon: <BsPrescription2 className="text-[15px]" /> },
    { key: "Reports", label: "Reports", icon: <GrNotes className="text-[15px]" /> },
    { key: "Services", label: "Services", icon: <TbSettingsPlus className="text-[15px]" /> },
  ];



  // Temp helper to format date/time for ordered list rows
  const fmtDate = (iso) => {
    try {
      const d = new Date(iso);
      return `${d.getDate()} ${d.toLocaleString("en-US", { month: "short" })} ${d.getFullYear()}`;
    } catch {
      return iso;
    }
  };

  const switchToVisit = (visit, index) => {
    setAppt(visit);
    setCurrentVisitIndex(index);

    setDiagnosisList(visit.diagnosis || []);
    setLabList(visit.labTests || []);
    setScanList(visit.scans || []);
    setPrescriptionList(visit.prescriptions || []);
    setServiceList(visit.services || []);

    const v = visit.vitals || {};
    setVitals({
      temperatureValue: v.temperatureValue || "",
      pulseRate: v.pulseRate || "",
      bloodPressure: v.bloodPressure || "",
      heightValue: v.heightValue || "",
      weightValue: v.weightValue || "",
      symptoms: v.symptoms || [],
    });

    const dbType = visit.patient?.patientType;
    setPatientType(dbType === "In Patient" ? "IP" : "OP");
  };


  // show previous visits excluding the currently selected appointment (same id or same date)
  const previousVisits = (appointments || []).filter((a) => {
    if (!appt) return true;
    // exclude same appointment id
    if (String(a._id) === String(appt._id)) return false;
    // exclude same calendar date (so current day's appointment doesn't appear)
    const aDate = new Date(a.appointmentDate).toDateString();
    const curDate = new Date(appt.appointmentDate).toDateString();
    return aDate !== curDate;
  });


  const goToPreviousVisit = () => {
    if (currentVisitIndex < appointments.length - 1) {
      const nextIndex = currentVisitIndex + 1;
      switchToVisit(appointments[nextIndex], nextIndex);
    }
  };

  const goToNextVisit = () => {
    if (currentVisitIndex > 0) {
      const prevIndex = currentVisitIndex - 1;
      switchToVisit(appointments[prevIndex], prevIndex);
    }
  };



  const isToday = (() => {
    const today = new Date();
    const visitDate = new Date(appt.appointmentDate);

    return (
      today.getFullYear() === visitDate.getFullYear() &&
      today.getMonth() === visitDate.getMonth() &&
      today.getDate() === visitDate.getDate()
    );
  })();


  return (
    <div className={theme.pageContainerScroll}>
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      {/* Header */}
      <div className={theme.pageHeader}>
        <div className="flex items-center gap-3 text-lg font-semibold text-gray-800">
          <FiArrowLeft className="cursor-pointer" onClick={() => nav(-1)} />
          Registered OP {appt.doctor?.doctorName && ` - Dr. ${appt.doctor.doctorName}`}
        </div>

        {/* Redesigned Token + Type Controls */}
        <div className="flex-1 flex justify-center">
          <div className="flex items-center gap-1.5 bg-white/50 border border-gray-200/50 p-1.5 rounded-2xl backdrop-blur-sm">

            {/* Token Text */}
            <div className="flex items-center gap-3 px-2">
              <span className="text-[11px] uppercase font-extrabold text-gray-400 tracking-widest">Token #</span>
              <span className="font-black text-[16px] text-gray-900 tracking-tight">{appt.tokenNo}</span>
            </div>

            {/* Vertical Divider */}
            <div className="w-px h-6 bg-[#e6ebfa]/50 mx-1" />

            {/* Visit Type Toggle */}
            <div className="flex items-center gap-3 pr-2">
              <span className="text-[10px] uppercase font-black text-gray-400 tracking-widest pl-2">Visit Type</span>

              <div className="relative flex bg-gray-100/80 p-1 rounded-xl w-32 h-9 items-center">
                {/* Sliding Background Indicator */}
                <div
                  className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-[#2e37a4] rounded-lg transition-all duration-300 ease-out ${patientType === "OP" ? "left-1" : "left-[calc(50%+1px)]"
                    }`}
                />

                <button
                  onClick={() => handlePatientTypeChange("OP")}
                  className={`flex-1 z-10 text-[11px] font-black transition-colors duration-300 ${patientType === "OP" ? "text-white" : "text-gray-400 hover:text-gray-600"
                    }`}
                >
                  OP
                </button>
                <button
                  onClick={() => handlePatientTypeChange("IP")}
                  className={`flex-1 z-10 text-[11px] font-black transition-colors duration-300 ${patientType === "IP" ? "text-white" : "text-gray-400 hover:text-gray-600"
                    }`}
                >
                  IP
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Density Patient info + Vitals Consolidated Row */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6 grid grid-cols-[5.5fr_4.5fr] divide-x divide-gray-100 items-start">

        {/* PATIENT INFO GROUP - Hover Reveal Effect */}
        <div className="relative group pr-8">
          {/* Content that blurs on hover */}
          <div className="flex flex-col gap-2 transition-all duration-300 group-hover:blur-[2px] group-hover:opacity-30">
            <div className="grid grid-cols-4 items-center gap-6">
              <div className="min-w-0">
                <div className="text-gray-400 text-[13px] uppercase font-extrabold tracking-tight">Patient ID</div>
              </div>
              <div className="min-w-0">
                <div className="text-gray-400 text-[13px] uppercase font-extrabold tracking-tight">Patient Name</div>
              </div>
              <div className="min-w-0">
                <div className="text-gray-400 text-[13px] uppercase font-extrabold tracking-tight">Age</div>
              </div>
              <div className="min-w-0">
                <div className="text-gray-400 text-[13px] uppercase font-extrabold tracking-tight">Gender</div>
              </div>
            </div>
            {/* Row 2: Datas */}
            <div className="grid grid-cols-4 items-center gap-6">
              <div className="min-w-0">
                <div className="font-extrabold text-[17px] text-gray-800">#{appt.patient.patientId}</div>
              </div>
              <div className="min-w-0">
                <div className="font-extrabold text-[17px] text-gray-900 truncate" title={appt.patient.patientName}>
                  {appt.patient.patientName}
                </div>
              </div>
              <div className="min-w-0">
                <div className="font-extrabold text-[17px] text-gray-800">{appt.patient.age ? `${appt.patient.age}y` : "-"}</div>
              </div>
              <div className="min-w-0 flex">
                <div className="px-4 py-1 bg-[#2e37a4] text-white rounded-full text-[13px] font-black uppercase whitespace-nowrap">
                  {appt.patient.gender || "-"}
                </div>
              </div>
            </div>
          </div>

          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none group-hover:pointer-events-auto">
            <button
              onClick={openPatientModal}
              className="px-6 py-2 bg-[#2e37a4] text-white rounded-full text-[11px] font-black hover:bg-[#252c80] transition-all transform scale-90 group-hover:scale-100 uppercase tracking-widest"
            >
              View Details
            </button>
          </div>
        </div>

        {/* VITALS GROUP - Hover Reveal Effect */}
        <div className="relative group pl-8 overflow-hidden">
          {/* Content that blurs on hover */}
          <div className="grid grid-rows-2 gap-y-1 transition-all duration-300 group-hover:blur-[2px] group-hover:opacity-30">
            {/* Row 1: Headings */}
            <div className="grid grid-cols-5 items-center gap-6">
              <div className="flex items-center gap-2">
                <FiThermometer className="text-gray-600 text-base" />
                <span className="text-gray-400 text-[13px] uppercase font-extrabold tracking-tight">Temp</span>
              </div>
              <div className="flex items-center gap-2">
                <FiHeart className="text-gray-600 text-base" />
                <span className="text-gray-400 text-[13px] uppercase font-extrabold tracking-tight">Pulse</span>
              </div>
              <div className="flex items-center gap-2">
                <FiDroplet className="text-gray-600 text-base" />
                <span className="text-gray-400 text-[13px] uppercase font-extrabold tracking-tight">BP</span>
              </div>
              <div className="flex items-center gap-2">
                <TbRulerMeasure2 className="text-gray-600 text-base" />
                <span className="text-gray-400 text-[13px] uppercase font-extrabold tracking-tight">Ht</span>
              </div>
              <div className="flex items-center gap-2">
                <GiWeightScale className="text-gray-600 text-base" />
                <span className="text-gray-400 text-[13px] uppercase font-extrabold tracking-tight">Wt</span>
              </div>
            </div>
            {/* Row 2: Datas */}
            <div className="grid grid-cols-5 items-center gap-6">
              <div className="pl-6">
                <span className={`font-black text-[17px] ${!vitals.temperatureValue ? "text-gray-400" : (vitals.temperatureUnit === "C" ? Number(vitals.temperatureValue) > 37.5 : Number(vitals.temperatureValue) > 99.5) ? "text-red-600" : "text-gray-800"}`}>
                  {vitals.temperatureValue || "-"}<span className="text-gray-400 ml-0.5">°{vitals.temperatureUnit || 'F'}</span>
                </span>
              </div>
              <div className="pl-6">
                <span className="font-black text-[17px] text-gray-800">{vitals.pulseRate || "-"} <small className="text-[13px] opacity-60">bpm</small></span>
              </div>
              <div className="pl-6">
                <span className="font-black text-[17px] text-gray-800">{vitals.bloodPressure || "-"}</span>
              </div>
              <div className="pl-6">
                <span className="font-black text-[17px] text-gray-800">{vitals.heightValue || "-"} <small className="text-[13px] opacity-60">cm</small></span>
              </div>
              <div className="pl-6">
                <span className="font-black text-[17px] text-gray-800">{vitals.weightValue || "-"} <small className="text-[13px] opacity-60">kg</small></span>
              </div>
            </div>
          </div>

          {/* Reveal Edit Button Overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none group-hover:pointer-events-auto">
            <button
              onClick={openVitalsModal}
              className="px-6 py-2 bg-[#2e37a4] text-white rounded-full text-[11px] font-black hover:bg-[#252c80] transition-all transform scale-90 group-hover:scale-100 uppercase tracking-widest"
            >
              Edit Details
            </button>
          </div>
        </div>
      </div>



      {/* Reorganized Layout: Side-by-Side Summary and Actions */}
      <div className={`grid gap-8 mt-6 items-start ${isToday ? "grid-cols-1 lg:grid-cols-[1fr_1.2fr]" : "grid-cols-1"}`}>

        {/* LEFT COLUMN: History & Live Summary */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 flex flex-col gap-6">

          {/* HEADER */}
          <div className="flex items-center justify-between mb-4">

            {/* LEFT ARROW */}
            <button
              onClick={goToPreviousVisit}
              disabled={currentVisitIndex >= appointments.length - 1}
              className={`p-2 rounded-full transition
 ${currentVisitIndex >= appointments.length - 1
                  ? "text-gray-300 cursor-not-allowed"
                  : "text-[#2e37a4] hover:bg-gray-100"}
 `}
            >
              <IoIosArrowBack size={20} />
            </button>

            {/* CENTER TITLE + DATE */}
            <div className="flex flex-col items-center">
              <h3 className="font-semibold text-md text-gray-800">
                History
              </h3>
              <span className="text-xs text-gray-500 mt-1">
                {new Date(appt.appointmentDate).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* TODAY BUTTON */}
              {!isToday && (
                <button
                  onClick={() => switchToVisit(appointments[0], 0)}
                  className="
 px-4 py-2 rounded-full text-sm font-medium
 border border-gray-200
 text-[#2e37a4]
 hover:bg-gray-100
 transition
 "
                >
                  Today
                </button>
              )}



              {/* ALL HISTORICAL LAB RESULTS BUTTON */}
              <button
                onClick={() => setAllLabResultsModalOpen(true)}
                className="px-4 py-2 rounded-full text-sm font-medium
 bg-[#2e37a4] text-white
 flex items-center gap-2
 hover:bg-[#252c80] transition shadow-sm"
                title="View Lab Results"
              >
                <GrTest className="text-lg" />
              </button>

              {/* REPORT BUTTON */}
              <button
                onClick={() => nav(`/opdoctor/report/${appt._id}`)}
                className="px-4 py-2 rounded-full text-sm font-medium
 bg-[#2e37a4] text-white
 flex items-center gap-2
 hover:bg-[#252c80] transition shadow-sm"
              >
                <TbReportAnalytics className="text-lg" />
              </button>
            </div>

            {/* RIGHT ARROW */}
            <button
              onClick={goToNextVisit}
              disabled={currentVisitIndex === 0}
              className={`p-2 rounded-full transition
 ${currentVisitIndex === 0
                  ? "text-gray-300 cursor-not-allowed"
                  : "text-[#2e37a4] hover:bg-gray-100"}
 `}
            >
              <IoIosArrowForward size={20} />
            </button>

          </div>



          {/* ===================== */}
          {/* 1️⃣ LIVE DATA SUMMARY (Stacked) */}
          {/* ===================== */}
          <div className="space-y-6">

            {/* Diagnosis & Lab Block */}
            <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">

              {/* Diagnosis */}
              <div className="space-y-6 text-sm">

                {(() => {
                  const { saved, drafts } = groupClinicalByTime(
                    combinedDiagnosis,
                    combinedLabTests,
                    combinedScans,
                    combinedPrescriptions
                  );

                  const isEmpty = saved.length === 0 &&
                    drafts.diagnosis.length === 0 &&
                    drafts.labs.length === 0 &&
                    drafts.scans.length === 0 &&
                    drafts.prescriptions.length === 0;

                  const renderSection = (title, items, type) => {
                    if (!items || items.length === 0) return null;
                    const accentColor = "text-[#2e37a4]";
                    const borderColor = "border-gray-200";

                    return (
                      <div className="mb-6 last:mb-0">
                        <h5 className={`text-[12px] font-black uppercase ${accentColor} mb-2 tracking-wider flex items-center gap-2`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#3b45b5]" />
                          {title}
                        </h5>
                        <div className="space-y-1.5 ml-2.5">
                          {type === "clinical" ? (
                            items.map((item, i) => (
                              <div key={i} className={`text-[15px] text-gray-700 font-medium pl-3 border-l-2 ${borderColor} py-0.5`}>
                                {item.type || item.testName || item.name}
                              </div>
                            ))
                          ) : (
                            <div className="space-y-1">
                              {items.map((p, i) => (
                                <div key={i} className="grid grid-cols-[24px_1.5fr_1fr_1.2fr] gap-3 items-center py-1.5 border-b border-gray-50 last:border-0">
                                  <span className="text-[11px] font-bold text-gray-300">{i + 1}</span>
                                  <span className="text-[15px] text-gray-800 font-bold truncate">{p.medicineName}</span>
                                  <span className="text-[13px] text-gray-500 text-center">{p.duration?.days ? `${p.duration.days} Days` : "-"}</span>
                                  <span className="text-[13px] font-bold text-right text-[#2e37a4]/70">
                                    {(() => {
                                      const c = p.custom;
                                      const fmt = (v) => {
                                        if (v === "" || v == null) return "0";
                                        const s = String(v).trim();
                                        if (s === "0.5") return "½";
                                        if (s === "0.25") return "¼";
                                        if (s === "0") return "0";
                                        return s;
                                      };

                                      if (c && typeof c === "object") {
                                        if (p.routine === "Four Times Daily") {
                                          return [fmt(c.morning), fmt(c.afternoon), fmt(c.evening), fmt(c.night)].join(" ");
                                        }
                                        // For Once, Twice, Thrice - Show Morning Afternoon Night (3 parts)
                                        return [fmt(c.morning), fmt(c.afternoon), fmt(c.night)].join(" ");
                                      }

                                      // Default patterns for standard routines
                                      if (p.routine === "Once Daily") return "1 0 0";
                                      if (p.routine === "Twice Daily") return "1 0 1";
                                      if (p.routine === "Thrice Daily") return "1 1 1";
                                      if (p.routine === "Four Times Daily") return "1 1 1 1";

                                      return p.routine || "-";
                                    })()}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  };

                  return (
                    <div className="space-y-10">
                      {/* SAVED BLOCKS */}
                      {saved.map((grp) => (
                        <div key={grp.time}>
                          {/* Time Header */}
                          <div className="flex items-center gap-3 mb-5">
                            <span className="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] bg-gray-50 px-3 py-1 rounded-full border border-gray-100">
                              {formatTime(grp.time)}
                            </span>
                            <div className="flex-1 h-px bg-gradient-to-r from-gray-200 to-transparent" />
                          </div>

                          {renderSection("Diagnosis", grp.diagnosis, "clinical")}
                          {renderSection("Lab Testing", grp.labs, "clinical")}
                          {renderSection("Scan Testing", grp.scans, "clinical")}
                          {renderSection("Prescription", grp.prescriptions, "prescription")}
                        </div>
                      ))}

                      {/* DIAGNOSIS DESCRIPTION (IF SAVED) */}
                      {appt.diagnosisDescription && (
                        <div className="mb-6">
                          <h5 className="text-[12px] font-black uppercase text-[#2e37a4] mb-3 tracking-wider flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#3b45b5]" />
                            Diagnosis Description
                          </h5>
                          <div className="text-[15px] text-gray-700 font-medium pl-4 border-l-2 border-gray-200 py-1 bg-white/40 rounded-r-lg">
                            {appt.diagnosisDescription}
                          </div>
                        </div>
                      )}

                      {/* LAB DESCRIPTION (IF SAVED) */}
                      {appt.labDescription && (
                        <div className="mb-6">
                          <h5 className="text-[12px] font-black uppercase text-[#2e37a4] mb-3 tracking-wider flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#3b45b5]" />
                            Lab Description
                          </h5>
                          <div className="text-[15px] text-gray-700 font-medium pl-4 border-l-2 border-gray-200 py-1 bg-white/40 rounded-r-lg">
                            {appt.labDescription}
                          </div>
                        </div>
                      )}

                      {/* NEXT VISIT (IF SAVED IN APPT) */}
                      {appt.nextVisit?.date && (
                        <div className="mt-8 pt-8 border-t border-gray-200/50">
                          <h5 className="text-[12px] font-black uppercase text-[#2e37a4] mb-3 tracking-wider flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#3b45b5]" />
                            Next Visit / Follow-up
                          </h5>
                          <div className="ml-2.5 p-4 bg-white/50 rounded-xl border border-gray-200">
                            <div className="flex items-center gap-3 mb-2">
                              <span className="text-[15px] font-black text-gray-800">
                                {new Date(appt.nextVisit.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </span>
                              <span className="px-2 py-0.5 bg-[#2e37a4] text-white text-[10px] font-black rounded-full uppercase tracking-widest">Confirmed</span>
                            </div>
                            {appt.nextVisit.notes && (
                              <p className="text-[14px] text-gray-600 font-medium italic">{appt.nextVisit.notes}</p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* CURRENT (DRAFT) */}
                      {(drafts.diagnosis.length > 0 || drafts.labs.length > 0 || drafts.scans.length > 0 || drafts.prescriptions.length > 0 || nextVisitDate) && (
                        <div>
                          {renderSection("Diagnosis", drafts.diagnosis, "clinical")}
                          {renderSection("Lab Testing", drafts.labs, "clinical")}
                          {renderSection("Scan Testing", drafts.scans, "clinical")}
                          {renderSection("Prescription", drafts.prescriptions, "prescription")}

                          {nextVisitDate && (
                            <div className="mt-6 pl-2.5">
                              <h5 className="text-[12px] font-black uppercase text-gray-400 mb-2 tracking-wider flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                                Next Visit (Draft)
                              </h5>
                              <div className="p-3 bg-gray-50/50 rounded-lg border border-gray-100">
                                <div className="text-[14px] font-bold text-gray-700">
                                  {new Date(nextVisitDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                </div>
                                {nextVisitNotes && <p className="text-[13px] text-gray-500 mt-1 italic">{nextVisitNotes}</p>}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* EMPTY PLACEHOLDER */}
                      {isEmpty && (
                        <div className="text-gray-400 text-center py-12 px-6 italic border-2 border-dashed border-gray-100 rounded-2xl flex flex-col items-center gap-2">
                          <BsPrescription2 className="text-3xl text-gray-200" />
                          <span className="text-sm">No diagnosis, lab tests or prescriptions added</span>
                        </div>
                      )}
                    </div>
                  );
                })()}

              </div>


            </div>

          </div>
        </div>

        {/* RIGHT COLUMN: Treatment Actions (Tabs & Inputs) */}
        {isToday && (
          <div className="bg-white border border-gray-200 rounded-2xl p-4 ">
            {/* 2️⃣ TAB BUTTONS - Redesigned for side-by-side */}
            <div className="flex w-full gap-3 mb-5">
              {["Diagnosis", "Lab Testing", "Prescription", "Next Visit"].map((tab) => {
                const selected = activeTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 justify-center text-[15px] !font-bold !py-2.5 ${selected ? theme.btnPrimary : theme.btnOutline}`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>


            {/* ===================== */}
            {/* 3️⃣ TEXTAREA */}
            {/* ===================== */}
            {activeTab && activeTab !== "Prescription" && activeTab !== "Next Visit" && (
              <>
                {activeTab === "Lab Testing" && (
                  <div className="mb-4">
                    <label className="text-[13px] uppercase font-black text-gray-900 block mb-2 tracking-tight">
                      Available Lab Tests
                    </label>
                    <div className="w-full">
                      {(() => {
                        const allLabs = fullLabCatalog;
                        const docDept = appt?.doctor?.department || "";
                        let deptLabs = allLabs.filter(l => l.category && docDept && l.category.toLowerCase() === docDept.toLowerCase());

                        if (deptLabs.length === 0) {
                          deptLabs = allLabs;
                        }

                        if (deptLabs.length === 0) {
                          return <div className="text-gray-500 italic col-span-full text-[13px]">No predefined lab tests found.</div>;
                        }

                        const visibleLabs = deptLabs.slice(0, 6);

                        return (
                          <>
                            <div className="grid grid-cols-2 gap-3">
                              {visibleLabs.map(lab => {
                                const isSelected = labList.some(l => l.testName === lab.name || l.testName === `${lab.name} [STAT]`) ||
                                  draftLabTests?.testName === lab.name || draftLabTests?.testName === `${lab.name} [STAT]`;

                                return (
                                  <label
                                    key={lab.code}
                                    className="group flex items-center justify-between cursor-pointer px-4 py-2 rounded-md border border-gray-200 transition-all bg-white group-hover:bg-white/60 group-hover:backdrop-blur-sm min-w-[160px]"
                                  >
                                    <div className="relative w-full text-left">
                                      <div className="absolute inset-0 z-0 rounded-md opacity-0 group-hover:opacity-100 transition duration-150 bg-white/50 backdrop-blur-sm pointer-events-none" />
                                      <div className="absolute left-1/2 bottom-full mb-2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-150 z-20">
                                        <div className="relative bg-white text-[14px] text-gray-700 font-semibold px-3 py-2 rounded-lg border border-gray-100 text-left w-fit whitespace-nowrap">
                                          <div className={`font-bold text-gray-800 ${lab.subTests && lab.subTests.length > 0 ? 'border-b pb-1.5 mb-1.5' : ''}`}>
                                            {lab.name}
                                          </div>
                                          {lab.subTests && lab.subTests.length > 0 && (
                                            <div className="space-y-0.5 mt-1.5 text-[13px] text-gray-600 font-medium">
                                              <div className="font-bold text-gray-500 mb-1">Included Tests:</div>
                                              <ul className="list-disc pl-4 space-y-0.5">
                                                {lab.subTests.map((sub, idx) => (
                                                  <li key={idx} className="leading-tight">{sub.name}</li>
                                                ))}
                                              </ul>
                                            </div>
                                          )}
                                          <div className="absolute left-1/2 bottom-[-6px] -translate-x-1/2 w-3 h-3 bg-white rotate-45 border-r border-b border-gray-100 " />
                                        </div>
                                      </div>
                                      <div className="relative z-10">
                                        <div className="font-semibold text-sm text-[#2e37a4] transition-opacity duration-150">
                                          {lab.name}
                                          {labList.some(l => l.testName === `${lab.name} [STAT]`) && (
                                            <span className="ml-1 text-[9px] font-black text-rose-600 bg-rose-50 border border-rose-200 px-1 rounded uppercase tracking-wide">STAT</span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                    <input
                                      type="checkbox"
                                      className="w-3 h-3 accent-blue-600 rounded border-gray-300 focus:ring-[#2e37a4] cursor-pointer"
                                      checked={isSelected}
                                      onChange={async (e) => {
                                        const checked = e.target.checked;

                                        if (checked) {
                                          const allAddedNames = [
                                            ...labList.map(l => (l.testName || "").replace(" [STAT]", "")),
                                            ...(draftLabTests ? [(draftLabTests.testName || "").replace(" [STAT]", "")] : [])
                                          ];
                                          const alreadyAdded = fullLabCatalog.some(catalogLab =>
                                            allAddedNames.includes(catalogLab.name) &&
                                            catalogLab.subTests &&
                                            catalogLab.subTests.some(sub => sub.name === lab.name)
                                          );
                                          if (alreadyAdded) {
                                            setToastType('error');
                                            setToastMsg("Already added in this group test");
                                            setTimeout(() => setToastMsg(null), 3000);
                                            return;
                                          }
                                        }

                                        let updated = [...labList];

                                        if (checked) {
                                          const finalName = isStatEnabled ? `${lab.name} [STAT]` : lab.name;
                                          updated.push({ _id: crypto.randomUUID(), testName: finalName, uploadedTime: currentVisitIndex !== 0 ? new Date() : undefined });
                                        } else {
                                          updated = updated.filter(l => l.testName !== lab.name && l.testName !== `${lab.name} [STAT]`);
                                          if (draftLabTests?.testName === lab.name || draftLabTests?.testName === `${lab.name} [STAT]`) {
                                            setDraftLabTests(null);
                                          }
                                        }

                                        setLabList(updated);

                                        if (currentVisitIndex !== 0) {
                                          await fetch(`${API}/api/appointments/${appt._id}`, {
                                            method: "PUT",
                                            headers: { "Content-Type": "application/json" },
                                            body: JSON.stringify({ labTests: updated }),
                                          });
                                        }
                                      }}
                                    />
                                  </label>
                                );
                              })}
                            </div>

                            <div className="flex justify-end mt-2">
                              <button type="button" onClick={() => { setSelectedLabCategory("All"); setViewMoreOpen(true); }} className="text-sm text-[#2e37a4] hover:underline">View more</button>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                )}



                <div className="flex items-center justify-between mb-2">
                  <label className="text-[13px] uppercase font-black text-gray-900 tracking-tight">
                    {activeTab} Notes
                  </label>

                </div>

                {(activeTab !== "Scan Testing") && (
                  <textarea
                    value={
                      activeTab === "Lab Testing" ? (appt?.labDescription || "") :
                      activeTab === "Diagnosis" ? (appt?.diagnosisDescription || "") :
                      inputNotes
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (activeTab === "Lab Testing" || activeTab === "Diagnosis") {
                        const field = activeTab === "Lab Testing" ? "labDescription" : "diagnosisDescription";
                        const updated = [...appointments];
                        updated[currentVisitIndex] = { ...updated[currentVisitIndex], [field]: val };
                        setAppointments(updated);
                        setAppt(updated[currentVisitIndex]);
                      } else {
                        setInputNotes(val);
                      }
                    }}
                    onBlur={async (e) => {
                      if ((activeTab === "Lab Testing" || activeTab === "Diagnosis") && appt?._id) {
                        const field = activeTab === "Lab Testing" ? "labDescription" : "diagnosisDescription";
                        try {
                          await fetch(`${API}/api/appointments/${appt._id}`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ [field]: e.target.value }),
                          });
                        } catch (err) {
                          console.error(`Failed to auto-save ${field}:`, err);
                        }
                      }
                    }}
                    placeholder={`Enter ${activeTab.toLowerCase()} details...`}
                    className="w-full min-h-[250px] rounded-lg p-3 text-[16px] mb-4 border border-gray-200 transition-all duration-200 hover:border-[#2e37a4] focus:outline-none focus:border-[#2e37a4] focus:ring-2 focus:ring-[#2e37a4]/10"
                  />
                )}

                {(activeTab !== "Lab Testing" && activeTab !== "Diagnosis") && (
                  <div className="flex justify-end">
                    <button
                      onClick={async () => {
                        if (!inputNotes) return;

                        // -------- SCAN TESTING --------
                        if (activeTab === "Scan Testing") {
                        const finalName = isStatEnabled && !inputNotes.endsWith(" [STAT]") ? `${inputNotes} [STAT]` : inputNotes;

                        if (editingScanId && currentVisitIndex !== 0) {
                          const updated = scanList.map(s =>
                            s._id === editingScanId ? { ...s, name: finalName } : s
                          );

                          await fetch(`${API}/api/appointments/${appt._id}`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ scans: updated }),
                          });

                          setScanList(updated);
                        } else {
                            setDraftScanTests({
                              _id: draftScanTests?._id || crypto.randomUUID(),
                              name: finalName,
                            });

                            setInputNotes("");
                          }

                          setEditingScanId(null);
                        }

                        setInputNotes("");
                      }}

                      className="px-6 py-2 bg-[#2e37a4] text-white rounded-lg text-sm font-bold hover:bg-[#252c80] transition-all"
                    >
                      + Add
                    </button>
                  </div>
                )}
              </>
            )}

            {/* ===================== */}
            {/* 4️⃣ NEXT VISIT UI */}
            {/* ===================== */}
            {activeTab === "Next Visit" && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="bg-gray-50 rounded-2xl p-6 border border-gray-200">
                  <div className="grid grid-cols-1 gap-6">
                    <div>
                      <label className="block text-[13px] uppercase font-black text-[#2e37a4] mb-2 tracking-tight">Follow-up Date</label>
                      <input
                        type="date"
                        value={nextVisitDate}
                        onChange={(e) => setNextVisitDate(e.target.value)}
                        className={theme.formInputGray}
                      />
                    </div>
                    <div>
                      <label className="block text-[13px] uppercase font-black text-[#2e37a4] mb-2 tracking-tight">Instructions / Notes</label>
                      <textarea
                        value={nextVisitNotes}
                        onChange={(e) => setNextVisitNotes(e.target.value)}
                        placeholder="e.g. Bring blood report, Empty stomach..."
                        className={`${theme.formTextarea} min-h-32`}
                      />
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-3 p-4 bg-white rounded-xl border border-gray-200 text-[13px] text-[#2e37a4] font-medium">
                    <FiCalendar className="text-lg" />
                    <span>This visit will be recorded in the patient's follow-up schedule.</span>
                  </div>
                </div>
              </div>
            )}


            {/* Prescription Box */}
            {activeTab === "Prescription" && (
              <div className="col-span-2 bg-white">
                {/* Compact Category Tabs */}
                <div className="w-full flex justify-center mb-5">
                  <div className="flex items-center gap-1 p-1 bg-gray-50 border border-gray-100 rounded-full">
                    {[
                      { key: "Tablet", Icon: BsCapsule },
                      { key: "Syrup", Icon: TbMedicineSyrup },
                      { key: "Injection", Icon: LuSyringe },
                    ].map(({ key, Icon }) => {
                      const selected = prescCategory === key;

                      return (
                        <button
                          key={key}
                          onClick={() => {
                            setPrescCategory(key);
                            setMedicineName("");
                            setStrength("");
                            setDurationValue("");
                            setDurationUnit("");
                            setDoseRoutine("");
                            setDoseMorning("");
                            setDoseAfternoon("");
                            setDoseEvening("");
                            setDoseNight("");
                            setCustomOn(false);
                            setCustomPreset("");
                            setShowMedicineSuggestions(false);
                          }}
                          aria-pressed={selected}
                          className={`
 flex items-center gap-2 px-4 py-1.5 rounded-full transition-all duration-300
 ${selected
                              ? "bg-white text-[#2e37a4] text-[11px] font-black"
                              : "text-gray-800 text-[11px] font-bold hover:text-black hover:bg-white/50"
                            }
 `}
                        >
                          <Icon className="text-sm" />
                          <span>{key}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>


                {/* Medicine / Strength / Duration / Dose Routine */}
                {prescCategory === "Injection" ? (
                  <div className="mt-4 relative" ref={medicineDropdownRef}>
                    <label className="block text-[13px] uppercase font-black text-gray-900 mb-1 tracking-tight">Medicine Name</label>
                    <input
                      type="text"
                      value={medicineName}
                      onChange={(e) => handleMedicineChange(e.target.value)}
                      onFocus={() => {
                        if (medicineName && medicineSuggestions.length > 0) setShowMedicineSuggestions(true);
                      }}
                      placeholder="Enter name..."
                      className={theme.formInputGray}
                    />

                    {/* Suggestion Dropdown */}
                    {showMedicineSuggestions && medicineSuggestions.length > 0 && (
                      <div className="absolute z-[100] mt-1 w-full bg-white rounded-xl border border-gray-200 max-h-[250px] overflow-y-auto overflow-x-hidden backdrop-blur-sm">
                        {medicineSuggestions.map((m, idx) => (
                          <div
                            key={idx}
                            onClick={() => {
                              setMedicineName(m.productName);
                              setShowMedicineSuggestions(false);
                            }}
                            className="px-4 py-3 hover:bg-[#f0f4ff] cursor-pointer border-b border-gray-50 last:border-0 transition-colors group"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex flex-col">
                                <span className="text-[15px] font-bold text-gray-800 group-hover:text-[#2e37a4] transition-colors">
                                  {m.productName}
                                </span>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[9px] font-black uppercase tracking-wider text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100">
                                    {m.category}
                                  </span>
                                  <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border ${m.totalQty > 0
                                    ? "bg-green-50 text-green-600 border-green-100"
                                    : "bg-red-50 text-red-600 border-red-100"
                                    }`}>
                                    {m.totalQty > 0 ? `Stock: ${m.totalQty}` : "Out of Stock"}
                                  </span>
                                </div>
                              </div>
                              <span className="text-[10px] font-black uppercase tracking-widest text-gray-300 group-hover:text-[#2e37a4] transition-colors">
                                {m.stockType}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-10 gap-4 mt-4">
                    {/* Medicine Name */}
                    <div className="col-span-10 md:col-span-7 relative" ref={medicineDropdownRef}>
                      <label className="block text-[13px] uppercase font-black text-gray-900 mb-1 tracking-tight">Medicine Name</label>
                      <input
                        type="text"
                        value={medicineName}
                        onChange={(e) => handleMedicineChange(e.target.value)}
                        onFocus={() => {
                          if (medicineName && medicineSuggestions.length > 0) setShowMedicineSuggestions(true);
                        }}
                        placeholder="Enter name..."
                        className={theme.formInputGray}
                      />

                      {/* Suggestion Dropdown */}
                      {showMedicineSuggestions && medicineSuggestions.length > 0 && (
                        <div className="absolute z-[100] mt-1 w-full bg-white rounded-xl border border-gray-200 max-h-[250px] overflow-y-auto overflow-x-hidden backdrop-blur-sm">
                          {medicineSuggestions.map((m, idx) => (
                            <div
                              key={idx}
                              onClick={() => {
                                setMedicineName(m.productName);
                                setShowMedicineSuggestions(false);
                              }}
                              className="px-4 py-3 hover:bg-[#f0f4ff] cursor-pointer border-b border-gray-50 last:border-0 transition-colors group"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex flex-col">
                                  <span className="text-[15px] font-bold text-gray-800 group-hover:text-[#2e37a4] transition-colors">
                                    {m.productName}
                                  </span>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-[9px] font-black uppercase tracking-wider text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100">
                                      {m.category}
                                    </span>
                                    <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border ${m.totalQty > 0
                                      ? "bg-green-50 text-green-600 border-green-100"
                                      : "bg-red-50 text-red-600 border-red-100"
                                      }`}>
                                      {m.totalQty > 0 ? `Stock: ${m.totalQty}` : "Out of Stock"}
                                    </span>
                                  </div>
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-300 group-hover:text-[#2e37a4] transition-colors">
                                  {m.stockType}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Duration */}
                    <div className="col-span-10 md:col-span-3">
                      <label className="block text-[13px] uppercase font-black text-gray-900 mb-1 tracking-tight">Duration</label>
                      <input
                        type="text"
                        value={durationValue}
                        onChange={(e) => setDurationValue(e.target.value)}
                        className={theme.formInputGray}
                      />
                    </div>

                    {/* Timing */}
                    <div className="col-span-10 md:col-span-5">
                      <label className="block text-[13px] uppercase font-black text-gray-900 mb-2 tracking-tight">
                        Timing
                      </label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {[
                          "Before Meals",
                          "After Meals",
                          "With Meals",
                          "Empty Stomach",
                          "Bedtime",
                        ].map((opt) => {
                          const isSelected = durationUnit === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setDurationUnit(opt)}
                              className={`
 h-8 px-3 flex items-center justify-center rounded-lg border transition-all duration-300
 ${isSelected
                                  ? "bg-[#2e37a4] border-gray-200 text-white "
                                  : "bg-white border-gray-200 text-gray-700 hover:border-[#2e37a4] hover:text-black hover:bg-[#f0f4ff]"
                                }
 `}
                            >
                              <span className={`text-[12px] font-bold whitespace-nowrap ${isSelected ? "text-white" : "text-gray-700"}`}>
                                {opt}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Dose Routine */}
                    <div className="col-span-10 md:col-span-5">
                      <label className="block text-[13px] uppercase font-black text-gray-900 mb-2 tracking-tight">
                        Dose Routine
                      </label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {[
                          "Once Daily",
                          "Twice Daily",
                          "Thrice Daily",
                          "Four Times Daily",
                        ].map((opt) => {
                          const isSelected = doseRoutine === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setDoseRoutine(opt)}
                              className={`
 h-8 px-3 flex items-center justify-center rounded-lg border transition-all duration-300
 ${isSelected
                                  ? "bg-[#2e37a4] border-gray-200 text-white "
                                  : "bg-white border-gray-200 text-gray-700 hover:border-[#2e37a4] hover:text-black hover:bg-[#f0f4ff]"
                                }
 `}
                            >
                              <span className={`text-[12px] font-bold whitespace-nowrap ${isSelected ? "text-white" : "text-gray-700"}`}>
                                {opt}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {prescCategory !== "Injection" && (
                  <div className="mt-5">
                    <>
                      {/* Custom switch & Presets Row */}
                      <div className="flex items-center gap-2 mb-5">
                        {/* Toggle (No label) */}
                        <button
                          type="button"
                          onClick={() => setCustomOn(!customOn)}
                          className="flex items-center gap-2 flex-shrink-0 group py-2"
                        >
                          <div className={`relative w-8 h-4 rounded-full transition-colors duration-200 ${customOn ? "bg-[#2e37a4]" : "bg-gray-200"}`}>
                            <div className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform duration-200 ${customOn ? "translate-x-4" : ""}`} />
                          </div>
                          {!customOn && (
                            <span className="text-[10px] font-black uppercase tracking-wider text-gray-900 group-hover:text-black transition-colors">
                              Custom
                            </span>
                          )}
                        </button>

                        {/* Single Row of Presets - Dynamic columns to prevent wrapping */}
                        {customOn && (() => {
                          let ps = ["½", "1", "2", "½–½", "1–1", "2–2"]; // Default
                          if (doseRoutine === "Once Daily" || doseRoutine === "As Needed") ps = ["1–0–0", "0–1–0", "0–0–1", "½–0–0", "0–½–0", "0–0–½", "2–0–0", "0–2–0", "0–0–2"];
                          else if (doseRoutine === "Twice Daily") ps = ["1–0–1", "0–1–1", "1–1–0", "½–0–½", "0–½–½", "½–½–0", "2–0–2", "0–2–2", "2–2–0"];
                          else if (doseRoutine === "Thrice Daily") ps = ["½–½–½", "1–1–1", "2–2–2"];
                          else if (doseRoutine === "Four Times Daily") ps = ["½–½–½–½", "1–1–1–1", "2–2–2–2"];

                          return (
                            <div className="grid gap-1 flex-1" style={{ gridTemplateColumns: `repeat(${ps.length}, minmax(0, 1fr))` }}>
                              {ps.map((p) => {
                                const isSelected = customPreset === p;
                                return (
                                  <button
                                    key={p}
                                    type="button"
                                    onClick={() => applyPresetToDoseFields(p)}
                                    className={`
 h-9 flex items-center justify-center rounded-lg border transition-all duration-300
 ${isSelected
                                        ? "bg-[#2e37a4] border-gray-200 text-white "
                                        : "bg-white border-gray-100 text-gray-800 hover:border-[#2e37a4] hover:text-black"
                                      }
 `}
                                  >
                                    <span className={`text-[13px] font-black tracking-tighter ${isSelected ? "text-white" : "text-black"}`}>
                                      {p}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>

                      {/* custom morning/afternoon/evening/night controls - Dynamic visibility */}
                      {customOn && (
                        <div className={`grid gap-4 mt-4 ${doseRoutine === "Four Times Daily" ? "grid-cols-4" :
                          (doseRoutine === "Thrice Daily" || doseRoutine === "Twice Daily" || doseRoutine === "Once Daily") ? "grid-cols-3" :
                            "grid-cols-1 md:grid-cols-3"
                          }`}>

                          {/* Morning */}
                          {(doseRoutine !== "As Needed" || true) && (
                            <div>
                              <label className="flex items-center gap-2 text-[16px] text-gray-900 font-bold mb-1">
                                <LuSunrise className="text-[#2e37a4]" />
                                Morning
                              </label>
                              <select
                                value={doseMorning}
                                onChange={(e) => {
                                  setDoseMorning(e.target.value);
                                  setCustomPreset("");
                                }}
                                className={theme.formInputGray}
                              >
                                {DOSE_OPTIONS.map(opt => (
                                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                              </select>
                            </div>
                          )}

                          {/* Afternoon - Shown for Once, Twice, Thrice and Four */}
                          {(doseRoutine === "Once Daily" || doseRoutine === "Twice Daily" || doseRoutine === "Thrice Daily" || doseRoutine === "Four Times Daily") && (
                            <div>
                              <label className="flex items-center gap-2 text-[16px] text-gray-900 font-bold mb-1">
                                <LuSun className="text-[#2e37a4]" />
                                Afternoon
                              </label>
                              <select
                                value={doseAfternoon}
                                onChange={(e) => {
                                  setDoseAfternoon(e.target.value);
                                  setCustomPreset("");
                                }}
                                className={theme.formInputGray}
                              >
                                {DOSE_OPTIONS.map(opt => (
                                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                              </select>
                            </div>
                          )}

                          {/* Evening - Shown only for Four */}
                          {doseRoutine === "Four Times Daily" && (
                            <div>
                              <label className="flex items-center gap-2 text-[16px] text-gray-900 font-bold mb-1">
                                <LuSunset className="text-[#2e37a4]" />
                                Evening
                              </label>
                              <select
                                value={doseEvening}
                                onChange={(e) => {
                                  setDoseEvening(e.target.value);
                                  setCustomPreset("");
                                }}
                                className={theme.formInputGray}
                              >
                                {DOSE_OPTIONS.map(opt => (
                                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                              </select>
                            </div>
                          )}

                          {/* Night - Shown for Once, Twice, Thrice, Four */}
                          {(doseRoutine === "Once Daily" || doseRoutine === "Twice Daily" || doseRoutine === "Thrice Daily" || doseRoutine === "Four Times Daily") && (
                            <div>
                              <label className="flex items-center gap-2 text-[16px] text-gray-900 font-bold mb-1">
                                <BsCloudMoonFill className="text-[#2e37a4]" />
                                Night
                              </label>
                              <select
                                value={doseNight}
                                onChange={(e) => {
                                  setDoseNight(e.target.value);
                                  setCustomPreset("");
                                }}
                                className={theme.formInputGray}
                              >
                                {DOSE_OPTIONS.map(opt => (
                                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                              </select>
                            </div>
                          )}

                        </div>
                      )}
                    </>
                  </div>
                )}

                {/* Buttons half/half row */}
                <div className="grid grid-cols-2 gap-4 mt-6">
                  <button onClick={addPrescription} className="w-full h-11 bg-[#2e37a4] text-white rounded-lg text-[16px] font-bold hover:bg-[#252c80] transition-all">+ Add</button>
                  <button onClick={resetPrescriptionInputs} className="w-full h-11 border border-gray-200 rounded-lg text-[16px] font-bold text-gray-500 hover:bg-gray-50 transition-all">Reset</button>
                </div>


              </div>
            )}
          </div>
        )}



        {/* ================= SIDE SHOW ME BUTTON ================= */}
        <button
          onClick={() => setPrevVisitsOpen(true)}
          className="
 fixed right-0 top-1/2 -translate-y-1/2
 z-40
 bg-[#2e37a4] text-white
 px-3 py-4
 rounded-l-lg
 flex items-center gap-2
 
 transition-all
 "
        >
          <FaHistory className="text-lg" />
        </button>
        {/* ================= PREVIOUS VISITS SLIDE PANEL ================= */}
        <div
          ref={prevPanelRef}
          className={`
 fixed right-0 top-1/2 -translate-y-1/2
 h-[70vh] w-[420px]
 bg-white border border-gray-200 rounded-l-xl
 z-50
 transform transition-transform duration-300 ease-in-out
 ${prevVisitsOpen ? "translate-x-0" : "translate-x-full"}
 `}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 ">
            <div className="flex items-center gap-2">
              <FaHistory className="text-[#2e37a4]" />
              <h3 className="font-semibold text-md">Previous Visits</h3>
            </div>

            <button
              onClick={() => setPrevVisitsOpen(false)}
              className="text-sm text-[#2e37a4] hover:underline"
            >
              Close
            </button>
          </div>

          {/* Content (YOUR EXISTING CODE) */}
          <div className="p-4 overflow-y-auto h-[calc(100%-56px)]">

            {/* 🔽 PASTE YOUR EXISTING PREVIOUS VISITS JSX HERE 🔽 */}
            <div className="space-y-3">
              {previousVisits.length === 0 ? (
                <div className="text-sm text-gray-500">No previous visits</div>
              ) : (
                previousVisits.map((a) => {
                  const d = new Date(a.appointmentDate);
                  const day = String(d.getDate()).padStart(2, "0");
                  const month = d.toLocaleString("en-US", { month: "short" });
                  const year = d.getFullYear();

                  const pType =
                    a.patient?.patientType && /in/i.test(a.patient.patientType)
                      ? "IP"
                      : "OP";

                  const pTypeClass = pType === "OP" ? theme.badgeBlue : theme.badgeGray;

                  const testsCount =
                    a.labTests?.length ??
                    a.tests?.length ??
                    a.diagnosis?.length ??
                    0;

                  return (
                    <div
                      key={a._id}
                      className="rounded-xl p-3.5 flex flex-col gap-3 border border-gray-200 bg-white hover:border-[#2e37a4] transition-all group"
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2">
                          <CiCalendar className="text-[#2e37a4] text-lg" />
                          <span className="text-[14px] font-bold text-gray-800">
                            {day} {month} {year}
                          </span>
                        </div>

                        <button
                          onClick={() => {
                            switchToVisit(a, appointments.findIndex(v => v._id === a._id));
                            setPrevVisitsOpen(false);
                          }}
                          className="flex items-center gap-1 text-[13px] font-black text-[#2e37a4] hover:underline group-hover:translate-x-1 transition-transform"
                        >
                          View <IoIosArrowForward />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 pl-[26px]">
                        <div className={pTypeClass}>
                          {pType}
                        </div>
                        {testsCount > 0 && (
                          <div className="text-[12px] font-medium text-gray-500 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                            {testsCount} test{testsCount > 1 ? "s" : ""}
                          </div>
                        )}
                      </div>
                      {a.diagnosisDescription && (
                        <div className="text-[12px] text-[#2e37a4] font-medium pl-[26px] truncate mt-1" title={a.diagnosisDescription}>
                          Diag Desc: {a.diagnosisDescription}
                        </div>
                      )}
                      {a.labDescription && (
                        <div className="text-[12px] text-[#2e37a4] font-medium pl-[26px] truncate mt-1" title={a.labDescription}>
                          Lab Desc: {a.labDescription}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>



      </div>

      {/* Tabs (full row, 5 columns)
 <div className="mt-6">
 <div className="grid grid-cols-5 gap-3">
 {TAB_DEFS.map((t) => (
 <button
 key={t.key}
 onClick={() => setActiveTab(t.key)}
 className={`flex items-center justify-center gap-2 px-4 py-2 rounded-full text-sm border w-full ${
 activeTab === t.key ? "bg-[#2e37a4] text-white border-gray-200 " : "bg-white text-gray-600 border-gray-300 hover:bg-[#f0f4ff]"
 }`}
 >
 {t.icon}
 <span>{t.label}</span>
 </button>
 ))}
 </div>
 </div> */}

      {/* footer buttons */}
      <div className="flex justify-end gap-3 mt-6">
        <button onClick={() => nav(-1)} className={theme.btnCancel}>Cancel</button>
        <button onClick={handleSave} className={theme.btnPrimary}>Save</button>
      </div>







      {/* View All Previous Visits Modal */}
      {viewAllOpen && (
        <div className="fixed inset-0 z-[99999] flex items-start justify-center pt-16 bg-black/40">
          <div className="w-full max-w-3xl bg-white rounded-xl 
 h-[70vh] flex flex-col">

            {/* Header (fixed) */}
            <div className="flex items-center justify-between p-4 ">
              <h3 className="text-lg font-semibold">Previous Visits</h3>
              <button
                onClick={() => setViewAllOpen(false)}
                className="px-4 py-2 text-sm rounded-md bg-[#2e37a4] text-white hover:bg-[#005bbd]"
              >
                Close
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {previousVisits.length === 0 ? (
                <div className="text-center text-gray-500 py-6">
                  No previous visits found.
                </div>
              ) : (
                previousVisits.map((a) => {
                  const d = new Date(a.appointmentDate);
                  const dateLabel = `${d.getDate()} ${d.toLocaleString("en-US", {
                    month: "short",
                  })} ${d.getFullYear()}`;

                  return (
                    <div
                      key={a._id}
                      className="flex items-center justify-between gap-4 p-3 border border-gray-200 rounded-md bg-[#fafcff]"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap">
                          <div className="text-sm font-medium">{dateLabel}</div>
                          <div className="text-xs text-gray-500">• {a.status}</div>
                          <div className="text-xs text-gray-500">
                            Token:{" "}
                            <span className="font-semibold text-gray-700">
                              {a.tokenNo}
                            </span>
                          </div>
                        </div>

                        <div className="text-sm text-gray-600 mt-1">
                          {a.doctor?.doctorName
                            ? `${a.doctor.doctorName} (${a.doctor.department || "—"})`
                            : "Doctor not assigned"}
                        </div>

                        {a.notes && (
                          <div className="text-sm text-gray-500 mt-1 truncate">
                            {a.notes}
                          </div>
                        )}
                        {a.diagnosisDescription && (
                          <div className="text-sm text-[#2e37a4] mt-1 truncate font-medium">
                            Diag Desc: {a.diagnosisDescription}
                          </div>
                        )}
                        {a.labDescription && (
                          <div className="text-sm text-[#2e37a4] mt-1 truncate font-medium">
                            Lab Desc: {a.labDescription}
                          </div>
                        )}
                      </div>

                      <div className="flex-shrink-0">
                        <button className="flex items-center gap-2 text-[#2e37a4] text-sm">
                          <FiEye /> View
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* View More Lab Tests Modal */}
      {viewMoreOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/40">
          <div className="w-[90vw] h-[80vh] bg-white rounded-xl flex flex-col">
            <div className="relative flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold">All Lab Tests</h3>

              <div className="absolute left-1/2 transform -translate-x-1/2">
                <input
                  type="search"
                  value={viewMoreSearch}
                  onChange={(e) => setViewMoreSearch(e.target.value)}
                  placeholder="Search lab tests..."
                  className="w-[420px] max-w-[60vw] text-sm px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2e37a4]"
                />
              </div>

              <button
                onClick={() => setViewMoreOpen(false)}
                className="px-4 py-2 text-sm rounded-md bg-[#2e37a4] text-white hover:bg-[#005bbd]"
              >
                Close
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {/* Category Filter Tabs */}
              <div className="pb-3 border-b border-gray-100 flex items-center gap-2 overflow-x-auto mb-4" style={{ scrollbarWidth: "none" }}>
                <span className="text-xs font-black text-gray-400 uppercase mr-2 tracking-wider">Category:</span>
                {["All", ...new Set(fullLabCatalog.map(c => c.category).filter(Boolean))].map((category) => {
                  const isActive = selectedLabCategory === category;
                  return (
                    <button
                      key={category}
                      onClick={() => setSelectedLabCategory(category)}
                      className={`px-4.5 py-1.5 rounded-full text-xs font-bold transition-all border whitespace-nowrap ${isActive
                          ? "bg-[#2e37a4] border-gray-200 text-white "
                          : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50/70"
                        }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              {(() => {
                const allLabs = fullLabCatalog;
                const q = viewMoreSearch?.trim().toLowerCase();
                let filteredLabs = q ? allLabs.filter(l =>
                  (l.name || "").toLowerCase().startsWith(q) ||
                  (l.code || "").toLowerCase().startsWith(q) ||
                  (l.category || "").toLowerCase().startsWith(q) ||
                  (l.subTests && l.subTests.some(sub => (sub.name || "").toLowerCase().startsWith(q)))
                ) : allLabs;

                if (selectedLabCategory !== "All") {
                  filteredLabs = filteredLabs.filter(l => (l.category || "").trim().toLowerCase() === selectedLabCategory.toLowerCase());
                }

                if (!allLabs || allLabs.length === 0) return (<div className="text-center text-gray-500 py-6">No lab tests available.</div>);

                return (
                  <>
                    {filteredLabs.length === 0 ? (
                      <div className="text-center text-gray-500 py-12 italic text-sm">
                        No lab tests match the selected category filter or search query.
                      </div>
                    ) : (
                      <div className="grid grid-cols-6 gap-3 mt-4">
                        {filteredLabs.map((lab) => {
                          const isSelected = labList.some(l => l.testName === lab.name) || draftLabTests?.testName === lab.name;
                          return (
                            <label key={lab.code} className="group relative flex items-center justify-between gap-2 cursor-pointer px-3 py-3 rounded-md border border-gray-200 bg-white w-full min-w-0">
                              <div className="absolute left-1/2 bottom-full mb-2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-150 z-20">
                                <div className="relative bg-white text-[14px] text-gray-700 font-semibold px-3 py-2 rounded-lg border border-gray-100 text-left w-fit whitespace-nowrap">
                                  <div className={`font-bold text-gray-800 ${lab.subTests && lab.subTests.length > 0 ? 'border-b pb-1.5 mb-1.5' : ''}`}>
                                    {lab.name}
                                  </div>
                                  {lab.subTests && lab.subTests.length > 0 && (
                                    <div className="space-y-0.5 mt-1.5 text-[13px] text-gray-600 font-medium">
                                      <div className="font-bold text-gray-500 mb-1">Included Tests:</div>
                                      <ul className="list-disc pl-4 space-y-0.5">
                                        {lab.subTests.map((sub, idx) => (
                                          <li key={idx} className="leading-tight">{sub.name}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                  <div className="absolute left-1/2 bottom-[-6px] -translate-x-1/2 w-3 h-3 bg-white rotate-45 border-r border-b border-gray-100 " />
                                </div>
                              </div>

                              <div className="text-sm font-semibold text-[#2e37a4] flex-1 min-w-0 truncate whitespace-nowrap">
                                {lab.name}
                                {labList.some(l => l.testName === `${lab.name} [STAT]`) && (
                                  <span className="ml-1 text-[9px] font-black text-rose-600 bg-rose-50 border border-rose-200 px-1 rounded uppercase tracking-wide">STAT</span>
                                )}
                              </div>
                              <input
                                type="checkbox"
                                className="w-4 h-4 accent-blue-600 rounded border-gray-300 focus:ring-[#2e37a4] cursor-pointer flex-shrink-0"
                                checked={labList.some(l => l.testName === lab.name || l.testName === `${lab.name} [STAT]`) || draftLabTests?.testName === lab.name || draftLabTests?.testName === `${lab.name} [STAT]`}
                                onChange={async (e) => {
                                  const checked = e.target.checked;

                                  if (checked) {
                                    const allAddedNames = [
                                      ...labList.map(l => (l.testName || "").replace(" [STAT]", "")),
                                      ...(draftLabTests ? [(draftLabTests.testName || "").replace(" [STAT]", "")] : [])
                                    ];
                                    const alreadyAdded = fullLabCatalog.some(catalogLab =>
                                      allAddedNames.includes(catalogLab.name) &&
                                      catalogLab.subTests &&
                                      catalogLab.subTests.some(sub => sub.name === lab.name)
                                    );
                                    if (alreadyAdded) {
                                      setToastType('error');
                                      setToastMsg("Already added in this group test");
                                      setTimeout(() => setToastMsg(null), 3000);
                                      return;
                                    }
                                  }

                                  let updated = [...labList];

                                  if (checked) {
                                    const finalName = isStatEnabled ? `${lab.name} [STAT]` : lab.name;
                                    updated.push({ _id: crypto.randomUUID(), testName: finalName, uploadedTime: currentVisitIndex !== 0 ? new Date() : undefined });
                                  } else {
                                    updated = updated.filter(l => l.testName !== lab.name && l.testName !== `${lab.name} [STAT]`);
                                    if (draftLabTests?.testName === lab.name || draftLabTests?.testName === `${lab.name} [STAT]`) {
                                      setDraftLabTests(null);
                                    }
                                  }

                                  setLabList(updated);

                                  if (currentVisitIndex !== 0) {
                                    await fetch(`${API}/api/appointments/${appt._id}`, {
                                      method: "PUT",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({ labTests: updated }),
                                    });
                                  }
                                }}
                              />
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}









      {/* View More Scan Tests Modal */}
      {viewMoreScansOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/40">
          <div className="w-[90vw] h-[80vh] bg-white rounded-xl flex flex-col">
            <div className="relative flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold">All Scan Tests</h3>

              <div className="absolute left-1/2 transform -translate-x-1/2">
                <input
                  type="search"
                  value={viewMoreScanSearch}
                  onChange={(e) => setViewMoreScanSearch(e.target.value)}
                  placeholder="Search scan tests..."
                  className="w-[420px] max-w-[60vw] text-sm px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2e37a4]"
                />
              </div>

              <button
                onClick={() => setViewMoreScansOpen(false)}
                className="px-4 py-2 text-sm rounded-md bg-[#2e37a4] text-white hover:bg-[#005bbd]"
              >
                Close
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {(() => {
                const allScans = fullScanCatalog || [];
                const q = viewMoreScanSearch?.trim().toLowerCase();
                let filteredScans = q ? allScans.filter(s =>
                  (s.name || "").toLowerCase().startsWith(q) ||
                  (s.code || "").toLowerCase().startsWith(q) ||
                  (s.department || "").toLowerCase().startsWith(q)
                ) : allScans;

                if (!allScans || allScans.length === 0) return (<div className="text-center text-gray-500 py-6">No scan tests available.</div>);

                return (
                  <>
                    {filteredScans.length === 0 ? (
                      <div className="text-center text-gray-500 py-12 italic text-sm">
                        No scan tests match the search query.
                      </div>
                    ) : (
                      <div className="grid grid-cols-6 gap-3 mt-4">
                        {filteredScans.map((scan) => {
                          const isSelected = scanList.some(s => s.name === scan.name || s.name === `${scan.name} [STAT]`) || draftScanTests?.name === scan.name || draftScanTests?.name === `${scan.name} [STAT]`;
                          return (
                            <label key={scan.code || scan.name} className="group relative flex items-center justify-between gap-2 cursor-pointer px-3 py-3 rounded-md border border-gray-200 bg-white w-full min-w-0">
                              <div className="text-sm font-semibold text-[#2e37a4] flex-1 min-w-0 truncate whitespace-nowrap">
                                {scan.name}
                                {scanList.some(s => s.name === `${scan.name} [STAT]`) && (
                                  <span className="ml-1 text-[9px] font-black text-rose-600 bg-rose-50 border border-rose-200 px-1 rounded uppercase tracking-wide">STAT</span>
                                )}
                              </div>
                              <input
                                type="checkbox"
                                className="w-4 h-4 accent-blue-600 rounded border-gray-300 focus:ring-[#2e37a4] cursor-pointer flex-shrink-0"
                                checked={isSelected}
                                onChange={async (e) => {
                                  const checked = e.target.checked;
                                  let updated = [...scanList];

                                  if (checked) {
                                    const finalName = isStatEnabled ? `${scan.name} [STAT]` : scan.name;
                                    updated.push({ _id: crypto.randomUUID(), name: finalName, code: scan.code, department: scan.department, price: scan.price, uploadedTime: currentVisitIndex !== 0 ? new Date() : undefined });
                                  } else {
                                    updated = updated.filter(s => s.name !== scan.name && s.name !== `${scan.name} [STAT]`);
                                    if (draftScanTests?.name === scan.name || draftScanTests?.name === `${scan.name} [STAT]`) {
                                      setDraftScanTests(null);
                                    }
                                  }

                                  setScanList(updated);

                                  if (currentVisitIndex !== 0) {
                                    await fetch(`${API}/api/appointments/${appt._id}`, {
                                      method: "PUT",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({ scans: updated }),
                                    });
                                  }
                                }}
                              />
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* All Historical Lab Results Modal */}
      {allLabResultsModalOpen && (() => {
        // Collect all lab tests from all appointments, flattened
        const allHistoricalTests = appointments.flatMap(a =>
          (a.labTests || []).map(t => ({
            ...t,
            // Attach appointment details so we know when it was ordered/completed
            _appointmentDate: a.appointmentDate,
            _appointmentId: a._id
          }))
        )
          .filter(t => String(t._appointmentId) === String(appt?._id))
          .sort((a, b) => new Date(b._appointmentDate || 0) - new Date(a._appointmentDate || 0));

        const savedReqs = JSON.parse(localStorage.getItem("lab_requests") || "[]");
        const catalog = fullLabCatalog.length > 0 ? fullLabCatalog : JSON.parse(localStorage.getItem("lab_catalog") || "[]");

        return (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white w-full max-w-6xl rounded-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
              <div className="bg-[#2e37a4] p-4 flex items-center justify-between text-white">
                <h3 className="font-semibold flex items-center gap-2">
                  <GrTest /> Lab Results - {appt?.appointmentDate ? new Date(appt.appointmentDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : ""}
                </h3>
                <button onClick={() => setAllLabResultsModalOpen(false)} className="hover:rotate-90 transition-transform">
                  <FiArrowLeft className="rotate-90" />
                </button>
              </div>

              <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4 bg-gray-50/50">
                {allHistoricalTests.length > 0 ? (
                  <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-sm text-gray-600">
                      <thead className="bg-gray-100 text-gray-700 uppercase font-bold text-[11px] tracking-wider border-b border-gray-200">
                        <tr>
                          <th className="px-4 py-3">Test Description</th>
                          <th className="px-4 py-3 text-center">Result Value</th>
                          <th className="px-4 py-3 text-center">Biological Reference Range</th>
                          <th className="px-4 py-3 text-center">Interpretation Flag</th>
                          <th className="px-4 py-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {allHistoricalTests.map((l, i) => {
                          const requestApptId = l._appointmentId;
                          const matchedReq = savedReqs.find(r =>
                            (r.appointmentId === requestApptId && r.labTestId === l._id) ||
                            (r.appointmentId === requestApptId && r.testName === l.testName)
                          ) || l;

                          const testDetails = catalog.find(c =>
                            c.code === matchedReq.testCode ||
                            (c.name || "").toLowerCase() === (matchedReq.testName || "").toLowerCase()
                          );

                          const hasSubTests = testDetails && testDetails.subTests && testDetails.subTests.length > 0;

                          return (
                            <React.Fragment key={i}>
                              <tr className="hover:bg-gray-50 transition-colors">
                                <td className="px-4 py-3 font-semibold text-gray-900">{l.testName} {hasSubTests ? "(Group)" : ""}</td>
                                <td className="px-4 py-3 text-center font-bold text-gray-900">{!hasSubTests ? (l.resultValue || "-") : ""}</td>
                                <td className="px-4 py-3 text-center text-gray-500">
                                  {!hasSubTests && testDetails && testDetails.refRange ? `${testDetails.refRange} ${testDetails.unit === "-" ? "" : testDetails.unit || ""}` : ""}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  {!hasSubTests ? (
                                    matchedReq.resultFlag ? (
                                      <span className={`px-2 py-0.5 rounded border font-bold text-xs ${matchedReq.resultFlag === "High" ? "text-red-700 bg-red-50 border-red-200" :
                                          matchedReq.resultFlag === "Low" ? "text-[#252c80] bg-[#f0f4ff] border-blue-200" :
                                            "text-green-700 bg-green-50 border-green-200"
                                        }`}>
                                        {matchedReq.resultFlag}
                                      </span>
                                    ) : (
                                      <span className="text-gray-400 italic text-xs">-</span>
                                    )
                                  ) : ""}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  {!hasSubTests ? (
                                    l.status === "Resulted" || l.status === "Completed" ? (
                                      <span className="text-[10px] font-black uppercase tracking-wider text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200">
                                        Resulted
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-500 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                        {l.status || "Pending"}
                                      </span>
                                    )
                                  ) : ""}
                                </td>
                              </tr>
                              {hasSubTests && testDetails.subTests.map((sub, subIdx) => {
                                const subRes = (matchedReq.subResults || []).find(sr => sr.name === sub.name);
                                return (
                                  <tr key={`sub-${i}-${subIdx}`} className="bg-gray-50/50 hover:bg-gray-100/50 transition-colors border-t-0">
                                    <td className="px-4 py-2 pl-8 text-gray-600 text-[13px] flex items-center gap-2">
                                      <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
                                      {sub.name}
                                    </td>
                                    <td className="px-4 py-2 text-center font-semibold text-gray-700 text-[13px]">{subRes ? (subRes.value || "-") : "-"}</td>
                                    <td className="px-4 py-2 text-center text-gray-500 text-[13px]">
                                      {sub.refRange ? `${sub.refRange} ${sub.unit === "-" ? "" : sub.unit || ""}` : "-"}
                                    </td>
                                    <td className="px-4 py-2 text-center">
                                      {subRes && subRes.flag ? (
                                        <span className={`px-1.5 py-0.5 rounded border font-bold text-[10px] ${subRes.flag === "High" ? "text-red-700 bg-red-50 border-red-200" :
                                            subRes.flag === "Low" ? "text-[#252c80] bg-[#f0f4ff] border-blue-200" :
                                              "text-green-700 bg-green-50 border-green-200"
                                          }`}>
                                          {subRes.flag}
                                        </span>
                                      ) : (
                                        <span className="text-gray-400 italic text-[13px]">-</span>
                                      )}
                                    </td>
                                    <td className="px-4 py-2 text-center">
                                      {l.status === "Resulted" || l.status === "Completed" ? (
                                        <span className="text-[10px] font-black uppercase tracking-wider text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200">
                                          Resulted
                                        </span>
                                      ) : (
                                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-500 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                          {l.status || "Pending"}
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                )
                              })}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center text-gray-400 py-10 italic flex flex-col items-center justify-center gap-2">
                    <GrTest className="text-3xl text-gray-200" />
                    No lab tests found for this visit.
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-gray-100 flex justify-end">
                <button
                  onClick={() => setAllLabResultsModalOpen(false)}
                  className="px-6 py-2 bg-gray-100 text-gray-600 font-bold rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Detailed A to Z Hospital Report Modal */}
      {activeReportRequest && (() => {
        const savedReqs = JSON.parse(localStorage.getItem("lab_requests") || "[]");
        const catalog = JSON.parse(localStorage.getItem("lab_catalog") || "[]");

        // Find the matched request in localStorage lab_requests
        const requestApptId = activeReportRequest._appointmentId || appt?._id;
        const matchedReq = savedReqs.find(r =>
          (r.appointmentId === requestApptId && r.labTestId === activeReportRequest._id) ||
          (r.appointmentId === requestApptId && r.testName === activeReportRequest.testName)
        ) || activeReportRequest;

        // Find the matched test in catalog to read refRange and unit
        const testDetails = catalog.find(c =>
          c.code === matchedReq.testCode ||
          c.name.toLowerCase() === matchedReq.testName.toLowerCase()
        );

        return (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="bg-white rounded-lg w-full max-w-2xl my-8 overflow-hidden animate-in zoom-in-95 duration-200 text-gray-800">
              {/* Header / Action Bar */}
              <div className="bg-gray-900 text-white px-6 py-4 flex justify-between items-center no-print">
                <h3 className="px-4 py-2 rounded-full text-sm font-medium
 bg-[#2e37a4] text-white
 flex items-center gap-2
 hover:bg-[#252c80] transition shadow-sm"
                >
                  <TbReportAnalytics className="text-lg" /> Diagnostic Report Preview
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveReportRequest(null)}
                    className="bg-gray-700 hover:bg-gray-600 text-white font-semibold px-4 py-2 rounded text-xs transition-all"
                  >
                    Close
                  </button>
                </div>
              </div>

              {/* Diagnostic Report Page Markup */}
              <div id="lab-report-print-area" className="p-8 space-y-6 bg-white min-h-[500px]">
                {/* Report Header */}
                <div className="flex justify-between items-start border-b-2 border-gray-200 pb-5">
                  <div>
                    <h1 className="text-xl font-extrabold text-blue-900 tracking-tight uppercase">A to Z Hospital & Diagnostics</h1>
                    <p className="text-[10px] text-gray-500 mt-1">
                      100 Feet Ring Road, JP Nagar 2nd Phase, Bengaluru - 560078<br />
                      Phone: +91 80 4321 8765 | Email: lab@atozclinic.com
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-gray-800">
                      {(testDetails?.category || "CLINICAL BIOCHEMISTRY").toUpperCase()} & HAEMATOLOGY
                    </div>
                    <div className="text-[10px] text-gray-500 mt-1">Accredited Lab Center | ISO 9001:2015</div>
                  </div>
                </div>

                {/* Patient details block */}
                <div className="grid grid-cols-2 gap-y-2 gap-x-6 text-xs bg-gray-50 p-4 border border-gray-200 rounded">
                  <div>Patient Name: <b className="text-gray-900">{appt?.patient?.patientName}</b></div>
                  <div>Lab Request ID: <b className="text-gray-900">{matchedReq.id || `REQ-${Math.floor(1000 + Math.random() * 9000)}`}</b></div>
                  <div>Age / Gender: <b className="text-gray-900">{appt?.patient?.age || "-"} yrs / {appt?.patient?.gender || "Male"}</b></div>
                  <div>Date & Time: <b className="text-gray-900">{matchedReq.completedDate ? new Date(matchedReq.completedDate).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : (matchedReq.requestedDate ? new Date(matchedReq.requestedDate).toLocaleString() : new Date(appt?.appointmentDate).toLocaleString())}</b></div>
                  <div>Referral Doctor: <b className="text-gray-900">{matchedReq.doctorName || appt?.doctor?.doctorName || "Aslin"}</b></div>
                  <div>Sample Source: <b className="text-gray-900">{matchedReq.sample || testDetails?.sample || "Whole Blood"}</b></div>
                </div>

                {/* Results table */}
                <div className="pt-4 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600 border-b pb-1">Test Parameter Analysis</h3>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-300 text-gray-500 font-bold">
                        <th className="py-2 text-left">Test Description</th>
                        <th className="py-2 text-center">Observed Value</th>
                        <th className="py-2 text-center">Biological Reference Range</th>
                        <th className="py-2 text-center">Interpretation Flag</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-gray-100 font-semibold text-gray-900">
                        <td className="py-3 text-left">{matchedReq.testName}</td>
                        <td className="py-3 text-center text-sm font-bold">{matchedReq.resultValue}</td>
                        <td className="py-3 text-center text-gray-500">
                          {testDetails ? `${testDetails.refRange} ${testDetails.unit === "-" ? "" : testDetails.unit}` : "-"}
                        </td>
                        <td className="py-3 text-center">
                          <span className={`px-2 py-0.5 rounded border font-bold text-xs ${matchedReq.resultFlag === "High" ? "text-red-700 bg-red-50 border-red-200" :
                              matchedReq.resultFlag === "Low" ? "text-[#252c80] bg-[#f0f4ff] border-blue-200" :
                                "text-green-700 bg-green-50 border-green-200"
                            }`}>
                            {matchedReq.resultFlag || "Normal"}
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Notes */}
                {matchedReq.notes && (
                  <div className="border border-gray-100 p-3 bg-gray-50/50 rounded mt-6">
                    <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Analysis Notes / Remarks:</h4>
                    <p className="text-xs text-gray-700 mt-1 italic">"{matchedReq.notes}"</p>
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
        );
      })()}

      {/* Edit Vitals Modal */}
      {vitalsModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-[#2e37a4] p-4 flex items-center justify-between text-white">
              <h3 className="font-semibold flex items-center gap-2">
                <FiActivity /> Update Vitals
              </h3>
              <button onClick={() => setVitalsModalOpen(false)} className="hover:rotate-90 transition-transform">
                <FiArrowLeft className="rotate-90" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-500 uppercase">Temperature </label>
                  <div className="flex w-full bg-gray-50 border border-gray-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-[#2e37a4] transition-all">
                    <input
                      type="text"
                      value={tempVitals.temperatureValue}
                      onChange={(e) => setTempVitals({ ...tempVitals, temperatureValue: e.target.value })}
                      className="flex-1 px-3 py-2 bg-transparent outline-none"
                      placeholder="98.6"
                    />
                    <select
                      value={tempVitals.temperatureUnit || "F"}
                      onChange={(e) => setTempVitals({ ...tempVitals, temperatureUnit: e.target.value })}
                      className="bg-transparent border-l border-gray-200 px-2 py-2 outline-none text-gray-500 font-bold"
                    >
                      <option value="F">°F</option>
                      <option value="C">°C</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-500 uppercase">Pulse (bpm)</label>
                  <input
                    type="text"
                    value={tempVitals.pulseRate}
                    onChange={(e) => setTempVitals({ ...tempVitals, pulseRate: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2e37a4] outline-none transition-all"
                    placeholder="72"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Blood Pressure (mmHg)</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={(tempVitals.bloodPressure || "").split('/')[0] || ""}
                    onChange={(e) => {
                      const sbp = e.target.value;
                      const dbp = (tempVitals.bloodPressure || "").split('/')[1] || "";
                      setTempVitals({ ...tempVitals, bloodPressure: sbp || dbp ? `${sbp}/${dbp}` : "" });
                    }}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2e37a4] outline-none transition-all"
                    placeholder="SBP (120)"
                  />
                  <span className="text-gray-400 font-bold">/</span>
                  <input
                    type="text"
                    value={(tempVitals.bloodPressure || "").split('/')[1] || ""}
                    onChange={(e) => {
                      const sbp = (tempVitals.bloodPressure || "").split('/')[0] || "";
                      const dbp = e.target.value;
                      setTempVitals({ ...tempVitals, bloodPressure: sbp || dbp ? `${sbp}/${dbp}` : "" });
                    }}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2e37a4] outline-none transition-all"
                    placeholder="DBP (80)"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-500 uppercase">Height (cm)</label>
                  <input
                    type="text"
                    value={tempVitals.heightValue}
                    onChange={(e) => setTempVitals({ ...tempVitals, heightValue: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2e37a4] outline-none transition-all"
                    placeholder="170"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-500 uppercase">Weight (kg)</label>
                  <input
                    type="text"
                    value={tempVitals.weightValue}
                    onChange={(e) => setTempVitals({ ...tempVitals, weightValue: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#2e37a4] outline-none transition-all"
                    placeholder="65"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 bg-gray-50 flex gap-3">
              <button
                type="button"
                onClick={() => setVitalsModalOpen(false)}
                className={`${theme.btnCancel} flex-1 justify-center`}
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateVitals}
                className="flex-1 py-2 text-sm font-bold text-white bg-[#2e37a4] rounded-xl hover:bg-[#005bbd] transition-all"
              >
                Update Vitals
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Patient Details Modal */}
      {patientModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-[85%] max-w-7xl h-[90vh] rounded-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col">
            {/* Modal Header */}
            <div className="bg-[#2e37a4] p-8 text-white relative flex-shrink-0">
              <button
                onClick={() => { setPatientModalOpen(false); setSelectedModalVisitId(null); }}
                className="absolute right-6 top-6 w-10 h-10 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition-all group"
              >
                <FiX className="text-2xl group-hover:rotate-90 transition-transform" />
              </button>
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center border-2 border-white/30 ">
                  <FiUser className="text-4xl" />
                </div>
                <div>
                  <h2 className="text-3xl font-black tracking-tight">{appt.patient.patientName}</h2>
                  <div className="flex items-center gap-3 mt-1">
                    <p className="opacity-80 text-sm font-bold uppercase tracking-widest bg-white/20 px-3 py-0.5 rounded">#{appt.patient.patientId}</p>
                    <span className="w-1.5 h-1.5 rounded-full bg-white/40"></span>
                    <p className="opacity-80 text-sm font-bold uppercase tracking-widest">{appt.patient.patientType || 'Out Patient'}</p>
                    <span className="w-1.5 h-1.5 rounded-full bg-white/40"></span>
                    <p className="opacity-90 text-sm font-black uppercase tracking-widest">
                      Dr. {selectedModalVisitId
                        ? (appointments.find(v => String(v._id) === String(selectedModalVisitId))?.doctor?.doctorName || appt.doctor?.doctorName)
                        : appt.doctor?.doctorName}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-8 overflow-y-auto flex-1 custom-scrollbar">
              {patientLoading ? (
                <div className="py-20 flex flex-col items-center gap-4">
                  <div className="w-10 h-10 border-4 border-gray-200 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-gray-500 font-bold text-sm animate-pulse uppercase tracking-[0.3em]">Syncing Clinical Data...</p>
                </div>
              ) : fullPatient ? (
                <div className="space-y-10">
                  {/* Basic Information Section */}
                  <div className="bg-white rounded-3xl border border-gray-100 p-8 ">
                    <h3 className="text-xs font-black text-[#2e37a4] uppercase tracking-[0.2em] mb-8 border-l-4 border-gray-200 pl-4">Basic Information</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-8">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Date of Birth</p>
                        <p className="text-xs font-bold text-gray-800 whitespace-nowrap">{fullPatient.dob ? new Date(fullPatient.dob).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Age</p>
                        <p className="text-xs font-bold text-gray-800">{calculateAge(fullPatient.dob)}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Gender</p>
                        <p className="text-xs font-bold text-gray-800">{fullPatient.gender || '-'}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Blood Group</p>
                        <span className="inline-block px-2 py-0.5 bg-red-50 text-red-600 rounded-md text-[10px] font-black">{fullPatient.bloodGroup || '-'}</span>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Marital Status</p>
                        <p className="text-xs font-bold text-gray-800 whitespace-nowrap">{fullPatient.maritalStatus || '-'}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Mobile Number</p>
                        <p className="text-xs font-bold text-gray-800 font-mono whitespace-nowrap">{fullPatient.mobile || '-'}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Email Address</p>
                        <p className="text-xs font-bold text-gray-800 break-all leading-tight">{fullPatient.email || '-'}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Address</p>
                        <p className="text-xs font-bold text-gray-800 leading-tight line-clamp-2">{fullPatient.address || '-'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Discretion Section (if exists) */}
                  {fullPatient.discretion && (
                    <div className="bg-amber-50 rounded-3xl border border-amber-100 p-8 ">
                      <h3 className="text-xs font-black text-amber-600 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                        <GrNotes /> Doctor's Clinical Discretion
                      </h3>
                      <p className="text-sm text-amber-900 font-bold leading-relaxed">{fullPatient.discretion}</p>
                    </div>
                  )}

                  {/* Side Tab Consultation Section */}
                  <div className="pt-10 border-t border-gray-100 flex gap-8">
                    {/* Left: Consultation List */}
                    <div className="w-72 flex-shrink-0">
                      <h3 className="px-4 py-2 rounded-full text-sm font-medium
 bg-[#2e37a4] text-white
 flex items-center gap-2
 hover:bg-[#252c80] transition shadow-sm"
                      >
                        <TbReportAnalytics className="text-lg" />
                        Today's Consultations
                      </h3>
                      <div className="space-y-3 pr-4 max-h-[500px] overflow-y-auto custom-scrollbar">
                        {appointments
                          .filter(a => {
                            const d1 = new Date(a.appointmentDate).toISOString().split('T')[0];
                            const d2 = new Date(appt.appointmentDate).toISOString().split('T')[0];
                            return d1 === d2 && a._id !== appt._id;
                          })
                          .map((v) => {
                            const isSelected = String(selectedModalVisitId) === String(v._id);
                            return (
                              <button
                                key={v._id}
                                onClick={() => setSelectedModalVisitId(isSelected ? null : v._id)}
                                className={`
 w-full text-left p-3 rounded-2xl border transition-all duration-300 group relative overflow-hidden
 ${isSelected
                                    ? "bg-[#2e37a4] border-gray-200 text-white "
                                    : "bg-white border-gray-100 hover:border-[#2e37a4] text-gray-700 "}
 `}
                              >
                                <div className={`absolute top-0 right-0 p-2 transition-opacity ${isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
                                  <FiEye className={`text-xs ${isSelected ? "text-blue-200" : "text-[#2e37a4]"}`} />
                                </div>
                                <p className={`text-[10px] font-black uppercase tracking-wider mb-1 ${isSelected ? "text-blue-100" : "text-gray-400"}`}>
                                  {new Date(v.appointmentDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                </p>
                                <p className="text-sm font-black truncate">Dr. {v.doctor?.doctorName || 'Consultation'}</p>
                                <p className={`text-[10px] font-bold mt-1 uppercase tracking-tighter ${isSelected ? "text-blue-100" : "text-gray-500"}`}>
                                  {v.doctor?.department || 'General'}
                                </p>
                              </button>
                            );
                          })
                        }
                        {appointments.filter(a => {
                          const d1 = new Date(a.appointmentDate).toISOString().split('T')[0];
                          const d2 = new Date(appt.appointmentDate).toISOString().split('T')[0];
                          return d1 === d2 && a._id !== appt._id;
                        }).length === 0 && (
                            <div className="py-20 text-center border-2 border-dashed border-gray-100 rounded-3xl">
                              <p className="text-xs text-gray-400 font-bold italic uppercase tracking-widest">No other clinician reports for today.</p>
                            </div>
                          )}
                      </div>
                    </div>

                    {/* Right: Consultation Report Detail */}
                    <div className="flex-1 bg-gray-50/50 rounded-[2rem] border border-gray-100 p-8 min-h-[500px] relative overflow-hidden">
                      {selectedModalVisitId ? (() => {
                        const v = appointments.find(a => a._id === selectedModalVisitId);
                        if (!v) return null;
                        return (
                          <div className="animate-in fade-in slide-in-from-right-8 duration-500">
                            <div className="flex items-center justify-between mb-8 pb-6 border-b border-gray-200/50">
                              <div className="flex items-center gap-5">
                                <div className="px-4 py-2 rounded-full text-sm font-medium
 bg-[#2e37a4] text-white
 flex items-center gap-2
 hover:bg-[#252c80] transition shadow-sm"
                                >
                                  <TbReportAnalytics size={28} />
                                </div>
                                <div>
                                  <h4 className="text-2xl font-black text-gray-900 tracking-tight">Clinical Consultation Report</h4>
                                  <p className="text-xs text-gray-500 font-bold uppercase tracking-[0.2em] mt-1">
                                    Dr. {v.doctor?.doctorName} • {v.doctor?.department} • {new Date(v.appointmentDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="bg-white/50 rounded-3xl border border-gray-100 p-8 ">
                              {(() => {
                                const { saved, drafts } = groupClinicalByTime(
                                  v.diagnosis || [],
                                  v.labTests || [],
                                  v.scans || [],
                                  v.prescriptions || []
                                );

                                const isEmpty = saved.length === 0 &&
                                  drafts.diagnosis.length === 0 &&
                                  drafts.labs.length === 0 &&
                                  drafts.scans.length === 0 &&
                                  drafts.prescriptions.length === 0;

                                const renderSection = (title, items, type) => {
                                  if (!items || items.length === 0) return null;
                                  const accentColor = "text-[#2e37a4]";
                                  const borderColor = "border-gray-200";

                                  return (
                                    <div className="mb-6 last:mb-0">
                                      <h5 className={`text-[12px] font-black uppercase ${accentColor} mb-3 tracking-wider flex items-center gap-2`}>
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#3b45b5]" />
                                        {title}
                                      </h5>
                                      <div className="space-y-2 ml-2.5">
                                        {type === "clinical" ? (
                                          items.map((item, i) => (
                                            <div key={i} className={`text-[15px] text-gray-700 font-medium pl-4 border-l-2 ${borderColor} py-1 bg-white/40 rounded-r-lg`}>
                                              {item.type || item.testName || item.name}
                                            </div>
                                          ))
                                        ) : type === "lab" ? (
                                          items.map((item, i) => (
                                            <div key={i} className={`text-[15px] text-gray-700 font-medium pl-4 border-l-2 ${borderColor} py-2 bg-white/40 rounded-r-lg flex flex-col md:flex-row md:items-center justify-between gap-2 mb-1`}>
                                              <span className="font-bold text-gray-800">{item.testName}</span>
                                              {item.resultValue ? (
                                                <div className="flex flex-wrap items-center gap-2">
                                                  <span className="text-[11px] text-gray-400 font-bold uppercase tracking-wider">Result:</span>
                                                  <span className={`px-2 py-0.5 text-xs font-black rounded border ${item.resultFlag === "High" ? "bg-red-50 text-red-700 border-red-200" :
                                                      item.resultFlag === "Low" ? "bg-[#f0f4ff] text-[#252c80] border-blue-200" :
                                                        "bg-green-50 text-green-700 border-green-200"
                                                    }`}>
                                                    {item.resultValue} {item.resultFlag && `(${item.resultFlag})`}
                                                  </span>
                                                  {item.notes && (
                                                    <span className="text-[11px] text-gray-400 font-semibold italic max-w-[250px] truncate" title={item.notes}>
                                                      ({item.notes})
                                                    </span>
                                                  )}
                                                </div>
                                              ) : item.status === "Sample Collected" ? (
                                                <span className="text-[10px] font-black uppercase text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded tracking-wider">
                                                  Sample Collected
                                                </span>
                                              ) : (
                                                <span className="text-[10px] font-black uppercase text-[#2e37a4] bg-[#f0f4ff] border border-blue-200 px-2 py-0.5 rounded tracking-wider">
                                                  Pending
                                                </span>
                                              )}
                                            </div>
                                          ))
                                        ) : (
                                          <div className="space-y-2">
                                            {items.map((p, i) => (
                                              <div key={i} className="grid grid-cols-[24px_1.5fr_1fr_1.2fr] gap-4 items-center py-2.5 px-4 bg-white/40 rounded-xl border border-gray-50/50">
                                                <span className="text-[11px] font-bold text-gray-300">{i + 1}</span>
                                                <span className="text-[15px] text-gray-800 font-bold truncate">{p.medicineName}</span>
                                                <span className="text-[13px] text-gray-500 text-center font-bold">{p.duration?.days ? `${p.duration.days} Days` : "-"}</span>
                                                <span className="text-[14px] font-black text-right text-[#2e37a4]">
                                                  {(() => {
                                                    const c = p.custom;
                                                    const fmt = (v) => {
                                                      if (v === "" || v == null) return "0";
                                                      const s = String(v).trim();
                                                      if (s === "0.5") return "½";
                                                      if (s === "0.25") return "¼";
                                                      if (s === "0") return "0";
                                                      return s;
                                                    };
                                                    if (c && typeof c === "object") {
                                                      if (p.routine === "Four Times Daily") return [fmt(c.morning), fmt(c.afternoon), fmt(c.evening), fmt(c.night)].join(" ");
                                                      return [fmt(c.morning), fmt(c.afternoon), fmt(c.night)].join(" ");
                                                    }
                                                    if (p.routine === "Once Daily") return "1 0 0";
                                                    if (p.routine === "Twice Daily") return "1 0 1";
                                                    if (p.routine === "Thrice Daily") return "1 1 1";
                                                    if (p.routine === "Four Times Daily") return "1 1 1 1";
                                                    return p.routine || "-";
                                                  })()}
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                };

                                return (
                                  <div className="space-y-12">
                                    {/* SAVED BLOCKS */}
                                    {saved.map((grp) => (
                                      <div key={grp.time}>
                                        <div className="flex items-center gap-4 mb-6">
                                          <span className="text-[12px] font-black text-[#2e37a4] uppercase tracking-[0.2em] bg-[#f0f4ff]/50 px-4 py-1.5 rounded-full border border-gray-200/50">
                                            {formatTime(grp.time)}
                                          </span>
                                          <div className="flex-1 h-px bg-gradient-to-r from-blue-100 to-transparent" />
                                        </div>

                                        <div className="space-y-8">
                                          {renderSection("Diagnosis", grp.diagnosis, "clinical")}
                                          {renderSection("Lab Testing", grp.labs, "lab")}
                                          {renderSection("Scan Testing", grp.scans, "clinical")}
                                          {renderSection("Medication Prescription", grp.prescriptions, "prescription")}
                                        </div>
                                      </div>
                                    ))}

                                    {/* DIAGNOSIS DESCRIPTION (IF SAVED) */}
                                    {v.diagnosisDescription && (
                                      <div className="mb-6 mt-4">
                                        <h5 className="text-[12px] font-black uppercase text-[#2e37a4] mb-3 tracking-wider flex items-center gap-2">
                                          <span className="w-1.5 h-1.5 rounded-full bg-[#3b45b5]" />
                                          Diagnosis Description
                                        </h5>
                                        <div className="text-[15px] text-gray-700 font-medium pl-4 border-l-2 border-gray-200 py-1 bg-white/40 rounded-r-lg">
                                          {v.diagnosisDescription}
                                        </div>
                                      </div>
                                    )}

                                    {/* LAB DESCRIPTION (IF SAVED) */}
                                    {v.labDescription && (
                                      <div className="mb-6 mt-4">
                                        <h5 className="text-[12px] font-black uppercase text-[#2e37a4] mb-3 tracking-wider flex items-center gap-2">
                                          <span className="w-1.5 h-1.5 rounded-full bg-[#3b45b5]" />
                                          Lab Description
                                        </h5>
                                        <div className="text-[15px] text-gray-700 font-medium pl-4 border-l-2 border-gray-200 py-1 bg-white/40 rounded-r-lg">
                                          {v.labDescription}
                                        </div>
                                      </div>
                                    )}

                                    {/* NEXT VISIT (IF SAVED IN APPT) */}
                                    {v.nextVisit?.date && (
                                      <div className="mt-8 pt-8 border-t border-gray-200/50">
                                        <h5 className="text-[12px] font-black uppercase text-[#2e37a4] mb-3 tracking-wider flex items-center gap-2">
                                          <span className="w-1.5 h-1.5 rounded-full bg-[#3b45b5]" />
                                          Next Visit / Follow-up
                                        </h5>
                                        <div className="ml-2.5 p-4 bg-white/50 rounded-xl border border-gray-200">
                                          <div className="flex items-center gap-3 mb-2">
                                            <span className="text-[15px] font-black text-gray-800">
                                              {new Date(v.nextVisit.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                            </span>
                                            <span className="px-2 py-0.5 bg-[#2e37a4] text-white text-[10px] font-black rounded-full uppercase tracking-widest">Confirmed</span>
                                          </div>
                                          {v.nextVisit.notes && (
                                            <p className="text-[14px] text-gray-600 font-medium italic">{v.nextVisit.notes}</p>
                                          )}
                                        </div>
                                      </div>
                                    )}

                                    {/* DRAFTS (if any in historical record) */}
                                    {(drafts.diagnosis.length > 0 || drafts.labs.length > 0 || drafts.scans.length > 0 || drafts.prescriptions.length > 0) && (
                                      <div className="space-y-8">
                                        <div className="flex items-center gap-4 mb-6">
                                          <span className="text-[12px] font-black text-gray-400 uppercase tracking-[0.2em] bg-gray-50 px-4 py-1.5 rounded-full border border-gray-100">
                                            Current Drafts
                                          </span>
                                          <div className="flex-1 h-px bg-gradient-to-r from-gray-100 to-transparent" />
                                        </div>
                                        {renderSection("Diagnosis", drafts.diagnosis, "clinical")}
                                        {renderSection("Lab Testing", drafts.labs, "lab")}
                                        {renderSection("Scan Testing", drafts.scans, "clinical")}
                                        {renderSection("Medication Prescription", drafts.prescriptions, "prescription")}
                                      </div>
                                    )}

                                    {isEmpty && (
                                      <div className="py-24 flex flex-col items-center gap-4 text-gray-300">
                                        <div className="w-20 h-20 rounded-[2.5rem] bg-gray-50 flex items-center justify-center">
                                          <BsPrescription2 size={40} className="opacity-20" />
                                        </div>
                                        <p className="italic text-sm font-bold uppercase tracking-widest opacity-60">No records found for this consultation</p>
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        );
                      })() : (
                        <div className="h-full flex flex-col items-center justify-center text-gray-300 gap-6 opacity-40">
                          <div className="px-4 py-2 rounded-full text-sm font-medium
 bg-[#2e37a4] text-white
 flex items-center gap-2
 hover:bg-[#252c80] transition shadow-sm"
                          >
                            <TbReportAnalytics size={48} />
                          </div>
                          <p className="text-sm font-black uppercase tracking-[0.3em] italic text-center max-w-[280px] leading-relaxed">Select a consultation from the side tab to view clinical records</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-20 text-center">
                  <p className="text-red-500 font-black uppercase tracking-widest">Error: Synchronization Failed</p>
                  <p className="text-gray-400 text-sm mt-2 font-bold">Could not retrieve patient records from the clinical database.</p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => { setPatientModalOpen(false); setSelectedModalVisitId(null); }}
                className="px-6 py-2.5 text-sm font-black text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
              >
                Close
              </button>
              <Link
                to={`/patients/${appt.patient.patientId}/edit`}
                className="px-6 py-2.5 bg-white border border-gray-200 text-[#2e37a4] rounded-xl text-sm font-black hover:bg-[#f0f4ff] transition-all flex items-center gap-2"
              >
                <FiEdit3 /> Edit Profile
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
