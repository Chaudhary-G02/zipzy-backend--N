const { supabase } = require('../config/supabaseClient');
const Joi = require('joi');

// Validation schemas
const acceptRequestSchema = Joi.object({
  request_id: Joi.string().uuid().required(),
  partner_id: Joi.string().uuid().required()
});

const updateStatusSchema = Joi.object({
  status: Joi.string().valid('pending', 'matched', 'picked_up', 'in_transit', 'delivered', 'cancelled').required(),
  notes: Joi.string().max(500).allow('').optional()
});

class DeliveryService {
  async acceptRequest(requestId, partnerId) {
    // Validate input
    const { error, value } = acceptRequestSchema.validate({ request_id: requestId, partner_id: partnerId });
    if (error) {
      throw new Error(`Validation error: ${error.details[0].message}`);
    }

    try {
      // Check if request exists and is pending
      const { data: request, error: requestError } = await supabase
        .from('requests')
        .select('*')
        .eq('id', requestId)
        .eq('status', 'pending')
        .single();

      if (requestError || !request) {
        throw new Error('Request not found or already taken');
      }

      // Create delivery record
      const { data: delivery, error: deliveryError } = await supabase
        .from('deliveries')
        .insert([{
          request_id: requestId,
          partner_id: partnerId,
          status: 'matched',
          accepted_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (deliveryError) throw deliveryError;

      // Update request status
      const { error: updateError } = await supabase
        .from('requests')
        .update({ 
          status: 'matched',
          updated_at: new Date().toISOString()
        })
        .eq('id', requestId);

      if (updateError) throw updateError;

      // Generate OTPs for pickup and drop
      await this.generateOTPs(delivery.id);

      return { delivery, request };
    } catch (error) {
      console.error('Error accepting request:', error);
      throw error;
    }
  }

  async generateOTPs(deliveryId) {
    const pickupOTP = Math.floor(1000 + Math.random() * 9000).toString();
    const dropOTP = Math.floor(1000 + Math.random() * 9000).toString();

    try {
      const { error } = await supabase
        .from('deliveries')
        .update({
          pickup_otp: pickupOTP,
          drop_otp: dropOTP
        })
        .eq('id', deliveryId);

      if (error) throw error;
      return { pickupOTP, dropOTP };
    } catch (error) {
      console.error('Error generating OTPs:', error);
      throw error;
    }
  }

  async updateDeliveryStatus(deliveryId, status, partnerId, notes = '') {
    // Validate input
    const { error, value } = updateStatusSchema.validate({ status, notes });
    if (error) {
      throw new Error(`Validation error: ${error.details[0].message}`);
    }

    try {
      // Get delivery with request details
      const { data: delivery, error: fetchError } = await supabase
        .from('deliveries')
        .select(`
          *,
          requests (*)
        `)
        .eq('id', deliveryId)
        .eq('partner_id', partnerId)
        .single();

      if (fetchError || !delivery) {
        throw new Error('Delivery not found or unauthorized');
      }

      // Update delivery status
      const updateData = { 
        status,
        updated_at: new Date().toISOString()
      };

      if (status === 'picked_up') {
        updateData.picked_up_at = new Date().toISOString();
      } else if (status === 'delivered') {
        updateData.delivered_at = new Date().toISOString();
      }

      const { data: updatedDelivery, error: updateError } = await supabase
        .from('deliveries')
        .update(updateData)
        .eq('id', deliveryId)
        .select()
        .single();

      if (updateError) throw updateError;

      // Also update request status
      await supabase
        .from('requests')
        .update({ 
          status,
          updated_at: new Date().toISOString()
        })
        .eq('id', delivery.request_id);

      // If delivered, credit partner wallet
      if (status === 'delivered') {
        await this.creditPartnerWallet(delivery.partner_id, delivery.request_id, delivery.requests?.reward || 0);
      }

      return { delivery: updatedDelivery, request: delivery.requests };
    } catch (error) {
      console.error('Error updating delivery status:', error);
      throw error;
    }
  }

  async creditPartnerWallet(partnerId, requestId, amount) {
    try {
      // Get or create wallet
      let { data: wallet, error: walletError } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', partnerId)
        .single();

      if (walletError && walletError.code === 'PGRST116') {
        // Create wallet if it doesn't exist
        const { data: newWallet, error: createError } = await supabase
          .from('wallets')
          .insert([{ user_id: partnerId, balance: 0 }])
          .select()
          .single();

        if (createError) throw createError;
        wallet = newWallet;
      } else if (walletError) {
        throw walletError;
      }

      // Create transaction
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert([{
          user_id: partnerId,
          amount: amount,
          type: 'carrier_payout',
          status: 'completed',
          description: `Payment for delivery ${requestId}`,
          created_at: new Date().toISOString()
        }]);

      if (transactionError) throw transactionError;

      // Update wallet balance
      const newBalance = (parseFloat(wallet.balance) || 0) + amount;
      const { error: updateError } = await supabase
        .from('wallets')
        .update({ 
          balance: newBalance,
          updated_at: new Date().toISOString()
        })
        .eq('id', wallet.id);

      if (updateError) throw updateError;

      return { credited: amount, newBalance };
    } catch (error) {
      console.error('Error crediting partner wallet:', error);
      throw error;
    }
  }

  async getPartnerDeliveries(partnerId) {
    try {
      const { data, error } = await supabase
        .from('deliveries')
        .select(`
          *,
          requests (*)
        `)
        .eq('partner_id', partnerId)
        .order('accepted_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching partner deliveries:', error);
      throw error;
    }
  }

  async getDeliveryById(deliveryId, userId = null) {
    try {
      let query = supabase
        .from('deliveries')
        .select(`
          *,
          requests (*)
        `)
        .eq('id', deliveryId);

      // If userId provided, ensure user is partner or buyer
      if (userId) {
        query = query.or(`partner_id.eq.${userId},requests.buyer_id.eq.${userId}`);
      }

      const { data, error } = await query.single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching delivery:', error);
      throw error;
    }
  }

  async verifyOTP(deliveryId, otp, type) {
    try {
      const { data, error } = await supabase
        .from('deliveries')
        .select('*')
        .eq('id', deliveryId)
        .single();

      if (error) throw error;
      if (!data) throw new Error('Delivery not found');

      const storedOTP = type === 'pickup' ? data.pickup_otp : data.drop_otp;
      
      if (storedOTP === otp) {
        // Clear OTP after successful verification
        const updateData = {};
        if (type === 'pickup') {
          updateData.pickup_otp = null;
          // Update status to picked_up
          updateData.status = 'picked_up';
          updateData.picked_up_at = new Date().toISOString();
        } else if (type === 'drop') {
          updateData.drop_otp = null;
          // Update status to delivered
          updateData.status = 'delivered';
          updateData.delivered_at = new Date().toISOString();
        }

        const { data: updatedDelivery, error: updateError } = await supabase
          .from('deliveries')
          .update(updateData)
          .eq('id', deliveryId)
          .select()
          .single();

        if (updateError) throw updateError;

        // Also update request status
        await supabase
          .from('requests')
          .update({ 
            status: updateData.status,
            updated_at: new Date().toISOString()
          })
          .eq('id', data.request_id);

        // If delivered, credit partner wallet
        if (type === 'drop') {
          await this.creditPartnerWallet(data.partner_id, data.request_id, data.requests?.reward || 0);
        }

        return { success: true, delivery: updatedDelivery };
      } else {
        return { success: false, error: 'Invalid OTP' };
      }
    } catch (error) {
      console.error('Error verifying OTP:', error);
      throw error;
    }
  }

  async updateLocation(deliveryId, partnerId, latitude, longitude) {
    try {
      // Verify delivery belongs to partner
      const { data: delivery, error: verifyError } = await supabase
        .from('deliveries')
        .select('*')
        .eq('id', deliveryId)
        .eq('partner_id', partnerId)
        .single();

      if (verifyError || !delivery) {
        throw new Error('Delivery not found or unauthorized');
      }

      // Insert location tracking
      const { data, error } = await supabase
        .from('partner_locations')
        .insert([{
          partner_id: partnerId,
          delivery_request_id: deliveryId,
          latitude,
          longitude,
          is_online: true,
          updated_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating location:', error);
      throw error;
    }
  }
}

module.exports = new DeliveryService();
