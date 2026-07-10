// Ambient declaration for CSS side-effect imports pulled in from @fretwork/ui's source (fonts,
// flag-icons). The bundler (web's Vite / desktop's electron-vite) handles the actual CSS; tsc only
// needs the module to exist. Mirrors packages/ui/src/css.d.ts.
declare module "*.css";
