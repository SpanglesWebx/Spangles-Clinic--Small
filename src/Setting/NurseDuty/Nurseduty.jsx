import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { FaTimes, FaUserNurse, FaPlus } from "react-icons/fa";
import { TbCalendar, TbRefresh, TbWand } from "react-icons/tb";
import { FiEdit, FiFilter } from "react-icons/fi";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination";

const API = import.meta.env.VITE_API_URL;
const STORAGE_KEY = "clinic_nurse_duty_v1";

const mergeDutyNurses = (apiList) => {
  return (apiList || []).slice().sort((a, b) =>
    (a.nurseName || "").localeCompare(b.nurseName || "", undefined, { sensitivity: "base" }),
  );
};

let SHIFTS = [];

let SHIFT_ORDER = [];

const loadShifts = () => {
  try {
    const saved = localStorage.getItem("clinic_shifts_v1");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        SHIFTS = parsed;
        SHIFT_ORDER = parsed.map(s => s.id);
      }
    }
  } catch(e) {}
};
loadShifts(); // initial load

const shiftLabel = (id) => SHIFTS.find((s) => s.id === id)?.label || id;
const shiftTime = (id) => SHIFTS.find((s) => s.id === id)?.time || "";

const todayStr = () => new Date().toISOString().split("T")[0];

const formatDutyDay = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(`${dateStr}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long" });
};

const formatDutyDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(`${dateStr}T12:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

/** Previous calendar day (YYYY-MM-DD). */
const getPreviousDate = (dateStr) => {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
};

const getNextDate = (dateStr) => {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
};

const getDateOffset = (dateStr, offsetDays) => {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
};

const getDatesInRange = (startStr, endStr) => {
  const start = new Date(`${startStr}T12:00:00`);
  const end = new Date(`${endStr}T12:00:00`);
  const dates = [];
  const current = new Date(start);
  while (current <= end) {
    const iso = current.toISOString().split("T")[0];
    dates.push({ date: iso });
    current.setDate(current.getDate() + 1);
  }
  return dates;
};


/** Monday → Sunday for the week that contains dateStr. */
const getWeekDaysMonSun = (dateStr) => {
  const d = new Date(`${dateStr}T12:00:00`);
  const day = d.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + mondayOffset);
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(monday);
    x.setDate(monday.getDate() + i);
    const iso = x.toISOString().split("T")[0];
    return {
      date: iso,
      shortDay: x.toLocaleDateString("en-GB", { weekday: "short" }),
      longDay: x.toLocaleDateString("en-GB", { weekday: "long" }),
      dateLabel: x.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
      }),
    };
  });
};

const getDaysInMonth = (dateStr) => {
  const d = new Date(`${dateStr}T12:00:00`);
  const year = d.getFullYear();
  const month = d.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  
  return Array.from({ length: daysInMonth }, (_, i) => {
    const x = new Date(year, month, i + 1, 12, 0, 0);
    const iso = x.toISOString().split("T")[0];
    return {
      date: iso,
      shortDay: x.toLocaleDateString("en-GB", { weekday: "short" }),
      longDay: x.toLocaleDateString("en-GB", { weekday: "long" }),
      dateLabel: x.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
      }),
    };
  });
};

const CustomDatePicker = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const currentDate = value ? new Date(value) : new Date();
  const [viewDate, setViewDate] = useState(currentDate);

  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const firstDay = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay();

  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  const handleSelect = (day) => {
    const newDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    const yyyy = newDate.getFullYear();
    const mm = String(newDate.getMonth() + 1).padStart(2, '0');
    const dd = String(newDate.getDate()).padStart(2, '0');
    onChange(`${yyyy}-${mm}-${dd}`);
    setIsOpen(false);
  };

  const nextMonth = (e) => { e.stopPropagation(); setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1)); };
  const prevMonth = (e) => { e.stopPropagation(); setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1)); };

  const displayDate = value ? new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-') : 'Select Date';

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className={`${theme.formInputGray} pl-9 cursor-pointer flex items-center !h-[34px]`}
      >
        <svg className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
        <span className="whitespace-nowrap text-[13px] text-gray-700">{displayDate}</span>
      </div>
      
      {isOpen && (
        <div className="absolute top-[calc(100%+0.5rem)] right-0 z-50 bg-white p-3.5 rounded-2xl shadow-2xl border border-gray-100 w-64">
          <div className="flex justify-between items-center mb-3">
            <button type="button" onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded-full text-gray-800 transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <div className="font-black text-gray-900 text-xs uppercase tracking-widest">
              {viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </div>
            <button type="button" onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded-full text-gray-800 transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
              <div key={d} className="text-center text-[9px] font-black text-gray-400 uppercase">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} />;
              const isSelected = value && new Date(value).getDate() === day && new Date(value).getMonth() === viewDate.getMonth() && new Date(value).getFullYear() === viewDate.getFullYear();
              const isToday = new Date().getDate() === day && new Date().getMonth() === new Date().getMonth() && new Date().getFullYear() === new Date().getFullYear();
              
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelect(day)}
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all mx-auto ${
                    isSelected 
                      ? `${theme.activeBg} text-white shadow-lg scale-105` 
                      : isToday 
                        ? `bg-gray-100 ${theme.activeText}` 
                        : `text-gray-600 hover:bg-gray-50 ${theme.hoverText}`
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const getNurseDutyCell = (nurseId, date, fullStore) => {
  const day = fullStore[date];
  if (!day) return { status: "off" };
  if ((day.absentIds || []).includes(nurseId)) return { status: "absent" };
  const hit = (day.assignments || []).find((a) => a.nurseId === nurseId);
  if (!hit) return { status: "off" };
  return {
    status: "duty",
    shift: hit.shift,
    unitName: hit.unitName,
    roleName: hit.roleName,
    shiftName: shiftLabel(hit.shift),
  };
};

/** One nurse may only appear once per day — extra slots become vacant. */
const dedupeOneDutyPerNurse = (assignments) => {
  const seen = new Set();
  return assignments.map((a) => {
    if (!a.nurseId) return a;
    if (seen.has(a.nurseId)) {
      return {
        ...a,
        nurseId: "",
        nurseName: "— Unassigned —",
        isManual: false,
      };
    }
    seen.add(a.nurseId);
    return a;
  });
};

/** Computes an absolute week index from a given date. */
const getWeekIndex = (dateStr) => {
  const d = new Date(`${dateStr}T12:00:00`);
  const day = d.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + mondayOffset);
  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  return Math.floor(monday.getTime() / msPerWeek);
};

const slotKey = (unitId, roleId, shift) => `${unitId}::${roleId}::${shift}`;

const loadStore = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};

    const data = JSON.parse(raw);

    // Remove default/invalid entries from unitStructure
    if (data.unitStructure) {
      const { assignments, absentIds, absentReplacements, ...cleaned } = data.unitStructure;
      data.unitStructure = cleaned;
    }

    return data;
  } catch {
    return {};
  }
};

