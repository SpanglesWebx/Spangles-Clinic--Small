import React from "react";
import { useRole } from "../../components/RoleContext";

import AdminDashboard from "./AdminDashboard";
import OPDoctorDashboard from "./OPDoctorDashboard";
import OPNurseDashboard from "./OPNurseDashboard";
import LabDashboard from "./LabDashboard";

function Dashboard() {
  const { activeRole } = useRole();

  if (activeRole === "Doctor" || activeRole === "OP Doctor") {
    return <OPDoctorDashboard />;
  }

  if (activeRole === "Nurse" || activeRole === "OP Nurse") {
    return <OPNurseDashboard />;
  }

  if (activeRole === "Laboratory") {
    return <LabDashboard />;
  }

  // Default to Admin Dashboard for Admin, Finance, Pharmacy, Lab, etc.
  return <AdminDashboard />;
}

export default Dashboard;
