import React, { useState } from "react";
import { useRole } from "./RoleContext";
import { TbBellCheck } from "react-icons/tb";
import { IoChevronDown } from "react-icons/io5";
import { useNavigate } from "react-router-dom";
import { HiOutlineUser, HiOutlineLockClosed } from "react-icons/hi";
import { theme } from "../styles/theme";

const API = import.meta.env.VITE_API_URL;

function Header() {
  const { activeRole, setActiveRole, logout, currentUser, setCurrentUser, hasRole, roles: dbRoles } = useRole();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [authModalRole, setAuthModalRole] = useState(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Only show roles that are actively managed in RolePermissions (plus Admin)
  const hardcodedNames = [
    "Admin", "Nurse", "Doctor", "Receptionist", "Lab", "Lab Manager", "Billing Staff",
    "Scan", "Scan Manager", "Book Manager", "Pharmacy", "Pharmacy Manager", "Medical Officer", "HRM", "Account"
  ];
  
  const dropdownRoles = (dbRoles?.length > 0 
    ? dbRoles.map(r => r.name)
    : hardcodedNames).filter(role => role.toLowerCase() !== "patient");
    
  // Ensure Admin is always at the top if it wasn't returned by the DB filter
  if (!dropdownRoles.some(r => r.toLowerCase() === "admin")) {
    dropdownRoles.unshift("Admin");
  }

  // Sort dropdown roles: Active role always at top, then match exact order in hardcodedNames, then alphabetically for custom roles
  dropdownRoles.sort((a, b) => {
    if (a.toLowerCase() === activeRole.toLowerCase()) return -1;
    if (b.toLowerCase() === activeRole.toLowerCase()) return 1;

    const aIndex = hardcodedNames.findIndex(hn => hn.toLowerCase() === a.toLowerCase());
    const bIndex = hardcodedNames.findIndex(hn => hn.toLowerCase() === b.toLowerCase());
    
    if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
    if (aIndex !== -1) return -1;
    if (bIndex !== -1) return 1;
    return a.localeCompare(b);
  });

  const handleRoleAuth = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Super Admin bypass for the Switch Perspective
      if (authModalRole === "Admin" && username === "admin" && password === "admin123") {
        setActiveRole("Admin");
        setCurrentUser({ name: "Super Admin", roles: ["Admin"] });
        setAuthModalRole(null);
        setUsername("");
        setPassword("");
        navigate("/");
        return;
      }

      // Check real login via Backend API
      const res = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (res.ok) {
        // Find if the authenticated user actually has the role they are trying to switch to
        // or just use their primary role from the database.
        const userRole = data.user.roles[0] || "user";
        
        // Ensure their authenticated role matches the perspective they want
        if (userRole.toLowerCase() === authModalRole.toLowerCase()) {
          setActiveRole(userRole);
          setCurrentUser(data.user);
          setAuthModalRole(null);
          setUsername("");
          setPassword("");

          if (userRole.toLowerCase() === "doctor") {
            navigate("/opdoctor");
          } else if (userRole.toLowerCase() === "nurse") {
            navigate("/opnurse");
          } else {
            navigate("/");
          }
        } else {
          setError(`User belongs to '${userRole}', not '${authModalRole}'.`);
        }
      } else {
        setError(data.message || "Invalid credentials. Please check your username and password.");
      }
    } catch (err) {
      setError("Server connection failed. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <header className="h-16 flex items-center justify-end px-6 bg-white sticky top-0 z-[60] border-b border-gray-200">
      {/* Right side icons */}
      <div className="flex items-center gap-4">
        {/* Notification Bell */}
        <button
          className="p-2 rounded hover:bg-gray-100 transition-colors relative text-gray-500 hover:text-[#2e37a4]"
          title="Notifications"
        >
          <TbBellCheck className="text-xl" />
          <span className="absolute top-1.5 right-2 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
        </button>

        <div className="h-6 w-px bg-gray-200 mx-1"></div>

        {/* Profile Dropdown */}
        <div 
          className="relative h-16 flex items-center"
        >
          <div 
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-3 pl-2 pr-1 py-1 rounded hover:bg-gray-50 transition-all cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full overflow-hidden border border-gray-200 bg-[#f8fafc]">
              <img
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.name || activeRole}`}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col items-start hidden sm:flex">
              <span className="text-[13px] font-bold text-[#1f2937] leading-tight capitalize">
                {activeRole} View
              </span>
              <span className="text-[11px] font-medium text-slate-500 leading-tight mt-0.5 capitalize">
                {currentUser?.name || "User"}
              </span>
            </div>
            <IoChevronDown className={`w-4 h-4 text-slate-400 ml-2 transition-transform duration-200 ${showProfileMenu ? 'rotate-180' : ''}`} />
          </div>

          {showProfileMenu && (
            <div className="absolute top-full right-0 z-20 w-[260px]">
              <div className="bg-white border border-gray-200 border-t-0 shadow-xl rounded-b-sm">
                {hasRole(["admin"]) && (
                  <>
                    <div className="px-5 py-3.5 border-b border-gray-100 bg-[#fafafa]">
                      <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest mb-1">Switch Perspective</p>
                      <p className="text-[13px] text-slate-400 italic">Select your workspace view</p>
                    </div>
                    <div className="py-2 max-h-[60vh] overflow-y-auto custom-scrollbar">
                      {dropdownRoles.map((role) => (
                        <button
                          key={role}
                          onClick={() => {
                            if (role !== activeRole) {
                              setActiveRole(role);
                              setShowProfileMenu(false);
                              if (role.toLowerCase() === "doctor") navigate("/opdoctor");
                              else if (role.toLowerCase() === "nurse") navigate("/opnurse");
                              else navigate("/");
                            }
                          }}
                          className={`block w-full text-left px-5 py-2.5 text-[14px] transition-colors ${
                            activeRole === role ? "font-medium text-[#1e40af] bg-blue-50/50" : "text-[#1e3a8a] hover:bg-gray-50"
                          }`}
                        >
                          <span className="capitalize">{role} View</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <div className="border-t border-gray-100">
                  <button
                    onClick={logout}
                    className="block w-full text-left px-5 py-3 text-[14px] font-bold text-red-600 hover:bg-red-50 transition-colors"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Role Switch Auth Modal */}
      {authModalRole && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-[#2e37a4] p-6 text-white text-center relative">
              <h2 className="text-xl font-bold tracking-wide">Authenticate Role</h2>
              <p className="text-blue-200 text-sm mt-1">Please enter credentials for <b>{authModalRole}</b> access</p>
              <button
                onClick={() => setAuthModalRole(null)}
                className="absolute top-4 right-4 text-white/70 hover:text-white"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleRoleAuth} className="p-8 space-y-6">
              <div className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#2e37a4]">
                  <HiOutlineUser size={20} />
                </div>
                <input
                  type="text"
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full bg-gray-50 border border-gray-200 text-gray-900 rounded-xl focus:ring-2 focus:ring-[#2e37a4] focus:border-[#2e37a4] block p-3.5 pl-12 outline-none transition-all"
                />
              </div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#2e37a4]">
                  <HiOutlineLockClosed size={20} />
                </div>
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full bg-gray-50 border border-gray-200 text-gray-900 rounded-xl focus:ring-2 focus:ring-[#2e37a4] focus:border-[#2e37a4] block p-3.5 pl-12 outline-none transition-all"
                />
              </div>

              {error && (
                <div className="bg-rose-50 text-rose-600 p-3 rounded-xl text-sm font-semibold border border-rose-100 text-center animate-shake">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAuthModalRole(null)}
                  className="w-full py-3.5 rounded-xl font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl font-bold text-white bg-[#2e37a4] hover:bg-[#252c80] transition-colors disabled:opacity-50 flex justify-center items-center"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    "Verify & Switch"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}

export default Header;
