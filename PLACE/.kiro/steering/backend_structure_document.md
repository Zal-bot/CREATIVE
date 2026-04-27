---
inclusion: manual
---
# Backend Structure Document

## Database Schema
- Tables and Relationships
- Constraints and Validations
- Indexes and Performance Optimizations

## API Structure
### Authentication Endpoints
- `/auth/signup`
- `/auth/login`
- `/auth/reset-password`

### Job Management
- `/jobs/create`
- `/jobs/update`
- `/jobs/list`
- `/jobs/search`

### Application Management
- `/applications/submit`
- `/applications/list`
- `/applications/status`

### Payment Integration
- `/payments/create-order`
- `/payments/verify`
- `/payments/webhook`

### Chat System
- `/chats/list`
- `/chats/messages`
- `/chats/send`

## Security Implementation
- Row Level Security (RLS)
- Authentication Flow
- Authorization Rules
- Data Validation

## Edge Functions
- Function Structure
- Error Handling
- Input Validation
- Response Format

## Real-time Features
- WebSocket Connections
- Event Handling
- State Synchronization

## Storage
- File Upload Rules
- Access Control
- CDN Integration
