export const theme = {
  // Page Container Styles
  pageContainer: "bg-[#f7f8fa] flex-1 min-h-0 flex flex-col px-8 py-6 overflow-y-auto",
  pageContainerScroll: "bg-[#f7f8fa] flex-1 min-h-0 flex flex-col px-8 py-6 overflow-y-auto",
  pageHeader: "flex items-center justify-between mb-6",

  // Active Colors
  activeText: "text-[#2e37a4]",
  activeBg: "bg-[#2e37a4]",

  // Hover Colors
  hoverText: "hover:text-[#2e37a4]",
  groupHoverText: "group-hover:text-[#2e37a4]",
  groupHoverBg: "group-hover:bg-[#2e37a4]",

  // Button Styles
  btnPrimary: "flex items-center gap-2 bg-[#2e37a4] border-[1px] border-[#2e37a4] hover:bg-[#252c80] hover:border-[#252c80] text-white text-[13px] px-[10px] py-[6px] rounded font-semibold transition-colors whitespace-nowrap",
  btnOutline: "flex items-center gap-2 border-[1px] border-gray-200 bg-white text-gray-700 text-[13px] px-[10px] py-[6px] rounded hover:bg-gray-50 transition-colors whitespace-nowrap",
  btnCancel: "flex items-center gap-2 text-gray-700 text-[13px] px-[10px] py-[6px] rounded font-bold hover:text-gray-900 transition-colors whitespace-nowrap",
  btnText: "flex items-center gap-2 text-gray-900 text-[13px] px-[10px] py-[6px] rounded font-bold hover:bg-gray-50 transition-colors whitespace-nowrap",

  // Tab Styles (Standalone Pills)
  tabPillBase: "px-3 py-1.5 rounded text-xs font-semibold transition-all border",
  tabPillActive: "bg-[#2e37a4] border-transparent text-white",
  tabPillInactive: "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100",

  // Segmented Control Tabs
  segmentedTabContainer: "flex bg-slate-100 p-1 rounded gap-1",
  segmentedTabBase: "px-3 py-1.5 rounded text-xs font-bold transition-all whitespace-nowrap",
  segmentedTabActive: "bg-[#2e37a4] text-white",
  segmentedTabInactive: "text-slate-500 hover:text-slate-800 hover:bg-white/50",


  pageTitle: "text-[22px] font-bold text-[#1f2937]",

  // Table Styles
  tableCard: "bg-white border border-[#e2e8f0] rounded-sm flex-1 flex flex-col min-h-0",
  tableWrapper: "overflow-auto flex-1 no-scrollbar",
  table: "min-w-full text-sm text-[#1f2937] border-collapse",
  thead: "bg-white text-[#1f2937] border-b border-gray-200",
  th: "px-4 py-3 text-left text-[13px] font-semibold whitespace-nowrap",
  tbody: "bg-white",
  tr: "hover:bg-gray-50 transition-colors border-b border-gray-200 last:border-b-0",
  td: "px-4 py-3 text-left text-[13px] align-middle",
  tdBold: "px-4 py-3 text-left text-[13px] align-middle font-semibold text-[#1f2937]",

  // Badge Styles
  badgeGreen: "inline-block text-[13px] px-3 py-1 rounded border border-[#10b981] text-[#059669] bg-[#ecfdf5] font-medium",
  badgeRed: "inline-block text-[13px] px-3 py-1 rounded border border-[#ef4444] text-[#dc2626] bg-[#fef2f2] font-medium",
  badgeYellow: "inline-block text-[13px] px-3 py-1 rounded border border-[#f59e0b] text-[#d97706] bg-[#fffbeb] font-medium",
  badgeBlue: "inline-block text-[13px] px-3 py-1 rounded border border-[#2e37a4] text-[#2e37a4] bg-[#f0f4ff] font-medium",
  badgeGray: "inline-block text-[13px] px-3 py-1 rounded border border-[#d1d5db] text-[#4b5563] bg-[#f3f4f6] font-medium",

  // Input & Dropdown Styles
  formInput: "w-full box-border h-[39px] py-[8px] leading-[21px] border border-[#d6e4ff] rounded-sm px-3 text-[14px] text-gray-700 bg-white outline-none focus:border-[#2e37a4] transition-colors placeholder:text-gray-400",
  formInputGray: "w-full box-border h-[39px] py-[8px] leading-[21px] border border-gray-200 rounded-sm px-3 text-[14px] text-gray-700 bg-white outline-none focus:border-[#2e37a4] transition-colors placeholder:text-gray-400",
  formTextarea: "w-full min-h-[80px] box-border border border-gray-200 rounded-sm px-3 py-2 text-[14px] leading-normal text-gray-700 bg-white outline-none focus:border-[#2e37a4] transition-colors placeholder:text-gray-400 resize-none",
  formLabel: "flex items-center min-h-8 text-sm mb-1 font-semibold text-gray-700",
  formField: "flex flex-col",
  formFieldHead: "flex items-center justify-between min-h-8 mb-1 gap-2",
  formLabelRow: "text-sm font-semibold text-gray-700 mb-0 leading-tight",
  formFieldAction: "text-[#2e37a4] text-sm font-medium hover:underline whitespace-nowrap shrink-0",
  searchInput: "border border-gray-200 border-[1px] bg-white rounded px-3 py-1.5 text-[14px] w-64 focus:border-[#2e37a4] focus:border-[1px] outline-none placeholder:text-gray-400 transition-colors",
  filterSection: "flex items-center justify-between mb-5 shrink-0",
  dropdownMenu: "absolute right-0 mt-1 w-32 bg-white border border-gray-200 rounded shadow-lg z-10 py-1",
  dropdownItem: "block w-full text-left px-4 py-1.5 text-sm hover:bg-[#f0f6ff]",
  dropdownItemActive: "font-semibold text-[#2e37a4]",
  dropdownItemInactive: "text-gray-700",

  // Custom Select Dropdown
  customSelectTrigger: "border border-gray-200 rounded-sm px-3 h-[36px] text-sm text-gray-700 bg-white cursor-pointer flex items-center justify-between select-none",
  customSelectMenu: "absolute left-0 top-full mt-1 w-full bg-white border border-gray-200 rounded-sm shadow-lg z-20 overflow-hidden",
  customSelectOptionBase: "px-3 py-2 text-[13px] cursor-pointer transition-colors",
  customSelectOptionActive: "bg-[#2e37a4] text-white font-semibold",
  customSelectOptionInactive: "text-gray-700 hover:bg-gray-100",

  // Selectable Card Styles
  selectCard: "flex items-center justify-between border rounded-sm px-3 py-2 cursor-pointer transition-all select-none",
  selectCardActive: "border-[#2e37a4] bg-[#f0f4ff] text-[#2e37a4] font-semibold",
  selectCardInactive: "border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50",

  // Pagination Styles
  paginationContainer: "flex items-center justify-between pt-4 shrink-0",
  paginationText: "text-[13px] text-gray-600 flex items-center",
  paginationSelectWrapper: "relative mx-2",
  paginationSelectBtn: "flex items-center justify-between w-16 border border-gray-300 rounded px-2 py-1 text-[13px] outline-none cursor-pointer focus:border-[#2e37a4] bg-white transition-colors",
  paginationDropdown: "absolute left-0 bottom-full mb-1 w-full bg-white border border-[#2e37a4] rounded shadow-lg z-20 overflow-hidden",
  paginationOption: "px-3 py-1.5 text-center text-[13px] cursor-pointer hover:bg-gray-100",
  paginationOptionActive: "bg-[#1864e4] text-white font-medium hover:bg-[#1864e4]",
  pageBtn: "w-8 h-8 flex items-center justify-center rounded border border-gray-200 text-gray-600 hover:bg-gray-50 mx-1 text-[13px] transition-colors",
  pageBtnActive: "w-8 h-8 flex items-center justify-center rounded bg-[#2e37a4] border border-[#2e37a4] text-white mx-1 text-[13px] font-medium shadow-sm",

  // View Page Styles (Cards & Tabs)
  patientHeroCard: "w-full bg-white border border-[#e2e8f0] rounded-sm relative overflow-hidden mb-4",
  infoCard: "bg-white border border-[#e2e8f0] rounded-sm p-5",
  infoCardTitle: "text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2",
  roomCard: "p-3 rounded-lg border border-gray-200 bg-white",
  tabsContainer: "flex items-center gap-7 border-b border-gray-200 mb-6 px-6 pt-4 flex-wrap",
  tabActive: "text-[#2e37a4] border-b-[3px] border-[#2e37a4] pt-1 pb-3 text-[14px] font-semibold cursor-pointer whitespace-nowrap",
  tabInactive: "text-gray-500 pt-1 pb-3 text-[14px] font-medium cursor-pointer hover:text-[#2e37a4] transition-colors whitespace-nowrap",

  // Form Card Styles
  formCard: "border border-gray-200 bg-white rounded-sm",
  formCardHeader: "bg-gray-50 border-b border-gray-200 px-6 py-3",
  formCardTitle: "font-semibold text-gray-800",
  formCardBody: "p-6",

  // Form Context Box
  formContextBox: "bg-gray-50 p-3 rounded-sm border border-gray-200",

  // Modal Styles
  modalOverlay: "fixed inset-0 bg-black/40 flex items-center justify-center z-[100] p-4",
  modalContent: "bg-white rounded-md shadow-2xl overflow-hidden flex flex-col max-h-[90vh]",
  modalHeader: "bg-gray-50 flex items-center justify-between px-6 py-4 border-b border-gray-200",
  modalTitle: "text-lg font-bold text-gray-800",
  modalCloseBtn: "text-gray-900 hover:text-gray-600 transition-colors flex items-center",
  modalBody: "px-6 py-5 overflow-y-auto flex-1",
  modalFooter: "flex justify-end gap-3 px-6 py-5 border-t border-gray-200",

  // Stat Card Styles
  statCard: "p-6 rounded-sm border border-[#e2e8f0] bg-white relative overflow-hidden",
  statCardDecor: "absolute top-0 right-0 w-24 h-24 rounded-bl-full opacity-40",
  statCardContent: "flex justify-between items-start relative z-10",
  statCardTitle: "text-gray-500 text-sm font-semibold mb-1",
  statCardValue: "text-3xl font-bold text-gray-800 tracking-tight",
  statCardIconWrapper: "p-3 rounded-md",
  statCardTrend: "mt-5 flex items-center text-sm relative z-10",
};
