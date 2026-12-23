// Files that build.mjs embeds in the server bundle (esbuild "base64" loader).
declare module "*.ttf" { const base64: string; export default base64; }
declare module "*.wasm" { const base64: string; export default base64; }