const saveStore = async (data) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  try {
    await fetch(`${API}/api/nurse-duty/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ store: data }),
    });
  } catch (error) {
    console.error("Failed to sync store with backend:", error);
  }
};

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

function buildSlotsFromStructure(unitStructure, nurses = []) {
  const slots = [];
  const structEntries = Object.entries(unitStructure || {}).filter(([k]) => !['assignments','absentIds','absentReplacements'].includes(k.split("::")[0]));
  
  if (structEntries.length === 0) {
    const roles = new Set();
    nurses.filter(n => (n.status === "Active" || !n.status) && n.roleId).forEach(n => {
      roles.add(`${n.roleId}::${n.role}`);
    });
    roles.forEach(r => {
      const [roleId, roleName] = r.split("::");
      SHIFTS.forEach(shift => {
        slots.push({ unitId: "General", unitName: "General", roleId, roleName, shift: shift.id, instanceId: 0 });
      });
    });
    return slots;
  }

  structEntries.forEach(([key, counts]) => {
    const [unitId, roleId] = key.split("::");
    const unitName = unitId; // The UI maps it using getUnitName
    const roleName = nurses.find(n => n.roleId === roleId)?.role || roleId;

    SHIFTS.forEach(shift => {
      const count = counts[shift.id] || 0;
      for (let i = 0; i < count; i++) {
        slots.push({ unitId, unitName, roleId, roleName, shift: shift.id, instanceId: i });
      }
    });
  });
  return slots;
}

const buildGridForDay = (date, placements, nurses, unitStructure) => {
  const bySlot = new Map();
  // To handle multiple instances, group by slotKey
  placements.forEach((p) => {
    const k = slotKey(p.unitId, p.roleId, p.shift);
    if (!bySlot.has(k)) bySlot.set(k, []);
    bySlot.get(k).push(p);
  });
  
  const slotUsage = new Map();

  return buildSlotsFromStructure(unitStructure, nurses).map(({ unitId, unitName, roleId, roleName, shift, instanceId }) => {
    const k = slotKey(unitId, roleId, shift);
    const usageCount = slotUsage.get(k) || 0;
    const placementsList = bySlot.get(k) || [];
    const p = placementsList[usageCount];
    slotUsage.set(k, usageCount + 1);
    if (p?.nurse) {
      return {
        id: uid(),
        date,
        unitId,
        unitName,
        roleId,
        roleName,
        shift,
        nurseId: p.nurse.nurseId,
        nurseName: p.nurse.nurseName,
        isManual: !!p.isManual,
      };
    }
    return {
      id: uid(),
      date,
      unitId,
      unitName,
      roleId,
      roleName,
      shift,
      nurseId: "",
      nurseName: "— Unassigned —",
      isManual: false,
    };
  });
};

/** Sample duty generator */
const buildSampleDutyStore = (nurseList) => {
  return null; // Deprecated due to schema change, handled gracefully by UI
};



/** Flow: Filter -> Assign by exact Dept+Role combo -> Check Availability */
function autoAllocateRange(nurses, daysToAllocate, fullStore) {
  const activeNurses = nurses
    .filter((n) => (n.status === "Active" || !n.status) && n.roleId)
    .slice()
    .sort((a, b) =>
      (a.nurseName || "").localeCompare(b.nurseName || "", undefined, {
        sensitivity: "base",
      }),
    );

  if (!daysToAllocate.length) return {};
  const newAssignments = {};
  const slotsConfig = buildSlotsFromStructure(fullStore.unitStructure, nurses);

  daysToAllocate.forEach((wd) => {
    const date = wd.date;
    const weekIndex = getWeekIndex(date);
    const dayData = fullStore[date] || { assignments: [], absentIds: [], absentReplacements: {} };
    
    const absentSet = new Set(dayData.absentIds || []);
    const absentReplacements = dayData.absentReplacements || {};
    const manualBySlot = new Map();
    const usedNursesToday = new Set();
    const result = [];

    // Preserve existing assignments and explicitly apply replacements
    (dayData.assignments || []).forEach((a) => {
      if (!a.unitId || !a.roleId) return;
      const key = slotKey(a.unitId, a.roleId, a.shift);
      
      let finalNurseId = a.nurseId;
      let finalNurseName = a.nurseName;

      if (absentSet.has(a.nurseId)) {
        const repId = absentReplacements[a.nurseId];
        if (repId) {
          finalNurseId = repId;
          finalNurseName = nurses.find((rn) => rn.nurseId === repId)?.nurseName || "Unknown";
        } else {
          finalNurseId = "";
          finalNurseName = "— Unassigned —";
        }
      }

      // Preserve it regardless of whether finalNurseId is empty
      const entry = { ...a, date, nurseId: finalNurseId, nurseName: finalNurseName };
      const list = manualBySlot.get(key) || [];
      list.push(entry);
      manualBySlot.set(key, list);
      if (finalNurseId) {
        usedNursesToday.add(finalNurseId);
      }
      result.push(entry);
    });

    // 1. Iterate over dynamic slots
    const slotUsage = new Map();
    slotsConfig.forEach(({ unitId, unitName, roleId, roleName, shift, instanceId }) => {
      const k = slotKey(unitId, roleId, shift);
      const usageCount = slotUsage.get(k) || 0;
      
      const manualList = manualBySlot.get(k) || [];
      if (usageCount < manualList.length) {
        // We already pushed to result earlier, so we don't push again!
        slotUsage.set(k, usageCount + 1);
        return;
      }
      slotUsage.set(k, usageCount + 1);

      // 2 & 3. Exact Filter by Role ID
      const eligibleNurses = activeNurses.filter((n) => n.roleId === roleId);

      // 4. Check Availability & Assign Duty
      let assignedNurse = null;
      for (let i = 0; i < eligibleNurses.length; i++) {
        const checkIndex = (i + weekIndex + SHIFT_ORDER.indexOf(shift)) % eligibleNurses.length;
        const candidate = eligibleNurses[checkIndex];

        if (!usedNursesToday.has(candidate.nurseId)) {
          if (absentSet.has(candidate.nurseId)) {
            const repId = absentReplacements[candidate.nurseId];
            if (repId && !usedNursesToday.has(repId)) {
              const repNurse = nurses.find((rn) => rn.nurseId === repId);
              if (repNurse) {
                assignedNurse = repNurse;
                break;
              }
            }
          } else {
            assignedNurse = candidate;
            break;
          }
        }
      }

      if (assignedNurse) {
        usedNursesToday.add(assignedNurse.nurseId);
        result.push({
          id: uid(),
          date,
          unitId,
          unitName,
          roleId,
          roleName,
          shift,
          nurseId: assignedNurse.nurseId,
          nurseName: assignedNurse.nurseName,
          isManual: false,
        });
      } else {
        result.push({
          id: uid(),
          date,
          unitId,
          unitName,
          roleId,
          roleName,
          shift,
          nurseId: "",
          nurseName: "— Unassigned —",
          isManual: false,
        });
      }
    });

    newAssignments[date] = dedupeOneDutyPerNurse(
      result.sort((a, b) => {
        const shiftOrder = SHIFT_ORDER.indexOf(a.shift) - SHIFT_ORDER.indexOf(b.shift);
        if (shiftOrder !== 0) return shiftOrder;
        const deptOrder = a.unitName.localeCompare(b.unitName);
        if (deptOrder !== 0) return deptOrder;
        return a.roleName.localeCompare(b.roleName);
      }),
    );
  });

  return newAssignments;
}

export default function NurseDuty() {
  const [, setForceRender] = useState(0);

  useEffect(() => {
    loadShifts(); // Always load fresh shifts on mount
    setForceRender(prev => prev + 1);
    
    const handleStorage = () => {
      loadShifts();
      setForceRender(prev => prev + 1);
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const [nurses, setNurses] = useState(() => mergeDutyNurses([]));
  const [units, setUnits] = useState([]);
  const [roles, setRoles] = useState([]);
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [store, setStore] = useState(loadStore);
  const [activeShift, setActiveShift] = useState(() => {
    loadShifts();
    return SHIFTS[0]?.id || "";
  });
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState({ text: "", type: "" });
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [fromDate, setFromDate] = useState(todayStr());
  const [toDate, setToDate] = useState(() => getNextDate(todayStr()));

  const [editModal, setEditModal] = useState(null);
  const [absentModal, setAbsentModal] = useState(false);
  const [weekScheduleOpen, setWeekScheduleOpen] = useState(false);
  const [weekScheduleTab, setWeekScheduleTab] = useState("nurse");
  const [scheduleRangeTab, setScheduleRangeTab] = useState("weekly");
  const [unitStructureModal, setUnitStructureModal] = useState(false);
  const [unitSelection, setUnitSelection] = useState("");
  const [unitRole, setUnitRole] = useState("");
  const [unitCounts, setUnitCounts] = useState(() => {
    const counts = {};
    SHIFT_ORDER.forEach(id => counts[id] = 1);
    return counts;
  });
  const [saving, setSaving] = useState(false);

  const dayData = store[selectedDate] || { assignments: [], absentIds: [] };

  const persistDay = useCallback(
    (nextDay) => {
      const cleaned = {
        ...nextDay,
        assignments: dedupeOneDutyPerNurse(
          (nextDay.assignments || []).map((a) => ({
            ...a,
            date: a.date || selectedDate,
          })),
        ),
      };
      const next = { ...store, [selectedDate]: cleaned };
      setStore(next);
    },
    [store, selectedDate],
  );

  const persistUnitStructure = useCallback(
    (newStructure) => {
      // Filter out invalid entries
      const invalidNames = ['assignments', 'absentIds', 'absentReplacements'];
      const filtered = {};
      Object.entries(newStructure || {}).forEach(([key, value]) => {
        const [unitId] = key.split("::");
        if (!invalidNames.includes(unitId)) {
          filtered[key] = value;
        }
      });

      const next = { ...store, unitStructure: filtered };
      setStore(next);
    },
    [store],
  );

  const showToast = (text, type = "info") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "" }), 4000);
  };

  const loadNurses = async () => {
    try {
      const res = await fetch(`${API}/api/nurses?sort=newest`);
      const data = await res.json();
      setNurses(mergeDutyNurses(Array.isArray(data) ? data : []));
    } catch {
      setNurses(mergeDutyNurses([]));
    }
  };

  useEffect(() => {
    loadNurses();

    const fetchStore = async () => {
      try {
        const [res, deptRes, rolesRes] = await Promise.all([
          fetch(`${API}/api/nurse-duty`),
          fetch(`${API}/api/units?type=Ward`),
          fetch(`${API}/api/designations`)
        ]);
        const data = await res.json();
        if (data.success && data.store) {
          setStore(data.store);
        }
        if (deptRes.ok) setUnits(await deptRes.json());
        if (rolesRes.ok) {
          const dData = await rolesRes.json();
          setRoles(dData.map(d => ({ ...d, roleId: d._id || d.designationId })));
        }
      } catch (e) {
        console.error("Failed to load store or metadata from DB", e);
      }
    };
    fetchStore();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [selectedDate, activeShift, search]);

  /** Backfill date on older saved rows so Day/Date columns always have data. */
  useEffect(() => {
    const list = dayData.assignments || [];
    if (!list.length) return;
    const needsDate = list.some((a) => !a.date);
    if (!needsDate) return;
    persistDay({
      ...dayData,
      assignments: list.map((a) => ({ ...a, date: a.date || selectedDate })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const assignments = dayData.assignments || [];
  const absentIds = dayData.absentIds || [];

  const absentNurses = useMemo(
    () => nurses.filter((n) => absentIds.includes(n.nurseId)),
    [nurses, absentIds],
  );

  /** Every row gets display day/date for the table (from row.date or selected date). */
  const tableRows = useMemo(() => {
    return assignments.map((row) => {
      const dateKey = row.date || selectedDate;
      return {
        ...row,
        date: dateKey,
        dutyDay: formatDutyDay(dateKey),
        dutyDate: formatDutyDate(dateKey),
      };
    });
  }, [assignments, selectedDate]);

  const filteredRows = useMemo(() => {
    return tableRows.filter((row) => {
      const shiftOk = activeShift === "all" || row.shift === activeShift;
      const allottedOk = !!row.nurseId; // Hide vacant slots
      const q = search.toLowerCase();
      const searchOk =
        !q ||
        (row.nurseName || "").toLowerCase().includes(q) ||
        (row.nurseId || "").toLowerCase().includes(q) ||
        (row.unitName || "").toLowerCase().includes(q) ||
        (row.roleName || "").toLowerCase().includes(q) ||
        (row.dutyDay || "").toLowerCase().includes(q) ||
        (row.dutyDate || "").toLowerCase().includes(q);
      return shiftOk && searchOk;
    });
  }, [tableRows, activeShift, search]);

  const paginatedRows = filteredRows.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage,
  );

  const stats = useMemo(() => {
    const filled = assignments.filter((a) => a.nurseId).length;
    const manual = assignments.filter((a) => a.isManual).length;
    const nursesOnDuty = new Set(
      assignments.map((a) => a.nurseId).filter(Boolean),
    ).size;
    return {
      total: buildSlotsFromStructure(store.unitStructure, nurses).length,
      filled,
      vacant: buildSlotsFromStructure(store.unitStructure, nurses).length - filled,
      absent: absentIds.length,
      manual,
      nursesOnDuty,
    };
  }, [assignments, absentIds]);

  const weekDays = useMemo(
    () => scheduleRangeTab === "weekly" ? getWeekDaysMonSun(selectedDate) : getDaysInMonth(selectedDate),
    [selectedDate, scheduleRangeTab],
  );

  const weekRangeLabel = useMemo(() => {
    if (!weekDays.length) return "";
    return `${weekDays[0].longDay} ${weekDays[0].dateLabel} – ${weekDays[weekDays.length - 1].longDay} ${weekDays[weekDays.length - 1].dateLabel}, ${new Date(`${weekDays[0].date}T12:00:00`).getFullYear()}`;
  }, [weekDays]);

  const weeklyScheduleRows = useMemo(() => {
    return nurses
      .filter((n) => n.status === "Active" || !n.status)
      .slice()
      .sort((a, b) =>
        (a.nurseName || "").localeCompare(b.nurseName || "", undefined, {
          sensitivity: "base",
        }),
      )
      .map((nurse) => ({
        nurse,
        days: weekDays.map((wd) => ({
          ...wd,
          cell: getNurseDutyCell(nurse.nurseId, wd.date, store),
        })),
      }));
  }, [nurses, weekDays, store]);

  const weeklyUnitScheduleRows = useMemo(() => {
    const slots = buildSlotsFromStructure(store.unitStructure, nurses);
    const uniqueDeptRoles = [];
    const seen = new Set();
    slots.forEach(s => {
      const actualUnitName = units.find(d => d.unitId === s.unitId)?.name || s.unitId;
      const key = `${s.unitId}::${s.roleId}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueDeptRoles.push({ unitId: s.unitId, unitName: actualUnitName, roleId: s.roleId, roleName: s.roleName, key });
      }
    });

    return uniqueDeptRoles.map(dr => {
      const shifts = SHIFTS.map(shift => {
        const days = weekDays.map(wd => {
          const dayData = store[wd.date] || {};
          const assignment = (dayData.assignments || []).find(
            a => a.unitId === dr.unitId && a.roleId === dr.roleId && a.shift === shift.id && a.nurseId
          );
          return {
            date: wd.date,
            nurseName: assignment ? assignment.nurseName : null,
            nurseId: assignment ? assignment.nurseId : null,
          };
        });
        return { shift, days };
      });
      return { ...dr, shifts };
    });
  }, [weekDays, store, nurses, units]);



  const duplicateNurseIds = useMemo(() => {
    const count = {};
    assignments.forEach((a) => {
      if (a.nurseId) count[a.nurseId] = (count[a.nurseId] || 0) + 1;
    });
    return Object.keys(count).filter((id) => count[id] > 1);
  }, [assignments]);

  const handleAutoAllocate = () => {
    if (new Date(fromDate) > new Date(toDate)) {
      showToast("From Date cannot be after To Date.", "error");
      return;
    }
    const days = getDatesInRange(fromDate, toDate);

    // Smart validation: Check if allocations already fully match the current unitStructure
    const slotsConfig = buildSlotsFromStructure(store.unitStructure, nurses);
    const isFullyGenerated = days.every(wd => {
      const dayData = store[wd.date] || {};
      const dayAssignments = dayData.assignments || [];
      if (dayAssignments.length === 0) return false;

      const requiredCounts = {};
      slotsConfig.forEach(s => {
        const k = slotKey(s.unitId, s.roleId, s.shift);
        requiredCounts[k] = (requiredCounts[k] || 0) + 1;
      });

      const actualCounts = {};
      dayAssignments.forEach(a => {
        const k = slotKey(a.unitId, a.roleId, a.shift);
        actualCounts[k] = (actualCounts[k] || 0) + 1;
      });

      for (const k in requiredCounts) {
        if ((actualCounts[k] || 0) < requiredCounts[k]) return false;
      }
      return true;
    });

    if (isFullyGenerated) {
      showToast("Selected dates are already fully allocated. No new wards/designations found.", "error");
      return;
    }

    const updatedStoreDays = autoAllocateRange(nurses, days, store);

    const nextStore = { ...store };
    Object.keys(updatedStoreDays).forEach(date => {
      nextStore[date] = {
        ...(nextStore[date] || { absentIds: [], assignments: [] }),
        assignments: updatedStoreDays[date]
      };
    });

    setStore(nextStore);

    const startAssignments = updatedStoreDays[fromDate] || [];
    const onDuty = new Set(
      startAssignments.filter((a) => a.nurseId).map((a) => a.nurseId),
    ).size;

    showToast(
      `Auto allocation complete for ${days.length} day(s). ${onDuty} nurse(s) on duty on start date.`,
      "success",
    );
  };

  const handleReallocateSingleDate = () => {
    const days = [{ date: selectedDate }];
    const updatedStoreDays = autoAllocateRange(nurses, days, store);

    const nextStore = { ...store };
    Object.keys(updatedStoreDays).forEach(date => {
      nextStore[date] = {
        ...(nextStore[date] || { absentIds: [], assignments: [] }),
        assignments: updatedStoreDays[date]
      };
    });

    setStore(nextStore);
    showToast("Replacements applied successfully", "success");
  };

  const handleLoadSampleData = () => {
    const sample = buildSampleDutyStore(nurses);
    if (!sample) {
      showToast("Could not build sample data.", "error");
      return;
    }
    const merged = { ...store, ...sample };
    setStore(merged);
    setSelectedDate(todayStr());
    const count = mergeDutyNurses(nurses).filter((n) => n.status === "Active" || !n.status).length;
    showToast(
      `Sample loaded: ${count} nurses, 7 days of duty (3 on duty per day — Morning / Evening / Night).`,
      "success",
    );
  };

  const handleFixDuplicates = () => {
    persistDay({ ...dayData, assignments: dayData.assignments || [] });
    showToast("Removed duplicate nurse assignments for this date.", "success");
  };

  const toggleAbsent = (nurseId) => {
    const set = new Set(absentIds);
    const replacements = { ...(dayData.absentReplacements || {}) };
    if (set.has(nurseId)) {
      set.delete(nurseId);
      delete replacements[nurseId];
    } else {
      set.add(nurseId);
    }
    persistDay({ ...dayData, absentIds: [...set], absentReplacements: replacements });
  };

  const setReplacement = (absentNurseId, replacementNurseId) => {
    const replacements = { ...(dayData.absentReplacements || {}) };
    if (replacementNurseId) {
      replacements[absentNurseId] = replacementNurseId;
    } else {
      delete replacements[absentNurseId];
    }
    persistDay({ ...dayData, absentReplacements: replacements });
  };

  const openEdit = (row) => {
    setEditModal({
      id: row.id,
      unitId: row.unitId,
      roleId: row.roleId,
      shift: row.shift,
      nurseId: row.nurseId,
      isManual: true,
    });
  };

  const openAddManual = () => {
    setEditModal({
      id: null,
      unitId: "",
      roleId: "",
      shift: SHIFTS[0]?.id || "",
      nurseId: "",
      isManual: true,
    });
  };

  const saveEdit = async () => {
    if (!editModal || saving) return;
    const nurse = nurses.find((n) => n.nurseId === editModal.nurseId);
    if (!editModal.nurseId || !nurse) {
      showToast("Please select a nurse.", "error");
      return;
    }

    const alreadyToday = (dayData.assignments || []).find(
      (a) =>
        a.nurseId === editModal.nurseId &&
        a.id !== editModal.id &&
        slotKey(a.unitId, a.roleId, a.shift) !== slotKey(editModal.unitId, editModal.roleId, editModal.shift),
    );
    if (alreadyToday) {
      showToast(
        `${nurse.nurseName} already has a duty shift on this date. One nurse = one shift per day.`,
        "error",
      );
      return;
    }

    setSaving(true);
    const entry = {
      id: editModal.id || uid(),
      date: selectedDate,
      unitId: editModal.unitId,
      unitName: units.find(d => d.unitId === editModal.unitId)?.name || "",
      roleId: editModal.roleId,
      roleName: roles.find(r => r.roleId === editModal.roleId)?.name || "",
      shift: editModal.shift,
      nurseId: nurse.nurseId,
      nurseName: nurse.nurseName,
      isManual: true,
    };

    const key = slotKey(entry.unitId, entry.roleId, entry.shift);
    const merged = [
      ...(dayData.assignments || []).filter((a) => {
        if (editModal.id && a.id === editModal.id) return false;
        if (slotKey(a.unitId, a.roleId, a.shift) === key) return false;
        if (a.nurseId === editModal.nurseId) return false;
        return true;
      }),
      entry,
    ];

    persistDay({ ...dayData, assignments: merged });
    setEditModal(null);
    showToast(
      "Duty assignment saved (manual — protected from auto overwrite).",
      "success",
    );
    setSaving(false);
  };



  useEffect(() => {
    const list = dayData.assignments || [];
    if (!list.length) return;
    const hasDup = list.some((a, i) => {
      if (!a.nurseId) return false;
      return list.findIndex((b) => b.nurseId === a.nurseId) !== i;
    });
    if (hasDup) {
      persistDay({ ...dayData, assignments: list });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const unitStructure = (() => {
    const raw = store.unitStructure || {};
    const filtered = {};
    const invalidNames = ['assignments', 'absentIds', 'absentReplacements'];

    Object.entries(raw).forEach(([key, value]) => {
      const [unitId] = key.split("::");
      if (!invalidNames.includes(unitId)) {
        filtered[key] = value;
      }
    });

    return filtered;
  })();

  const handleAddUnitRequirement = (e) => {
    e.preventDefault();
    if (!unitSelection || !unitRole) {
      showToast("Please select a Unit and a Role", "error");
      return;
    }
    const key = `${unitSelection}::${unitRole}`;
    const nextStruct = { ...unitStructure, [key]: { ...unitCounts } };
    persistUnitStructure(nextStruct);
    showToast("Unit requirement saved!");
    setUnitSelection("");
    setUnitRole("");
    const counts = {};
    SHIFT_ORDER.forEach(id => counts[id] = 1);
    setUnitCounts(counts);
  };


  const handleRemoveUnitRequirement = (key) => {
    const nextStruct = { ...unitStructure };
    delete nextStruct[key];
    persistUnitStructure(nextStruct);
    showToast("Unit requirement removed");
  };

  const getUnitName = (id) => units.find((d) => d.unitId === id)?.name || id;
  const getRoleName = (id) => roles.find((r) => r.roleId === id)?.name || id;

  return (
    <div className="bg-[#f7f8fa] flex-1 min-h-0 overflow-y-auto px-8 py-6">
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className={theme.pageTitle}>Nurse Duty Allocation</h1>
            <span className={theme.badgeBlue}>
              {stats.nursesOnDuty} on duty today
            </span>
            <span className={theme.badgeGray}>
              {nurses.filter((n) => n.status === "Active" || !n.status).length} nurses available
            </span>
            <span className={theme.badgeGray}>
              {stats.filled} / {stats.total} slots
            </span>
            {stats.absent > 0 && (
              <span className={theme.badgeYellow}>{stats.absent} Absent</span>
            )}
            {stats.manual > 0 && (
              <span className={theme.badgeGray}>{stats.manual} Manual</span>
            )}
            {duplicateNurseIds.length > 0 && (
              <span className={theme.badgeRed}>
                {duplicateNurseIds.length} duplicate nurse(s)
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">From</span>
              <div className="w-[130px]">
                <CustomDatePicker
                  value={fromDate}
                  onChange={setFromDate}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">To</span>
              <div className="w-[130px]">
                <CustomDatePicker
                  value={toDate}
                  onChange={setToDate}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleAutoAllocate}
              className={theme.btnPrimary}
            >
              <TbWand className="text-lg" /> Auto Allocate
            </button>
          </div>
        </div>
        
        <div className="flex items-center justify-between w-full flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => setUnitStructureModal(true)}
              className={theme.btnOutline}
            >
              <FiEdit /> Unit Requirements
            </button>

            <button
              type="button"
              onClick={() => setWeekScheduleOpen(true)}
              className={theme.btnOutline}
              title="View schedule (Weekly/Monthly)"
            >
              <TbCalendar className="text-lg" /> Duty schedule
            </button>

            <button
              type="button"
              onClick={() => setAbsentModal(true)}
              className={theme.btnOutline}
            >
              <FaUserNurse /> Mark Absent
            </button>
            <button
              type="button"
              onClick={openAddManual}
              className={theme.btnOutline}
            >
              Manual Assignment
            </button>

            {duplicateNurseIds.length > 0 && (
              <button type="button" onClick={handleFixDuplicates} className={theme.btnPrimary}>
                Fix duplicates
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              saveStore(store);
              showToast("Duty roster successfully saved to database.", "success");
            }}
            className={theme.btnPrimary}
          >
            Save to DB
          </button>
        </div>
      </div>

      {message.text && (
        <div
          className={`mb-4 px-4 py-3 rounded-sm border text-[13px] font-semibold ${message.type === "success"
              ? "bg-[#ecfdf5] border-[#10b981] text-[#059669]"
              : message.type === "error"
                ? "bg-[#fef2f2] border-[#ef4444] text-[#dc2626]"
                : "bg-[#f0f4ff] border-[#2e37a4] text-[#2e37a4]"
            }`}
        >
          {message.text}
        </div>
      )}


      {/* ── Unit Requirements Summary ── */}
      {Object.keys(unitStructure).length > 0 && (
        <div className="mb-5 bg-white border border-[#e2e8f0] rounded-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-gray-800">Unit Requirements</h3>
            <button
              onClick={() => setUnitStructureModal(true)}
              className="text-[11px] font-semibold text-[#2e37a4] hover:underline"
            >
              Edit
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {Object.entries(unitStructure).map(([key, counts]) => {
              const [unitId, roleId] = key.split("::");
              const unitName = getUnitName(unitId);
              const roleName = getRoleName(roleId);
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-4 border border-[#e2e8f0] rounded-md px-4 py-2.5 bg-white"
                >
                  <div className="border-r border-gray-100 pr-4 min-w-[90px]">
                    <p className="font-bold text-[#1f2937] text-[13px]">{unitName}</p>
                    <p className="text-gray-500 text-[11px] font-medium mt-0.5">{roleName}</p>
                  </div>
                  <div className="flex gap-2">
                    {SHIFTS.map((shift) => {
                      const lower = (shift.label || "").toLowerCase();
                      const shortLabel = lower.includes("morning") ? "Mrg" : lower.includes("evening") ? "Evg" : lower.includes("night") ? "Ngt" : shift.label.substring(0, 3);
                      const badgeClass = "inline-block rounded border border-[#2e37a4] bg-[#2e37a4] text-white font-semibold px-2 py-0.5 !text-[11px]";
                      return (
                        <span key={shift.id} className={badgeClass}>
                          {shortLabel}&nbsp;&nbsp;{counts[shift.id] || 0}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className={theme.filterSection}>
        <div className="flex items-center gap-2">
          <label className="text-sm font-semibold text-gray-700">Date:</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className={theme.formInputGray + " w-auto"}
          />
        </div>
        <input
          type="text"
          placeholder="Search unit, role, nurse ID or name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={theme.searchInput}
        />
        <div className="flex items-center gap-3 flex-wrap">
          <button type="button" className={theme.btnOutline}>
            <FiFilter /> Filters
          </button>
          <div className={theme.segmentedTabContainer}>
            <button
              type="button"
              onClick={() => setActiveShift("all")}
              className={`${theme.segmentedTabBase} ${activeShift === "all" ? theme.segmentedTabActive : theme.segmentedTabInactive}`}
            >
              All Shifts
            </button>
            {SHIFTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveShift(s.id)}
                className={`${theme.segmentedTabBase} ${activeShift === s.id ? theme.segmentedTabActive : theme.segmentedTabInactive}`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#e2e8f0] rounded-sm">
        <div
          className={`${theme.tableWrapper} [&::-webkit-scrollbar]:hidden`}
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Sl. No</th>
                <th className={theme.th}>Day</th>
                <th className={theme.th}>Date</th>
                <th className={theme.th}>Shift</th>
                <th className={theme.th}>Timing</th>
                <th className={theme.th}>Dept & Role</th>
                <th className={theme.th}>Nurse ID</th>
                <th className={theme.th}>Nurse Name</th>
                <th className={theme.th}>Type</th>
                <th className={theme.th}>Status</th>
                <th className={theme.th}></th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {paginatedRows.map((row, index) => {
                const isAbsent = absentIds.includes(row.nurseId);
                const serialNo = (page - 1) * rowsPerPage + index + 1;
                return (
                  <tr key={`${row.id}-${row.date}`} className={theme.tr}>
                    <td className={`${theme.td} font-medium text-gray-500 text-center`}>
                      {serialNo}
                    </td>
                    <td className={`${theme.td} whitespace-nowrap`}>
                      <span className={theme.tdBold}>{row.dutyDay}</span>
                    </td>
                    <td className={`${theme.td} whitespace-nowrap`}>{row.dutyDate}</td>
                    <td className={theme.td}>
                      <span className={theme.tdBold}>
                        {shiftLabel(row.shift)}
                      </span>
                    </td>
                    <td className={theme.td + " text-gray-500 text-xs"}>
                      {shiftTime(row.shift)}
                    </td>
                    <td className={theme.td}>
                      <div className="font-semibold text-gray-800">{row.unitName}</div>
                      <div className="text-xs text-gray-500">{row.roleName}</div>
                    </td>
                    <td className={`${theme.td} font-mono`}>
                      {row.nurseId ? `#${row.nurseId}` : "—"}
                    </td>
                    <td className={theme.td}>
                      <span className={theme.tdBold}>{row.nurseName}</span>
                    </td>
                    <td className={theme.td}>
                      {row.isManual ? (
                        <span className={theme.badgeBlue}>Manual</span>
                      ) : (
                        <span className={theme.badgeGray}>Auto</span>
                      )}
                    </td>
                    <td className={theme.td}>
                      {!row.nurseId ? (
                        <span className={theme.badgeRed}>Vacant</span>
                      ) : isAbsent ? (
                        <span className={theme.badgeYellow}>Absent</span>
                      ) : (
                        <span className={theme.badgeGreen}>On Duty</span>
                      )}
                    </td>
                    <td className={theme.td}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          className={theme.btnOutline + " !px-2 !py-1"}
                          title="Edit assignment"
                        >
                          <FiEdit />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!filteredRows.length && (
                <tr>
                  <td
                    colSpan={10}
                    className="px-6 py-10 text-center text-gray-500"
                  >
                    No duty records for this date. Click &quot;Auto Allocate
                    (A–Z)&quot; to generate the roster.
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

      {/* Edit / Manual modal — portaled to avoid nested <form> in layout */}
      {editModal &&
        createPortal(
          <div className={theme.modalOverlay} role="dialog" aria-modal="true">
            <div className={theme.modalContent + " w-full max-w-md"}>
              <div className={theme.modalHeader}>
                <h2 className={theme.modalTitle}>
                  {editModal.id
                    ? "Edit Duty Assignment"
                    : "Manual Duty Assignment"}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditModal(null)}
                  className={theme.modalCloseBtn}
                >
                  &times;
                </button>
              </div>
              <div
                className={theme.modalBody + " space-y-4"}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    saveEdit();
                  }
                }}
              >
                <p className="text-xs text-gray-500">
                  Manual assignments are locked and will not be changed by auto
                  allocation.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={theme.formLabel}>Unit</label>
                    <select
                      value={editModal.unitId}
                      onChange={(e) =>
                        setEditModal({ ...editModal, unitId: e.target.value })
                      }
                      className={theme.formInputGray}
                    >
                      <option value="">Select unit</option>
                      {units.map((d) => (
                        <option key={d.unitId} value={d.unitId}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={theme.formLabel}>Designation</label>
                    <select
                      value={editModal.roleId}
                      onChange={(e) =>
                        setEditModal({ ...editModal, roleId: e.target.value })
                      }
                      className={theme.formInputGray}
                    >
                      <option value="">Select a Designation</option>
                      {roles.map((r) => (
                        <option key={r._id || r.roleId} value={r.roleId}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className={theme.formLabel}>Shift</label>
                  <select
                    value={editModal.shift}
                    onChange={(e) =>
                      setEditModal({ ...editModal, shift: e.target.value })
                    }
                    className={theme.formInputGray}
                  >
                    {SHIFTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} ({s.time})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={theme.formLabel}>
                    Nurse <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={editModal.nurseId}
                    onChange={(e) =>
                      setEditModal({ ...editModal, nurseId: e.target.value })
                    }
                    className={theme.formInputGray}
                  >
                    <option value="">Select nurse</option>
                    {[...nurses]
                      .filter(n => !editModal.roleId || n.roleId === editModal.roleId)
                      .sort((a, b) =>
                        (a.nurseName || "").localeCompare(
                          b.nurseName || "",
                          undefined,
                          {
                            sensitivity: "base",
                          },
                        ),
                      )
                      .map((n) => {
                        const isAssigned = (dayData.assignments || []).some(a => a.nurseId === n.nurseId && a.id !== editModal.id);
                        const isAbsent = absentIds.includes(n.nurseId);
                        let labelSuffix = "";
                        if (isAbsent) labelSuffix = " — marked absent";
                        else if (!isAssigned) labelSuffix = " — Available (Extra)";

                        return (
                          <option key={n._id || n.nurseId} value={n.nurseId}>
                            {n.nurseName} (#{n.nurseId}){labelSuffix}
                          </option>
                        );
                      })}
                  </select>
                </div>
              </div>
              <div className={theme.modalFooter}>
                <button
                  type="button"
                  onClick={() => setEditModal(null)}
                  className={theme.btnCancel}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveEdit}
                  className={theme.btnPrimary}
                >
                  {saving ? "Saving..." : "Save Assignment"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Weekly schedule modal (Mon–Sun, all nurses) */}
      {weekScheduleOpen &&
        createPortal(
          <div className={theme.modalOverlay} role="dialog" aria-modal="true">
            <div
              className={
                theme.modalContent +
                " w-[98vw] max-w-[1600px] max-h-[75vh] flex flex-col"
              }
            >
              <div className={theme.modalHeader + " flex-col items-start gap-4"}>
                <div className="flex justify-between w-full items-start">
                  <div>
                    <h2 className={theme.modalTitle}>Duty Schedule</h2>
                    <p className="text-xs text-gray-500 mt-1">{weekRangeLabel}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWeekScheduleOpen(false)}
                    className={theme.modalCloseBtn}
                  >
                    &times;
                  </button>
                </div>
                <div className="flex items-center justify-between w-full flex-wrap gap-4">
                  <div className={theme.segmentedTabContainer}>
                    <button
                      type="button"
                      onClick={() => setWeekScheduleTab("nurse")}
                      className={`${theme.segmentedTabBase} ${weekScheduleTab === "nurse" ? theme.segmentedTabActive : theme.segmentedTabInactive}`}
                    >
                      By Nurse
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeekScheduleTab("dept")}
                      className={`${theme.segmentedTabBase} ${weekScheduleTab === "dept" ? theme.segmentedTabActive : theme.segmentedTabInactive}`}
                    >
                      By Dept & Role
                    </button>
                  </div>
                  <div className={theme.segmentedTabContainer}>
                    <button
                      type="button"
                      onClick={() => setScheduleRangeTab("weekly")}
                      className={`${theme.segmentedTabBase} ${scheduleRangeTab === "weekly" ? theme.segmentedTabActive : theme.segmentedTabInactive}`}
                    >
                      Weekly View
                    </button>
                    <button
                      type="button"
                      onClick={() => setScheduleRangeTab("monthly")}
                      className={`${theme.segmentedTabBase} ${scheduleRangeTab === "monthly" ? theme.segmentedTabActive : theme.segmentedTabInactive}`}
                    >
                      Monthly View
                    </button>
                  </div>
                </div>
              </div>
              <div className={theme.modalBody + " overflow-auto flex-1 p-0"}>
                <div className="overflow-auto flex-1 pb-4">
                  <table className={theme.table + " text-xs min-w-[900px]"}>
                    <thead className={theme.thead}>
                      <tr>
                        <th
                          className={
                            theme.th + " sticky left-0 z-10 bg-white min-w-[160px]"
                          }
                        >
                          {weekScheduleTab === "nurse" ? "Nurse" : "Dept & Role"}
                        </th>
                        {weekDays.map((wd) => (
                          <th
                            key={wd.date}
                            className={`${theme.th} !text-center min-w-[100px] ${wd.date === selectedDate ? "bg-[#f0f4ff]" : ""}`}
                          >
                            <div className="font-semibold text-center w-full">{wd.longDay}</div>
                            <div className="text-[10px] font-normal text-gray-500 text-center w-full">
                              {wd.dateLabel}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className={theme.tbody}>
                      {weekScheduleTab === "nurse" && weeklyScheduleRows.map(({ nurse, days }) => (
                        <tr key={nurse.nurseId} className={theme.tr}>
                          <td
                            className={
                              theme.td +
                              " sticky left-0 z-10 bg-white font-semibold"
                            }
                          >
                            <div>{nurse.nurseName}</div>
                            <div className="text-[10px] text-gray-400 font-mono font-normal">
                              #{nurse.nurseId}
                            </div>
                          </td>
                          {days.map(({ date, cell }) => {
                            const isSelected = date === selectedDate;
                            const goToDay = () => {
                              setSelectedDate(date);
                              setWeekScheduleOpen(false);
                            };
                            if (cell.status === "absent") {
                              return (
                                <td
                                  key={date}
                                  className={`${theme.td} text-center align-middle ${isSelected ? "bg-[#fffbeb]" : ""}`}
                                >
                                  <button
                                    type="button"
                                    onClick={goToDay}
                                    className="w-full"
                                  >
                                    <span className={theme.badgeRed + " !text-[10px] !px-1.5 !py-0.5 whitespace-nowrap"}>Leave</span>
                                  </button>
                                </td>
                              );
                            }
                            if (cell.status === "duty") {
                              return (
                                <td
                                  key={date}
                                  className={`${theme.td} text-center align-middle ${isSelected ? "bg-[#f0f4ff]" : ""}`}
                                >
                                  <button
                                    type="button"
                                    onClick={goToDay}
                                    className="w-full flex flex-col items-center justify-center px-1 py-1 rounded hover:bg-[#f0f4ff] transition-colors gap-1"
                                  >
                                    <span className={theme.badgeBlue}>
                                      {cell.shiftName}
                                    </span>
                                    <span className="text-[10px] text-gray-600 text-center leading-tight">
                                      <div className="font-semibold text-gray-800 whitespace-nowrap">{cell.unitName}</div>
                                      <div className="text-[9px] text-gray-500 whitespace-nowrap">{cell.roleName}</div>
                                    </span>
                                  </button>
                                </td>
                              );
                            }
                            return (
                              <td
                                key={date}
                                className={`${theme.td} text-center align-middle ${isSelected ? "bg-gray-50" : ""}`}
                              >
                                <button
                                  type="button"
                                  onClick={goToDay}
                                  className="w-full text-gray-300 font-medium"
                                >
                                  <span className={theme.badgeYellow + " !text-[10px] !px-1.5 !py-0.5 whitespace-nowrap"}>Not Allotted</span>
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                      {weekScheduleTab === "dept" && weeklyUnitScheduleRows.map((dr) => (
                        <React.Fragment key={dr.key}>
                          <tr>
                            <td colSpan={weekDays.length + 1} className="bg-gray-50 px-4 py-2 font-bold text-gray-800 border-b border-gray-200">
                              {dr.unitName} <span className="text-gray-500 font-normal ml-2">— {dr.roleName}</span>
                            </td>
                          </tr>
                          {dr.shifts.map(({ shift, days }) => (
                            <tr key={shift.id} className={theme.tr}>
                              <td className={theme.td + " sticky left-0 z-10 bg-white font-medium text-gray-700 pl-6"}>
                                {shift.label}
                                <div className="text-[10px] text-gray-400 font-normal">{shift.time}</div>
                              </td>
                              {days.map((d, i) => {
                                const isSelected = d.date === selectedDate;
                                const goToDay = () => {
                                  setSelectedDate(d.date);
                                  setWeekScheduleOpen(false);
                                };
                                return (
                                  <td
                                    key={d.date}
                                    className={`${theme.td} text-center align-middle ${isSelected ? "bg-[#f0f4ff]" : ""}`}
                                  >
                                    <button
                                      type="button"
                                      onClick={goToDay}
                                      className="w-full h-full flex items-center justify-center"
                                    >
                                      {d.nurseName ? (
                                        <span className={theme.badgeBlue + " w-full max-w-[110px] block truncate text-center mx-auto"}>
                                          {d.nurseName}
                                        </span>
                                      ) : (
                                        <span className="text-gray-300 text-xs">—</span>
                                      )}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </React.Fragment>
                      ))}
                      {!weeklyScheduleRows.length && weekScheduleTab === "nurse" && (
                        <tr>
                          <td
                            colSpan={8}
                            className="px-6 py-10 text-center text-gray-500"
                          >
                            No nurses available.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className={theme.modalFooter}>
                <span className="text-xs text-gray-500 mr-auto">
                  Click a day to open that date in the main roster.
                </span>
                <button
                  type="button"
                  onClick={() => setWeekScheduleOpen(false)}
                  className={theme.btnCancel}
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Absent modal */}
      {absentModal &&
        createPortal(
          <div className={theme.modalOverlay} role="dialog" aria-modal="true">
            <div
              className={
                theme.modalContent +
                " w-full max-w-lg max-h-[85vh] flex flex-col"
              }
            >
              <div className={theme.modalHeader}>
                <h2 className={theme.modalTitle}>Mark Absent Nurses</h2>
                <button
                  type="button"
                  onClick={() => setAbsentModal(false)}
                  className={theme.modalCloseBtn}
                >
                  <FaTimes />
                </button>
              </div>
              <div className={theme.modalBody + " overflow-y-auto flex-1"}>
                <p className="text-[13px] text-gray-600 mb-4">
                  Absent nurses are skipped during auto allocation. Run auto
                  allocate again to refill their slots without changing manual
                  assignments.
                </p>
                <div className="space-y-2">
                  {[...nurses]
                    .sort((a, b) =>
                      (a.nurseName || "").localeCompare(
                        b.nurseName || "",
                        undefined,
                        {
                          sensitivity: "base",
                        },
                      ),
                    )
                    .map((n) => {
                      const checked = absentIds.includes(n.nurseId);
                      const replacementId = (dayData.absentReplacements || {})[n.nurseId] || "";

                      const assignedNurseIds = new Set(
                        (dayData.assignments || []).filter(a => a.nurseId).map(a => a.nurseId)
                      );
                      const unassignedNurses = nurses.filter(un =>
                        un.status === "Active" &&
                        un.roleId === n.roleId &&
                        !absentIds.includes(un.nurseId) &&
                        (!assignedNurseIds.has(un.nurseId) || un.nurseId === replacementId)
                      );

                      return (
                        <div key={n._id || n.nurseId} className="flex flex-col gap-2 p-2 border rounded-md border-gray-100 bg-gray-50/50">
                          <label
                            className={`${theme.selectCard} ${checked ? theme.selectCardActive : theme.selectCardInactive} !mb-0`}
                          >
                            <span className="text-[13px]">
                              <span className="font-semibold">{n.nurseName}</span>
                              <span className="text-gray-500 ml-2 font-mono text-xs">
                                #{n.nurseId}
                              </span>
                            </span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAbsent(n.nurseId)}
                              className="w-4 h-4 accent-[#2e37a4]"
                            />
                          </label>
                          {checked && (
                            <div className="pl-4 flex items-center gap-3">
                              <span className="text-xs text-gray-500 font-medium">Assign Replacement:</span>
                              <select
                                value={replacementId}
                                onChange={(e) => setReplacement(n.nurseId, e.target.value)}
                                className={theme.formInputGray + " py-1.5 px-2 text-xs flex-1 max-w-[200px]"}
                              >
                                <option value="">— Leave Vacant —</option>
                                {unassignedNurses.map(un => (
                                  <option key={un.nurseId} value={un.nurseId}>
                                    {un.nurseName}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  {!nurses.length && (
                    <p className="text-center text-gray-500 py-6">
                      No nurses found. Add nurses first.
                    </p>
                  )}
                </div>
              </div>
              <div className={theme.modalFooter}>
                <button
                  type="button"
                  onClick={() => setAbsentModal(false)}
                  className={theme.btnCancel}
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAbsentModal(false);
                    handleReallocateSingleDate();
                  }}
                  className={theme.btnPrimary}
                >
                  <TbRefresh /> Save & Re-allocate
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* UNIT STRUCTURE MODAL */}
      {unitStructureModal &&
        createPortal(
          <div className={theme.modalOverlay}>
            <div className={`${theme.modalContent} w-[700px]`}>
              <div className={theme.modalHeader}>
                <h2 className={theme.pageTitle}>Hospital Unit Structure</h2>
                <button
                  onClick={() => setUnitStructureModal(false)}
                  className={theme.modalCloseBtn}
                >
                  <FaTimes size={18} />
                </button>
              </div>
              <div className={`${theme.modalBody} space-y-6`}>

                <form onSubmit={handleAddUnitRequirement} className="bg-gray-50 p-4 rounded-md border border-gray-200">
                  <h3 className="font-semibold text-gray-700 mb-3 text-sm">Add / Edit Requirement</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className={theme.formLabel + " !mb-0"}>Unit / Ward</label>
                      </div>

                      <select
                        value={unitSelection}
                        onChange={(e) => setUnitSelection(e.target.value)}
                        className={theme.formInputGray}
                      >
                        <option value="">-- Select Unit --</option>
                        {units.map((d) => (
                          <option key={d._id} value={d.unitId}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={theme.formLabel}>Designation</label>
                      <select
                        value={unitRole}
                        onChange={(e) => setUnitRole(e.target.value)}
                        className={theme.formInputGray}
                      >
                        <option value="">Select a Designation</option>
                        {roles.map((r) => (
                          <option key={r._id || r.roleId} value={r.roleId}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    {SHIFTS.map((s) => (
                      <div key={s.id}>
                        <label className={theme.formLabel}>{s.label} Count</label>
                        <input
                          type="number"
                          min="0"
                          value={unitCounts[s.id] || 0}
                          onChange={(e) => setUnitCounts({ ...unitCounts, [s.id]: parseInt(e.target.value) || 0 })}
                          className={theme.formInputGray}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button type="submit" className={theme.btnPrimary}>Save Requirement</button>
                  </div>
                </form>

                <div>
                  <h3 className="font-semibold text-gray-700 mb-3 text-sm">Current Requirements</h3>
                  {Object.keys(unitStructure).length === 0 ? (
                    <p className="text-xs text-gray-500 italic">No requirements defined yet. The allocator will fall back to generating 1 slot per available role.</p>
                  ) : (
                    <div className="overflow-x-auto border border-gray-200 rounded">
                      <table className={theme.table + " text-xs"}>
                        <thead className={theme.thead}>
                          <tr>
                            <th className={theme.th}>Unit</th>
                            <th className={theme.th}>Designation</th>
                            {SHIFTS.map(s => <th key={s.id} className={theme.th}>{s.label}</th>)}
                            <th className={theme.th}>Action</th>
                          </tr>
                        </thead>
                        <tbody className={theme.tbody}>
                          {Object.entries(unitStructure).map(([key, counts]) => {
                            const [deptId, roleId] = key.split("::");
                            return (
                              <tr key={key} className={theme.tr}>
                                <td className={theme.td + " font-medium"}>{getUnitName(deptId)}</td>
                                <td className={theme.td}>{getRoleName(roleId)}</td>
                                {SHIFTS.map(s => <td key={s.id} className={theme.td}>{counts[s.id] || 0}</td>)}
                                <td className={theme.td}>
                                  <button
                                    onClick={() => handleRemoveUnitRequirement(key)}
                                    className="text-red-500 hover:underline"
                                  >
                                    Remove
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </div>
              <div className={theme.modalFooter}>
                <button
                  onClick={() => setUnitStructureModal(false)}
                  className={theme.btnCancel}
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
