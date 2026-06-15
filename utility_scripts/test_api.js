import fetch from 'node-fetch';

const API = 'http://localhost:5000'; // Assuming backend is on 5000

async function testDesignationAPI() {
    try {
        console.log('--- Testing GET /api/doctor-designations ---');
        const getRes = await fetch(`${API}/api/doctor-designations`);
        const getData = await getRes.json();
        console.log('GET Status:', getRes.status);
        console.log('GET Data:', getData);

        console.log('\n--- Testing POST /api/doctor-designations ---');
        const postRes = await fetch(`${API}/api/doctor-designations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Test Designation ' + Date.now() })
        });
        const postData = await postRes.json();
        console.log('POST Status:', postRes.status);
        console.log('POST Data:', postData);

        if (postRes.ok) {
            console.log('\n--- Verifying GET again ---');
            const verifyRes = await fetch(`${API}/api/doctor-designations`);
            const verifyData = await verifyRes.json();
            console.log('Verify Data Length:', verifyData.length);
        }
    } catch (err) {
        console.error('API Test Error:', err);
    }
}

testDesignationAPI();
