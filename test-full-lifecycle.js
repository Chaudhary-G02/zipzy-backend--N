// Full End-to-End System Test for Zipzy Delivery Platform
// This script validates the complete delivery lifecycle

const axios = require('axios');

const API_BASE = 'http://localhost:3001/api';
const DEMO_USER_ID = '12345678-1234-1234-1234-123456789012';
const DEMO_PARTNER_ID = '87654321-4321-4321-4321-210987654321';

const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer demo-user-${DEMO_USER_ID}`
};

const partnerHeaders = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer demo-user-${DEMO_PARTNER_ID}`
};

// Test results tracking
const testResults = {
  passed: 0,
  failed: 0,
  tests: []
};

function logTest(testName, passed, details = '') {
  const status = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${status} ${testName}${details ? ': ' + details : ''}`);
  
  testResults.tests.push({ testName, passed, details });
  if (passed) {
    testResults.passed++;
  } else {
    testResults.failed++;
  }
}

async function testHealthCheck() {
  try {
    const response = await axios.get('http://localhost:3001/health');
    logTest('Health Check', response.status === 200, `Server running on port 3001`);
    return true;
  } catch (error) {
    logTest('Health Check', false, 'Server not running');
    return false;
  }
}

async function testRequestCreation() {
  try {
    const requestData = {
      item_name: 'Test Item - iPhone 15 Pro',
      item_description: 'Latest iPhone 15 Pro with 256GB storage for testing',
      pickup_address: 'Apple Store, Bandra West',
      pickup_city: 'Mumbai',
      drop_address: '123 Test Street, Andheri East',
      drop_city: 'Mumbai',
      drop_phone: '9876543210',
      drop_instructions: 'Test delivery instructions',
      reward: 150,
      urgency: 'express',
      item_size: 'small',
      item_value: 120000
    };

    const response = await axios.post(`${API_BASE}/requests`, requestData, { headers });
    
    const success = response.status === 201 && response.data.success;
    logTest('Request Creation', success, `Request ID: ${response.data.data?.id || 'N/A'}`);
    
    return success ? response.data.data : null;
  } catch (error) {
    logTest('Request Creation', false, error.response?.data?.error || error.message);
    return null;
  }
}

async function testPartnerFeed() {
  try {
    const response = await axios.get(`${API_BASE}/requests/available`, { partnerHeaders });
    
    const success = response.status === 200 && response.data.success;
    const count = response.data.data?.length || 0;
    logTest('Partner Feed', success, `Found ${count} available requests`);
    
    return success ? response.data.data : [];
  } catch (error) {
    logTest('Partner Feed', false, error.response?.data?.error || error.message);
    return [];
  }
}

async function testRequestAcceptance(requestId) {
  try {
    const response = await axios.post(`${API_BASE}/deliveries/accept`, 
      { request_id: requestId }, 
      { partnerHeaders }
    );
    
    const success = response.status === 201 && response.data.success;
    logTest('Request Acceptance', success, `Delivery ID: ${response.data.data?.delivery?.id || 'N/A'}`);
    
    return success ? response.data.data : null;
  } catch (error) {
    logTest('Request Acceptance', false, error.response?.data?.error || error.message);
    return null;
  }
}

async function testChatMessaging(deliveryId) {
  try {
    // Send message from user
    const messageData = {
      delivery_id: deliveryId,
      content: 'Test message from user - I\'m ready for pickup!'
    };

    const response = await axios.post(`${API_BASE}/chat/send`, messageData, { headers });
    
    const success = response.status === 201 && response.data.success;
    logTest('Chat Messaging', success, `Message sent successfully`);
    
    return success;
  } catch (error) {
    logTest('Chat Messaging', false, error.response?.data?.error || error.message);
    return false;
  }
}

async function testChatHistory(deliveryId) {
  try {
    const response = await axios.get(`${API_BASE}/chat/${deliveryId}`, { headers });
    
    const success = response.status === 200 && response.data.success;
    const count = response.data.data?.length || 0;
    logTest('Chat History', success, `Retrieved ${count} messages`);
    
    return success;
  } catch (error) {
    logTest('Chat History', false, error.response?.data?.error || error.message);
    return false;
  }
}

async function testDeliveryStatusUpdate(deliveryId) {
  try {
    const response = await axios.patch(`${API_BASE}/deliveries/${deliveryId}/status`, 
      { status: 'picked_up' }, 
      { partnerHeaders }
    );
    
    const success = response.status === 200 && response.data.success;
    logTest('Delivery Status Update', success, `Status updated to picked_up`);
    
    return success;
  } catch (error) {
    logTest('Delivery Status Update', false, error.response?.data?.error || error.message);
    return false;
  }
}

async function testOTPGeneration(deliveryId) {
  try {
    // OTPs are generated automatically when delivery is created
    // We'll test the OTP verification by trying to verify with a dummy OTP
    const response = await axios.post(`${API_BASE}/deliveries/${deliveryId}/otp/verify`, 
      { otp: '1234', type: 'pickup' }, 
      { partnerHeaders }
    );
    
    // This should fail with invalid OTP, but the API should work
    const success = response.status === 400 && !response.data.success;
    logTest('OTP Verification API', success, 'OTP verification endpoint working (expected invalid OTP)');
    
    return success;
  } catch (error) {
    const success = error.response?.status === 400 && !error.response?.data?.success;
    logTest('OTP Verification API', success, 'OTP verification endpoint working (expected invalid OTP)');
    return success;
  }
}

async function testDeliveryCompletion(deliveryId) {
  try {
    const response = await axios.patch(`${API_BASE}/deliveries/${deliveryId}/status`, 
      { status: 'delivered' }, 
      { partnerHeaders }
    );
    
    const success = response.status === 200 && response.data.success;
    logTest('Delivery Completion', success, 'Status updated to delivered');
    
    return success;
  } catch (error) {
    logTest('Delivery Completion', false, error.response?.data?.error || error.message);
    return false;
  }
}

async function testWalletCredit() {
  try {
    const response = await axios.get(`${API_BASE}/wallet/summary`, { partnerHeaders });
    
    const success = response.status === 200 && response.data.success;
    const balance = response.data.data?.balance || 0;
    logTest('Wallet Credit', success, `Partner wallet balance: ₹${balance}`);
    
    return success;
  } catch (error) {
    logTest('Wallet Credit', false, error.response?.data?.error || error.message);
    return false;
  }
}

async function testTransactions() {
  try {
    const response = await axios.get(`${API_BASE}/wallet/transactions`, { partnerHeaders });
    
    const success = response.status === 200 && response.data.success;
    const count = response.data.data?.length || 0;
    logTest('Transaction History', success, `Found ${count} transactions`);
    
    return success;
  } catch (error) {
    logTest('Transaction History', false, error.response?.data?.error || error.message);
    return false;
  }
}

async function testPartnerDeliveries() {
  try {
    const response = await axios.get(`${API_BASE}/deliveries/my`, { partnerHeaders });
    
    const success = response.status === 200 && response.data.success;
    const data = response.data.data;
    const total = data?.total || 0;
    const active = data?.active || 0;
    const completed = data?.completed || 0;
    
    logTest('Partner Deliveries', success, `Total: ${total}, Active: ${active}, Completed: ${completed}`);
    
    return success;
  } catch (error) {
    logTest('Partner Deliveries', false, error.response?.data?.error || error.message);
    return false;
  }
}

async function runFullSystemTest() {
  console.log('🚀 Starting Full End-to-End System Test\n');
  console.log('=' .repeat(60));
  
  // Test 1: Health Check
  const healthOk = await testHealthCheck();
  if (!healthOk) {
    console.log('\n❌ Server not running. Please start the backend server first.');
    console.log('Run: cd nodejs-server && npm run dev');
    return;
  }
  
  console.log('\n📋 Testing Complete Delivery Lifecycle:');
  console.log('-'.repeat(60));
  
  // Test 2: Request Creation
  const request = await testRequestCreation();
  if (!request) {
    console.log('\n❌ Request creation failed. Cannot continue with lifecycle test.');
    return;
  }
  
  // Test 3: Partner Feed
  const availableRequests = await testPartnerFeed();
  
  // Test 4: Request Acceptance
  const delivery = await testRequestAcceptance(request.id);
  if (!delivery) {
    console.log('\n❌ Request acceptance failed. Cannot continue with lifecycle test.');
    return;
  }
  
  const deliveryId = delivery.delivery.id;
  
  // Test 5: Chat System
  await testChatMessaging(deliveryId);
  await testChatHistory(deliveryId);
  
  // Test 6: OTP Verification
  await testOTPGeneration(deliveryId);
  
  // Test 7: Delivery Status Updates
  await testDeliveryStatusUpdate(deliveryId);
  await testDeliveryCompletion(deliveryId);
  
  // Test 8: Wallet System
  await testWalletCredit();
  await testTransactions();
  
  // Test 9: Partner Dashboard
  await testPartnerDeliveries();
  
  // Results Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 TEST RESULTS SUMMARY');
  console.log('='.repeat(60));
  
  console.log(`✅ Passed: ${testResults.passed}`);
  console.log(`❌ Failed: ${testResults.failed}`);
  console.log(`📈 Success Rate: ${((testResults.passed / (testResults.passed + testResults.failed)) * 100).toFixed(1)}%`);
  
  if (testResults.failed > 0) {
    console.log('\n❌ Failed Tests:');
    testResults.tests.filter(t => !t.passed).forEach(test => {
      console.log(`   • ${test.testName}: ${test.details}`);
    });
  }
  
  console.log('\n🎯 SYSTEM STATUS:');
  if (testResults.failed === 0) {
    console.log('🟢 ALL SYSTEMS OPERATIONAL - Full delivery lifecycle working!');
  } else if (testResults.failed <= 2) {
    console.log('🟡 MOSTLY OPERATIONAL - Minor issues detected');
  } else {
    console.log('🔴 SYSTEM ISSUES - Multiple failures detected');
  }
  
  console.log('\n🏁 End-to-End Test Complete!');
}

// Run the test
if (require.main === module) {
  runFullSystemTest().catch(console.error);
}

module.exports = {
  runFullSystemTest,
  testResults
};
