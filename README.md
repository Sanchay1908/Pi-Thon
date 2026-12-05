# PI-THON

PI-THON is an interactive calculus learning website built with Next.js. It includes a differentiation lab, graph studio, real-world simulations, games, tutor activities, and a history of calculus.

## Run locally

1. Install Node.js 20 or newer.
2. In this folder, run:

   ```bash
   npm install
   npm run dev
   ```

3. Open http://localhost:3000.

## Build

```bash
npm run build
npm start
```

## Project notes

- Math expressions are differentiated with Nerdamer and evaluated with Math.js.
- Charts use Plotly.js.
- User profile and progress data are stored in the browser; this prototype does not have server-side authentication or a database.
- Tutor conversations are scripted and do not call an AI service.
- Browser speech features depend on browser support.

## Deploy

GitHub Pages deploys the static export from the `main` branch after each push. The public site is available at:

https://sanchay1908.github.io/Pi-Thon/
