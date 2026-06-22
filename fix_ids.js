const fs = require('fs');
let content = fs.readFileSync('src/pages/Billing/Billing.jsx', 'utf8');

content = content.replace(
  'const visitId = `PAY-${Math.floor(10000 + Math.random() * 90000)}`;',
  'const visitId = `PAY-${Math.floor(100000 + Math.random() * 900000)}`;'
);

content = content.replace(
  'const labOrderId = `LAB-ORD-${Math.floor(10000 + Math.random() * 90000)}`;',
  'const baseOrderNum = String(Math.floor(Math.random() * 1000)).padStart(3, "0");\n      const labOrderId = `ORD-${baseOrderNum}-LAB`;'
);

content = content.replace(
  'const scanOrderId = `SCAN-ORD-${Math.floor(10000 + Math.random() * 90000)}`;',
  'const scanOrderId = `ORD-${baseOrderNum}-SCAN`;'
);

fs.writeFileSync('src/pages/Billing/Billing.jsx', content);
