# Payment Processing System

Production-grade payment processing API built with Node.js, Express, MongoDB (Mongoose), BullMQ, and Redis using clean architecture:

- Routes -> Controllers -> Services -> Repositories
- Dedicated worker process for asynchronous processing
- Idempotent payment creation and webhook handling
- Retry with exponential backoff

## Features

- `POST /payments`
  - Accepts `amount`
  - Requires `Idempotency-Key` header
  - Returns existing payment for duplicate idempotency key
- `GET /payments/:id`
  - Fetch payment details and current lifecycle status
- Payment lifecycle states: `PENDING`, `PROCESSING`, `SUCCESS`, `FAILED`
- BullMQ worker that:
  - Claims payment atomically
  - Simulates external gateway success/failure/timeout with random delay
  - Retries timed-out jobs up to 3 attempts using exponential backoff
- `POST /webhook`
  - De-duplicates incoming events using `eventId`
  - Ignores conflicting final-state updates
  - Performs idempotent payment state updates
- Centralized error middleware
- Structured logging via Pino
- Jest tests for payment creation, idempotency, and retry behavior

## Project Structure

```text
src/
  config/
  controllers/
  middlewares/
  models/
  repositories/
  routes/
  services/
  utils/
  workers/
tests/
```

## Prerequisites

- Node.js 18+
- MongoDB
- Redis

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment file:
   ```bash
   cp .env.example .env
   ```
3. Update `.env` values for your environment.

## Run

- Start API server:
  ```bash
  npm run dev
  ```
- Start worker in another terminal:
  ```bash
  npm run worker
  ```

## API Examples

Create payment:

```bash
curl -X POST http://localhost:3000/payments \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: req-123" \
  -d '{"amount": 1299}'
```

Fetch payment:

```bash
curl http://localhost:3000/payments/<payment_id>
```

Webhook:

```bash
curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-1001",
    "paymentId": "<payment_id>",
    "status": "SUCCESS",
    "gatewayReference": "gw_abc_123"
  }'
```

## Test

```bash
npm test
```
