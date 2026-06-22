import React, { useState, useEffect } from "react";
import { FaBook, FaPlus, FaTrash, FaDownload, FaFolder, FaFolderOpen, FaWallet, FaChevronRight } from "react-icons/fa";
import { theme } from "../../styles/theme";
import Toast from "../../components/Toast";
const API = import.meta.env.VITE_API_URL;

const ACCOUNT_TYPES = [
  "Direct Incomes",
  "Indirect Incomes",
  "Direct Expenses",
  "Indirect Expenses",
  "Current Assets",
  "Current Liabilities",
  "Capital Account"
];

export default function LedgerMaster() {
  const [masters, setMasters] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState('success');

  // View Modes & Prompts
  const [showCategoryPrompt, setShowCategoryPrompt] = useState(false);
  const [showLedgerPrompt, setShowLedgerPrompt] = useState(false);
  const [selectedCategoryForLedger, setSelectedCategoryForLedger] = useState("");
  
  // UI States
  const [selectedAccountType, setSelectedAccountType] = useState(ACCOUNT_TYPES[0]);
  const [selectedCategory, setSelectedCategory] = useState(null);

  useEffect(() => {
    fetchMasters();
  }, []);

  const fetchMasters = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/api/ledger/masters`);
      const data = await res.json();
      setMasters(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMaster = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    data.category = selectedAccountType;
    
    if (showLedgerPrompt) {
      data.subcategory = selectedCategoryForLedger;
      if (selectedAccountType === "Current Assets" && data.depreciationPercentage) {
        data.ledgerName = `${data.ledgerName} (Dep:${data.depreciationPercentage}%)`;
      }
    }
    
    try {
      const res = await fetch(`${API}/api/ledger/masters`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        setToastType("success");
        setToastMsg(showCategoryPrompt ? "Category saved successfully!" : "Ledger saved successfully!");
        setShowCategoryPrompt(false);
        setShowLedgerPrompt(false);
        fetchMasters();
      } else {
        const err = await res.json().catch(() => null);
        setToastType("error");
        setToastMsg(err?.message || "Failed to save");
      }
    } catch (error) {
      console.error(error);
      setToastType("error");
      setToastMsg("An error occurred");
    }
  };

  const handleDelete = async (id, type = "ledger") => {
    if (!window.confirm(`Are you sure you want to delete this ${type}?`)) return;
    try {
      await fetch(`${API}/api/ledger/masters/${id}`, { method: "DELETE" });
      fetchMasters();
    } catch (error) {
      console.error(error);
    }
  };

  // Filtered masters for the left pane
  const filteredMasters = masters.filter(m => m.category === selectedAccountType);
  
  // Group by subcategory
  const groupedCategories = {};
  filteredMasters.forEach(m => {
    if (!groupedCategories[m.subcategory]) {
      groupedCategories[m.subcategory] = {
        categoryId: m.ledgerName ? null : m._id,
        ledgers: []
      };
    }
    if (m.ledgerName) {
      groupedCategories[m.subcategory].ledgers.push(m);
    } else {
      groupedCategories[m.subcategory].categoryId = m._id;
    }
  });

  return (
    <div className={theme.pageContainer}>
      {toastMsg && (
        <Toast
          type={toastType}
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}
      <div className={theme.pageHeader}>
        <div>
          <h1 className={theme.pageTitle}>Ledger Master</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your account types, categories, and ledgers</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button className={theme.btnPrimary}>
            <FaDownload /> Export
          </button>
        </div>
      </div>

      {/* Account Types Tabs */}
      <div className="bg-white p-2 rounded-sm border border-gray-200 mb-6 flex w-fit max-w-full overflow-x-auto gap-2 scrollbar-hide">
        {ACCOUNT_TYPES.map(type => {
          const isActive = selectedAccountType === type;
          return (
            <button
              key={type}
              onClick={() => { 
                setSelectedAccountType(type); 
                setSelectedCategory(null); 
              }}
              className={`${theme.segmentedTabBase} !text-sm !px-4 !py-2 ${isActive ? theme.segmentedTabActive : theme.segmentedTabInactive}`}
            >
              {type}
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      {selectedAccountType ? (
        <div className="flex flex-col md:flex-row gap-6 flex-1 items-stretch">
          
          {/* Categories Pane */}
          <div className="w-full md:w-[25%] flex flex-col bg-white rounded-sm border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-gray-800 text-base">Categories</h2>
              </div>
              <button 
                onClick={() => setShowCategoryPrompt(true)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#2e37a4] text-white hover:bg-[#252c80] transition-all duration-200 shadow-sm"
                title="Add Category"
              >
                <FaPlus size={12} />
              </button>
            </div>
            
            <div className="flex-1 p-3 min-h-[400px]">
              {Object.keys(groupedCategories).length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-3">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-2">
                    <FaFolderOpen className="text-3xl text-gray-300" />
                  </div>
                  <p className="text-sm font-medium">No categories found</p>
                  <p className="text-xs text-center px-4">Click the + button above to create your first category under {selectedAccountType}.</p>
                </div>
              ) : (
                <ul className="space-y-2">
                  {Object.keys(groupedCategories).map(catName => {
                    const isActive = selectedCategory === catName;
                    const catData = groupedCategories[catName];
                    const ledgerCount = catData.ledgers.length;
                    
                    return (
                      <li 
                        key={catName} 
                        onClick={() => setSelectedCategory(catName)}
                        className={`p-3 rounded-sm flex items-center justify-between cursor-pointer transition-all duration-200 border group ${
                          isActive 
                            ? 'bg-gray-50 border-gray-200' 
                            : 'border-transparent hover:border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-baseline gap-2">
                          <span className={`font-semibold text-sm ${isActive ? 'text-[#2e37a4]' : 'text-gray-800'}`}>
                            {catName}
                          </span>
                          <span className="text-xs text-gray-500">
                            ({ledgerCount} {ledgerCount === 1 ? 'Ledger' : 'Ledgers'})
                          </span>
                        </div>
                        <FaChevronRight className={`text-xs transition-transform ${isActive ? 'text-[#2e37a4] translate-x-1' : 'text-gray-300 group-hover:text-gray-400'}`} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Ledgers Pane */}
          <div className="w-full md:w-[75%] flex flex-col bg-white rounded-sm border border-gray-200 overflow-hidden">
            {!selectedCategory ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 p-8">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                  <FaWallet className="text-4xl text-gray-300" />
                </div>
                <h3 className="text-lg font-bold text-gray-600 mb-2">Select a Category</h3>
                <p className="text-sm text-center max-w-sm">Choose a category from the left pane to view or manage its ledgers.</p>
              </div>
            ) : (
              <>
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between bg-white">
                  <div>
                    <h2 className="font-bold text-[#2e37a4] text-lg flex items-center gap-2">
                      {selectedCategory}
                    </h2>
                  </div>
                  <button 
                    onClick={() => {
                      setSelectedCategoryForLedger(selectedCategory);
                      setShowLedgerPrompt(true);
                    }}
                    className={theme.btnPrimary}
                  >
                    <FaPlus size={12} /> Add Ledger
                  </button>
                </div>
                
                <div className="flex-1 p-3 min-h-[400px] bg-white">
                  {groupedCategories[selectedCategory]?.ledgers.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center text-gray-400 space-y-4">
                      <div className="w-16 h-16 bg-white border border-gray-100 shadow-sm rounded-2xl flex items-center justify-center">
                        <FaBook className="text-2xl text-gray-300" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-600">No ledgers yet</p>
                        <p className="text-sm mt-1">Create your first ledger in this category.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3">
                      {groupedCategories[selectedCategory]?.ledgers.map(ledger => (
                        <div 
                          key={ledger._id} 
                          className="border border-gray-200 rounded-sm px-3 py-2 bg-white group flex items-center justify-between hover:bg-gray-50 transition-colors"
                        >
                          <h3 className="font-semibold text-gray-800 text-sm truncate mr-4">{ledger.ledgerName}</h3>
                          
                          {ledger.ledgerCode && (
                            <div className="shrink-0">
                              <span className={theme.badgeBlue}>
                                {ledger.ledgerCode}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 bg-white rounded-sm border border-gray-200 flex flex-col items-center justify-center p-10 text-center min-h-[500px]">
          <div className="w-24 h-24 bg-[#f0f4ff] rounded-full flex items-center justify-center mb-6 shadow-inner">
            <FaBook className="text-4xl text-[#2e37a4]" />
          </div>
          <h3 className="text-2xl font-bold text-gray-800 mb-3">Select an Account Type</h3>
          <p className="text-gray-500 max-w-md mx-auto text-sm leading-relaxed">
            Choose an account type from the tabs above to view or manage its categories and ledgers. You can organize your financial data effectively.
          </p>
        </div>
      )}

      {/* Add Category Modal */}
      {showCategoryPrompt && (
        <div className={theme.modalOverlay}>
          <div className={theme.modalContent + " w-full max-w-md"}>
            <div className={theme.modalHeader}>
              <h2 className={theme.modalTitle}>Add Category</h2>
              <button onClick={() => setShowCategoryPrompt(false)} className={theme.modalCloseBtn}>&times;</button>
            </div>
            <div className={theme.modalBody}>
              <form onSubmit={handleAddMaster} className="space-y-4">
                <div className={theme.formContextBox}>
                  <div className="text-xs text-gray-500 mb-1">Account Type</div>
                  <div className="font-semibold text-gray-800">{selectedAccountType}</div>
                </div>
                
                <div>
                  <label className={theme.formLabel}>Category Name <span className="text-red-500 ml-1">*</span></label>
                  <input type="text" name="subcategory" required placeholder="e.g. Operating Expenses" className={theme.formInputGray} />
                </div>

                <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                  <button type="button" onClick={() => setShowCategoryPrompt(false)} className={theme.btnCancel}>
                    Cancel
                  </button>
                  <button type="submit" className={theme.btnPrimary}>
                    Save Category
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Add Ledger Modal */}
      {showLedgerPrompt && (
        <div className={theme.modalOverlay}>
          <div className={theme.modalContent + " w-full max-w-md"}>
            <div className={theme.modalHeader}>
              <h2 className={theme.modalTitle}>Add Ledger</h2>
              <button onClick={() => setShowLedgerPrompt(false)} className={theme.modalCloseBtn}>&times;</button>
            </div>
            <div className={theme.modalBody}>
              <form onSubmit={handleAddMaster} className="space-y-4">
                <div className={`${theme.formContextBox} flex justify-between items-center`}>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Adding under Category</div>
                    <div className="font-semibold text-gray-800">{selectedCategoryForLedger}</div>
                  </div>
                </div>
                
                <div>
                  <label className={theme.formLabel}>Ledger Name <span className="text-red-500 ml-1">*</span></label>
                  <input type="text" name="ledgerName" required placeholder="e.g. Office Electricity" className={theme.formInputGray} />
                </div>

                {selectedAccountType === "Current Assets" && (
                  <div>
                    <label className={theme.formLabel}>Depreciation Percentage (%)</label>
                    <input type="number" step="any" min="0" max="100" name="depreciationPercentage" placeholder="e.g. 10" className={theme.formInputGray} />
                  </div>
                )}

                <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                  <button type="button" onClick={() => setShowLedgerPrompt(false)} className={theme.btnCancel}>
                    Cancel
                  </button>
                  <button type="submit" className={theme.btnPrimary}>
                    Save Ledger
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      
      {/* Custom Scrollbar Styles for this page */}
      <style dangerouslySetInnerHTML={{__html: `
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #cbd5e1;
          border-radius: 10px;
        }
        .custom-scrollbar:hover::-webkit-scrollbar-thumb {
          background-color: #94a3b8;
        }
      `}} />
    </div>
  );
}
