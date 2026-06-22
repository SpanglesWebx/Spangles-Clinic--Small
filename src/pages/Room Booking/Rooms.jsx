import React, { useState, useEffect } from 'react';
import { theme } from '../../styles/theme';
import { LuPlus, LuBed, LuUserCheck } from 'react-icons/lu';
import { FiEye, FiEdit } from 'react-icons/fi';
import { useLocation, useNavigate } from 'react-router-dom';
import Toast from '../../components/Toast';

const API = import.meta.env.VITE_API_URL;

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewData, setViewData] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState('success');
  
  const location = useLocation();
  const navigate = useNavigate();
  
  const allotToPatient = location.state?.allotToPatient;
  const [formData, setFormData] = useState({
    roomNumber: '',
    roomType: 'General',
    price: '',
    status: 'Available'
  });

  const fetchRooms = async () => {
    try {
      const res = await fetch(`${API}/api/rooms`);
      if (res.ok) {
        const data = await res.json();
        setRooms(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = isEditMode ? `${API}/api/rooms/${editingRoomId}` : `${API}/api/rooms`;
      const method = isEditMode ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setIsModalOpen(false);
        setIsEditMode(false);
        setEditingRoomId(null);
        setFormData({ roomNumber: '', roomType: 'General', price: '', status: 'Available' });
        setToastType('success');
        setToastMsg(isEditMode ? 'Room updated successfully!' : 'Room added successfully!');
        fetchRooms();
      } else {
        setToastType('error');
        setToastMsg('Failed to save room details');
      }
    } catch (err) {
      console.error(err);
      setToastType('error');
      setToastMsg('An error occurred while saving the room');
    }
  };

  const handleEditClick = (room) => {
    setIsEditMode(true);
    setEditingRoomId(room._id);
    setFormData({
      roomNumber: room.roomNumber,
      roomType: room.roomType,
      price: room.price,
      status: room.status
    });
    setIsModalOpen(true);
  };

  const openAddModal = () => {
    setIsEditMode(false);
    setEditingRoomId(null);
    setFormData({ roomNumber: '', roomType: 'General', price: '', status: 'Available' });
    setIsModalOpen(true);
  };

  const handleViewClick = async (room) => {
    if (room.status !== 'Occupied') {
      alert('This room is currently empty.');
      return;
    }
    try {
      const res = await fetch(`${API}/api/ip-admissions/room/${room._id}`);
      if (res.ok) {
        const data = await res.json();
        setViewData(data);
        setIsViewModalOpen(true);
      } else {
        alert('No active admission found for this room.');
      }
    } catch (err) {
      console.error(err);
      alert('Error fetching admission details.');
    }
  };

  const handleAllotRoom = async (roomId) => {
    if (!allotToPatient) return;
    try {
      const res = await fetch(`${API}/api/ip-admissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient: allotToPatient._id,
          room: roomId,
          reason: 'Recommended for Admission from OP'
        })
      });
      if (res.ok) {
        setToastType('success');
        setToastMsg('Room allotted successfully!');
        setTimeout(() => {
          navigate('/ip/admissions');
        }, 1500);
      } else {
        const data = await res.json();
        setToastType('error');
        setToastMsg(data.message || 'Error allotting room');
      }
    } catch (err) {
      console.error(err);
      setToastType('error');
      setToastMsg('Failed to allot room');
    }
  };

  return (
    <div className={theme.pageContainer}>
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      {allotToPatient && (
        <div className="bg-blue-50 border border-[#2e37a4] text-[#2e37a4] px-4 py-3 rounded-md mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium">
            <LuUserCheck size={20} />
            Allotting room for patient: <span className="font-bold">{allotToPatient.patientName}</span>
          </div>
          <button onClick={() => navigate('/ip/admissions')} className="text-sm underline hover:text-[#1864e4]">
            Cancel Allotment
          </button>
        </div>
      )}

      <div className={theme.pageHeader}>
        <h1 className={theme.pageTitle}>Rooms Master</h1>
        <button className={theme.btnPrimary} onClick={openAddModal}>
          <LuPlus /> Add Room
        </button>
      </div>

      <div className={theme.tableCard}>
        <div className={theme.tableWrapper}>
          <table className={theme.table}>
            <thead className={theme.thead}>
              <tr>
                <th className={theme.th}>Room Number</th>
                <th className={theme.th}>Type</th>
                <th className={theme.th}>Price/Day</th>
                <th className={theme.th}>Status</th>
                <th className={theme.th}>Actions</th>
              </tr>
            </thead>
            <tbody className={theme.tbody}>
              {rooms.map(room => (
                <tr key={room._id} className={theme.tr}>
                  <td className={theme.tdBold}>{room.roomNumber}</td>
                  <td className={theme.td}>{room.roomType}</td>
                  <td className={theme.td}>₹{room.price}</td>
                  <td className={theme.td}>
                    <span className={
                      room.status === 'Available' ? theme.badgeGreen :
                      room.status === 'Occupied' ? theme.badgeRed : theme.badgeYellow
                    }>
                      {room.status}
                    </span>
                  </td>
                  <td className={theme.td}>
                    <div className="flex items-center gap-3">
                      {allotToPatient && room.status === 'Available' && (
                        <button 
                          onClick={() => handleAllotRoom(room._id)} 
                          className="flex items-center gap-1 text-sm font-semibold text-[#2e37a4] hover:underline"
                        >
                          <LuUserCheck size={16} /> Allot
                        </button>
                      )}
                      {!allotToPatient && (
                        <>
                          <button onClick={() => handleViewClick(room)} className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-[#2e37a4] hover:text-[#2e37a4] transition-colors" title="View Room">
                            <FiEye className="text-[14px]" />
                          </button>
                          <button onClick={() => handleEditClick(room)} className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-[#2e37a4] hover:text-[#2e37a4] transition-colors" title="Edit Room">
                            <FiEdit className="text-[14px]" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {rooms.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-gray-500">
                    <LuBed className="mx-auto h-8 w-8 mb-2 text-gray-300" />
                    No rooms found. Add a room to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className={theme.modalOverlay}>
          <div className={`${theme.modalContent} w-full max-w-md`}>
            <div className={theme.modalHeader}>
              <h2 className={theme.modalTitle}>{isEditMode ? 'Edit Room' : 'Add New Room'}</h2>
              <button onClick={() => setIsModalOpen(false)} className={theme.modalCloseBtn}>✕</button>
            </div>
            <form onSubmit={handleSubmit} className="flex flex-col flex-1">
              <div className={`${theme.modalBody} space-y-4`}>
                <div className={theme.formField}>
                  <label className={theme.formLabel}>Room Number</label>
                  <input
                    type="text"
                    name="roomNumber"
                    required
                    value={formData.roomNumber}
                    onChange={handleChange}
                    className={theme.formInputGray}
                    placeholder="e.g. 101"
                  />
                </div>
                <div className={theme.formField}>
                  <label className={theme.formLabel}>Room Type</label>
                  <select
                    name="roomType"
                    value={formData.roomType}
                    onChange={handleChange}
                    className={theme.formInputGray}
                  >
                    <option value="General">General</option>
                    <option value="Private">Private</option>
                    <option value="ICU">ICU</option>
                    <option value="Semi-Private">Semi-Private</option>
                  </select>
                </div>
                <div className={theme.formField}>
                  <label className={theme.formLabel}>Price per Day</label>
                  <input
                    type="number"
                    name="price"
                    required
                    value={formData.price}
                    onChange={handleChange}
                    className={theme.formInputGray}
                    placeholder="Amount in ₹"
                  />
                </div>
                <div className={theme.formField}>
                  <label className={theme.formLabel}>Initial Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className={theme.formInputGray}
                  >
                    <option value="Available">Available</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              </div>
              <div className={theme.modalFooter}>
                <button type="button" onClick={() => setIsModalOpen(false)} className={theme.btnCancel}>Cancel</button>
                <button type="submit" className={theme.btnPrimary}>{isEditMode ? 'Update Room' : 'Save Room'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isViewModalOpen && viewData && (
        <div className={theme.modalOverlay}>
          <div className={`${theme.modalContent} w-full max-w-lg`}>
            <div className={theme.modalHeader}>
              <h2 className={theme.modalTitle}>Admitted Patient Details</h2>
              <button onClick={() => setIsViewModalOpen(false)} className={theme.modalCloseBtn}>✕</button>
            </div>
            <div className={`${theme.modalBody} space-y-4`}>
              <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg">
                <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-1">Room Occupied</p>
                <p className="text-lg font-bold text-gray-900">{viewData.room?.roomNumber} - {viewData.room?.roomType}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Patient Name</p>
                  <p className="text-sm font-bold text-gray-900">{viewData.patient?.patientName}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Patient ID</p>
                  <p className="text-sm font-bold text-gray-900">{viewData.patient?.patientId || viewData.patient?.uhid}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Age / Gender</p>
                  <p className="text-sm font-bold text-gray-900">{viewData.patient?.age} / {viewData.patient?.gender}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Contact</p>
                  <p className="text-sm font-bold text-gray-900">{viewData.patient?.phone}</p>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <p className="text-xs text-gray-500 font-semibold mb-1">Admission Date</p>
                <p className="text-sm font-bold text-gray-900">{new Date(viewData.admissionDate).toLocaleString()}</p>
              </div>

              {viewData.reason && (
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Reason for Admission</p>
                  <p className="text-sm font-medium text-gray-800 bg-gray-50 p-2 border border-gray-200 rounded">{viewData.reason}</p>
                </div>
              )}
            </div>
            <div className={theme.modalFooter}>
              <button onClick={() => navigate('/ip/admissions')} className={theme.btnPrimary}>Go to Admissions</button>
              <button onClick={() => setIsViewModalOpen(false)} className={theme.btnCancel}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
