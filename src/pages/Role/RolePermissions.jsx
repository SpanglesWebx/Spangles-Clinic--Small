import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { theme } from "../../styles/theme";
import { useRole } from "../../components/RoleContext";
import { FiSave, FiSearch } from "react-icons/fi";
import BackLink from "../../components/BackLink";
import { getMenuGroups } from "../../components/Sidebar";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

export default function RolePermissions() {
  const { roles, refreshRoles } = useRole();
  const [activeTab, setActiveTab] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState("success");

  const sidebarGroups = getMenuGroups(null);
  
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

  // Include all roles, but sort hardcoded ones first
  const editableRoles = [...roles].sort((a, b) => {
    const aIndex = hardcodedNames.findIndex(hn => hn.toLowerCase() === a.name.toLowerCase());
    const bIndex = hardcodedNames.findIndex(hn => hn.toLowerCase() === b.name.toLowerCase());
    
    if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
    if (aIndex !== -1) return -1;
    if (bIndex !== -1) return 1;
    return a.name.localeCompare(b.name);
  }).filter(r => r.name.toLowerCase() !== "admin" && r.name.toLowerCase() !== "patient"); // Admin always has full access, hide from permissions editor
  const location = useLocation();

  useEffect(() => {
    // Auto-create any missing hardcoded roles
    const syncMissingRoles = async () => {
      let createdAny = false;
      for (const name of hardcodedNames) {
        if (!roles.some(r => r.name.toLowerCase() === name.toLowerCase())) {
          try {
            const res = await fetch(`${API}/api/roles`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name, permissions: [] }),
            });
            if (res.ok) {
              createdAny = true;
            }
          } catch (err) {
            console.error("Auto-create role failed for:", name, err);
          }
        }
      }
      if (createdAny) {
        refreshRoles();
      }
    };

    // Only run this if roles have been fetched from context to avoid creating duplicates
    if (roles && roles.length > 0) {
      syncMissingRoles();
    }
  }, [roles.length]);

  useEffect(() => {
    if (editableRoles.length > 0 && !activeTab) {
      if (location.state?.roleId) {
        setActiveTab(location.state.roleId);
      } else {
        setActiveTab(editableRoles[0]._id);
      }
    }
  }, [editableRoles, activeTab, location.state]);

  useEffect(() => {
    if (activeTab) {
      const role = editableRoles.find(r => r._id === activeTab);
      if (role) {
        setPermissions(role.permissions || []);
        setToastMsg(null);
      }
    }
  }, [activeTab, roles]);

  const handleToggle = (item) => {
    const isChecked = permissions.includes(item.label);
    let newPermissions = [...permissions];

    const labelsToToggle = [item.label];
    if (item.children) {
      labelsToToggle.push(...item.children.map(child => child.label));
    }

    if (isChecked) {
      // Uncheck parent and all children
      newPermissions = newPermissions.filter(p => !labelsToToggle.includes(p));
    } else {
      // Check parent and all children
      const toAdd = labelsToToggle.filter(lbl => !newPermissions.includes(lbl));
      newPermissions = [...newPermissions, ...toAdd];
    }

    setPermissions(newPermissions);
    setToastMsg(null);
  };

  const handleSave = async () => {
    if (!activeTab) return;
    setSaving(true);
    setToastMsg(null);
    try {
      const role = editableRoles.find(r => r._id === activeTab);
      const res = await fetch(`${API}/api/roles/${activeTab}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: role.name, permissions }),
      });
      if (res.ok) {
        setToastType("success");
        setToastMsg("Permissions saved successfully!");
        refreshRoles();
      } else {
        const errData = await res.json().catch(() => ({}));
        setToastType("error");
        setToastMsg(`Failed to save permissions: ${errData.message || res.statusText}`);
      }
    } catch (err) {
      console.error(err);
      setToastType("error");
      setToastMsg("Error saving permissions.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={theme.pageContainer}>
      <div className="flex items-center justify-between mb-6">
        <h1 className={theme.pageTitle}>Role Permissions Manager</h1>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleSave} 
            disabled={saving || !activeTab}
            className={theme.btnPrimary}
          >
            <FiSave /> {saving ? "Saving..." : "Save Permissions"}
          </button>
          <BackLink to="/role">Back to Roles</BackLink>
        </div>
      </div>

      <div className={theme.tableCard}>
        {/* Tabs */}
        <div className={`${theme.tabsContainer} !gap-3 pb-4`}>
          {editableRoles.map(role => (
            <button
              key={role._id}
              onClick={() => setActiveTab(role._id)}
              className={`${theme.tabPillBase} ${activeTab === role._id ? theme.tabPillActive : theme.tabPillInactive} capitalize`}
            >
              {role.name}
            </button>
          ))}
          {editableRoles.length === 0 && (
            <div className="text-gray-500 text-sm">
              No roles found in database.
            </div>
          )}
        </div>

        {/* Tab Content */}
        <div className="flex-1 px-6 pb-6 overflow-y-auto">
          {toastMsg && (
            <Toast
              type={toastType}
              message={toastMsg}
              onClose={() => setToastMsg(null)}
            />
          )}

          {activeTab ? (
            <div>
              <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
                <p className="text-[13px] text-gray-500">
                  Select modules that the <span className="font-bold text-[#2e37a4] capitalize">{editableRoles.find(r => r._id === activeTab)?.name}</span> role can access:
                </p>
                <div className="relative">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search modules..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`${theme.searchInput} pl-9 w-64`}
                  />
                </div>
              </div>
              
              <div className="space-y-6">
                {sidebarGroups.map(group => {
                  // Only show groups that have items matching the search query
                  const groupMatches = group.title.toLowerCase().includes(searchQuery.toLowerCase());
                  const matchingItems = group.items.filter(item => {
                    const itemMatches = item.label && item.label.toLowerCase().includes(searchQuery.toLowerCase());
                    const childMatches = item.children && item.children.some(child => child.label.toLowerCase().includes(searchQuery.toLowerCase()));
                    return groupMatches || itemMatches || childMatches;
                  });

                  if (matchingItems.length === 0 && !groupMatches) return null;

                  const itemsToShow = groupMatches ? group.items : matchingItems;

                  return (
                    <div key={group.title} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                      <h3 className="text-sm font-bold text-gray-800 mb-4 uppercase tracking-wider">{group.title}</h3>
                      <div className="space-y-4">
                        {itemsToShow.map(item => {
                          if (!item.label) return null;
                          const isItemChecked = permissions.includes(item.label);
                          
                          return (
                            <div key={item.label} className="bg-white border border-gray-200 rounded-md p-3">
                              <label className={`flex items-center justify-start gap-3 cursor-pointer transition-all select-none ${isItemChecked ? 'text-[#2e37a4] font-semibold' : 'text-gray-800'}`}>
                                <input 
                                  type="checkbox"
                                  checked={isItemChecked}
                                  onChange={() => handleToggle(item)}
                                  className="w-4 h-4 rounded text-[#2e37a4] border-gray-300 focus:ring-[#2e37a4] accent-[#2e37a4]"
                                />
                                <span className="text-[14px]">
                                  {item.label}
                                </span>
                              </label>

                              {item.children && item.children.length > 0 && (
                                <div className="ml-7 mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 border-l-2 border-dashed border-gray-200 pl-4">
                                  {item.children.map(child => {
                                    if (!child.label) return null;
                                    // If search is active and parent didn't match, only show matching children
                                    if (searchQuery && !groupMatches && !item.label.toLowerCase().includes(searchQuery.toLowerCase())) {
                                      if (!child.label.toLowerCase().includes(searchQuery.toLowerCase())) return null;
                                    }
                                    
                                    const isChildChecked = permissions.includes(child.label);
                                    return (
                                      <label 
                                        key={child.label} 
                                        className={`flex items-center justify-start gap-2 p-2 border rounded-sm cursor-pointer transition-all select-none ${
                                          isChildChecked 
                                            ? "border-[#2e37a4] text-[#2e37a4] bg-[#f8faff] font-medium ring-1 ring-[#2e37a4]/10" 
                                            : "border-gray-100 text-gray-600 hover:border-gray-200 hover:bg-gray-50"
                                        }`}
                                      >
                                        <input 
                                          type="checkbox"
                                          checked={isChildChecked}
                                          onChange={() => handleToggle(child)}
                                          className="w-3.5 h-3.5 rounded text-[#2e37a4] border-gray-300 focus:ring-[#2e37a4] accent-[#2e37a4]"
                                        />
                                        <span className="text-[13px] leading-tight">
                                          {child.label}
                                        </span>
                                      </label>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">
              Select a role from the tabs above to manage its permissions.
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
