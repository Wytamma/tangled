# Tangled

Tangled is a static TypeScript app for building tanglegrams in the browser. It renders two phylogenies side by side from Newick input and draws connectors between shared taxa.

## Features

- Paste or edit two Newick trees in the browser
- Add optional taxa mappings when labels differ between trees
- Strip side-specific label prefixes before matching shared taxa
- Auto-optimize internal subtree order to reduce connector crossings
- Tune leaf spacing, tree width, connector opacity, and internal labels
- See matched taxa counts and connector crossing counts
- Export the chart as SVG and download the current rendered trees as Newick
- Deploy the generated site to GitHub Pages

## Development

Install dependencies:

```bash
npm install
```

Start the local dev server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

## GitHub Pages

This project is configured for a repository named `tangled` in [vite.config.ts](vite.config.ts). If the repository name changes, update the `repositoryName` constant before deploying.

Deploy with:

```bash
npm run deploy
```

A typical GitHub Pages workflow is:

1. Push the repository to GitHub.
2. Run `npm run deploy` to publish the `dist` directory to the `gh-pages` branch.
3. In repository settings, configure GitHub Pages to serve from the `gh-pages` branch.

## Input format

### Newick trees

Each tree should be valid Newick, for example:

```text
((Human,Chimpanzee)Primates,(Mouse,Rat)Rodents)Mammals;
```

### Taxa mapping

If labels already match, the mapping box can stay empty. Otherwise use one pair per line:

```text
left_taxon = right_taxon
```

Commas, tabs, and `=>` are also accepted separators.

### Prefix stripping

If one tree includes a repeated prefix such as `SV1_pop1_`, enter it in the strip-prefix field for that side. Matching is then performed against the shortened label, so `SV1_pop1_H10` can match `H10` without a manual mapping line.

### Tip-order optimization

Enable auto-optimize tip order to let the app iteratively rotate internal subtrees on both sides and search for a lower-crossing arrangement while preserving tree topology.
