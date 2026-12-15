# CareerOS Frontend

The React application for CareerOS provides career planning, application tracking, interview preparation, and a personal learning workspace. See the [project README](../README.md) for backend setup and environment variables.

## Run locally

From this directory:

```sh
npm ci
npm run dev
```

Open `http://localhost:5173`. Start the backend at `http://localhost:5000` and connect it to MongoDB before using account or workspace features. Use a recent Node.js release compatible with Vite 8; Node.js 22.12+ is recommended.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server with hot module replacement |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Check source code with ESLint |

## Screens and routes

| Route | Screen |
| --- | --- |
| `/`, `/login`, `/register` | Sign-in and registration |
| `/dashboard` | Workspace overview |
| `/today` | Daily planning and focus |
| `/tasks` | Task management |
| `/calendar` | Calendar planning |
| `/opportunities` | Opportunity discovery and saved opportunities |
| `/opportunities/create` | Create an opportunity |
| `/applications` | Application tracking |
| `/interviews` | Interview scheduling and practice |
| `/knowledge_hub` | Notes, links, and uploaded learning resources |
| `/Ai_Mentor` | Questions grounded in Knowledge Hub content |
| `/journal` | Journal entries |
| `/goals` | Goal tracking |
| `/projects` | Project management |
| `/profile`, `/profile/edit` | Profile viewing and editing |
| `/developer-growth` | Placeholder for future developer growth tools |

Workspace routes use `ProtectedRoute`; authentication pages use `GuestRoute`. `layouts/Layout.jsx` provides shared workspace navigation.

## Source organization

```text
src/
  App.jsx          Route definitions
  main.jsx         React entry point and global style imports
  components/      Navigation, forms, avatar, auth wrappers, focus timer
  hooks/           Shared behavior such as logout
  layouts/         Shared workspace layout
  pages/           Feature screens and page styles
  index.css        Global styles
  responsive.css   Responsive layout rules
  themes.css       Theme styles
```

The frontend uses React 19, React Router 7, Vite 8, Tailwind CSS 4, and page-specific CSS.

## API connection

Most requests currently target `http://localhost:5000` directly and include cookie credentials for authentication. The backend allows `http://localhost:5173` through CORS.

The avatar component supports `VITE_API_URL` to resolve relative image paths. This variable does **not** change every API request. To host the app on a different origin, update the hardcoded request URLs and backend CORS settings together.

The production build contains only the frontend. Run and configure the backend separately.
