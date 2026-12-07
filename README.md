# PI-THON

PI-THON is an interactive calculus learning website built with Next.js. Explore the differentiation and graph labs, play five three-level calculus games, and run eight adjustable physics simulations without creating an account. Rounded Nunito body text and bold, playful Lilita One headings give the interface a distinct style. Use **Customize** in the top navigation to choose a theme and accent, adjust text size, or change motion and wave-background settings. Use the speaker toggle to enable or mute button click sounds.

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
- Graph Studio plots 2D functions, derivatives, and 3D surfaces, with graph colors matched to the selected appearance theme.
- The Math Coach computes symbolic derivatives, second derivatives, and tangent lines locally and explains common differentiation rules. It is not connected to a cloud AI service.
- The Daily Challenge contains 30 problems across Basic, Intermediate, and Advanced levels. Each game also has three difficulty levels; correctly clearing a level unlocks the next one. Unlocks are saved in the current browser.
- The floating Math Coach and scientific calculator are available on every page. The coach supports optional microphone input and spoken replies when supported by the browser.
- Appearance preferences are saved in the current browser.
- User profile and progress data are stored in the browser; the signed-in dashboard shows a personalized seven-day cumulative XP graph. XP history is tracked from this update onward. This prototype does not have server-side authentication or a database.
- Browser speech features depend on browser support.

## Deploy

GitHub Pages deploys the static export from the `main` branch after each push. The public site is available at:

https://sanchay1908.github.io/Pi-Thon/
