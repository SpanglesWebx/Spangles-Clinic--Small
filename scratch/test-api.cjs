const http = require('http');

const data = JSON.stringify({
  doctorName: "Test Doc API",
  dob: new Date().toISOString(),
  gender: "Male",
  maritalStatus: "Married",
  registrationNo: "12345",
  department: "Cardiology",
  designation: "Surgeon",
  mobile: "0987654321",
  email: "testapi@example.com",
  address: "123 API St",
  username: "testapi" + Date.now(),
  password: "password",
  status: "Active"
});

const options = {
  hostname: '127.0.0.1',
  port: 5000,
  path: '/api/doctors',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const makeRequest = () => {
  return new Promise((resolve) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, body });
      });
    });
    req.write(data);
    req.end();
  });
};

(async () => {
  console.log("Creating first time...");
  const res1 = await makeRequest();
  console.log("Response 1:", res1.statusCode, res1.body);

  console.log("Creating second time...");
  const res2 = await makeRequest();
  console.log("Response 2:", res2.statusCode, res2.body);
})();
