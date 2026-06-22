import React, { useState, useEffect } from "react";
import { FiPlus, FiSearch } from "react-icons/fi";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination.jsx";

export default function ProfileTest({ catalog, setCatalog }) {
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedCodes, setSelectedCodes] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  
  // Tab: "single" (to set category) or "group" (to join tests into a profile)
  const [testTypeTab, setTestTypeTab] = useState("single");

  // New test form state (Single test)
  const [newTest, setNewTest] = useState({
    code: "",
    name: "",
    price: "",
    refRange: "",
    unit: "",
    sample: "Whole Blood"
  });

  // Group creation form state
  const [groupForm, setGroupForm] = useState({
    code: "",
    name: "",
    price: "",
    sample: "Whole Blood"
  });

  const [categories, setCategories] = useState([]);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/lab-categories`)
      .then((res) => res.json())
      .then((data) => {
        const activeCategories = data.filter((c) => c.status === "Active");
        setCategories([{ _id: "ALL", name: "All Categories" }, ...activeCategories]);
        setSelectedCategory("All Categories");
      })
      .catch((err) => console.error("Error loading categories:", err));
  }, []);


  // Display only single tests (simple tests) in both lists to allow either category assignment or joining them into profile testsprofiles
  const displayTests = catalog.filter(t => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      (t.name || "").toLowerCase().includes(q) || 
      (t.code || "").toLowerCase().includes(q) || 
      (t.category || "").toLowerCase().includes(q);
    if (!matchesSearch) return false;

    if (selectedCategory && selectedCategory !== "All Categories" && t.category !== selectedCategory) {
      return false;
    }

    const isGroup = t.subTests && t.subTests.length > 0;
    return !isGroup; // Only show simple/single tests as building blocks
  });

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  
  const paginatedTests = displayTests.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  // Toggle selection checkbox
  const toggleSelection = (code) => {
    setSelectedCodes(prev => 
      prev.includes(code)
        ? prev.filter(c => c !== code)
        : [...prev, code]
    );
  };

  // Assign Selected Single Tests to the Selected Category
  const handleSetCategory = async () => {
    if (selectedCodes.length === 0) return;

    const updatedCatalog = [...catalog];
    
    for (const code of selectedCodes) {
      const test = catalog.find(t => t.code === code);
      if (test && test._id) {
         try {
           const res = await fetch(`${import.meta.env.VITE_API_URL}/api/lab-catalog/${test._id}`, {
             method: "PUT",
             headers: { "Content-Type": "application/json" },
             body: JSON.stringify({ ...test, category: selectedCategory })
           });
           if (res.ok) {
             const updated = await res.json();
             const idx = updatedCatalog.findIndex(t => t.code === code);
             if (idx !== -1) updatedCatalog[idx] = updated;
           }
         } catch (e) {
           console.error(e);
         }
      }
    }

    setCatalog(updatedCatalog);
    
    setSuccessMessage(`Successfully added ${selectedCodes.length} tests to ${selectedCategory} Category.`);
    setSelectedCodes([]); // Clear selection
    
    setTimeout(() => {
      setSuccessMessage("");
    }, 4000);
  };

  // Create a new Group Test by joining selected single tests
  const handleCreateGroupFromSelected = async (e) => {
    e.preventDefault();
    if (!groupForm.code || !groupForm.name || !groupForm.price) return;
    if (selectedCodes.length === 0) return;

    // Get selected tests data
    const selectedTests = catalog.filter(t => selectedCodes.includes(t.code));
    
    // Map them to subTests structure: { name, refRange, unit }
    const subTests = selectedTests.map(t => ({
      name: t.name,
      refRange: t.refRange || "",
      unit: t.unit || ""
    }));

    const newGroupTest = {
      code: groupForm.code,
      name: groupForm.name,
      category: selectedCategory,
      price: parseFloat(groupForm.price),
      sample: selectedTests[0]?.sample || "Whole Blood",
      subTests: subTests
    };

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/lab-catalog`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newGroupTest)
      });
      if (res.ok) {
        const saved = await res.json();
        setCatalog([...catalog, saved]);
      }
    } catch (e) {
      console.error(e);
    }

    setSuccessMessage(`Successfully created Profile Test "${groupForm.name}" with ${selectedTests.length} sub-tests!`);
    setSelectedCodes([]); // Clear selection
    setGroupForm({ code: "", name: "", price: "", sample: "Whole Blood" });

    setTimeout(() => {
      setSuccessMessage("");
    }, 4000);
  };

  // Save new single test handler
  const handleAddTestSubmit = async (e) => {
    e.preventDefault();
    if (!newTest.code || !newTest.name || !newTest.price) return;

    const testToAdd = {
      ...newTest,
      category: selectedCategory,
      price: parseFloat(newTest.price)
    };

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/lab-catalog`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testToAdd)
      });
      if (res.ok) {
        const saved = await res.json();
        setCatalog([...catalog, saved]);
        // Automatically select the newly added test
        setSelectedCodes(prev => [...prev, saved.code]);
      }
    } catch (e) {
      console.error(e);
    }

    // Reset states
    setNewTest({
      code: "",
      name: "",
      price: "",
      refRange: "",
      unit: "",
      sample: "Whole Blood"
    });
    setShowAddModal(false);
  };

  return (
    <div className="space-y-4 flex flex-col animate-in fade-in duration-300">
      <div className={`${theme.tableCard} p-6 space-y-6`}>
      
      {/* SUCCESS ALERTS */}
      {successMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs px-4 py-3 rounded-lg flex items-center gap-2 animate-in fade-in duration-200">
          <svg className="w-4 h-4 text-emerald-600 fill-current flex-shrink-0" viewBox="0 0 20 20">
            <path d="M0 11l2-2 5 5L18 3l2 2L7 18z" />
          </svg>
          <span>{successMessage}</span>
        </div>
      )}

      {/* 1. SELECT CATEGORY */}
      <div>
        <div className="text-xs font-bold text-gray-700 mb-3">Select Category *</div>
        <div className="flex gap-1.5 flex-wrap">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.name || (cat._id === "ALL" && selectedCategory === "All Categories");
            const catName = cat._id === "ALL" ? "All Categories" : cat.name;
            return (
              <button
                key={cat._id}
                onClick={() => setSelectedCategory(catName)}
                className={`${theme.tabPillBase} ${
                  isSelected
                    ? theme.tabPillActive
                    : theme.tabPillInactive
                }`}
              >
                {catName}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. SELECT TEST */}
      <div className="border-t border-gray-100 pt-6">
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs font-bold text-gray-700">Select Test *</div>
          {testTypeTab === "single" && (
            <button
              onClick={() => {
                const categoryPrefix = selectedCategory.substring(0, 3).toUpperCase();
                const randNum = Math.floor(100 + Math.random() * 900);
                setNewTest(prev => ({ ...prev, code: `${categoryPrefix}-${randNum}` }));
                setShowAddModal(true);
              }}
              className={`flex items-center gap-1 text-xs font-semibold transition-all ${theme.activeText}`}
            >
              <FiPlus size={14} /> Add Test
            </button>
          )}
        </div>

        {/* Action Type Sub-tabs */}
        <div className={`${theme.segmentedTabContainer} mb-4 self-start max-w-fit`}>
          <button
            type="button"
            onClick={() => {
              setTestTypeTab("single");
              setSelectedCodes([]);
            }}
            className={`${theme.segmentedTabBase} ${
              testTypeTab === "single"
                ? theme.segmentedTabActive
                : theme.segmentedTabInactive
            }`}
          >
            Single Test (Add to Category)
          </button>
          <button
            type="button"
            onClick={() => {
              setTestTypeTab("group");
              setSelectedCodes([]);
            }}
            className={`${theme.segmentedTabBase} ${
              testTypeTab === "group"
                ? theme.segmentedTabActive
                : theme.segmentedTabInactive
            }`}
          >
            Profile Test (Join/Profile Selected)
          </button>
        </div>

        {/* Search bar */}
        <div className="mb-4">
          <div className="relative w-full sm:w-80">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input
              type="text"
              placeholder="Search all single tests..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`${theme.searchInput} w-full pl-9`}
            />
          </div>
        </div>

        {/* Grid without scrollbar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 pr-1">
          {paginatedTests.map((test) => {
            const isSelected = selectedCodes.includes(test.code);
            return (
              <div
                key={test.code}
                onClick={() => toggleSelection(test.code)}
                className={`cursor-pointer flex items-center justify-start gap-3 px-4 py-3 rounded border text-xs transition-all ${
                  isSelected 
                    ? "border-[#2e37a4] bg-[#f8faff] text-[#2e37a4] font-semibold" 
                    : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50/50"
                }`}
              >
                {/* Checkbox square indicator */}
                <div className={`w-4.5 h-4.5 rounded-sm border flex items-center justify-center flex-shrink-0 transition-all ${
                  isSelected 
                    ? "bg-[#2e37a4] border-transparent text-white" 
                    : "border-gray-300 bg-white"
                }`}>
                  {isSelected && (
                    <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20">
                      <path d="M0 11l2-2 5 5L18 3l2 2L7 18z" />
                    </svg>
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-semibold truncate">{test.name}</span>
                  <span className={`text-[9px] mt-0.5 ${isSelected ? 'text-[#2e37a4] opacity-80' : 'text-gray-400'}`}>
                    {test.category} &bull; {test.code}
                  </span>
                </div>
              </div>
            );
          })}
          {displayTests.length === 0 && (
            <div className="col-span-full py-8 text-center text-gray-400 text-xs">
              No single tests found.
            </div>
          )}
        </div>
      </div>

      {/* 3. DYNAMIC BOTTOM ACTION AREA */}
      {testTypeTab === "single" ? (
        <div className="flex justify-end pt-6 border-t border-gray-100">
          <button
            onClick={handleSetCategory}
            disabled={selectedCodes.length === 0}
            className={`px-6 py-2.5 rounded font-bold text-xs shadow-sm transition-all ${
              selectedCodes.length > 0
                ? `${theme.activeBg} text-white cursor-pointer hover:opacity-90`
                : "bg-gray-100 text-gray-400 cursor-not-allowed"
            }`}
          >
            Add to {selectedCategory} Category ({selectedCodes.length} selected)
          </button>
        </div>
      ) : (
        <div className="border-t border-gray-100 pt-6 mt-6 space-y-4">
          <div className="text-xs font-bold text-gray-700">Create Profile Test from Selected ({selectedCodes.length} selected)</div>
          {selectedCodes.length > 1 ? (
            <form onSubmit={handleCreateGroupFromSelected} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end bg-gray-50 p-4 rounded border border-gray-200">
              <div>
                <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Profile Test Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lipid Profile"
                  value={groupForm.name}
                  onChange={(e) => setGroupForm(prev => ({ ...prev, name: e.target.value }))}
                  className={theme.formInputGray}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Profile Test Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. LAB-LIPID"
                  value={groupForm.code}
                  onChange={(e) => {
                    const prefix = selectedCategory.substring(0, 3).toUpperCase();
                    setGroupForm(prev => ({ ...prev, code: e.target.value.toUpperCase() }));
                  }}
                  className={theme.formInputGray}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Billing Price (INR)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 500"
                  value={groupForm.price}
                  onChange={(e) => setGroupForm(prev => ({ ...prev, price: e.target.value }))}
                  className={theme.formInputGray}
                />
              </div>
              <div>
                <button
                  type="submit"
                  className={theme.btnPrimary + " w-full justify-center"}
                >
                  Create & Save Profile Test
                </button>
              </div>
            </form>
          ) : (
            <div className="text-xs text-gray-400 italic">
              {selectedCodes.length === 1 
                ? "Please select at least one more test to create a profile." 
                : "Please select/check the tests from the list above that you want to join/group together."}
            </div>
          )}
        </div>
      )}
      </div>

      <Pagination
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        totalEntries={displayTests.length}
      />

      {/* ADD TEST MODAL */}
      {showAddModal && (
        <div className={theme.modalOverlay}>
          <div className={theme.modalContent + " w-full max-w-md"}>
            <div className={theme.modalHeader}>
              <h3 className={theme.modalTitle}>Add Test to {selectedCategory}</h3>
              <button 
                onClick={() => setShowAddModal(false)} 
                className={theme.modalCloseBtn}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleAddTestSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-gray-600 uppercase mb-1">Test Code</label>
                  <input
                    type="text"
                    required
                    value={newTest.code}
                    onChange={(e) => setNewTest(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                    className={theme.formInputGray}
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-600 uppercase mb-1">Billing Price (INR)</label>
                  <input
                    type="number"
                    required
                    value={newTest.price}
                    onChange={(e) => setNewTest(prev => ({ ...prev, price: e.target.value }))}
                    className={theme.formInputGray}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-600 uppercase mb-1">Test Name</label>
                <input
                  type="text"
                  required
                  value={newTest.name}
                  onChange={(e) => setNewTest(prev => ({ ...prev, name: e.target.value }))}
                  className={theme.formInputGray}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-gray-600 uppercase mb-1">Sample Specimen</label>
                  <select
                    value={newTest.sample}
                    onChange={(e) => setNewTest(prev => ({ ...prev, sample: e.target.value }))}
                    className={theme.formInputGray}
                  >
                    <option value="Whole Blood">Whole Blood</option>
                    <option value="Serum">Serum</option>
                    <option value="Plasma">Plasma</option>
                    <option value="Urine">Urine</option>
                    <option value="Stool">Stool</option>
                    <option value="Sputum">Sputum</option>
                    <option value="Swab">Swab</option>
                    <option value="Saliva">Saliva</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-600 uppercase mb-1">Report Unit</label>
                  <input
                    type="text"
                    value={newTest.unit}
                    onChange={(e) => setNewTest(prev => ({ ...prev, unit: e.target.value }))}
                    placeholder="e.g. g/dL, mg/dL"
                    className={theme.formInputGray}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-600 uppercase mb-1">Reference Range</label>
                <input
                  type="text"
                  value={newTest.refRange}
                  onChange={(e) => setNewTest(prev => ({ ...prev, refRange: e.target.value }))}
                  placeholder="e.g. 13.5 - 17.5"
                  className={theme.formInputGray}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className={theme.btnCancel}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={theme.btnPrimary}
                >
                  Save Test
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}