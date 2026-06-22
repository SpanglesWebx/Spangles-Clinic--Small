const fs = require('fs');
const path = require('path');

const files = [
  'src/pages/Room Booking/RoomBooking.jsx',
  'src/pages/Room Booking/Allot Room.jsx'
];

const replacements = [
  // Page Container
  {
    regex: /className="min-h-screen bg-\[\#f5f7fb\] p-8( md:p-12)?"/g,
    replace: 'className={theme.pageContainer}'
  },
  {
    regex: /className="min-h-screen bg-\[\#f5f7fb\] p-4 sm:p-8"/g,
    replace: 'className={theme.pageContainer}'
  },
  // Form Inputs
  {
    regex: /className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-1 focus:ring-black outline-none transition-all font-medium"/g,
    replace: 'className={theme.formInputGray}'
  },
  {
    regex: /className="w-full px-4 py-2 rounded-lg border border-amber-200 focus:ring-1 focus:ring-black outline-none font-medium bg-white"/g,
    replace: 'className={theme.formInputGray}'
  },
  {
    regex: /className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-black outline-none font-medium bg-white"/g,
    replace: 'className={theme.formInputGray}'
  },
  {
    regex: /className="w-full px-4 py-2 rounded-lg border border-blue-200 focus:ring-1 focus:ring-black outline-none font-semibold text-gray-700 bg-white"/g,
    replace: 'className={theme.formInputGray}'
  },
  {
    regex: /className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-1 focus:ring-black outline-none font-semibold text-gray-800 bg-gray-50 appearance-none cursor-pointer"/g,
    replace: 'className={theme.formInputGray}'
  },
  // Form Labels
  {
    regex: /className="block text-sm font-semibold text-gray-600 mb-2"/g,
    replace: 'className={theme.formLabel}'
  },
  {
    regex: /className="block text-xs font-bold text-amber-800 uppercase mb-2"/g,
    replace: 'className={theme.formLabel}'
  },
  {
    regex: /className="block text-xs font-bold text-gray-600 uppercase mb-2"/g,
    replace: 'className={theme.formLabel}'
  },
  {
    regex: /className="block text-xs font-bold text-blue-800 uppercase mb-2"/g,
    replace: 'className={theme.formLabel}'
  },
  // Buttons
  {
    regex: /className={`w-full py-4 text-white rounded-xl font-bold text-lg shadow-lg transition-all active:scale-\[0\.98\] \$\{actionType === 'Booking' \? 'bg-black hover:bg-gray-900 shadow-gray-200' : 'bg-black hover:bg-gray-900 shadow-gray-200'\n\s*\}`}/g,
    replace: 'className={theme.btnPrimary}'
  },
  {
    regex: /className="w-full py-3 bg-black hover:bg-gray-900 text-white rounded-xl font-bold transition-all mt-2"/g,
    replace: 'className={theme.btnPrimary}'
  },
  {
    regex: /className="px-6 py-2\.5 bg-black text-white text-sm font-bold rounded-xl shadow-lg hover:bg-gray-900 transition-all active:scale-95"/g,
    replace: 'className={theme.btnPrimary}'
  },
  {
    regex: /className="px-6 py-2\.5 bg-white border border-gray-200 text-gray-700 text-sm font-bold rounded-xl hover:bg-gray-50 transition-all"/g,
    replace: 'className={theme.btnCancel}'
  },
  {
    regex: /className="px-6 py-2 bg-black text-white rounded-xl font-bold text-sm shadow-md hover:bg-gray-900 transition-all"/g,
    replace: 'className={theme.btnPrimary}'
  },
  {
    regex: /className="px-6 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-50 transition-all"/g,
    replace: 'className={theme.btnCancel}'
  },
  // Add missing imports
  {
    regex: /import React(.*?)from ['"]react['"];/g,
    replace: 'import React$1from "react";\nimport { theme } from "../../styles/theme";'
  }
];

files.forEach(file => {
  const fullPath = path.join('c:/Users/aslin/OneDrive/Desktop/Folders/Clinic/Clinic-Spangles-Product-Clinic-Frontend', file);
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf8');
    
    // Check if theme is already imported
    if (content.includes('import { theme }')) {
      // Remove the import from replacements if it exists
      replacements[replacements.length - 1].replace = 'import React$1from "react";';
    }

    replacements.forEach(r => {
      content = content.replace(r.regex, r.replace);
    });
    
    // Specific custom replacements for RoomBooking
    content = content.replace(/className="flex-1 py-3 bg-white border border-gray-200 text-gray-600 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-gray-100 transition-all"/g, 'className={theme.btnCancel}');
    content = content.replace(/className="flex-1 py-3 bg-rose-500 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-rose-100 hover:bg-rose-600 transition-all"/g, 'className={theme.btnPrimary}');
    content = content.replace(/className="w-full mt-3 py-2 bg-white border border-blue-200 text-\[\#2e37a4\] rounded-lg text-xs font-bold hover:bg-blue-50 transition-colors shadow-sm"/g, 'className={theme.btnOutline}');
    content = content.replace(/className="w-full py-2 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-50 transition-colors"/g, 'className={theme.btnOutline}');

    fs.writeFileSync(fullPath, content);
    console.log(`Updated ${file}`);
  }
});
