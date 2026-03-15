// Simple API test script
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

// Test functions
async function testHealthCheck() {
  try {
    const response = await axios.get('http://localhost:3001/health');
    console.log('✅ Health Check:', response.data);
  } catch (error) {
    console.error('❌ Health Check failed:', error.message);
  }
}

async function testCreateRequest() {
  try {
    const requestData = {
      item_name: 'iPhone 15 Pro',
      item_description: 'Latest iPhone 15 Pro with 256GB storage in Natural Titanium',
      pickup_address: 'Apple Store, Bandra West',
      pickup_city: 'Mumbai',
      drop_address: '123 Main Street, Andheri East',
      drop_city: 'Mumbai',
      drop_phone: '9876543210',
      drop_instructions: 'Ring doorbell and leave with security',
      reward: 150,
      urgency: 'express',
      item_size: 'small',
      item_value: 120000
    };

    const response = await axios.post(`${API_BASE}/requests`, requestData, { headers });
    console.log('✅ Create Request:', response.data);
    return response.data.data;
  } catch (error) {
    console.error('❌ Create Request failed:', error.response?.data || error.message);
    return null;
  }
}

async function testGetAvailableRequests() {
  try {
    const response = await axios.get(`${API_BASE}/requests/available`, { headers: partnerHeaders });
    console.log('✅ Get Available Requests:', response.data);
    return response.data.data;
  } catch (error) {
    console.error('❌ Get Available Requests failed:', error.response?.data || error.message);
    return [];
  }
}

async function testAcceptRequest(requestId) {
  try {
    const response = await axios.post(`${API_BASE}/deliveries/accept`, 
      { request_id: requestId }, 
      { headers: partnerHeaders }
    );
    console.log('✅ Accept Request:', response.data);
    return response.data.data;
  } catch (error) {
    console.error('❌ Accept Request failed:', error.response?.data || error.message);
    return null;
  }
}

async function testUpdateDeliveryStatus(deliveryId) {
  try {
    const response = await axios.patch(`${API_BASE}/deliveries/${deliveryId}/status`, 
      { status: 'picked_up' }, 
      { headers: partnerHeaders }
    );
    console.log('✅ Update Delivery Status:', response.data);
    return response.data.data;
  } catch (error) {
    console.error('❌ Update Delivery Status failed:', error.response?.data || error.message);
    return null;
  }
}

async function testSendMessage(deliveryId) {
  try {
    const response = await axios.post(`${API_BASE}/chat/send`, 
      { 
        delivery_id: deliveryId,
        content: 'I\'m on my way to pickup your item! Should be there in 15 minutes.'
      }, 
      { headers }
    );
    console.log('✅ Send Message:', response.data);
    return response.data.data;
  } catch (error) {
    console.error('❌ Send Message failed:', error.response?.data || error.message);
    return null;
  }
}

async function testGetChatHistory(deliveryId) {
  try {
    const response = await axios.get(`${API_BASE}/chat/${deliveryId}`, { headers });
    console.log('✅ Get Chat History:', response.data);
    return response.data.data;
  } catch (error) {
    console.error('❌ Get Chat History failed:', error.response?.data || error.message);
    return [];
  }
}

async function testWalletOperations() {
  try {
    // Add money to wallet
    const creditResponse = await axios.post(`${API_BASE}/wallet/add`, 
      { amount: 1000 }, 
      { headers }
    );
    console.log('✅ Add Money to Wallet:', creditResponse.data);

    // Get wallet summary
    const summaryResponse = await axios.get(`${API_BASE}/wallet/summary`, { headers });
    console.log('✅ Get Wallet Summary:', summaryResponse.data);

    return summaryResponse.data.data;
  } catch (error) {
    console.error('❌ Wallet Operations failed:', error.response?.data || error.message);
    return null;
  }
}

async function testOTPGeneration(requestId) {
  try {
    const response = await axios.post(`${API_BASE}/requests/${requestId}/otp`, 
      { type: 'pickup' }, 
      { headers }
    );
    console.log('✅ Generate OTP:', response.data);
    return response.data.otp;
  } catch (error) {
    console.error('❌ Generate OTP failed:', error.response?.data || error.message);
    return null;
  }
}

async function testOTPVerification(requestId, otp) {
  try {
    const response = await axios.post(`${API_BASE}/requests/${requestId}/otp/verify`, 
      { otp, type: 'pickup' }, 
      { headers }
    );
    console.log('✅ Verify OTP:', response.data);
    return response.data.success;
  } catch (error) {
    console.error('❌ Verify OTP failed:', error.response?.data || error.message);
    return false;
  }
}

// Main test runner
async function runTests() {
  console.log('🚀 Starting Zipzy Backend API Tests\n');

  // Test health check
  await testHealthCheck();
  console.log('');

  // Test wallet operations
  await testWalletOperations();
  console.log('');

  // Test request creation
  const request = await testCreateRequest();
  if (!request) {
    console.log('❌ Cannot continue tests without a valid request');
    return;
  }
  console.log('');

  // Test getting available requests
  const availableRequests = await testGetAvailableRequests();
  console.log('');

  // Test accepting request (if available)
  if (availableRequests.length > 0) {
    const testRequest = availableRequests[0];
    const delivery = await testAcceptRequest(testRequest.id);
    
    if (delivery) {
      console.log('');
      
      // Test delivery status update
      await testUpdateDeliveryStatus(delivery.delivery.id);
      console.log('');
      
      // Test messaging
      await testSendMessage(delivery.delivery.id);
      console.log('');
      
      // Test chat history
      await testGetChatHistory(delivery.delivery.id);
      console.log('');
    }
  }

  // Test OTP operations
  const otp = await testOTPGeneration(request.id);
  if (otp) {
    console.log('');
    await testOTPVerification(request.id, otp);
    console.log('');
  }

  console.log('🏁 API Tests Complete!');
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = {
  testHealthCheck,
  testCreateRequest,
  testGetAvailableRequests,
  testAcceptRequest,
  testUpdateDeliveryStatus,
  testSendMessage,
  testGetChatHistory,
  testWalletOperations,
  testOTPGeneration,
  testOTPVerification,
  runTests
};
