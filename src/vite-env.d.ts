/// <reference types="vite/client" />

// Importing a source file with the `?raw` suffix hands back its exact text as a
// string — the mechanism the Anatomy page uses to show a component's real
// source on the page rather than a transcription. Vite's own client types
// declare this, referenced above; the explicit declaration below keeps strict
// `tsc` honest even if those ambient types are not resolved.
declare module '*?raw' {
  const content: string
  export default content
}
