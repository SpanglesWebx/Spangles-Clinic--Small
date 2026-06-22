import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { theme } from '../../styles/theme';
import { FiArrowLeft, FiFileText, FiClock, FiDollarSign } from 'react-icons/fi';
import Toast from '../../components/Toast';

const API = import.meta.env.VITE_API_URL;

export default function DischargeSummary() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [admission, setAdmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState('success');

  const [formData, setFormData] = useState({
    conditionAtDischarge: 'Stable',
    advice: '',
    nextReviewDate: ''
  });

  const [billingInfo, setBillingInfo] = useState({
    totalDays: 0,
    roomCharge: 0,
    totalAmount: 0
  });

  const [extraCharges, setExtraCharges] = useState([]);

  const handleExtraChargeChange = (index, field, value) => {
    const updated = [...extraCharges];
    updated[index][field] = value;
    setExtraCharges(updated);
  };

  const addExtraCharge = () => {
    setExtraCharges([...extraCharges, { chargeName: '', amount: '' }]);
  };

  const removeExtraCharge = (index) => {
    const updated = extraCharges.filter((_, i) => i !== index);
    setExtraCharges(updated);
  };

  // Recalculate total amount whenever extra charges change
  useEffect(() => {
    if (billingInfo.totalDays > 0) {
      const roomTotal = billingInfo.totalDays * billingInfo.roomCharge;
      const extraTotal = extraCharges.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
      setBillingInfo(prev => ({ ...prev, totalAmount: roomTotal + extraTotal }));
    }
  }, [extraCharges]);

  useEffect(() => {
    const fetchAdmission = async () => {
      try {
        const res = await fetch(`${API}/api/ip-admissions/${id}`);
        if (res.ok) {
          const data = await res.json();
          setAdmission(data);
          calculateBilling(data);
        } else {
          alert('Failed to load admission details');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAdmission();
  }, [id]);

  const calculateBilling = (data) => {
    if (!data.admissionDate || !data.room) return;
    
    const start = new Date(data.admissionDate);
    const end = new Date(); // Discharge is now
    
    // Calculate difference in days (minimum 1 day)
    const diffTime = Math.abs(end - start);
    let diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays === 0) diffDays = 1;

    const roomPrice = data.room.price || 0;
    const totalAmount = diffDays * roomPrice;

    setBillingInfo({
      totalDays: diffDays,
      roomCharge: roomPrice,
      totalAmount: totalAmount // Effect will add extraCharges on next render
    });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleDischarge = async (e) => {
    e.preventDefault();
    
    // Filter out empty extra charges
    const validExtraCharges = extraCharges
      .filter(c => c.chargeName.trim() !== '' && Number(c.amount) > 0)
      .map(c => ({ chargeName: c.chargeName, amount: Number(c.amount) }));

    try {
      const res = await fetch(`${API}/api/ip-admissions/${id}/discharge`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dischargeSummary: formData,
          billing: {
            ...billingInfo,
            extraCharges: validExtraCharges
          }
        })
      });

      if (res.ok) {
        setToastType('success');
        setToastMsg('Patient discharged successfully. Bill added to Unified Billing.');
        setTimeout(() => {
          navigate('/billing');
        }, 1500);
      } else {
        const data = await res.json();
        setToastType('error');
        setToastMsg(data.message || 'Error during discharge');
      }
    } catch (err) {
      console.error(err);
      setToastType('error');
      setToastMsg('Network error');
    }
  };

  if (loading) return <div className="p-8 text-gray-500">Loading...</div>;
  if (!admission) return <div className="p-8 text-red-500">Admission not found</div>;

  return (
    <div className={theme.pageContainer}>
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="text-gray-500 hover:text-gray-900 p-2 rounded-full hover:bg-gray-100 transition-colors">
          <FiArrowLeft size={20} />
        </button>
        <h1 className={theme.pageTitle}>Discharge Summary & Billing</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Patient & Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className={theme.tableCard}>
            <div className="p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <FiFileText className="text-[#2e37a4]" /> Clinical Details
              </h2>
              
              <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-500">Patient Name</p>
                  <p className="font-bold text-gray-900">{admission.patient?.patientName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Patient ID</p>
                  <p className="font-bold text-gray-900">{admission.patient?.patientId || admission.patient?.uhid}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Room</p>
                  <p className="font-bold text-gray-900">{admission.room?.roomNumber} - {admission.room?.roomType}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Admission Date</p>
                  <p className="font-bold text-gray-900">{new Date(admission.admissionDate).toLocaleString()}</p>
                </div>
              </div>

              <form id="discharge-form" onSubmit={handleDischarge} className="space-y-4">
                <div className={theme.formField}>
                  <label className={theme.formLabel}>Condition at Discharge</label>
                  <select
                    name="conditionAtDischarge"
                    value={formData.conditionAtDischarge}
                    onChange={handleChange}
                    className={theme.formInputGray}
                  >
                    <option value="Stable">Stable</option>
                    <option value="Improved">Improved</option>
                    <option value="Unchanged">Unchanged</option>
                    <option value="Deteriorated">Deteriorated</option>
                    <option value="Referred">Referred to another facility</option>
                    <option value="LAMA">LAMA (Left Against Medical Advice)</option>
                  </select>
                </div>

                <div className={theme.formField}>
                  <label className={theme.formLabel}>Discharge Advice & Medications</label>
                  <textarea
                    name="advice"
                    value={formData.advice}
                    onChange={handleChange}
                    rows="4"
                    className={theme.formTextarea}
                    placeholder="Enter discharge instructions, medications, and care plan..."
                    required
                  ></textarea>
                </div>

                <div className={theme.formField}>
                  <label className={theme.formLabel}>Next Review Date</label>
                  <input
                    type="date"
                    name="nextReviewDate"
                    value={formData.nextReviewDate}
                    onChange={handleChange}
                    className={theme.formInputGray}
                  />
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Right Column: Billing Summary */}
        <div className="space-y-6">
          <div className={`${theme.tableCard} border-t-4 border-[#2e37a4]`}>
            <div className="p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
                <FiDollarSign className="text-[#2e37a4]" /> Bill Summary
              </h2>
              
              <div className="space-y-4 mb-6">
                <div className="flex justify-between items-center text-sm text-gray-600">
                  <span className="flex items-center gap-2"><FiClock /> Total Days Admitted</span>
                  <span className="font-bold text-gray-900">{billingInfo.totalDays} Days</span>
                </div>
                
                <div className="flex justify-between items-center text-sm text-gray-600 pb-2">
                  <span>Room Charges ({billingInfo.totalDays} days × ₹{billingInfo.roomCharge})</span>
                  <span className="font-bold text-gray-900">₹{billingInfo.totalDays * billingInfo.roomCharge}</span>
                </div>

                <div className="pt-2 border-t border-dashed border-gray-200">
                  <p className="text-sm font-bold text-gray-800 mb-3">Additional Charges</p>
                  
                  {extraCharges.map((charge, index) => (
                    <div key={index} className="flex items-center gap-2 mb-2">
                      <input
                        type="text"
                        placeholder="Charge Name"
                        value={charge.chargeName}
                        onChange={(e) => handleExtraChargeChange(index, 'chargeName', e.target.value)}
                        className={`${theme.formInputGray} flex-1`}
                      />
                      <input
                        type="number"
                        placeholder="₹ Amount"
                        value={charge.amount}
                        min="0"
                        onChange={(e) => handleExtraChargeChange(index, 'amount', e.target.value)}
                        className={`${theme.formInputGray} w-24`}
                      />
                      <button
                        type="button"
                        onClick={() => removeExtraCharge(index)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded"
                        title="Remove Charge"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  
                  <button
                    type="button"
                    onClick={addExtraCharge}
                    className="text-sm font-semibold text-[#2e37a4] hover:underline mt-2"
                  >
                    + Add Another Charge
                  </button>
                </div>

                <div className="border-t border-gray-300 pt-4 mt-4"></div>

                <div className="flex justify-between items-center">
                  <span className="font-bold text-gray-800">Total Bill Amount</span>
                  <span className="text-2xl font-black text-[#2e37a4]">₹{billingInfo.totalAmount}</span>
                </div>
                
                <p className="text-xs text-gray-500 italic mt-2 text-center">
                  *This amount will be forwarded to Unified Billing.
                </p>
              </div>

              <button 
                type="submit" 
                form="discharge-form"
                className={`${theme.btnPrimary} w-full justify-center py-2.5 text-[14px]`}
              >
                Generate Bill & Discharge
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal logic removed and replaced with Toast */}
    </div>
  );
}
