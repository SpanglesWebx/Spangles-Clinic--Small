import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BackLink from "../../components/BackLink";
import { FiCheck } from "react-icons/fi";
import { MdAddCircleOutline } from "react-icons/md";
import { FaTimes } from "react-icons/fa";
import { IoChevronDown } from "react-icons/io5";
import { theme } from "../../styles/theme";

const API = import.meta.env.VITE_API_URL;

export default function AddRole() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [nurses, setNurses] = useState([]);
  const [selectedNurseId, setSelectedNurseId] = useState("");
  const [nurse, setNurse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedRole, setSelectedRole] = useState("");
  const [rolesList, setRolesList] = useState([]);
  
  const [showAddRoleModal, setShowAddRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDescription, setNewRoleDescription] = useState("");

  useEffect(() => {
    const initData = async () => {
      try {
        const [nursesRes, rolesRes] = await Promise.all([
          fetch(`${API}/api/nurses`),
          fetch(`${API}/api/roles`)
        ]);

        if (nursesRes.ok) {
          const nData = await nursesRes.json();
          setNurses(nData);
          if (id) {
            setSelectedNurseId(id);
          }
        }
        if (rolesRes.ok) {
          const rolesData = await rolesRes.json();
          const mappedRoles = rolesData.map(r => ({ roleId: r.roleId, name: r.name }));
          
          setRolesList(mappedRoles);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    initData();
  }, [id]);

  useEffect(() => {
    if (selectedNurseId) {
      const found = nurses.find(n => n._id === selectedNurseId);
      setNurse(found || null);
      if (found) {
        setSelectedRole(found.role || "");
      } else {
        setSelectedRole("");
      }
    } else {
      setNurse(null);
      setSelectedRole("");
    }
  }, [selectedNurseId, nurses]);

  const handleAddRole = async (e) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    const formattedRole = newRoleName.trim();
    
    // Save new role to backend
    try {
      const res = await fetch(`${API}/api/roles`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: formattedRole })
      });
      if (res.ok) {
        const newRole = await res.json();
        setRolesList([...rolesList, { roleId: newRole.roleId, name: newRole.name }]);
        setSelectedRole(newRole.name);
      }
    } catch (err) {
      console.error(err);
    }
    
    setNewRoleName("");
    setNewRoleDescription("");
    setShowAddRoleModal(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nurse) return;
    if (!selectedRole) {
      alert("Please select a role");
      return;
    }
    
    try {
      setSaving(true);
      const fd = new FormData();
      const roleObj = rolesList.find(r => r.name === selectedRole);
      
      const updatedNurse = { ...nurse, role: selectedRole, roleId: roleObj?.roleId || "" };
      
      // Append basic fields
      [
        "nurseName", "dob", "gender", "maritalStatus", "registrationNo", 
        "department", "departmentId", "designation", "role", "roleId", "joiningDate", "staffType", 
        "jobType", "mobile", "email", "address", "status", "username", "password"
      ].forEach((k) => fd.append(k, updatedNurse[k] ?? ""));
      
      // Append complex fields
      fd.append("workingTimings", JSON.stringify(updatedNurse.workingTimings || []));
      fd.append("education", JSON.stringify(updatedNurse.education || []));
      fd.append("experience", JSON.stringify(updatedNurse.experience || []));
      fd.append("totalExperience", updatedNurse.totalExperience || "");

      const res = await fetch(`${API}/api/nurses/${selectedNurseId}`, {
        method: "PUT",
        body: fd
      });

      if (!res.ok) throw new Error("Failed to update role");
      
      navigate("/role");
    } catch (err) {
      alert("Error updating role: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading...</div>;
  }

  return (
    <div className={theme.pageContainerScroll}>
      <div className="w-full">
        <div className="flex items-center justify-between mb-6">
          <h1 className={theme.pageTitle}>{id ? "Edit Nurse Role" : "Assign Nurse Role"}</h1>
          <BackLink to="/role">Back to Roles</BackLink>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 p-6 rounded-sm space-y-6">
          <div className="pb-4 border-b border-gray-200">
            <h2 className="text-sm font-semibold text-gray-800">Nurse Role Information</h2>
          </div>
          
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="md:col-span-4">
                <label className={theme.formLabel}>Select Nurse <span className="text-red-500">*</span></label>
                {id ? (
                  <div className={`${theme.formInputGray} flex justify-between items-center bg-gray-50 text-gray-700 cursor-not-allowed`}>
                    <span>{nurses.find(n => n._id === selectedNurseId)?.nurseName || "Nurse Not Found"}</span>
                    <IoChevronDown className="text-gray-400" />
                  </div>
                ) : (
                  <select 
                    value={selectedNurseId} 
                    onChange={(e) => setSelectedNurseId(e.target.value)}
                    className={theme.formInputGray}
                  >
                    <option value="">-- Select a Nurse --</option>
                    {nurses.map(n => (
                      <option key={n._id} value={n._id}>{n.nurseName} ({n.nurseId})</option>
                    ))}
                  </select>
                )}
              </div>

              {nurse && (
                <>
                  <div>
                    <label className={theme.formLabel}>Nurse ID</label>
                    <input type="text" disabled value={`#${nurse.nurseId || "-"}`} className={`${theme.formInputGray} bg-gray-50`} />
                  </div>

                  <div className="md:col-span-2">
                    <label className={theme.formLabel}>Nurse Name</label>
                    <input type="text" disabled value={nurse.nurseName || "-"} className={`${theme.formInputGray} bg-gray-50`} />
                  </div>

                  <div>
                    <label className={theme.formLabel}>Department</label>
                    <input type="text" disabled value={nurse.department || "-"} className={`${theme.formInputGray} bg-gray-50`} />
                  </div>
                </>
              )}
            </div>

            <div className="pt-4 border-t border-gray-200 mt-5">
              <div className="flex items-center justify-between mb-4">
                <label className={theme.formLabel}>Select Role <span className="text-red-500">*</span></label>
                <button
                  type="button"
                  onClick={() => setShowAddRoleModal(true)}
                  className="text-[#2e37a4] hover:underline transition flex items-center gap-1 text-[13px]"
                >
                  <span>⊕</span> Add Role
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {rolesList.map((roleObj) => {
                  const isSelected = selectedRole === roleObj.name;
                  return (
                    <div
                      key={roleObj.roleId || roleObj.name}
                      onClick={() => setSelectedRole(roleObj.name)}
                      className={`${theme.selectCard} ${
                        isSelected ? theme.selectCardActive : theme.selectCardInactive
                      }`}
                    >
                      <span className="text-[14px]">
                        {roleObj.name} {roleObj.roleId ? <span className="text-gray-400 text-xs ml-1">({roleObj.roleId})</span> : ""}
                      </span>
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                          isSelected
                            ? "border-[#2e37a4] bg-[#2e37a4] text-white"
                            : "border-gray-300 bg-white"
                        }`}
                      >
                        {isSelected && <FiCheck size={10} className="stroke-[3]" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-4">
            <Link to="/role" className={theme.btnCancel}>
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className={theme.btnPrimary}
            >
              {saving ? (id ? "Updating..." : "Saving...") : (id ? "Update Role" : "Save Role")}
            </button>
          </div>
        </form>
      </div>

      {showAddRoleModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-md shadow-2xl w-[500px] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200">
              <h2 className={theme.pageTitle}>Add New Nurse Role</h2>
              <button
                onClick={() => {
                  setShowAddRoleModal(false);
                  setNewRoleName("");
                  setNewRoleDescription("");
                }}
                className="text-gray-900 hover:text-gray-600 transition-colors"
              >
                <FaTimes size={18} />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className={theme.formLabel}>Role Name <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  placeholder="e.g. ICU Nurse"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  className={theme.formInputGray}
                  autoFocus
                />
              </div>

              <div>
                <label className={theme.formLabel}>Description</label>
                <textarea
                  rows={4}
                  value={newRoleDescription}
                  onChange={(e) => setNewRoleDescription(e.target.value)}
                  className={theme.formTextarea}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-5 border-t border-gray-200">
              <button
                type="button"
                onClick={() => {
                  setShowAddRoleModal(false);
                  setNewRoleName("");
                  setNewRoleDescription("");
                }}
                className={theme.btnCancel}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddRole}
                className={theme.btnPrimary}
              >
                Add & Select
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
