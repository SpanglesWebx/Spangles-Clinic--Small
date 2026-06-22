import React, { useState, useEffect } from "react";
import { 
  FaUsers, 
  FaCalendarCheck, 
  FaUserMd, 
  FaFileInvoiceDollar,
  FaVials,
  FaBed,
  FaPills,
  FaPlus,
  FaSpinner,
  FaUserInjured
} from "react-icons/fa";
import { theme } from "../../styles/theme";
import axios from "axios";

function AdminDashboard() {
  const [dashboardData, setDashboardData] = useState({
    totalPatients: 0,
    appointmentsToday: 0,
    appointmentsPending: 0,
    activeDoctors: 0,
    doctorsOnLeave: 0,
    todayRevenue: 0,
    labTestsPending: 0,
    lowStockItems: 0,
    roomsOccupied: 0,
    recentAppointments: [],
    currentIpAdmissions: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [
          patientsRes,
          appointmentsRes,
          doctorsRes,
          labReqRes,
          roomsRes,
          stocksRes,
          ipAdmissionsRes
        ] = await Promise.all([
          axios.get("http://localhost:5005/api/patients").catch(() => ({ data: [] })),
          axios.get("http://localhost:5005/api/appointments").catch(() => ({ data: [] })),
          axios.get("http://localhost:5005/api/doctors").catch(() => ({ data: [] })),
          axios.get("http://localhost:5005/api/lab-requests").catch(() => ({ data: [] })),
          axios.get("http://localhost:5005/api/rooms").catch(() => ({ data: [] })),
          axios.get("http://localhost:5005/api/stocks").catch(() => ({ data: [] })),
          axios.get("http://localhost:5005/api/ip-admissions").catch(() => ({ data: [] }))
        ]);

        const patients = patientsRes.data || [];
        const appointments = appointmentsRes.data || [];
        const doctors = doctorsRes.data || [];
        const labRequests = labReqRes.data || [];
        const rooms = roomsRes.data || [];
        const stocks = stocksRes.data || [];
        const ipAdmissions = ipAdmissionsRes.data || [];

        // 1. Total Patients
        const totalPatients = patients.length;

        // 2. Appointments Today & Pending
        const today = new Date().toISOString().split('T')[0];
        const todaysAppointments = appointments.filter(app => {
          if (!app.appointmentDate) return false;
          return app.appointmentDate.split('T')[0] === today;
        });
        const appointmentsToday = todaysAppointments.length;
        const appointmentsPending = todaysAppointments.filter(app => app.status !== 'Consulted' && app.status !== 'Cancelled').length;

        // 3. Active Doctors
        const activeDoctors = doctors.filter(doc => doc.status === 'Active').length;
        const doctorsOnLeave = doctors.filter(doc => doc.status !== 'Active').length;

        // 4. Lab Tests Pending
        const labTestsPending = labRequests.filter(req => req.status === 'Pending').length;

        // 5. Rooms Occupied
        const roomsOccupied = rooms.filter(room => room.status === 'Occupied' || room.status !== 'Available').length;

        // 6. Low Stock Items
        const lowStockItems = stocks.filter(stock => {
          const current = Number(stock.currentStock) || 0;
          const min = Number(stock.reorderLevel) || Number(stock.minStockLevel) || 10;
          return current <= min;
        }).length;

        // 7. Today's Revenue (Consultation fees of today's appointments)
        const todayRevenue = todaysAppointments.reduce((acc, curr) => acc + (Number(curr.consultationFee) || 0), 0);

        // 8. Recent Appointments (Top 5)
        const recentAppointments = [...appointments]
           .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
           .slice(0, 5);

        // 9. Current IP Admissions (Top 4)
        const currentIpAdmissions = [...ipAdmissions]
           .filter(ip => ip.status === "Admitted")
           .sort((a, b) => new Date(b.admissionDate || 0) - new Date(a.admissionDate || 0))
           .slice(0, 4);

        setDashboardData({
          totalPatients,
          appointmentsToday,
          appointmentsPending,
          activeDoctors,
          doctorsOnLeave,
          todayRevenue,
          labTestsPending,
          lowStockItems,
          roomsOccupied,
          recentAppointments,
          currentIpAdmissions
        });
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const stats = [
    {
      id: 1,
      title: "Total Patients",
      value: dashboardData.totalPatients,
      icon: <FaUsers className="text-[#2e37a4] text-3xl" />,
      bgColor: "bg-[#f0f4ff]",
      trend: "Total Registered",
      trendUp: true
    },
    {
      id: 2,
      title: "Appointments Today",
      value: dashboardData.appointmentsToday,
      icon: <FaCalendarCheck className="text-[#2e37a4] text-3xl" />,
      bgColor: "bg-[#f0f4ff]",
      trend: `${dashboardData.appointmentsPending} Pending`,
      trendUp: dashboardData.appointmentsPending === 0
    },
    {
      id: 3,
      title: "Active Doctors",
      value: dashboardData.activeDoctors,
      icon: <FaUserMd className="text-[#2e37a4] text-3xl" />,
      bgColor: "bg-[#f0f4ff]",
      trend: `${dashboardData.doctorsOnLeave} On Leave`,
      trendUp: dashboardData.doctorsOnLeave === 0
    },
    {
      id: 4,
      title: "Today's Consultations",
      value: dashboardData.todayRevenue,
      prefix: "₹",
      icon: <FaFileInvoiceDollar className="text-[#2e37a4] text-3xl" />,
      bgColor: "bg-[#f0f4ff]",
      trend: "Total Fees Today",
      trendUp: true
    }
  ];

  const secondaryStats = [
    { title: "Lab Tests Pending", value: dashboardData.labTestsPending, icon: <FaVials className="text-[#2e37a4]" /> },
    { title: "Low Stock Items", value: dashboardData.lowStockItems, icon: <FaPills className="text-[#2e37a4]" /> },
    { title: "Rooms Occupied", value: dashboardData.roomsOccupied, icon: <FaBed className="text-[#2e37a4]" /> },
    { title: "Current IP Patients", value: dashboardData.currentIpAdmissions.length, icon: <FaUserInjured className="text-[#2e37a4]" /> }
  ];

  if (loading) {
    return (
      <div className={`${theme.pageContainer} items-center justify-center`}>
        <FaSpinner className="animate-spin text-[#2e37a4] text-4xl mb-4" />
        <p className="text-gray-500 font-medium">Loading Dashboard Data...</p>
      </div>
    );
  }

  return (
    <div className={theme.pageContainer}>
      <div className={theme.pageHeader}>
        <div>
          <h1 className={theme.pageTitle}>Dashboard Overview</h1>
          <p className="text-gray-500 text-sm mt-1">Welcome back! Here's what's happening at your clinic today.</p>
        </div>
        <button className={theme.btnPrimary}>
          <FaPlus /> New Appointment
        </button>
      </div>

      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <div 
            key={stat.id} 
            className={theme.statCard}
          >
            {/* Decorative Background Shape */}
            <div className={`${theme.statCardDecor} ${stat.bgColor}`}></div>
            
            <div className={theme.statCardContent}>
              <div>
                <p className={theme.statCardTitle}>{stat.title}</p>
                <h3 className={theme.statCardValue}>
                  {stat.prefix}{stat.value.toLocaleString()}
                </h3>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Secondary Stats Vertical List */}
        <div className="lg:col-span-1 flex flex-col gap-4">
          {secondaryStats.map((stat, idx) => (
            <div key={idx} className="bg-white p-4 rounded-sm border border-[#e2e8f0] flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-full bg-gray-50 flex items-center justify-center border border-gray-100 text-xl">
                  {stat.icon}
                </div>
                <h4 className="text-gray-700 font-medium">{stat.title}</h4>
              </div>
              <span className="text-xl font-bold text-gray-800">
                {stat.value.toLocaleString()}
              </span>
            </div>
          ))}
        </div>

        {/* Quick Recent Activity Table */}
        <div className="lg:col-span-2 bg-white rounded-sm border border-[#e2e8f0] flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e2e8f0] flex items-center justify-between bg-white">
            <h3 className="font-bold text-lg text-gray-800">Recent Appointments</h3>
            <button className={theme.formFieldAction}>View Schedule</button>
          </div>
          <div className="overflow-x-auto overflow-y-hidden">
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={theme.th}>Patient Name</th>
                  <th className={theme.th}>Doctor</th>
                  <th className={theme.th}>Time</th>
                  <th className={theme.th}>Status</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {dashboardData.recentAppointments.length > 0 ? (
                  dashboardData.recentAppointments.map((app, index) => {
                    const patientName = app.patient?.patientName || "Unknown";
                    const initial = patientName !== "Unknown" ? patientName.substring(0, 2).toUpperCase() : "PT";
                    
                    let statusBadge = theme.badgeGray;
                    if (app.status === "Consulted") statusBadge = theme.badgeGreen;
                    if (app.status === "Waiting" || app.status === "Pending") statusBadge = theme.badgeYellow;
                    if (app.status === "In Progress") statusBadge = theme.badgeBlue;
                    if (app.status === "Cancelled") statusBadge = theme.badgeRed;

                    return (
                      <tr className={theme.tr} key={app._id || index}>
                        <td className={theme.tdBold}>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-[#2e37a4] flex items-center justify-center text-xs font-bold">
                              {initial}
                            </div>
                            {patientName}
                          </div>
                        </td>
                        <td className={theme.td}>{app.doctor?.doctorName || "Unknown"}</td>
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
                      No recent appointments found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
