# Tangled workspace notes

- [x] Verify that the copilot-instructions.md file in the .github directory is created.
- [x] Clarify Project Requirements — static TypeScript app for building tanglegrams and hosting on GitHub Pages.
- [x] Scaffold the Project — Vite-style TypeScript structure created in the workspace root.
- [x] Customize the Project — added a browser-based tanglegram editor, Newick parser, SVG renderer, controls, and export.
- [x] Install Required Extensions — no extensions were required.
- [x] Compile the Project — dependencies installed and production build succeeded.
- [x] Create and Run Task — `.vscode/tasks.json` created and the dev server task starts with `npm run dev`.
- [ ] Launch the Project — available on request if debug launch setup is needed.
- [x] Ensure Documentation is Complete — README and this file are present and updated.

## Project summary

- Framework: Vite-compatible static TypeScript app
- Purpose: compare two phylogenies with a tanglegram view
- Inputs: left and right Newick trees plus optional taxa mapping
- Output: responsive SVG chart with crossings summary and SVG export
- GitHub Pages: base path configured for the `tangled` repository in `vite.config.ts`

## Working conventions

- Keep the app static and GitHub Pages friendly.
- Prefer small TypeScript modules in `src`.
- Preserve strict TypeScript settings and zero-error builds.
- Update `vite.config.ts` if the repository name changes.
