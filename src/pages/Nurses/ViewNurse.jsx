import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { HiArrowLeft } from "react-icons/hi";
import { FaUserMd, FaBook } from "react-icons/fa";
import { 
  FiPhone, 
  FiMapPin, 
  FiCalendar,
  FiMail,
  FiAward,
  FiBriefcase
} from "react-icons/fi";
import { BiMaleFemale } from "react-icons/bi";
import { theme } from "../../styles/theme";

const API = import.meta.env.VITE_API_URL;

export default function ViewNurse() {
  const { id } = useParams();
  const [nurse, setNurse] = useState(null);
  const [activeTab, setActiveTab] = useState("Education");

  useEffect(() => {
    fetch(`${API}/api/nurses/${id}`)
      .then((r) => r.json())
      .then((data) => {
        const formatted = {
          ...data,
          dob: data.dob ? data.dob.split("T")[0] : "",
          joiningDate: data.joiningDate ? data.joiningDate.split("T")[0] : "",
          experience: (data.experience || []).map((exp) => ({
            ...exp,
            fromYear: exp.fromYear ? exp.fromYear.split("T")[0] : "",
            toYear: exp.toYear ? exp.toYear.split("T")[0] : "",
          })),
        };
        setNurse(formatted);
      })
      .catch((err) => console.error("Failed to fetch nurse:", err));
  }, [id]);

  const fmt = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "-";

  const calculateAge = (dob) => {
    if (!dob) return "-";
    const birth = new Date(dob);
    const today = new Date();
    let years = today.getFullYear() - birth.getFullYear();
    let months = today.getMonth() - birth.getMonth();
    if (months < 0 || (months === 0 && today.getDate() < birth.getDate())) {
      years--;
    }
    return `${years} yrs`;
  };

  if (!nurse) return <div className="p-8 text-gray-600">Loading...</div>;

  return (
    <div className={theme.pageContainerScroll}>
      {/* Header */}
      <div className="mb-4">
        <Link to="/nurses" className="inline-flex items-center text-sm font-semibold text-gray-600 hover:text-[#2e37a4] transition-colors">
          <HiArrowLeft className="mr-2 text-lg" /> Nurses
        </Link>
      </div>

      {/* Hero Card */}
      <div className={theme.patientHeroCard}>
        {/* Background Graphic Element */}
        <div className="absolute right-0 top-0 h-full w-[40%] bg-gradient-to-l from-[#e6f0fa] to-transparent opacity-60 pointer-events-none transform -skew-x-12 translate-x-10"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between p-6">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-md bg-gray-100 flex items-center justify-center overflow-hidden border border-gray-200 shrink-0 shadow-sm">
              {nurse.profileImage ? (
                <img
                  src={`${API}/${nurse.profileImage}`}
                  alt="Nurse"
                  className="w-full h-full object-cover"
                />
              ) : (
                <FaUserMd className="text-gray-300 w-20 h-20" />
              )}
            </div>
            
            <div>
              <div className="flex items-center gap-3 mb-1">
                <p className="text-sm font-medium text-[#2e37a4]">#{nurse.nurseId}</p>
                <span className={(nurse.status || "Active") === "Active" ? theme.badgeGreen : theme.badgeRed}>
                  {nurse.status || "Active"}
                </span>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">{nurse.nurseName}</h2>
              <p className="text-gray-600 text-sm mb-3 font-medium">
                {nurse.designation} {nurse.role && `| ${nurse.role}`} {nurse.department && `| ${nurse.department}`}
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-gray-600">
                <span className="flex items-center gap-1.5"><FiMapPin className="text-gray-400" /> {nurse.address || "-"}</span>
                <span className="flex items-center gap-1.5"><FiPhone className="text-gray-400" /> +91 {nurse.mobile}</span>
                <span className="flex items-center gap-1.5"><FiCalendar className="text-gray-400" /> Member Since : {fmt(nurse.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Twin Cards */}
      <div className="flex flex-col md:flex-row gap-4 mb-6 w-full">
        {/* About */}
        <div className={`${theme.infoCard} w-full md:w-1/2`}>
          <h3 className={theme.infoCardTitle}><FaUserMd className="text-gray-400" /> About Nurse</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-y-6 gap-x-4 mt-2">
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiCalendar /> DOB</p>
              <p className="text-[13px] font-medium text-gray-800">{fmt(nurse.dob)} ({calculateAge(nurse.dob)})</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><BiMaleFemale /> Gender</p>
              <p className="text-[13px] font-medium text-gray-800">{nurse.gender || "-"}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiMail /> Email</p>
              <p className="text-[13px] font-medium text-gray-800 break-all">{nurse.email || "-"}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5">Marital Status</p>
              <p className="text-[13px] font-medium text-gray-800">{nurse.maritalStatus || "-"}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1.5"><FiAward /> Reg. No</p>
              <p className="text-[13px] font-medium text-gray-800">{nurse.registrationNo || "-"}</p>
            </div>
          </div>
        </div>

        {/* Professional Details */}
        <div className={`${theme.infoCard} w-full md:w-1/2`}>
          <h3 className={theme.infoCardTitle}><FiBriefcase className="text-gray-400" /> Professional Details</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-y-6 gap-x-4 mt-2">
            <div>
              <p className="text-xs text-gray-400 mb-1">Role / Department</p>
              <p className="text-[13px] font-medium text-gray-800">
                 {nurse.role || "-"} {nurse.department && `/ ${nurse.department}`}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Staff & Job Type</p>
              <p className="text-[13px] font-medium text-gray-800">
                 {nurse.staffType || "-"} / {nurse.jobType || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Total Experience</p>
              <p className="text-[13px] font-medium text-gray-800 flex items-center gap-1.5">
                 {nurse.totalExperience || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Joining Date</p>
              <p className="text-[13px] font-medium text-gray-800 flex items-center gap-1.5">
                 {fmt(nurse.joiningDate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Education</p>
              <p className="text-[13px] font-medium text-gray-800 flex items-center gap-1.5">
                 {nurse.education?.length ? `${nurse.education.length} Degrees` : "-"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={theme.tabsContainer}>
        <span 
          className={activeTab === "Education" ? theme.tabActive : theme.tabInactive}
          onClick={() => setActiveTab("Education")}
        >
          Education
        </span>
        <span 
          className={activeTab === "Experience" ? theme.tabActive : theme.tabInactive}
          onClick={() => setActiveTab("Experience")}
        >
          Experience
        </span>
        <span 
          className={activeTab === "Schedule" ? theme.tabActive : theme.tabInactive}
          onClick={() => setActiveTab("Schedule")}
        >
          Working Schedule
        </span>
      </div>

      {/* Tabs Content */}
      {activeTab === "Education" && (
        <div className={theme.tableCard}>
          <div className={theme.tableWrapper}>
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={theme.th}>Institute / University</th>
                  <th className={theme.th}>Qualification</th>
                  <th className={theme.th}>Year of Completion</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {!nurse.education || nurse.education.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="text-center py-8 text-gray-500">No education details found.</td>
                  </tr>
                ) : (
                  nurse.education.map((edu, i) => (
                    <tr key={i} className={theme.tr}>
                      <td className={theme.td}>
                         <div className="flex items-center gap-2">
                           <div className="w-8 h-8 rounded-md bg-[#f0f4ff] flex items-center justify-center text-[#2e37a4]">
                             <FaBook />
                           </div>
                           <span className="font-medium text-gray-800">{edu.institute || "-"}</span>
                         </div>
                      </td>
                      <td className={theme.td}>{edu.qualification || "-"}</td>
                      <td className={theme.td}>
                         <span className="text-sm font-medium text-[#2e37a4] bg-[#f0f6ff] px-3 py-1 rounded">
                           {edu.year || "-"}
                         </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "Experience" && (
        <div className={theme.tableCard}>
          <div className={theme.tableWrapper}>
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={theme.th}>Hospital / Clinic</th>
                  <th className={theme.th}>Duration</th>
                  <th className={theme.th}>Total Years</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {!nurse.experience || nurse.experience.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="text-center py-8 text-gray-500">No experience details found.</td>
                  </tr>
                ) : (
                  nurse.experience.map((exp, i) => (
                    <tr key={i} className={theme.tr}>
                      <td className={theme.td}>
                         <div className="flex items-center gap-2">
                           <div className="w-8 h-8 rounded-md bg-orange-50 flex items-center justify-center text-orange-500">
                             <FiBriefcase />
                           </div>
                           <span className="font-medium text-gray-800">{exp.hospital || "-"}</span>
                         </div>
                      </td>
                      <td className={theme.td}>
                        {exp.fromYear ? `${fmt(exp.fromYear)} - ${exp.toYear ? fmt(exp.toYear) : "Present"}` : "-"}
                      </td>
                      <td className={theme.td}>
                         <span className="text-sm font-medium text-orange-600 bg-orange-50 px-3 py-1 rounded">
                           {exp.years || "-"}
                         </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "Schedule" && (
        <div className={theme.tableCard}>
          <div className={theme.tableWrapper}>
            <table className={theme.table}>
              <thead className={theme.thead}>
                <tr>
                  <th className={theme.th}>Day</th>
                  <th className={theme.th}>Status</th>
                  <th className={theme.th}>Timing Slots</th>
                </tr>
              </thead>
              <tbody className={theme.tbody}>
                {!nurse.workingTimings || nurse.workingTimings.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="text-center py-8 text-gray-500">No working schedule found.</td>
                  </tr>
                ) : (
                  nurse.workingTimings.map((timing, i) => (
                    <tr key={i} className={theme.tr}>
                      <td className={theme.td}>
                         <div className="flex items-center gap-2">
                           <div className="w-8 h-8 rounded-md bg-[#f0f4ff] flex items-center justify-center text-[#2e37a4]">
                             <FiCalendar />
                           </div>
                           <span className="font-medium text-gray-800">{timing.day || "-"}</span>
                         </div>
                      </td>
                      <td className={theme.td}>
                         <span className={timing.status === "Working" ? theme.badgeGreen : timing.status === "Holiday" ? theme.badgeRed : theme.badgeGray}>
                           {timing.status || "-"}
                         </span>
                      </td>
                      <td className={theme.td}>
                         {timing.status === "Working" && timing.slots && timing.slots.length > 0 ? (
                           <div className="flex flex-wrap gap-2">
                             {timing.slots.map((slot, idx) => (
                               <span key={idx} className="text-sm font-medium text-gray-600 bg-gray-50 px-3 py-1 rounded border border-gray-100">
                                 {slot.from} - {slot.to}
                               </span>
                             ))}
                           </div>
                         ) : (
                           <span className="text-gray-400">-</span>
                         )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
