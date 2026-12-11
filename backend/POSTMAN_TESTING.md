# BusCare AI — Postman API Testing Guide

Base URL (Local Development):

```
http://localhost:5000
```

## Postman Header Configuration

For all `POST` endpoints sending JSON payloads, configure the **Headers** tab in Postman:

| Key | Value |
| --- | --- |
| `Content-Type` | `application/json` |

In the **Body** tab, select **raw** and choose **JSON** from the format dropdown.

*(Note: If you also want user-specific booking verification from MongoDB or admin-only access control, include `Authorization: Bearer <JWT_TOKEN>` after logging in via `POST /api/auth/login`.)*

---

## 1. AI Health Check

Check whether the AI service, embedding configuration, Pinecone index, and FAQ knowledge base are ready.

- **Method:** `GET`
- **URL:** `http://localhost:5000/api/ai/health`
- **Headers:** None required

### Expected Response (`200 OK`)

```json
{
  "success": true,
  "status": "healthy",
  "service": "BusCare AI RAG Service",
  "configured": {
    "llm": true,
    "embeddings": true,
    "pinecone": true
  },
  "models": {
    "chatModel": "gpt-4o-mini",
    "embeddingModel": "text-embedding-3-small"
  },
  "pineconeIndex": "buscare-faqs",
  "knowledgeBaseRecords": 30,
  "timestamp": "2026-12-11T10:00:00.000Z"
}
```

---

## 2. Ingest FAQ Data into Pinecone

Reads all 30 Indian bus travel FAQ records from `backend/src/data.js`, generates embeddings in batches, and upserts them into Pinecone using deterministic IDs (`bus-faq-001` to `bus-faq-030`) to prevent duplicates.

- **Method:** `POST`
- **URL:** `http://localhost:5000/api/ai/ingest-faq`
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**

```json
{}
```

### Expected Response (`200 OK`)

```json
{
  "success": true,
  "message": "FAQ data successfully ingested into Pinecone",
  "totalRecords": 30,
  "upsertedCount": 30
}
```

---

## 3. Ask AI Customer Support (RAG)

Embeds the passenger's question, searches Pinecone for the top 3 matching FAQ documents, builds a grounded RAG prompt, and returns a natural-language answer with FAQ sources and confidence score.

- **Method:** `POST`
- **URL:** `http://localhost:5000/api/ai/ask`
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**

```json
{
  "question": "Can I get a refund if I cancel my bus ticket?",
  "userId": "USER001"
}
```

### Expected Response (`200 OK`)

```json
{
  "success": true,
  "question": "Can I get a refund if I cancel my bus ticket?",
  "answer": "Yes, partial or full refunds apply depending on when you cancel before departure: 90% refund when cancelled 24+ hours ahead, 75% between 12 and 24 hours prior, and 50% between 2 and 12 hours prior. Tickets cancelled within 2 hours of departure or marked No-Show are non-refundable.",
  "sources": [
    {
      "id": "bus-faq-003",
      "faqId": "bus-faq-003",
      "question": "Can I get a refund if I cancel my bus ticket?",
      "category": "Ticket refund policies",
      "score": 0.94
    }
  ],
  "confidence": 0.94,
  "matchedCount": 3,
  "recommendTicket": false,
  "bookingContext": null
}
```

### Validation Error Example (`400 Bad Request`)

Sending `{ "userId": "USER001" }` or `{ "question": "" }`:

```json
{
  "success": false,
  "message": "Question is required",
  "errors": [
    {
      "field": "question",
      "message": "Question is required"
    }
  ]
}
```

---

## 4. Sample Questions for Postman Testing

Copy any of the JSON bodies below into `POST http://localhost:5000/api/ai/ask`:

### Bus Timings
```json
{
  "question": "What are the usual bus timings for Chennai to Coimbatore and Coimbatore to Bangalore routes?",
  "userId": "USER001"
}
```

### Seat Availability
```json
{
  "question": "How can I check real-time seat availability before booking a bus?",
  "userId": "USER001"
}
```

### Ticket Cancellation
```json
{
  "question": "How can I cancel my bus ticket?",
  "userId": "USER001"
}
```

### Payment Failure
```json
{
  "question": "My payment was deducted from my bank account, but my ticket was not generated. What should I do?",
  "userId": "USER001"
}
```

### Live Bus Tracking
```json
{
  "question": "How can I track my bus live location before boarding?",
  "userId": "USER001"
}
```

### Lost Luggage
```json
{
  "question": "I left my bag on the Chennai to Madurai bus. How can I recover my lost luggage?",
  "userId": "USER001"
}
```


---

## 5. Redis Cache Status & Clear Cache

### Check Redis Cache Status
- **Method:** `GET`
- **URL:** `http://localhost:5000/api/cache/status`

```json
{
  "success": true,
  "connected": true,
  "status": "Redis Cached",
  "endpoint": "localhost:6379",
  "lastError": null,
  "totalCachedKeys": 2,
  "ticketCacheKeys": 1,
  "aiCacheKeys": 1
}
```

### Clear Redis Cache
- **Method:** `POST` (or `DELETE`)
- **URL:** `http://localhost:5000/api/cache/clear`
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**

```json
{
  "scope": "all"
}
```
*(Valid scopes: `"all"`, `"tickets"`, or `"ai"`.)*

```json
{
  "success": true,
  "connected": true,
  "cleared": true,
  "status": "Redis Cleared",
  "clearedKeys": 2,
  "scope": "all",
  "message": "Redis cache cleared (2 key(s) removed)."
}
```
