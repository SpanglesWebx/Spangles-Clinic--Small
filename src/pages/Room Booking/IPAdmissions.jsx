import React, { useState, useEffect } from 'react';
import { theme } from '../../styles/theme';
import { LuLogOut, LuUsers, LuBedDouble } from 'react-icons/lu';
import { useNavigate } from 'react-router-dom';

const API = import.meta.env.VITE_API_URL;

export default function IPAdmissions() {
  const [admissions, setAdmissions] = useState([]);
  const [pendingPatients, setPendingPatients] = useState([]);
  const navigate = useNavigate();

  const fetchAdmissions = async () => {
    try {
      const res = await fetch(`${API}/api/ip-admissions`);
      if (res.ok) {
        const data = await res.json();
        setAdmissions(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDependencies = async () => {
    try {
      const patRes = await fetch(`${API}/api/ip-admissions/pending`);
      if (patRes.ok) {
        const patData = await patRes.json();
        setPendingPatients(patData);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAdmissions();
    fetchDependencies();
  }, []);

  const handleDischargeClick = (id) => {
    navigate(`/ip/discharge/${id}`);
  };

  const handleAllotRoomClick = (patient) => {
    navigate('/ip/rooms', { state: { allotToPatient: patient } });
  };

  // Combine pending and admitted for the table view
  // Only show Admitted patients in the active list. Discharged patients are hidden from this view.
  const activeAdmissions = admissions.filter(a => a.status === 'Admitted');
  
  const combinedList = [
    ...pendingPatients.map(p => ({
      _id: `pending_${p._id}`,
      patient: p,
      room: null,
      admissionDate: null,
      reason: 'Recommended for Admission',
      status: 'Pending Allotment',
      isPending: true
    })),
    ...activeAdmissions
  ];

  return (
    <div className={theme.pageContainer}>
      <div className={theme.pageHeader}>
        <h1 className={theme.pageTitle}>IP Admissions</h1>
      </div>

      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Patient</th>
                <th className={theme.th}>Room</th>
                <th className={theme.th}>Admission Date</th>
                <th className={theme.th}>Reason</th>
                <th className={theme.th}>Status</th>
                <th className={theme.th}>Actions</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {combinedList.map(adm => (
                <tr key={adm._id} className={theme.tr}>
                  <td className={theme.tdBold}>
                    {adm.patient ? `${adm.patient.patientName} (${adm.patient.patientId || adm.patient.uhid})` : 'Unknown Patient'}
                  </td>
                  <td className={theme.td}>
                    {adm.room ? `${adm.room.roomNumber} - ${adm.room.roomType}` : '-'}
                  </td>
                  <td className={theme.td}>{adm.admissionDate ? new Date(adm.admissionDate).toLocaleDateString() : '-'}</td>
                  <td className={theme.td}>{adm.reason || '-'}</td>
                  <td className={theme.td}>
                    <span className={
                      adm.status === 'Admitted' ? theme.badgeBlue : 
                      adm.status === 'Pending Allotment' ? theme.badgeYellow : theme.badgeGray
                    }>
                      {adm.status}
                    </span>
                  </td>
                  <td className={theme.td}>
                    {adm.isPending && (
                      <button 
                        onClick={() => handleAllotRoomClick(adm.patient)} 
                        className="flex items-center gap-1 text-sm font-semibold text-[#2e37a4] hover:underline"
                      >
                        <LuBedDouble size={16} /> Allot Room
                      </button>
                    )}
                    {adm.status === 'Admitted' && (
                      <button 
                        onClick={() => handleDischargeClick(adm._id)} 
                        className="flex items-center gap-1 text-sm font-semibold text-rose-600 hover:text-rose-800"
                      >
                        <LuLogOut size={16} /> Discharge
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {combinedList.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-gray-500">
                    <LuUsers className="mx-auto h-8 w-8 mb-2 text-gray-300" />
                    No admissions or pending patients found. Mark a patient as IP in the OP Doctor panel.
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
