import React, { useState, useEffect } from "react";
import { FiSearch, FiPlusCircle, FiEdit, FiTrash2 } from "react-icons/fi";
import { FaEllipsisV } from "react-icons/fa";
import { theme } from "../../styles/theme";
import Pagination from "../../components/Pagination.jsx";

export default function LabCatalog({
  catalog,
  filteredCatalog,
  searchQuery,
  setSearchQuery,
  setShowCatalogModal,
  handleEditTest,
  handleDeleteTest
}) {
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  
  const fetchCategories = () => {
    fetch(`${import.meta.env.VITE_API_URL}/api/lab-categories`)
      .then((res) => res.json())
      .then((data) => {
        const active = data.filter((d) => d.status === "Active");
        setCategories(["All", ...active.map((d) => d.name)]);
      })
      .catch((err) => console.error("Failed to load lab categories", err));
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/lab-categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCategoryName, status: "Active" })
      });
      if (res.ok) {
        setShowCategoryModal(false);
        setNewCategoryName("");
        fetchCategories();
      } else {
        const errData = await res.json();
        alert(errData.message || "Failed to add category");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const displayCatalog = selectedCategory === "All"
    ? filteredCatalog
    : filteredCatalog.filter(c => c.category === selectedCategory);

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  const paginatedCatalog = displayCatalog.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <div className="space-y-4 flex flex-col animate-in fade-in duration-300">
      <div className={`${theme.tableCard} overflow-hidden`}>
      <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Laboratory Tests Catalog</h2>
          {/* Category filter */}
          <div className="flex gap-1.5 mt-2 flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`${theme.tabPillBase} ${
                  selectedCategory === cat
                    ? theme.tabPillActive
                    : theme.tabPillInactive
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-center">
          <div className="relative w-48 sm:w-64">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search Test Name, Code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`${theme.searchInput} w-full pl-9`}
            />
          </div>
          <button
            onClick={() => {
              setShowCategoryModal(true);
            }}
            className={`${theme.btnOutline} whitespace-nowrap shrink-0`}
          >
            <FiPlusCircle /> Add Category
          </button>
          <button
            onClick={() => {
              setShowCatalogModal(true);
            }}
            className={`${theme.btnPrimary} whitespace-nowrap shrink-0`}
          >
            <FiPlusCircle /> Add New Test
          </button>
        </div>
      </div>

      <div className={theme.tableWrapper}>
        <table className={theme.table}>
          <thead className={theme.thead}>
            <tr>
              <th className={theme.th}>Test Code</th>
              <th className={theme.th}>Test Name</th>
              <th className={theme.th}>Category</th>
              <th className={theme.th}>Sample Type</th>
              <th className={theme.th}>Unit</th>
              <th className={theme.th}>Reference Range</th>
              <th className={theme.th}>Price (INR)</th>
              <th className={theme.th}>Actions</th>
            </tr>
          </thead>
          <tbody className={theme.tbody}>
            {paginatedCatalog.map((c) => (
              <tr key={c.code} className={theme.tr}>
                <td className={theme.td}>
                  <span className="font-bold text-gray-600">{c.code}</span>
                </td>
                <td className={theme.td}>
                  <div>
                    <div className="font-semibold text-gray-900">{c.name}</div>
                    {c.subTests && c.subTests.length > 0 && (
                      <div className={`text-[10px] ${theme.activeText} mt-1 max-w-sm`}>
                        <span className="font-bold">Includes:</span> {c.subTests.map(s => s.name).join(", ")}
                      </div>
                    )}
                  </div>
                </td>
                <td className={theme.td}>
                  <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-medium">
                    {c.category}
                  </span>
                </td>
                <td className={theme.td}>{c.sample || "-"}</td>
                <td className={theme.td}>
                  {c.subTests && c.subTests.length > 0 ? (
                    <span className="text-[9px] text-gray-400 font-bold bg-gray-50 border px-1.5 py-0.5 rounded uppercase">Multi</span>
                  ) : (
                    c.unit || "-"
                  )}
                </td>
                <td className={theme.td}>
                  {c.subTests && c.subTests.length > 0 ? (
                    <span className={theme.badgeBlue}>
                      {c.subTests.length} Parameters
                    </span>
                  ) : (
                    c.refRange || "-"
                  )}
                </td>
                <td className={theme.td}>
                  <span className="font-bold text-gray-800">₹{c.price}</span>
                </td>
                <td className={theme.td}>
                  <div className="flex items-center gap-2 relative action-menu-wrapper">
                    <div className="relative group">
                      <button
                        className="w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-gray-500 hover:border-gray-800 hover:text-[#2e37a4] group-hover:border-gray-800 group-hover:text-[#2e37a4] transition-colors"
                      >
                        <FaEllipsisV className="text-[11px]" />
                      </button>
                      <div className="absolute hidden group-hover:block right-0 md:left-1/2 md:-translate-x-1/2 top-7 w-32 rounded-md border border-gray-200 bg-white shadow-md z-30">
                        <button
                          onClick={() => handleEditTest(c)}
                          className="w-full flex items-center gap-3 px-4 py-2 hover:bg-[#f0f6ff] text-gray-700 text-[13px] whitespace-nowrap"
                        >
                          <FiEdit className="text-gray-600 text-[15px]" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteTest(c.code)}
                          className="w-full flex items-center gap-3 px-4 py-2 hover:bg-red-50 text-red-600 text-[13px] whitespace-nowrap"
                        >
                          <FiTrash2 className="text-red-500 text-[15px]" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
            ))}
            {displayCatalog.length === 0 && (
              <tr>
                <td colSpan="8" className="px-6 py-8 text-center text-gray-400">
                  No laboratory tests found in catalog.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      </div>
      
      <Pagination
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        totalEntries={displayCatalog.length}
      />

      {showCategoryModal && (
        <div className={theme.modalOverlay}>
          <div className={theme.modalContent + " max-w-md"}>
            <div className={theme.modalHeader}>
              <h3 className={theme.modalTitle}>Add New Category</h3>
              <button onClick={() => setShowCategoryModal(false)} className={theme.modalCloseBtn}>&times;</button>
            </div>
            <form onSubmit={handleAddCategory} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="e.g. Hematology"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className={theme.formInputGray}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t mt-4">
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className={theme.btnCancel}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={theme.btnPrimary}
                >
                  Add Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}