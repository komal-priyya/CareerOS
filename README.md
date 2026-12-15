# CareerOS

CareerOS is a personal career workspace for organizing applications, planning daily work, preparing for interviews, and keeping learning resources in one place.

## Features

- **Daily planning:** Dashboard, tasks, calendar, and a focus timer.
- **Opportunities and applications:** Discover jobs, save opportunities, and track applications.
- **Interview preparation:** Schedule interviews and practice using question banks, uploaded documents, or internet sources. Save answers and pause or resume sessions.
- **Knowledge Hub:** Organize notes, links, and uploaded documents by topic.
- **AI Mentor:** Ask questions against your Knowledge Hub and review supporting source passages.
- **Personal growth:** Manage goals, projects, and journal entries.
- **Account management:** Register, sign in, and edit your profile and photo.

## Technology

| Layer | Tools |
| --- | --- |
| Frontend | React 19, Vite 8, React Router, Tailwind CSS, custom CSS |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB |
| Authentication | JWT cookies and bcrypt |
| Documents | Multer, pdf-parse, Mammoth |
| Optional AI | Gemini for interview questions; OpenAI for mentor answers |

## Local setup

Use a recent Node.js release compatible with Vite 8 (Node.js 22.12+ recommended), npm, and a local or hosted MongoDB instance.

```sh
git clone https://github.com/komal-priyya/CareerOS.git
cd CareerOS
```

### Configure the backend

Create `backend/.env`:

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/careeros
JWT_SECRET_KEY=replace_with_a_long_random_secret

# Optional: AI-generated interview questions
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash

# Optional: generate mentor answers from matching document passages
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4.1-mini

# Optional: interview internet-search integration
BRAVE_SEARCH_API_KEY=
```

Keep environment files and API keys out of Git. Built-in interview questions work without AI keys. The mentor can return matching document excerpts without an OpenAI key; Gemini-powered question generation requires a Gemini key.

### Start the API

```sh
cd backend
npm ci
npm run dev
```

The API runs at `http://localhost:5000`. Visit `http://localhost:5000/api/health` for a JSON health response. MongoDB must be reachable before the server starts listening.

### Start the frontend

In a second terminal, from the repository root:

```sh
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173` and register an account. The backend currently allows this frontend origin through CORS, and most frontend API calls target `http://localhost:5000` directly.

## Commands and checks

Run each command from the directory shown:

| Directory | Command | Purpose |
| --- | --- | --- |
| `backend` | `npm run dev` | Start the API with Nodemon |
| `backend` | `npm start` | Start the API with Node.js |
| `backend` | `node --test tests/interviewQuestions.test.js tests/profilePhoto.test.js` | Run backend unit tests |
| `backend` | `node tests/interviewSmoke.js` | Run interview integration checks against a running API and configured database |
| `frontend` | `npm run dev` | Start Vite |
| `frontend` | `npm run build` | Build into `frontend/dist/` |
| `frontend` | `npm run preview` | Preview the production build locally |
| `frontend` | `npm run lint` | Run ESLint |

The backend `npm test` script is a placeholder; use the explicit unit-test command above. The integration smoke test creates temporary database records and attempts to clean them up afterward.

## Repository structure

```text
CareerOS/
  backend/
    server.js          Express setup and API routes
    src/
      controllers/     Request handlers
      db/              MongoDB connection
      middlewares/     Authentication and uploads
      models/          Mongoose schemas
      routes/          API endpoints
      services/        Job feeds, interview questions, and mentor answers
    tests/             Unit tests and integration smoke test
    uploads/           Local runtime uploads
  frontend/
    src/
      components/      Shared UI and forms
      hooks/           Shared React hooks
      layouts/         Workspace layout
      pages/           Screens and page styles
```

API route groups include `/api/auth`, `/api/tasks`, `/api/opportunities`, `/api/applications`, `/api/interviews`, `/api/interview-practice`, `/api/knowledge`, `/api/mentor`, `/api/journal`, `/api/goals`, and `/api/projects`.

See the [frontend README](frontend/README.md) for screen routes, styling, and frontend development details.

## Current scope

Developer Growth is a placeholder screen. External job feeds and AI features depend on provider availability. For deployment, update frontend API URLs and backend CORS settings for your hosting environment and provide persistent storage for local uploads.
