# API Documentation (cURL Reference)

Base URL:

```bash
http://localhost:3000
```

---

## 1) Health Check

```bash
curl -X GET http://localhost:3000/health
```

---

## 2) Create Payment (`POST /payments`)

Headers:
- `Content-Type: application/json`
- `Idempotency-Key: <unique_key>`

### 2.1 Create new payment

```bash
curl -X POST http://localhost:3000/payments \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: pay-req-1001" \
  -d '{"amount": 1299}'
```

### 2.2 Idempotent retry with same key (returns same payment)

```bash
curl -X POST http://localhost:3000/payments \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: pay-req-1001" \
  -d '{"amount": 1299}'
```

### 2.3 Validation error: missing idempotency key

```bash
curl -X POST http://localhost:3000/payments \
  -H "Content-Type: application/json" \
  -d '{"amount": 1299}'
```

### 2.4 Validation error: invalid amount

```bash
curl -X POST http://localhost:3000/payments \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: pay-req-invalid-1" \
  -d '{"amount": 0}'
```

---

## 3) Get Payment by ID (`GET /payments/:id`)

Replace `<payment_id>` with the payment `_id` returned from create payment API.

```bash
curl -X GET http://localhost:3000/payments/<payment_id>
```

### 3.1 Not found case

```bash
curl -X GET http://localhost:3000/payments/64f000000000000000000000
```

---

## 4) Webhook Handling (`POST /webhook`)

Headers:
- `Content-Type: application/json`

Replace `<payment_id>` with a real payment id.

### 4.1 Webhook success callback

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

### 4.2 Webhook failed callback

```bash
curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-1002",
    "paymentId": "<payment_id>",
    "status": "FAILED",
    "reason": "Insufficient funds"
  }'
```

### 4.3 Webhook processing status callback

```bash
curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-1003",
    "paymentId": "<payment_id>",
    "status": "PROCESSING"
  }'
```

### 4.4 Duplicate webhook event (same `eventId`)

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

### 4.5 Validation error: unsupported status

```bash
curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-1004",
    "paymentId": "<payment_id>",
    "status": "UNKNOWN_STATUS"
  }'
```

### 4.6 Validation error: missing required fields

```bash
curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-1005",
    "status": "SUCCESS"
  }'
```

---

## Notes

- Run API server:
  ```bash
  npm run dev
  ```
- Run worker in a separate terminal:
  ```bash
  npm run worker
  ```
- `POST /payments` creates `PENDING` payments; worker/webhook updates final status asynchronously.
