const express = require('express');
const deliveryService = require('../services/deliveryService');
const { authenticateUser } = require('../middleware/auth');

const router = express.Router();

// Accept a request (create delivery)
router.post('/accept', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { request_id } = req.body;
    if (!request_id) {
      return res.status(400).json({
        success: false,
        error: 'Request ID is required'
      });
    }

    const result = await deliveryService.acceptRequest(request_id, userId);
    res.status(201).json({
      success: true,
      data: result,
      message: 'Request accepted successfully'
    });
  } catch (error) {
    console.error('Accept request error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// Update delivery status
router.patch('/:id/status', async (req, res) => {
  try {
    const userId = req.user?.id;
    const deliveryId = req.params.id;
    const { status, notes } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const result = await deliveryService.updateDeliveryStatus(deliveryId, status, userId, notes);
    res.json({
      success: true,
      data: result,
      message: 'Delivery status updated successfully'
    });
  } catch (error) {
    console.error('Update delivery status error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// Get partner's deliveries
router.get('/my', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const deliveries = await deliveryService.getPartnerDeliveries(userId);
    
    // Separate active and completed deliveries
    const activeDeliveries = deliveries.filter(
      d => !['delivered', 'cancelled'].includes(d.status || '')
    );
    const completedDeliveries = deliveries.filter(
      d => ['delivered', 'cancelled'].includes(d.status || '')
    );

    res.json({
      success: true,
      data: {
        deliveries,
        activeDeliveries,
        completedDeliveries,
        total: deliveries.length,
        active: activeDeliveries.length,
        completed: completedDeliveries.length
      }
    });
  } catch (error) {
    console.error('Get partner deliveries error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get specific delivery details
router.get('/:id', async (req, res) => {
  try {
    const userId = req.user?.id;
    const deliveryId = req.params.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const delivery = await deliveryService.getDeliveryById(deliveryId, userId);
    
    if (!delivery) {
      return res.status(404).json({
        success: false,
        error: 'Delivery not found or unauthorized'
      });
    }

    res.json({
      success: true,
      data: delivery
    });
  } catch (error) {
    console.error('Get delivery error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Update partner location (for tracking)
router.post('/:id/location', async (req, res) => {
  try {
    const userId = req.user?.id;
    const deliveryId = req.params.id;
    const { latitude, longitude } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        error: 'Latitude and longitude are required'
      });
    }

    const location = await deliveryService.updateLocation(deliveryId, userId, latitude, longitude);
    res.status(201).json({
      success: true,
      data: location,
      message: 'Location updated successfully'
    });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// Get delivery tracking history
router.get('/:id/tracking', async (req, res) => {
  try {
    const userId = req.user?.id;
    const deliveryId = req.params.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Verify delivery access
    const delivery = await deliveryService.getDeliveryById(deliveryId, userId);
    if (!delivery) {
      return res.status(404).json({
        success: false,
        error: 'Delivery not found or unauthorized'
      });
    }

    // Get location history
    const { supabase } = require('../config/supabaseClient');
    const { data, error } = await supabase
      .from('partner_locations')
      .select('*')
      .eq('delivery_request_id', deliveryId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({
      success: true,
      data: data || [],
      count: data?.length || 0
    });
  } catch (error) {
    console.error('Get tracking error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Verify OTP for delivery
router.post('/:id/otp/verify', async (req, res) => {
  try {
    const userId = req.user?.id;
    const deliveryId = req.params.id;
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

    const result = await deliveryService.verifyOTP(deliveryId, otp, type);
    
    if (result.success) {
      res.json({
        success: true,
        data: result.delivery,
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

// Cancel delivery
router.patch('/:id/cancel', async (req, res) => {
  try {
    const userId = req.user?.id;
    const deliveryId = req.params.id;
    const { reason } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const result = await deliveryService.updateDeliveryStatus(deliveryId, 'cancelled', userId, reason);
    res.json({
      success: true,
      data: result,
      message: 'Delivery cancelled successfully'
    });
  } catch (error) {
    console.error('Cancel delivery error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
