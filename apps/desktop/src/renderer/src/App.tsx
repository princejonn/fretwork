// Phase 0 placeholder — proves the electron-vite renderer boots against the security posture in
// src/main. Phase 3 replaces this with the shared FretworkApp (packages/app) mounted with a
// HashRouter + the desktop platform (download + local-library capabilities).
export const App = () => (
  <main
    style={{ fontFamily: "system-ui, sans-serif", padding: "3rem", textAlign: "center" }}
  >
    <h1>Fretwork Desktop</h1>
    <p>Phase 0 scaffold — the electron-vite window is live.</p>
  </main>
);
