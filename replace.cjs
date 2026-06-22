const fs = require('fs');
const path = 'c:/Users/aslin/OneDrive/Desktop/Folders/Clinic/Clinic-Spangles-Product-Clinic-Frontend/src/pages/HRM/Duty/Staffduty.jsx';
let content = fs.readFileSync(path, 'utf8');

// Replace standard terms
content = content.replace(/NurseDuty/g, 'StaffDuty');
content = content.replace(/Nurseduty/g, 'Staffduty');
content = content.replace(/nurse-duty/g, 'staff-duty');
content = content.replace(/nurseDuty/g, 'staffDuty');
content = content.replace(/clinic_nurse_duty/g, 'clinic_staff_duty');
content = content.replace(/FaUserNurse/g, 'FaUserAlt');

// Variable names
content = content.replace(/nurses/g, 'staffMembers');
content = content.replace(/nurseList/g, 'staffList');
content = content.replace(/activeNurses/g, 'activeStaff');
content = content.replace(/eligibleNurses/g, 'eligibleStaff');
content = content.replace(/usedNursesToday/g, 'usedStaffToday');
content = content.replace(/absentNurses/g, 'absentStaff');

content = content.replace(/nurseName/g, 'staffName');
content = content.replace(/nurseId/g, 'staffId');

// The nurse API
content = content.replace(/\/api\/nurses\?sort=newest/g, '/api/hrm/staff');
// Replace API endpoints for units and roles to use hrm equivalents
content = content.replace(/\/api\/units/g, '/api/hrm-departments');
content = content.replace(/\/api\/roles/g, '/api/hrm-designations');

// The HRM staff object uses 'name' not 'staffName' from the API
content = content.replace(/a\.nurseName \|\| ""/g, 'a.staffName || ""');

// For sorting, the original API returns 'name' instead of 'nurseName'
// We need to map the HRM staff 'name' to 'staffName' when loading.
content = content.replace(/setNurses\(mergeDutyNurses\(Array\.isArray\(data\) \? data : \[\]\)\);/g, 
  `const mapped = (Array.isArray(data) ? data : []).map(s => ({ ...s, staffName: s.name || s.staffName, roleId: s.designation || s.roleId, role: s.designation || s.role }));
  setStaffMembers(mergeDutyNurses(mapped));`);
  
// Fix UI texts
content = content.replace(/Nurse Allocation/g, 'Staff Allocation');
content = content.replace(/Nurse/g, 'Staff');
content = content.replace(/nurse/g, 'staff');

// Fix the import for FaUserAlt
content = content.replace(/FaUserAlt/g, 'FaUserTie');
content = content.replace(/import { FaTimes, FaUserTie, FaPlus } from "react-icons\/fa";/, 'import { FaTimes, FaUserTie, FaPlus } from "react-icons/fa";');

fs.writeFileSync(path, content, 'utf8');
console.log('Replacement complete.');
