const express = require('express');
const requestService = require('../services/requestService');
const { authenticateUser } = require('../middleware/auth');

const router = express.Router();

// Create a new request
router.post('/', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const requestData = {
      ...req.body,
      buyer_id: userId
    };

    const request = await requestService.createRequest(requestData);
    res.status(201).json({
      success: true,
      data: request,
      message: 'Request created successfully'
    });
  } catch (error) {
    console.error('Create request error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// Get available requests for partners
router.get('/available', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const requests = await requestService.getAvailableRequests(userId);
    res.json({
      success: true,
      data: requests,
      count: requests.length
    });
  } catch (error) {
    console.error('Get available requests error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get user's own requests
router.get('/my', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const requests = await requestService.getUserRequests(userId);
    res.json({
      success: true,
      data: requests,
      count: requests.length
    });
  } catch (error) {
    console.error('Get user requests error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get specific request details
router.get('/:id', async (req, res) => {
  try {
    const userId = req.user?.id;
    const requestId = req.params.id;

    // For now, we'll use a simple approach - in production, add proper authorization
    const { supabase } = require('../config/supabaseClient');
    const { data, error } = await supabase
      .from('requests')
      .select('*')
      .eq('id', requestId)
      .single();

    if (error || !data) {
      return res.status(404).json({
        success: false,
        error: 'Request not found'
      });
    }

    res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Get request error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Update request status
router.patch('/:id/status', async (req, res) => {
  try {
    const userId = req.user?.id;
    const requestId = req.params.id;
    const { status } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const request = await requestService.updateRequestStatus(requestId, status, userId);
    res.json({
      success: true,
      data: request,
      message: 'Request status updated successfully'
    });
  } catch (error) {
    console.error('Update request status error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// Generate OTP for request
router.post('/:id/otp', async (req, res) => {
  try {
    const userId = req.user?.id;
    const requestId = req.params.id;
    const { type } = req.body; // 'pickup' or 'drop'

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!['pickup', 'drop'].includes(type)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid OTP type. Must be "pickup" or "drop"'
      });
    }

    const result = await requestService.generateOTP(requestId, type);
    res.json({
      success: true,
      data: result.data,
      otp: result.otp, // In production, don't return OTP in response
      message: `${type} OTP generated successfully`
    });
  } catch (error) {
    console.error('Generate OTP error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// Verify OTP for request
router.post('/:id/otp/verify', async (req, res) => {
  try {
    const userId = req.user?.id;
    const requestId = req.params.id;
    const { otp, type } = req.body; // 'pickup' or 'drop'

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!['pickup', 'drop'].includes(type)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid OTP type. Must be "pickup" or "drop"'
      });
    }

    const result = await requestService.verifyOTP(requestId, otp, type);
    
    if (result.success) {
      res.json({
        success: true,
        message: `${type} OTP verified successfully`
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
