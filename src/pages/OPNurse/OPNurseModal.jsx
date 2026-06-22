import React, { useState, useEffect } from "react";
import { FaTimes } from "react-icons/fa";
import { theme } from "../../styles/theme";

const API = import.meta.env.VITE_API_URL;

export default function OPNurseModal({ open, onClose, entry, onSaved }) {
  const [temperature, setTemperature] = useState("");
  const [tempUnit, setTempUnit] = useState("C");
  const [pulse, setPulse] = useState("");
  const [sbp, setSbp] = useState("");
  const [dbp, setDbp] = useState("");
  const [height, setHeight] = useState("");
  const [heightUnit, setHeightUnit] = useState("cm");
  const [weight, setWeight] = useState("");
  const [weightUnit, setWeightUnit] = useState("kg");
  const [symptomTags, setSymptomTags] = useState([]);
  const [symptomInput, setSymptomInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    setError("");
    setFieldErrors({});
    setSaving(false);

    const v = entry?.vitals || {};
    setTemperature(v.temperatureValue || "");
    setTempUnit(v.temperatureUnit || "C");
    setPulse(v.pulseRate || "");
    const bpVal = v.bloodPressure || "";
    setSbp(bpVal.split('/')[0] || "");
    setDbp(bpVal.split('/')[1] || "");
    setHeight(v.heightValue || "");
    setHeightUnit(v.heightUnit || "cm");
    setWeight(v.weightValue || "");
    setWeightUnit(v.weightUnit || "kg");
    setSymptomTags(Array.isArray(v.symptoms) ? v.symptoms : []);
    setSymptomInput("");
  }, [open, entry]);

  const validateFields = () => {
    const errors = {};
    if (!temperature) errors.temperature = "Required";
    if (!pulse) errors.pulse = "Required";
    if (!sbp || !dbp) errors.bp = "Both SBP and DBP are required";
    if (!height) errors.height = "Required";
    if (!weight) errors.weight = "Required";
    if (symptomTags.length === 0) errors.symptoms = "Add at least one symptom";
    return errors;
  };

  const handleSubmit = async () => {
    setError("");
    setFieldErrors({});

    const errors = validateFields();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setError("Please fill required fields.");
      return;
    }

    setSaving(true);

    try {
      const body = {
        vitals: {
          temperatureValue: temperature,
          temperatureUnit: tempUnit,
          pulseRate: pulse,
          bloodPressure: `${sbp}/${dbp}`,
          heightValue: height,
          heightUnit,
          weightValue: weight,
          weightUnit,
          symptoms: symptomTags,
        },
      };

      const res = await fetch(`${API}/api/opnurses/${entry._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Failed to save vitals");
      }

      if (typeof onSaved === "function") onSaved();
      onClose();
    } catch (e) {
      console.error(e);
      setError(e.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const isEdit = entry?.vitals?.symptoms?.length > 0;

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-lg rounded-lg shadow-lg border border-gray-200 animate-fadeIn">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">
            {isEdit ? "Edit Vitals" : "Add Vitals"}
          </h2>
          <button onClick={onClose} className="text-gray-600 hover:text-red-500">
            <FaTimes size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
          <div className="text-sm text-gray-600">
            Token No: <strong>{entry?.tokenNo || entry?.appointmentId || entry?._id}</strong>
            <br />
            Patient: <strong>{entry?.patient?.patientName || "-"}</strong>
          </div>

          {/* Temperature */}
          <div>
            <label className={theme.formLabel}>Temperature *</label>
            <div className="flex mt-1">
              <input
                type="number"
                value={temperature}
                onChange={(e) => {
                  setFieldErrors((prev) => ({ ...prev, temperature: "" }));
                  setTemperature(e.target.value);
                }}
                className={`${theme.formInputGray} ${fieldErrors.temperature ? "border-red-500" : ""} rounded-l-md`}
              />
              <select
                value={tempUnit}
                onChange={(e) => setTempUnit(e.target.value)}
                className={`${theme.formInputGray} rounded-r-md`}
              >
                <option value="C">°C</option>
                <option value="F">°F</option>
              </select>
            </div>
            {fieldErrors.temperature && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.temperature}</p>
            )}
          </div>

          {/* Pulse */}
          <div>
            <label className={theme.formLabel}>Pulse Rate *</label>
            <input
              type="number"
              value={pulse}
              onChange={(e) => {
                setFieldErrors((prev) => ({ ...prev, pulse: "" }));
                setPulse(e.target.value);
              }}
              className={`${theme.formInputGray} ${fieldErrors.pulse ? "border-red-500" : ""} mt-1`}
            />
            {fieldErrors.pulse && <p className="text-xs text-red-500 mt-1">{fieldErrors.pulse}</p>}
          </div>

          {/* BP */}
          <div>
            <label className={theme.formLabel}>Blood Pressure (mmHg) *</label>
            <div className="flex gap-2 items-center mt-1">
              <input
                type="number"
                value={sbp}
                onChange={(e) => {
                  setFieldErrors((prev) => ({ ...prev, bp: "" }));
                  setSbp(e.target.value);
                }}
                className={`${theme.formInputGray} ${fieldErrors.bp ? "border-red-500" : ""}`}
                placeholder="SBP (120)"
              />
              <span className="text-gray-500 font-bold">/</span>
              <input
                type="number"
                value={dbp}
                onChange={(e) => {
                  setFieldErrors((prev) => ({ ...prev, bp: "" }));
                  setDbp(e.target.value);
                }}
                className={`${theme.formInputGray} ${fieldErrors.bp ? "border-red-500" : ""}`}
                placeholder="DBP (80)"
              />
            </div>
            {fieldErrors.bp && <p className="text-xs text-red-500 mt-1">{fieldErrors.bp}</p>}
          </div>

          {/* Height & Weight in one row */}
<div className="grid grid-cols-2 gap-4">
  {/* Height */}
          <div>
            <label className={theme.formLabel}>Height *</label>
            <div className="flex mt-1">
              <input
                type="number"
                value={height}
                onChange={(e) => {
                  setFieldErrors((prev) => ({ ...prev, height: "" }));
                  setHeight(e.target.value);
                }}
                className={`${theme.formInputGray} ${fieldErrors.height ? "border-red-500" : ""} rounded-l-md`}
              />
              <select
                value={heightUnit}
                onChange={(e) => setHeightUnit(e.target.value)}
                className={`${theme.formInputGray} rounded-r-md`}
              >
                <option value="cm">cm</option>
                <option value="ft">ft</option>
              </select>
            </div>
            {fieldErrors.height && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.height}</p>
            )}
          </div>

  {/* Weight */}
  <div>
    <label className={theme.formLabel}>Weight *</label>
    <div className="flex mt-1">
      <input
        type="number"
        value={weight}
        onChange={(e) => {
          setFieldErrors((prev) => ({ ...prev, weight: "" }));
          setWeight(e.target.value);
        }}
        className={`${theme.formInputGray} ${fieldErrors.weight ? "border-red-500" : ""} rounded-l-md`}
      />
      <select
        value={weightUnit}
        onChange={(e) => setWeightUnit(e.target.value)}
        className={`${theme.formInputGray} rounded-r-md`}
      >
        <option value="kg">kg</option>
        <option value="g">g</option>
        <option value="lb">lb</option>
      </select>
    </div>
    {fieldErrors.weight && (
      <p className="text-xs text-red-500 mt-1">{fieldErrors.weight}</p>
    )}
  </div>
</div>


          {/* Symptoms */}
          <div>
            <label className={theme.formLabel}>Symptoms *</label>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              {symptomTags.map((tag, index) => (
                <span
                  key={index}
                  className={theme.btnPrimary}
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() =>
                      setSymptomTags(symptomTags.filter((t) => t !== tag))
                    }
                    className="inline-flex h-4 w-4 items-center justify-center rounded text-white hover:bg-white/10 hover:text-white transition-colors"
                    aria-label={`Remove ${tag}`}
                  >
                    <FaTimes size={10} />
                  </button>
                </span>
              ))}
            </div>

            <input
              type="text"
              placeholder="Type & press Enter"
              value={symptomInput}
              onChange={(e) => {
                setFieldErrors((prev) => ({ ...prev, symptoms: "" }));
                setSymptomInput(e.target.value);
              }}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === "Tab") && symptomInput.trim()) {
                  e.preventDefault();
                  const newTag = symptomInput.trim();
                  if (!symptomTags.includes(newTag)) {
                    setSymptomTags([...symptomTags, newTag]);
                  }
                  setSymptomInput("");
                }
              }}
              className={`${theme.formInputGray} ${fieldErrors.symptoms ? "border-red-500" : ""} mt-3`}
            />
            {fieldErrors.symptoms && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.symptoms}</p>
            )}
          </div>

          {error && (
            <div className="text-sm text-red-600 whitespace-pre-line">
              {error}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex justify-center">
          <button
            onClick={handleSubmit}
            disabled={saving}
            className={`text-white px-6 py-2 rounded-md text-sm font-medium ${
              saving ? "bg-[#94a0d4] cursor-not-allowed" : "bg-[#2e37a4] hover:bg-[#25327a]"
            }`}
          >
            {saving ? "Saving..." : isEdit ? "Update" : "Add"}
          </button>
        </div>
      </div>
    </div>
  );
}
