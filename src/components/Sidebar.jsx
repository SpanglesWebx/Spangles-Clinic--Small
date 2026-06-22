import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
const API = import.meta.env.VITE_API_URL;
import { theme } from "../styles/theme";
import {
  LuUsers,
  LuStethoscope,
  LuActivity,
  LuUserCog,
  LuCalendarClock,
  LuBed,
  LuPill,
  LuContact,
  LuSettings2,
  LuScan,
  LuChevronRight,
  LuChevronDown,
  LuPanelLeftClose,
  LuPanelLeftOpen,
  LuLayoutDashboard,
  LuUserPlus,
  LuShield,
  LuCreditCard,
  LuSparkles,
  LuShieldCheck,
  LuWrench,
  LuFileText
} from "react-icons/lu";
import WebxLogo from "../assets/WEBX LOGO.jpg";
import { FaTimes, FaLock, FaLockOpen, FaUserMd, FaUserNurse } from "react-icons/fa";
import { useRole } from "./RoleContext";

export const getMenuGroups = (navigate) => [
  {
    title: "Navigation",
    items: [
      {
        path: "/",
        label: "Dashboard",
        icon: <LuLayoutDashboard className="w-[14px] h-[14px]" />,
        roles: ["admin", "doctor", "nurse", "receptionist", "accountant", "inventorymanager", "otmanager", "hrmanager"]
      },
      {
        path: "/dashboard/doctor",
        label: "Doctor Dashboard",
        icon: <LuLayoutDashboard className="w-[14px] h-[14px]" />,
        roles: ["admin", "doctor"]
      },
      {
        path: "/dashboard/nurse",
        label: "Nurse Dashboard",
        icon: <LuLayoutDashboard className="w-[14px] h-[14px]" />,
        roles: ["admin", "nurse"]
      },
      {
        path: "/dashboard/lab",
        label: "Lab Dashboard",
        icon: <LuLayoutDashboard className="w-[14px] h-[14px]" />,
        roles: ["admin", "laboratory"]
      }
    ]
  },
  {
    title: "Patient Registration",
    items: [
      {
        path: "/patients",
        label: "Patients",
        icon: <LuUsers className="w-[14px] h-[14px]" />,
        roles: ["admin", "receptionist"]
      },
    ]
  },
  {
    title: "IP Management",
    items: [
      {
        label: "Room Booking",
        icon: <LuBed className="w-[14px] h-[14px]" />,
        roles: ["admin", "receptionist", "nurse", "doctor"],
        children: [
          {
            label: "Rooms Master",
            path: "/ip/rooms",
            onClick: () => navigate && navigate("/ip/rooms"),
            roles: ["admin", "receptionist"]
          },
          {
            label: "Admissions",
            path: "/ip/admissions",
            onClick: () => navigate && navigate("/ip/admissions"),
            roles: ["admin", "receptionist", "nurse", "doctor"]
          }
        ]
      }
    ]
  },
  {
    title: "Appointment & Booking",
    items: [
      {
        path: "/Appointments",
        label: "Appointments",
        icon: <LuCalendarClock className="w-[14px] h-[14px]" />,
        roles: ["admin", "receptionist", "doctor"]
      }
    ]
  },
  {
    title: "Doctor Consultation",
    items: [
      {
        path: "/opdoctor",
        label: "OP Doctor",
        icon: <LuUserCog className="w-[14px] h-[14px]" />,
        roles: ["admin", "doctor"]
      },
      {
        label: "Lab Department",
        icon: <LuActivity className="w-[14px] h-[14px]" />,
        roles: ["admin", "doctor"],
        children: [
          {
            label: "Patient Requests",
            path: "/lab/requests",
            onClick: () => navigate && navigate("/lab/requests"),
            roles: ["admin", "doctor"]
          },
          {
            label: "Reports & History",
            path: "/lab/history",
            onClick: () => navigate && navigate("/lab/history"),
            roles: ["admin", "doctor"]
          },
          {
            label: "Lab Tests Catalog",
            path: "/lab/catalog",
            onClick: () => navigate && navigate("/lab/catalog"),
            roles: ["admin", "doctor"]
          },
          {
            label: "Profile Test",
            path: "/lab/groups",
            onClick: () => navigate && navigate("/lab/groups"),
            roles: ["admin", "doctor"]
          }
        ]
      },
    ]
  },
  {
    title: "Nursing",
    items: [
      {
        path: "/opnurse",
        label: "OP Nurse",
        icon: <LuActivity className="w-[14px] h-[14px]" />,
        roles: ["admin", "nurse"]
      },
    ]
  },
  {
    title: "Billing",
    items: [
      {
        path: "/billing",
        label: "Unified Billing",
        icon: <LuCreditCard className="w-[14px] h-[14px]" />,
        roles: ["admin", "receptionist", "accountant"]
      },
      {
        label: "Accounts / Ledger",
        icon: <LuSparkles className="w-[14px] h-[14px]" />,
        roles: ["admin", "accountant"],
        children: [
          {
            label: "Ledger Masters",
            path: "/ledger/master",
            onClick: () => navigate && navigate("/ledger/master"),
            roles: ["admin", "accountant"]
          },
          {
            label: "Cash on Hands",
            path: "/ledger/petty-cash",
            onClick: () => navigate && navigate("/ledger/petty-cash"),
            roles: ["admin", "accountant"]
          },
          {
            label: "Bank Book",
            path: "/ledger/bankbook",
            onClick: () => navigate && navigate("/ledger/bankbook"),
            roles: ["admin", "accountant"]
          },
          {
            label: "Receipts",
            path: "/ledger/receipt",
            onClick: () => navigate && navigate("/ledger/receipt"),
            roles: ["admin", "receptionist", "accountant"]
          },
          {
            label: "Payments",
            path: "/ledger/payment",
            onClick: () => navigate && navigate("/ledger/payment"),
            roles: ["admin", "accountant"]
          },
          {
            label: "Contra",
            path: "/ledger/contra",
            onClick: () => navigate && navigate("/ledger/contra"),
            roles: ["admin", "accountant"]
          },
          {
            label: "Patient Balances",
            path: "/ledger/patient-balances",
            onClick: () => navigate && navigate("/ledger/patient-balances"),
            roles: ["admin", "receptionist", "accountant"]
          },
          {
            label: "Supplier Balances",
            path: "/ledger/supplier-balances",
            onClick: () => navigate && navigate("/ledger/supplier-balances"),
            roles: ["admin", "accountant"]
          },
        ]
      }
    ]
  },
  {
    title: "Reports",
    items: [
      {
        label: "Reports",
        icon: <LuFileText className="w-[14px] h-[14px]" />,
        roles: ["admin", "accountant"],
        children: [
          {
            label: "Trial Balance",
            path: "/reports/trial-balance",
            onClick: () => navigate && navigate("/reports/trial-balance"),
            roles: ["admin", "accountant"]
          },
          {
            label: "Receipt Report",
            path: "/reports/receipt-report",
            onClick: () => navigate && navigate("/reports/receipt-report"),
            roles: ["admin", "accountant"]
          },
          {
            label: "Payment Report",
            path: "/reports/payment-report",
            onClick: () => navigate && navigate("/reports/payment-report"),
            roles: ["admin", "accountant"]
          },
          {
            label: "Receipts & Payments A/C",
            path: "/reports/receipt-payment",
            onClick: () => navigate && navigate("/reports/receipt-payment"),
            roles: ["admin", "accountant"]
          },
          {
            label: "Income & Expenditure A/C",
            path: "/reports/income-expenditure",
            onClick: () => navigate && navigate("/reports/income-expenditure"),
            roles: ["admin", "accountant"]
          },
          {
            label: "Balance Sheet",
            path: "/reports/balance-sheet",
            onClick: () => navigate && navigate("/reports/balance-sheet"),
            roles: ["admin", "accountant"]
          },
          {
            label: "Depreciation Report",
            path: "/reports/depreciation",
            onClick: () => navigate && navigate("/reports/depreciation"),
            roles: ["admin", "accountant"]
          },
          {
            label: "Product Report",
            path: "/reports/product-report",
            onClick: () => navigate && navigate("/reports/product-report"),
            roles: ["admin", "inventorymanager", "accountant", "pharmacist"]
          },
          {
            label: "Sales Report",
            path: "/reports/sales-report",
            onClick: () => navigate && navigate("/reports/sales-report"),
            roles: ["admin", "inventorymanager", "accountant", "pharmacist"]
          },
          {
            label: "Purchase Report",
            path: "/reports/purchase-report",
            onClick: () => navigate && navigate("/reports/purchase-report"),
            roles: ["admin", "inventorymanager", "accountant", "pharmacist"]
          },
          {
            label: "Supplier Report",
            path: "/reports/supplier-report",
            onClick: () => navigate && navigate("/reports/supplier-report"),
            roles: ["admin", "accountant", "inventorymanager"]
          },
          {
            label: "Ledger Report",
            path: "/reports/ledger-report",
            onClick: () => navigate && navigate("/reports/ledger-report"),
            roles: ["admin", "accountant"]
          }
        ]
      }
    ]
  },
  {
    title: "Purchase",
    items: [
      {
        label: "Pharmacy & Inventory",
        icon: <LuPill className="w-[14px] h-[14px]" />,
        roles: ["admin", "inventorymanager"],
        children: [
          {
            label: "Stocks",
            path: "/pharmacy/stocks",
            onClick: () => navigate && navigate("/pharmacy/stocks"),
            roles: ["admin", "inventorymanager"]
          },
          {
            label: "Purchase Order",
            path: "/pharmacy/purchase-order",
            onClick: () => navigate && navigate("/pharmacy/purchase-order"),
            roles: ["admin", "inventorymanager"]
          },
          {
            label: "Purchase List",
            path: "/pharmacy/purchase",
            onClick: () => navigate && navigate("/pharmacy/purchase"),
            roles: ["admin", "inventorymanager"]
          },
          {
            label: "Supplier Details",
            path: "/pharmacy/suppliers",
            onClick: () => navigate && navigate("/pharmacy/suppliers"),
            roles: ["admin", "inventorymanager"]
          },
          {
            label: "Non-Bill Stocks",
            path: "/pharmacy/non-bill-stocks",
            onClick: () => navigate && navigate("/pharmacy/non-bill-stocks"),
            roles: ["admin", "inventorymanager"]
          },
          {
            label: "Expiry List",
            path: "/pharmacy/expiry-list",
            onClick: () => navigate && navigate("/pharmacy/expiry-list"),
            roles: ["admin", "inventorymanager"]
          },
          {
            label: "Low Stocks",
            path: "/pharmacy/low-stocks",
            onClick: () => navigate && navigate("/pharmacy/low-stocks"),
            roles: ["admin", "inventorymanager"]
          },
          {
            label: "Goods Received Note",
            path: "/pharmacy/grn",
            onClick: () => navigate && navigate("/pharmacy/grn"),
            roles: ["admin", "inventorymanager"]
          },
          {
            label: "Prescriptions",
            path: "/pharmacy/prescriptions",
            onClick: () => navigate && navigate("/pharmacy/prescriptions"),
            roles: ["admin", "pharmacist", "inventorymanager", "doctor"]
          },
          {
            label: "Sales Bill",
            path: "/pharmacy/sales-bill",
            onClick: () => navigate && navigate("/pharmacy/sales-bill"),
            roles: ["admin", "pharmacist", "inventorymanager", "receptionist", "accountant"]
          },
        ],
      },
    ]
  },

  {
    title: "Role Management",
    items: [
      {
        path: "/role",
        label: "Role",
        icon: <LuShield className="w-[14px] h-[14px]" />,
        roles: ["admin"]
      },
      {
        path: "/doctors",
        label: "Doctors",
        icon: <LuStethoscope className="w-[14px] h-[14px]" />,
        roles: ["admin"]
      },
      {
        path: "/nurses",
        label: "Nurses",
        icon: <LuContact className="w-[14px] h-[14px]" />,
        roles: ["admin"]
      },
      {
        path: "/other-staff",
        label: "Other Staff",
        icon: <LuUsers className="w-[14px] h-[14px]" />,
        roles: ["admin"]
      },
      {
        label: "Settings",
        icon: <LuSettings2 className="w-[14px] h-[14px]" />,
        roles: ["admin"],
        children: [
          {
            label: "Department",
            path: "/setting/department",
            onClick: () => navigate && navigate("/setting/department"),
            roles: ["admin"]
          },
          {
            label: "Designation",
            path: "/setting/designation",
            onClick: () => navigate && navigate("/setting/designation"),
            roles: ["admin"]
          },
          {
            label: "Fees",
            path: "/setting/fees",
            onClick: () => navigate && navigate("/setting/fees"),
            roles: ["admin"]
          },
        ],
      },
    ]
  }
];

