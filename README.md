# Zipzy Backend API

A minimal Node.js backend for the Zipzy delivery platform that supports the existing React frontend.

## Features

- **Request Management**: Create, view, and manage delivery requests
- **Delivery Management**: Accept requests, update status, track location
- **Real-time Chat**: Send/receive messages between users and partners
- **Wallet System**: Handle payments, escrow, and transactions
- **OTP Verification**: Secure pickup and drop verification
- **Authentication**: Simple demo authentication system

## Quick Start

### 1. Install Dependencies

```bash
cd nodejs-server
npm install
```

### 2. Environment Setup

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Edit `.env` with your Supabase credentials:

```env
# Supabase Configuration
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Server Configuration
PORT=3001
NODE_ENV=development

# CORS Configuration
FRONTEND_URL=http://localhost:5173
```

### 3. Start Server

```bash
# Development
npm run dev

# Production
npm start
```

Server will start at `http://localhost:3001`

## API Endpoints

### Authentication

For demo purposes, use this format:
```
Authorization: Bearer demo-user-<user-id>
```

Example:
```
Authorization: Bearer demo-user-12345678-1234-1234-1234-123456789012
```

### Requests API

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/requests` | Create new request |
| GET | `/api/requests/available` | Get available requests for partners |
| GET | `/api/requests/my` | Get user's own requests |
| GET | `/api/requests/:id` | Get specific request details |
| PATCH | `/api/requests/:id/status` | Update request status |
| POST | `/api/requests/:id/otp` | Generate OTP for request |
| POST | `/api/requests/:id/otp/verify` | Verify OTP for request |

### Deliveries API

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/deliveries/accept` | Accept a request (create delivery) |
| PATCH | `/api/deliveries/:id/status` | Update delivery status |
| GET | `/api/deliveries/my` | Get partner's deliveries |
| GET | `/api/deliveries/:id` | Get specific delivery details |
| POST | `/api/deliveries/:id/location` | Update partner location |
| GET | `/api/deliveries/:id/tracking` | Get delivery tracking history |
| PATCH | `/api/deliveries/:id/cancel` | Cancel delivery |

### Chat API

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/chat/send` | Send message |
| GET | `/api/chat/:deliveryId` | Get chat history for delivery |
| POST | `/api/chat/:deliveryId/read` | Mark messages as read |
| GET | `/api/chat/unread/count` | Get unread message count |
| DELETE | `/api/chat/:messageId` | Delete message |
| GET | `/api/chat/` | Get all conversations for user |

### Wallet API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/wallet/` | Get wallet details |
| GET | `/api/wallet/summary` | Get wallet summary with transactions |
| GET | `/api/wallet/transactions` | Get transaction history |
| POST | `/api/wallet/credit` | Credit wallet (add money) |
| POST | `/api/wallet/debit` | Credit wallet (withdraw money) |
| POST | `/api/wallet/escrow/hold` | Hold escrow for delivery |
| POST | `/api/wallet/escrow/release` | Release escrow to partner |
| POST | `/api/wallet/escrow/refund` | Refund escrow to buyer |
| POST | `/api/wallet/add` | Add money to wallet (demo) |
| POST | `/api/wallet/withdraw` | Withdraw money from wallet (demo) |

## Example API Calls

### Create a Request

```bash
curl -X POST http://localhost:3001/api/requests \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer demo-user-12345678-1234-1234-1234-123456789012" \
  -d '{
    "item_name": "iPhone 15 Pro",
    "item_description": "Latest iPhone 15 Pro with 256GB storage",
    "pickup_address": "Apple Store, Bandra",
    "pickup_city": "Mumbai",
    "drop_address": "123 Main Street, Andheri",
    "drop_city": "Mumbai",
    "drop_phone": "9876543210",
    "reward": 150,
    "urgency": "express"
  }'
```

### Get Available Requests

```bash
curl -X GET http://localhost:3001/api/requests/available \
  -H "Authorization: Bearer demo-user-12345678-1234-1234-1234-123456789012"
```

### Accept a Request

```bash
curl -X POST http://localhost:3001/api/deliveries/accept \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer demo-user-87654321-4321-4321-4321-210987654321" \
  -d '{
    "request_id": "request-uuid-here"
  }'
```

### Send Message

```bash
curl -X POST http://localhost:3001/api/chat/send \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer demo-user-12345678-1234-1234-1234-123456789012" \
  -d '{
    "delivery_id": "delivery-uuid-here",
    "content": "I'm on my way to pickup your item!"
  }'
```

## Database Schema Compatibility

The backend is designed to work with the existing Supabase schema:

- `users` - User profiles
- `requests` - Delivery requests
- `deliveries` - Delivery assignments
- `messages` - Chat messages
- `wallets` - User wallets
- `transactions` - Financial transactions
- `partner_locations` - Location tracking
- `escrow_holds` - Escrow management
- `notifications` - User notifications

## Frontend Integration

The backend supports the existing frontend flows:

1. **Request Creation**: Frontend → `POST /api/requests`
2. **Partner Dashboard**: Frontend → `GET /api/requests/available`
3. **Accept Request**: Frontend → `POST /api/deliveries/accept`
4. **Chat**: Frontend → `POST /api/chat/send`
5. **Status Updates**: Frontend → `PATCH /api/deliveries/:id/status`
6. **Wallet Operations**: Frontend → `/api/wallet/*`

## Development Notes

- **Authentication**: Simple demo auth for development. In production, implement proper JWT verification.
- **Validation**: Input validation using Joi schemas
- **Error Handling**: Centralized error handling with proper HTTP status codes
- **Rate Limiting**: Basic rate limiting to prevent abuse
- **Logging**: Request logging for debugging
- **Environment**: Environment-based configuration

## Production Considerations

For production deployment:

1. **Authentication**: Implement proper JWT verification with refresh tokens
2. **Security**: Add input sanitization, SQL injection prevention
3. **Rate Limiting**: Implement more sophisticated rate limiting
4. **Monitoring**: Add application monitoring and alerting
5. **Database**: Implement connection pooling and query optimization
6. **Caching**: Add Redis caching for frequently accessed data
7. **Testing**: Add comprehensive unit and integration tests
8. **Documentation**: Use OpenAPI/Swagger for API documentation

## Health Check

Check server status:
```bash
curl http://localhost:3001/health
```

## API Documentation

Full API documentation available at:
```bash
curl http://localhost:3001/api
```

## Support

For issues or questions:
1. Check the server logs for error messages
2. Verify Supabase connection and credentials
3. Ensure database schema matches expected structure
4. Check CORS configuration for frontend access
