import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  FaUserMd, 
  FaClock, 
  FaCheckCircle, 
  FaSpinner,
  FaArrowRight
} from "react-icons/fa";
import { theme } from "../../styles/theme";
import { useRole } from "../../components/RoleContext";
import axios from "axios";

function OPDoctorDashboard() {
  const { currentUser } = useRole();
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState([]);
  
  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const date = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
        const doctorId = currentUser?.doctorId || "all";
        
        let url = `http://localhost:5005/api/opdoctor/${doctorId}?date=${date}`;
        if (doctorId === "all") {
          url = `http://localhost:5005/api/appointments?date=${date}`;
        }
        
        const res = await axios.get(url);
        let list = res.data || [];
        if (doctorId === "all") {
          list = list.filter((p) => p.doctor && p.doctor.doctorId);
        }
        setAppointments(list);
      } catch (error) {
        console.error("Error fetching doctor dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };
    
    if (currentUser) {
      fetchAppointments();
    }
  }, [currentUser]);

  const totalPatients = appointments.length;
  const waitingPatients = appointments.filter(a => a.status === 'Waiting' || a.status === 'Yet to Consult' || a.status === 'Register').length;
  const seenPatients = appointments.filter(a => a.status === 'Consulted').length;

  const stats = [
    {
      id: 1,
      title: "My Patients Today",
      value: appointments.length,
      icon: <FaUserMd className="text-[#2e37a4] text-3xl" />,
      bgColor: "bg-[#f0f4ff]",
      trend: "Daily Queue",
      trendUp: true
    },
    {
      id: 2,
      title: "Waiting",
      value: waitingPatients,
      icon: <FaClock className="text-[#f59e0b] text-3xl" />,
      bgColor: "bg-[#fffbeb]",
      trend: "To be seen",
      trendUp: false
    },
    {
      id: 3,
      title: "Consultation Done",
      value: seenPatients,
      icon: <FaCheckCircle className="text-[#10b981] text-3xl" />,
      bgColor: "bg-[#ecfdf5]",
      trend: "Completed",
      trendUp: true
    }
  ];

  if (loading) {
    return (
      <div className={`${theme.pageContainer} items-center justify-center`}>
        <FaSpinner className="animate-spin text-[#2e37a4] text-4xl mb-4" />
        <p className="text-gray-500 font-medium">Loading Doctor Dashboard...</p>
      </div>
    );
  }

  return (
    <div className={theme.pageContainer}>
      <div className={theme.pageHeader}>
        <div>
          <h1 className={theme.pageTitle}>Welcome, Dr. {currentUser?.doctorName || "Doctor"}</h1>
          <p className="text-gray-500 text-sm mt-1">Here is your daily consultation overview.</p>
        </div>
        <Link to="/opdoctor" className={theme.btnPrimary}>
          Go to OP Queue <FaArrowRight className="ml-1" />
        </Link>
      </div>

      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {stats.map((stat) => (
          <div key={stat.id} className={theme.statCard}>
            <div className={`${theme.statCardDecor} ${stat.bgColor}`}></div>
            <div className={theme.statCardContent}>
              <div>
                <p className={theme.statCardTitle}>{stat.title}</p>
                <h3 className={theme.statCardValue}>{stat.value}</h3>
              </div>
              <div className={`${theme.statCardIconWrapper} ${stat.bgColor}`}>
                {stat.icon}
              </div>
            </div>
            <div className={theme.statCardTrend}>
              <span className={stat.trendUp ? theme.badgeBlue : theme.badgeGray}>
                {stat.trend}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Patients Queue Table */}
      <div className="bg-white rounded-sm border border-[#e2e8f0] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e2e8f0] flex items-center justify-between bg-white">
          <h3 className="font-bold text-lg text-gray-800">Your Queue Today</h3>
        </div>
        <div className="overflow-x-auto overflow-y-hidden">
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Token No</th>
                <th className={theme.th}>Patient Name</th>
                <th className={theme.th}>Time</th>
                <th className={theme.th}>Status</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {appointments.length > 0 ? (
                appointments.map((app) => {
                  const patientName = app.patient?.patientName || "Unknown";
                  const initial = patientName !== "Unknown" ? patientName.substring(0, 2).toUpperCase() : "PT";
                  
                  let statusBadge = theme.badgeGray;
                  if (app.status === "Consulted") statusBadge = theme.badgeGreen;
                  if (app.status === "Waiting" || app.status === "Yet to Consult" || app.status === "Register") statusBadge = theme.badgeYellow;
                  if (app.status === "On Consultation") statusBadge = theme.badgeBlue;

                  return (
                    <tr className={theme.tr} key={app._id}>
                      <td className={theme.td}>{app.tokenNo}</td>
                      <td className={theme.tdBold}>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-[#2e37a4] flex items-center justify-center text-xs font-bold">
                            {initial}
                          </div>
                          {patientName}
                        </div>
                      </td>
                      <td className={theme.td}>{app.timeSlot || "N/A"}</td>
                      <td className={theme.td}>
                        <span className={statusBadge}>{app.status || "Scheduled"}</span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr className={theme.tr}>
                  <td colSpan="4" className={`${theme.td} text-center py-6 text-gray-500`}>
                    You have no appointments scheduled for today.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default OPDoctorDashboard;
