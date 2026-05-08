PAYMENT PROCESSING SYSTEM DESIGN (HLD + LLD)

----------------------------------------
1. HIGH LEVEL DESIGN (HLD)
----------------------------------------

SYSTEM OVERVIEW:
A backend payment processing system that simulates real-world gateway behavior with:
- Payment lifecycle management
- Retry mechanism
- Idempotency handling
- Concurrency control
- External gateway simulation
- Webhook handling
- Observability

ARCHITECTURE:
Client → API Layer → Service Layer → DB
                             ↓
                      Queue/Worker
                             ↓
                  External Gateway Simulator
                             ↓
                        Webhook Handler

COMPONENTS:

1. API Layer (Node.js + Express)
   - POST /payments → Initiate payment
   - GET /payments/:id → Fetch status
   - POST /webhook → Receive external updates

2. Service Layer
   - PaymentService
   - RetryService
   - IdempotencyService
   - WebhookService

3. Database
   - MongoDB (or PostgreSQL)
   - Stores payment states and metadata

4. Queue (Recommended: BullMQ / Redis)
   - Handles retries & async processing

5. Worker
   - Processes payments
   - Calls external gateway
   - Handles retry logic

6. External Gateway Simulator
   - Random success/failure/delay/timeout

----------------------------------------
2. PAYMENT LIFECYCLE
----------------------------------------

States:
- PENDING → initial state
- PROCESSING → when worker picks it
- SUCCESS → completed
- FAILED → after retries exhausted

FLOW:
1. Client initiates payment
2. Payment stored with idempotency key
3. Job pushed to queue
4. Worker processes payment
5. Calls external gateway
6. Updates status
7. Webhook may override/update state

----------------------------------------
3. LOW LEVEL DESIGN (LLD)
----------------------------------------

DATABASE SCHEMA (Mongo Example):

Payment:
{
  _id: ObjectId,
  amount: Number,
  status: "PENDING | PROCESSING | SUCCESS | FAILED",
  idempotencyKey: String,
  retryCount: Number,
  maxRetries: Number,
  lastAttemptAt: Date,
  createdAt: Date,
  updatedAt: Date
}

Idempotency:
{
  key: String,
  paymentId: ObjectId
}

----------------------------------------
4. CORE DESIGN CONCEPTS
----------------------------------------

IDEMPOTENCY:
- Use Idempotency-Key header
- Store key → payment mapping
- If duplicate request → return existing payment

CONCURRENCY CONTROL:
- Use DB-level locking OR atomic updates
- Example:
  update where status != PROCESSING
- OR Redis distributed lock

RETRY LOGIC:
- Max retries configurable (e.g., 3)
- Exponential backoff:
  delay = base * (2 ^ retryCount)

EXAMPLE:
Retry 1 → 2s
Retry 2 → 4s
Retry 3 → 8s

QUEUE:
- BullMQ with Redis
- Handles delayed retries

----------------------------------------
5. EXTERNAL GATEWAY SIMULATION
----------------------------------------

Simulate:
- 70% success
- 20% failure
- 10% timeout

Random delay: 500ms – 3s

----------------------------------------
6. WEBHOOK HANDLING
----------------------------------------

Challenges handled:
- Duplicate callbacks → ignore using eventId
- Early callbacks → accept only valid transitions
- Conflicting states → define priority:
  SUCCESS > FAILED > PROCESSING

----------------------------------------
7. DATA CONSISTENCY
----------------------------------------

Approach:
- State transitions are controlled
- Only valid transitions allowed
- Use transactions if using SQL
- Ensure idempotent updates

----------------------------------------
8. LOGGING & MONITORING
----------------------------------------

LOGGING:
- Use Winston / Pino

Log:
- Payment creation
- Processing start
- Gateway response
- Retry attempts
- Failures

MONITORING:
- Prometheus + Grafana (optional)
- OR simple metrics logging

TRACK:
- Success rate
- Failure rate
- Retry count
- Processing time

----------------------------------------
9. ERROR HANDLING
----------------------------------------

Handle:
- Timeout → retry
- Gateway failure → retry
- Invalid input → reject
- Duplicate request → return existing

----------------------------------------
10. TESTING STRATEGY
----------------------------------------

Unit Tests:
- Payment creation
- Retry logic
- Idempotency

Integration Tests:
- Full payment flow
- Webhook handling
- Failure scenarios

----------------------------------------
11. BONUS IMPLEMENTATIONS
----------------------------------------

- Circuit Breaker (stop hitting failing gateway)
- Rate Limiting (express-rate-limit)
- API Documentation (Swagger)

----------------------------------------
12. TECH STACK
----------------------------------------

Backend:
- Node.js + Express

Database:
- MongoDB (Mongoose)

Queue:
- BullMQ + Redis

Logging:
- Winston / Pino

Testing:
- Jest + Supertest

----------------------------------------
13. SCALABILITY CONSIDERATIONS
----------------------------------------

- Stateless API servers
- Horizontal scaling
- Queue-based async processing
- DB indexing on:
  - paymentId
  - idempotencyKey

----------------------------------------
END OF DESIGN
----------------------------------------