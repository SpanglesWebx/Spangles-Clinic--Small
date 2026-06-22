import React, { useState, useMemo, useEffect } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { theme } from "../styles/theme";

export default function Pagination({
  page,
  setPage,
  rowsPerPage,
  setRowsPerPage,
  totalEntries,
}) {
  const totalPages = Math.ceil(totalEntries / rowsPerPage) || 1;
  const [rowsInput, setRowsInput] = useState(rowsPerPage.toString());
  const [jumpInput, setJumpInput] = useState("");

  // Sync rowsInput when rowsPerPage changes externally
  useEffect(() => {
    setRowsInput(rowsPerPage.toString());
  }, [rowsPerPage]);

  const getPaginationPages = useMemo(() => {
    const pages = [];
    const range = 2;

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }

    pages.push(1);

    if (page > range + 2) pages.push("ellipsis-left");

    const start = Math.max(2, page - range);
    const end = Math.min(totalPages - 1, page + range);

    for (let i = start; i <= end; i++) pages.push(i);

    if (page < totalPages - (range + 1)) pages.push("ellipsis-right");

    pages.push(totalPages);

    return pages;
  }, [page, totalPages]);

  return (
    <div className="relative flex items-center justify-center mt-6 w-full select-none">
      {/* LEFT – Rows Per Page */}
      <div className="absolute left-0">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50/80 rounded-md border border-gray-100">
          <span className="text-sm font-semibold text-gray-600 whitespace-nowrap">
            No. of Rows
          </span>

          <div className="relative w-20">
            <div
              className="absolute inset-y-0 right-0 flex items-center pe-2 cursor-pointer hover:text-[#2e37a4] transition-colors text-[#2e37a4]"
              onClick={() => {
                const newRows = Number(rowsInput) || 25;
                setRowsPerPage(newRows);
                setPage(1);
              }}
            >
              <svg className="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 20">
                <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="m19 19-4-4m0-7A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z" />
              </svg>
            </div>

            <input
              type="text"
              inputMode="numeric"
              value={rowsInput}
              placeholder="25"
              onChange={(e) => setRowsInput(e.target.value.replace(/[^0-9]/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const newRows = Number(rowsInput) || 25;
                  setRowsPerPage(newRows);
                  setPage(1);
                }
              }}
              className="block w-full py-1 pr-7 pl-2 text-sm bg-white border border-gray-200 rounded outline-none focus:border-[#2e37a4] font-medium text-gray-700"
            />
          </div>
        </div>
      </div>

      {/* CENTER – Pages */}
      <div className="flex items-center space-x-1.5">
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page === 1}
          className="w-8 h-8 flex items-center justify-center bg-gray-100/80 text-gray-600 rounded-full disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
        >
          <FaChevronLeft className="text-xs" />
        </button>

        {getPaginationPages.map((p, index) =>
          typeof p === "string" ? (
            <span key={`ellipsis-${index}`} className="px-2 py-1 text-gray-400 font-medium">…</span>
          ) : (
            <button
              key={`page-${p}-${index}`}
              onClick={() => setPage(p)}
              className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm transition-all
                ${p === page
                  ? "bg-[#2e37a4] text-white shadow-md shadow-[#2e37a4]/20"
                  : "text-gray-600 hover:bg-gray-100"
                }`}
            >
              {p}
            </button>
          )
        )}

        <button
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page === totalPages}
          className="w-8 h-8 flex items-center justify-center bg-gray-100/80 text-gray-600 rounded-full disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
        >
          <FaChevronRight className="text-xs" />
        </button>
      </div>

      {/* RIGHT – Jump */}
      <div className="absolute right-0">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50/80 rounded-md border border-gray-100">
          <span className="text-sm font-semibold text-gray-600 whitespace-nowrap">
            Jump to Page
          </span>

          <div className="relative w-16">
            <input
              type="text"
              inputMode="numeric"
              value={jumpInput}
              placeholder={`1-${totalPages}`}
              onChange={(e) => setJumpInput(e.target.value.replace(/[^0-9]/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const p = Number(jumpInput);
                  if (p >= 1 && p <= totalPages) {
                    setPage(p);
                    setJumpInput("");
                  }
                }
              }}
              className="block w-full py-1 px-2 text-center text-sm bg-white border border-gray-200 rounded outline-none focus:border-[#2e37a4] font-medium text-gray-700"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