export const getAvailableModules = () => {
  const groups = getMenuGroups(null);
  const modules = [];
  groups.forEach(g => {
    g.items.forEach(item => {
      if (item.label) modules.push(item.label);
    });
  });
  return modules;
};

export default function Sidebar({
  collapsed,
  setCollapsed,
  hover,
  setHover,
}) {
  const { activeRole, currentUser, setCurrentUser, roles, hasRole } = useRole();
  const [openMenu, setOpenMenu] = useState("");
  const [openAuthModal, setOpenAuthModal] = useState(false);
  const [openNurseAuthModal, setOpenNurseAuthModal] = useState(false);

  const location = useLocation();
  const expanded = hover || !collapsed;
  const navigate = useNavigate();

  const menuGroups = getMenuGroups(navigate);

  const isActive = (path) => {
    if (!path) return false;
    // For base paths that have 'add' children, we want exact match to avoid highlighting siblings
    if (path === "/room-booking" || path === "/other-staff" || path === "/hrm/staff") return location.pathname === path;
    // Highlight IP Dashboard for IP management inner pages
    if (path === "/ip/dashboard") {
      return location.pathname === path ||
        location.pathname.startsWith(path + "/") ||
        location.pathname.startsWith("/ip/details/") ||
        location.pathname.startsWith("/ip/discharge/");
    }
    return location.pathname === path || location.pathname.startsWith(path + "/");
  };

  const currentRoleObj = roles?.find(r => r?.name?.toLowerCase() === activeRole?.toLowerCase()) || { permissions: [] };

  const isAllowed = (item) => {
    // If the user is an Admin, and they are viewing the Admin perspective, they see everything.
    // If they switched their perspective to another role, respect that role's restrictions!
    if (hasRole(["admin"]) && activeRole.toLowerCase() === "admin") return true;

    // Use dynamic database permissions if they have been assigned
    if (currentRoleObj.permissions && currentRoleObj.permissions.length > 0) {
      return currentRoleObj.permissions.includes(item.label);
    }

    // Fallback to default hardcoded roles if no permissions have been assigned yet
    if (item.roles) {
      // Normalize roles for legacy support and sub-roles
      let normalizedActive = activeRole.toLowerCase();
      if (normalizedActive === "hrm") normalizedActive = "hrmanager";
      if (normalizedActive === "op doctor") normalizedActive = "doctor";
      if (normalizedActive === "op nurse") normalizedActive = "nurse";

      return item.roles.some(r => r.toLowerCase() === normalizedActive);
    }

    return false;
  };

  const filteredGroups = menuGroups.map(group => {
    const filteredItems = group.items
      .map(item => {
        // If it has children, filter the children first
        const children = item.children ? item.children.filter(child => isAllowed(child)) : undefined;
        return { ...item, children };
      })
      .filter(item => {
        // Keep item if it's explicitly allowed, OR if it has at least one allowed child
        return isAllowed(item) || (item.children && item.children.length > 0);
      });

    return { ...group, items: filteredItems };
  }).filter(group => group.items.length > 0);

  // Intelligent auto-open: ensure parent stays open if any child is active
  React.useEffect(() => {
    let parentToOpen = "";
    if (filteredGroups) {
      filteredGroups.forEach(group => {
        group.items.forEach(item => {
          const isChildActive = item.children?.some(child =>
            child.path && isActive(child.path)
          );
          if (isChildActive) {
            parentToOpen = item.label;
          }
        });
      });
    }
    setOpenMenu(parentToOpen);
  }, [location.pathname, activeRole, currentUser]);

  // isActive is now defined above to be used in useEffect
  return (
    <>
      <div
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        className={`${expanded ? "w-[275px]" : "w-20"
          } fixed left-0 top-0 h-screen bg-white border-r border-gray-200 text-gray-600 transition-all duration-300 flex flex-col z-40 overflow-x-hidden`}
      >
        {/* HEADER */}
        <div className={`h-16 flex items-center border-b border-gray-200 ${expanded ? "px-4 justify-between" : "justify-center gap-2 w-full"}`}>
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center p-1 border border-gray-200 transition-colors">
              <img
                src={WebxLogo}
                alt="Logo"
                className="w-full h-full object-contain"
              />
            </div>
            {expanded && (
              <div className="flex flex-col min-w-max transition-opacity duration-300">
                <span className="text-gray-800 font-bold text-sm tracking-tight">
                  CLINIC PRO
                </span>
                <span className="text-[10px] text-gray-500 font-medium uppercase tracking-widest leading-none mt-0.5">
                  by Webx
                </span>
              </div>
            )}
          </div>

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-[#2e37a4] hover:bg-gray-50 hover:border-[#2e37a4] transition-all duration-300 flex items-center justify-center flex-shrink-0"
          >
            {collapsed ? <LuPanelLeftOpen size={16} /> : <LuPanelLeftClose size={16} />}
          </button>
        </div>

        {/* Menu Items */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 scrollbar-hide">
          <style>{`
            .scrollbar-hide::-webkit-scrollbar { display: none; }
            .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
          `}</style>
          {filteredGroups.map((group, i) => (
            <div key={i} className={`${expanded ? "mb-8" : "mb-2"} last:mb-0`}>
              <div
                className={`overflow-hidden whitespace-nowrap ${expanded ? "h-5 mb-2 opacity-100" : "h-0 mb-0 opacity-0"
                  }`}
              >
                <p className="px-6 text-[13px] text-[#2e37a4] font-semibold whitespace-nowrap">
                  {group.title}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                {group.items.map((item, idx) => {
                  const isOpen = openMenu === item.label;
                  const active = item.path && isActive(item.path);

                  // Check if any child is active
                  const hasActiveChild = item.children?.some(child => child.path && isActive(child.path));

                  if (item.children) {
                    return (
                      <div key={idx} className="flex flex-col">
                        <button
                          type="button"
                          onClick={() => setOpenMenu(isOpen ? "" : item.label)}
                          className={`group flex items-center transition-all duration-300 ease-out relative h-10 border border-transparent
                          ${!expanded
                              ? "w-full justify-center px-0 mx-0"
                              : (hasActiveChild
                                ? "w-[calc(100%-48px)] border-gray-200 shadow-sm rounded-md mx-6 px-2 gap-3 bg-white"
                                : "w-[calc(100%-48px)] hover:border-gray-200 hover:bg-white rounded-md mx-6 px-2 gap-3")
                            }`}
                        >
                          <span className={`${hasActiveChild ? `${theme.activeText} scale-110` : `text-slate-800 ${theme.groupHoverText}`} transition-transform duration-500 inline-flex`}>
                            {item.icon}
                          </span>
                          {expanded && (
                            <>
                              <span className="relative flex-1 text-[14px] text-left whitespace-nowrap">
                                <span className="invisible font-semibold">{item.label}</span>
                                <span className={`absolute inset-0 transition-opacity duration-500 ${hasActiveChild ? 'opacity-0' : 'opacity-100'} font-medium text-black ${theme.groupHoverText}`}>{item.label}</span>
                                <span className={`absolute inset-0 transition-opacity duration-500 ${hasActiveChild ? 'opacity-100' : 'opacity-0'} font-semibold ${theme.activeText}`}>{item.label}</span>
                              </span>
                              <span className={`${isOpen || hasActiveChild ? theme.activeText : `text-slate-400 ${theme.groupHoverText}`} absolute right-2`}>
                                {isOpen ? <LuChevronDown size={14} /> : <LuChevronRight size={14} />}
                              </span>
                            </>
                          )}
                        </button>

                        {expanded && isOpen && (
                          <div className="ml-[39px] mt-2 pl-4 flex flex-col gap-2 py-1 animate-in fade-in slide-in-from-top-2 duration-300 relative border-l border-dashed border-gray-300">
                            {item.children.map((sub, sIdx) => {
                              const subActive = sub.path && isActive(sub.path);
                              return (
                                <button
                                  key={sIdx}
                                  onClick={sub.onClick}
                                  className={`group flex items-center py-1.5 transition-all duration-500 ease-out text-left relative`}
                                >
                                  <span className={`absolute -left-[21px] top-1/2 -translate-y-1/2 rounded-full transition-all duration-300 ring-[3px] ring-white
                                    ${subActive ? `w-2.5 h-2.5 ${theme.activeBg}` : `w-2 h-2 bg-gray-200 ${theme.groupHoverBg}`}`}
                                  />
                                  <span className="relative text-[14px] whitespace-nowrap">
                                    <span className="invisible font-semibold">{sub.label}</span>
                                    <span className={`absolute inset-0 transition-opacity duration-500 ${subActive ? 'opacity-0' : 'opacity-100'} text-slate-600 ${theme.hoverText} font-medium`}>{sub.label}</span>
                                    <span className={`absolute inset-0 transition-opacity duration-500 ${subActive ? 'opacity-100' : 'opacity-0'} ${theme.activeText} font-semibold`}>{sub.label}</span>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <Link
                      key={idx}
                      to={item.path}
                      onClick={(e) => {
                        if (item.onClick) item.onClick(e);
                        setOpenMenu("");
                      }}
                      className={`group flex items-center transition-all duration-300 ease-out relative h-10 border border-transparent
                        ${!expanded
                          ? "w-full justify-center px-0 mx-0"
                          : (active
                            ? "w-[calc(100%-48px)] border-gray-200 shadow-sm rounded-md mx-6 px-2 gap-3 bg-white"
                            : "w-[calc(100%-48px)] hover:border-gray-200 hover:bg-white rounded-md mx-6 px-2 gap-3")
                        }`}
                    >
                      <span className={`${active ? `${theme.activeText} scale-110` : `text-slate-800 ${theme.groupHoverText}`} transition-transform duration-500 inline-flex`}>
                        {item.icon}
                      </span>
                      {expanded && (
                        <span className="relative text-[14px] whitespace-nowrap">
                          <span className="invisible font-semibold">{item.label}</span>
                          <span className={`absolute inset-0 transition-opacity duration-500 ${active ? 'opacity-0' : 'opacity-100'} text-black ${theme.groupHoverText} font-medium`}>{item.label}</span>
                          <span className={`absolute inset-0 transition-opacity duration-500 ${active ? 'opacity-100' : 'opacity-0'} ${theme.activeText} font-semibold`}>{item.label}</span>
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* BOTTOM SECTION REMOVED */}
      </div>


      <DoctorAuthModal
        open={openAuthModal}
        onClose={() => setOpenAuthModal(false)}
        onSuccess={(doctor) => {
          setCurrentUser(doctor);
          console.log("Authenticated as:", doctor.doctorName);
        }}
      />

      <NurseAuthModal
        open={openNurseAuthModal}
        onClose={() => setOpenNurseAuthModal(false)}
        onSuccess={(nurse) => {
          setCurrentUser(nurse);
          console.log("Authenticated as Nurse:", nurse.nurseName);
        }}
      />
    </>
  );
}

function DoctorAuthModal({ open, onClose, onSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/api/doctors`);
      const doctors = await res.json();
      const doctor = doctors.find(d => d.username === username && d.password === password);

      if (doctor) {
        onSuccess(doctor);
        onClose();
        navigate("/opdoctor");
      } else {
        setError("Invalid credentials for OP Doctor access.");
      }
    } catch (err) {
      setError("Connection failed.");
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100]">
      <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden border border-gray-100">
        <div className="bg-[#2e37a4] p-8 text-white text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors"
          >
            <FaTimes size={20} />
          </button>
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/30 shadow-lg">
            <FaUserMd size={30} />
          </div>
          <h2 className="text-xl font-bold tracking-tight">OP Doctor Access</h2>
          <p className="text-blue-100 text-xs font-medium mt-1 uppercase tracking-widest opacity-80">Secondary Authentication</p>
        </div>

        <form onSubmit={handleLogin} className="p-8 space-y-4">
          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Doctor ID</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <FaLock size={12} />
              </div>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-gray-50 border border-gray-100 text-sm rounded-xl py-3 pl-9 focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none transition-all font-semibold"
                placeholder="Enter ID"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <FaLock size={12} />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-gray-50 border border-gray-100 text-sm rounded-xl py-3 pl-9 focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none transition-all font-semibold"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          {error && (
            <p className="text-[10px] font-bold text-rose-500 text-center uppercase tracking-tight bg-rose-50 p-2 rounded-lg border border-rose-100">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#2e37a4] hover:bg-[#252c80] text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-[#d6e4ff] active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? "Authenticating..." : "Authorize Access"}
          </button>
        </form>
      </div>
    </div>
  );
}

function NurseAuthModal({ open, onClose, onSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/api/nurses`);
      const nurses = await res.json();
      const nurse = nurses.find(n => n.username === username && n.password === password);

      if (nurse) {
        onSuccess(nurse);
        onClose();
        navigate("/opnurse");
      } else {
        setError("Invalid credentials for OP Nurse access.");
      }
    } catch (err) {
      setError("Connection failed.");
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100]">
      <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden border border-purple-100">
        <div className="bg-purple-600 p-8 text-white text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors"
          >
            <FaTimes size={20} />
          </button>
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/30 shadow-lg">
            <FaUserNurse size={30} />
          </div>
          <h2 className="text-xl font-bold tracking-tight">OP Nurse Access</h2>
          <p className="text-purple-100 text-xs font-medium mt-1 uppercase tracking-widest opacity-80">Secondary Authentication</p>
        </div>

        <form onSubmit={handleLogin} className="p-8 space-y-4">
          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Nurse ID</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <FaLock size={12} />
              </div>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-gray-50 border border-gray-100 text-sm rounded-xl py-3 pl-9 focus:ring-2 focus:ring-purple-100 focus:border-purple-500 outline-none transition-all font-semibold"
                placeholder="Enter ID"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <FaLock size={12} />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-gray-50 border border-gray-100 text-sm rounded-xl py-3 pl-9 focus:ring-2 focus:ring-purple-100 focus:border-purple-500 outline-none transition-all font-semibold"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          {error && (
            <p className="text-[10px] font-bold text-rose-500 text-center uppercase tracking-tight bg-rose-50 p-2 rounded-lg border border-rose-100">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-purple-200 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? "Authenticating..." : "Authorize Access"}
          </button>
        </form>
      </div>
    </div>
  );
}
