import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  FaVials, 
  FaClock, 
  FaCheckCircle, 
  FaSpinner,
  FaArrowRight
} from "react-icons/fa";
import { theme } from "../../styles/theme";
import axios from "axios";

function LabDashboard() {
  const [loading, setLoading] = useState(true);
  const [labRequests, setLabRequests] = useState([]);
  
  useEffect(() => {
    const fetchLabRequests = async () => {
      try {
        const res = await axios.get(`http://localhost:5005/api/lab-requests`);
        setLabRequests(res.data || []);
      } catch (error) {
        console.error("Error fetching lab dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchLabRequests();
  }, []);

  const totalRequests = labRequests.length;
  const pendingRequests = labRequests.filter(req => req.status === 'Pending' || req.status === 'Waiting').length;
  const completedRequests = labRequests.filter(req => req.status === 'Completed' || req.status === 'Done').length;

  const stats = [
    {
      id: 1,
      title: "Total Lab Requests",
      value: totalRequests,
      icon: <FaVials className="text-[#2e37a4] text-3xl" />,
      bgColor: "bg-[#f0f4ff]",
      trend: "All Time",
      trendUp: true
    },
    {
      id: 2,
      title: "Pending Tests",
      value: pendingRequests,
      icon: <FaClock className="text-[#f59e0b] text-3xl" />,
      bgColor: "bg-[#fffbeb]",
      trend: "Requires Action",
      trendUp: false
    },
    {
      id: 3,
      title: "Completed Tests",
      value: completedRequests,
      icon: <FaCheckCircle className="text-[#10b981] text-3xl" />,
      bgColor: "bg-[#ecfdf5]",
      trend: "Results Ready",
      trendUp: true
    }
  ];

  if (loading) {
    return (
      <div className={`${theme.pageContainer} items-center justify-center`}>
        <FaSpinner className="animate-spin text-[#2e37a4] text-4xl mb-4" />
        <p className="text-gray-500 font-medium">Loading Lab Dashboard...</p>
      </div>
    );
  }

  // Get the most recent pending requests to show in the table
  const recentPending = labRequests
    .filter(req => req.status === 'Pending' || req.status === 'Waiting')
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 10);

  return (
    <div className={theme.pageContainer}>
      <div className={theme.pageHeader}>
        <div>
          <h1 className={theme.pageTitle}>Laboratory Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Overview of pending and completed lab tests.</p>
        </div>
        <Link to="/lab/requests" className={theme.btnPrimary}>
          Go to Lab Requests <FaArrowRight className="ml-1" />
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

      {/* Pending Requests Table */}
      <div className="bg-white rounded-sm border border-[#e2e8f0] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e2e8f0] flex items-center justify-between bg-white">
          <h3 className="font-bold text-lg text-gray-800">Recent Pending Requests</h3>
        </div>
        <div className="overflow-x-auto overflow-y-hidden">
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Patient Name</th>
                <th className={theme.th}>Doctor</th>
                <th className={theme.th}>Tests Requested</th>
                <th className={theme.th}>Status</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {recentPending.length > 0 ? (
                recentPending.map((req) => {
                  const patientName = req.patientName || "Unknown";
                  const initial = patientName !== "Unknown" ? patientName.substring(0, 2).toUpperCase() : "PT";

                  return (
                    <tr className={theme.tr} key={req._id}>
                      <td className={theme.tdBold}>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-[#2e37a4] flex items-center justify-center text-xs font-bold">
                            {initial}
                          </div>
                          {patientName}
                        </div>
                      </td>
                      <td className={theme.td}>{req.doctorName || "Unknown"}</td>
                      <td className={theme.td}>
                        <span className="text-xs font-medium bg-gray-100 text-gray-700 px-2 py-1 rounded">
                          {req.testName || (req.tests && req.tests.length > 0 ? `${req.tests.length} tests` : "N/A")}
                        </span>
                      </td>
                      <td className={theme.td}>
                        <span className={theme.badgeYellow}>{req.status || "Pending"}</span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr className={theme.tr}>
                  <td colSpan="4" className={`${theme.td} text-center py-6 text-gray-500`}>
                    No pending lab requests currently.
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

export default LabDashboard;
