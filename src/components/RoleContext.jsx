import React, { createContext, useContext, useState, useEffect } from "react";
const API = import.meta.env.VITE_API_URL;

const RoleContext = createContext();

export const RoleProvider = ({ children }) => {
  const [activeRole, setActiveRole] = useState(sessionStorage.getItem("activeRole") || "Admin");
  const [isLoggedIn, setIsLoggedIn] = useState(sessionStorage.getItem("isLoggedIn") === "true");
  const [currentUser, setCurrentUser] = useState(JSON.parse(sessionStorage.getItem("currentUser")) || null);
  const [roles, setRoles] = useState([]);

  const refreshRoles = async () => {
    try {
      const res = await fetch(`${API}/api/roles`);
      if (res.ok) {
        let data = await res.json();

        const hardcodedNames = [
          "Admin",
          "Doctor",
          "Nurse",
          "OP Doctor",
          "OP Nurse",
          "Pharmacy",
          "pharmacy Manager",
          "Laboratory",
          "Receptionlist",
          "Finance Manager"
        ];

        const missingNames = hardcodedNames.filter(name =>
          !data.some(d => d.name.toLowerCase() === name.toLowerCase())
        );

        if (missingNames.length > 0) {
          for (const name of missingNames) {
            await fetch(`${API}/api/roles`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name })
            });
          }
          const res2 = await fetch(`${API}/api/roles`);
          if (res2.ok) {
            data = await res2.json();
          }
        }

        setRoles(data);
      }
    } catch (err) {
      console.error("Failed to fetch roles", err);
    }
  };

  useEffect(() => {
    refreshRoles();
  }, []);

  useEffect(() => {
    sessionStorage.setItem("activeRole", activeRole);
    sessionStorage.setItem("isLoggedIn", isLoggedIn);
    sessionStorage.setItem("currentUser", JSON.stringify(currentUser));
  }, [activeRole, isLoggedIn, currentUser]);

  const logout = () => {
    setActiveRole("Admin");
    setIsLoggedIn(false);
    setCurrentUser(null);
    sessionStorage.clear();
  };

  const hasRole = (allowedRoles) => {
    if (!currentUser || !currentUser.roles) return false;
    const userRolesLower = currentUser.roles.map(r => r.toLowerCase());
    if (userRolesLower.includes("admin")) return true;
    return allowedRoles.some(role => userRolesLower.includes(role.toLowerCase()));
  };

  return (
    <RoleContext.Provider value={{ activeRole, setActiveRole, isLoggedIn, setIsLoggedIn, currentUser, setCurrentUser, logout, roles, refreshRoles, hasRole }}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = () => {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error("useRole must be used within a RoleProvider");
  }
  return context;
};
