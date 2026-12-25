Folderful now builds from source with `npm ci` and `npm run build`. GitHub Actions checks that repeated builds produce identical files and generates provenance attestations for the release assets.

The file explorer and settings now use scoped styles and CSS variables for folder colors, tree guides and responsive layouts.

For manual updates, replace `main.js`, `manifest.json` and `styles.css` in `.obsidian/plugins/folderful/`, then reload Folderful. Keep your existing `data.json`.
