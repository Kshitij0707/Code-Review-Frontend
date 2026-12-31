# Reviewdesk frontend

React + Vite frontend for the AI Code Review API (OpenAPI v1).

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` to your Spring Boot API origin (default: `http://localhost:8080`).

## Structure

```text
src/
├── components/                 # Reusable UI and review components
│   └── WorkspaceComponents.jsx
├── features/
│   ├── auth/                   # Authentication feature boundary
│   ├── profile/                # Profile feature boundary
│   └── reviews/                # Review feature boundary
├── hooks/                      # Shared React hooks
├── layouts/                    # Application layout boundary
├── pages/                      # Route/page boundary
├── services/
│   └── apiClient.js            # HTTP client and API operations
├── utils/
│   └── formatters.js           # Date, initials and status helpers
├── App.jsx                     # Application state and page orchestration
├── api.js                      # Backwards-compatible API exports
├── main.jsx
└── styles.css
```

The API client follows the supplied contract: JWT bearer authentication, multipart uploads, public GitHub submission, review history filters/pagination, detail/status retrieval, deletion, profile update, and PDF/HTML/Markdown exports.

## Backend notes

- Enable CORS for the Vite origin (normally `http://localhost:5173`).
- The contract supports password reset via `forgot-password` and `reset-password`; the UI currently exposes the request-instructions flow. A reset-token screen can be added when the delivery URL/query convention is confirmed by the backend.
- GitHub submissions are limited to public repositories by the API contract.
