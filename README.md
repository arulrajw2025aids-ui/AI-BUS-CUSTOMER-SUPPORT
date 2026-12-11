# BusCare AI — Smart Support. Safer Journeys.

AI-Powered Bus Booking Customer Support Desk built with the MERN stack, Redis caching/rate-limiting, Pinecone vector search, and RAG.

## Architecture

- **Frontend (`frontend/todo`)**: React (Create React App), React Router, Tailwind CSS, Axios, Lucide React, Recharts
- **Backend (`backend`)**: Node.js, Express (CommonJS), MongoDB & Mongoose, JWT + HTTP-only cookies, Redis, OpenAI-compatible Embeddings/LLM (supports OpenAI & Gemini), Pinecone Vector DB
- **Testing**: Jest & Supertest with `mongodb-memory-server` and mocked AI/Pinecone/Redis clients

## Local Development

1. Configure `backend/.env` (see `backend/.env.example`) and `frontend/todo/.env` (`REACT_APP_API_URL=http://localhost:5000/api`).
2. Install & seed backend:
   ```bash
   cd backend
   npm install
   npm run seed
   npm run dev
   ```
3. Install & start frontend:
   ```bash
   cd frontend/todo
   npm install
   npm start
   ```

## Tests

```bash
cd backend
npm test
```

## Deployment

- **Backend (Render)**: Node runtime (`rootDir: backend`, build `npm ci`, start `npm start`, health `/api/health`). Set `FRONTEND_URL` to your deployed Vercel URL.
- **Frontend (Vercel)**: Root directory `frontend/todo`, build `npm run build`, output `build`. Set `REACT_APP_API_URL` to `https://<your-render-service>.onrender.com/api`.
