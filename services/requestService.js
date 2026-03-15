const { supabase } = require('../config/supabaseClient');
const Joi = require('joi');

// Validation schemas
const createRequestSchema = Joi.object({
  buyer_id: Joi.string().uuid().required(),
  item_name: Joi.string().min(1).max(200).required(),
  item_description: Joi.string().min(1).max(1000).required(),
  pickup_address: Joi.string().min(5).required(),
  pickup_city: Joi.string().min(2).required(),
  drop_address: Joi.string().min(5).required(),
  drop_city: Joi.string().min(2).required(),
  drop_phone: Joi.string().min(10).max(15).required(),
  drop_instructions: Joi.string().max(500).allow('').optional(),
  urgency: Joi.string().valid('standard', 'express', 'urgent').default('standard'),
  item_size: Joi.string().valid('small', 'medium', 'large', 'extra_large').default('small'),
  item_value: Joi.number().min(0).optional(),
  reward: Joi.number().min(0).required(),
  platform_fee: Joi.number().min(0).default(0),
  preferred_date: Joi.string().isoDate().allow(null).optional(),
  weight: Joi.number().min(0).allow(null).optional()
});

class RequestService {
  async createRequest(requestData) {
    // Validate input
    const { error, value } = createRequestSchema.validate(requestData);
    if (error) {
      throw new Error(`Validation error: ${error.details[0].message}`);
    }

    try {
      const { data, error } = await supabase
        .from('requests')
        .insert([{
          ...value,
          status: 'pending',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating request:', error);
      throw error;
    }
  }

  async getAvailableRequests(userId) {
    try {
      const { data, error } = await supabase
        .from('requests')
        .select('*')
        .eq('status', 'pending')
        .neq('buyer_id', userId) // Don't show user's own requests
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching available requests:', error);
      throw error;
    }
  }

  async getUserRequests(userId) {
    try {
      const { data, error } = await supabase
        .from('requests')
        .select('*')
        .eq('buyer_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching user requests:', error);
      throw error;
    }
  }

  async updateRequestStatus(requestId, status, userId = null) {
    try {
      let query = supabase
        .from('requests')
        .update({ 
          status, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', requestId);

      // If userId provided, ensure user owns the request
      if (userId) {
        query = query.eq('buyer_id', userId);
      }

      const { data, error } = await query.select().single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating request status:', error);
      throw error;
    }
  }
}

module.exports = new RequestService();
