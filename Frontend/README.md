# Lovepet frontend

React 18 app made with Create React App. See the [main README](../README.md) for the project overview, demo data and backend setup.

| Command | What it does |
|---------|--------------|
| `npm start` | Development server on http://localhost:3000 |
| `npm test` | Jest and Testing Library tests |
| `npm run build` | Production build in `build/` |

`REACT_APP_API_URL` (see `.env.example`) is the backend URL including `/api`. It is read at build time, so rebuild after changing it.

```
src/Pages/        Homepage, Store, HelpCenter
src/Components/   The other pages and shared UI
src/Layouts/      Header, footer, login guard
src/services/     Redux actions and reducers per feature
src/utils/        Price formatting, API configuration
__tests__/        Tests
```
