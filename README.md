# Folderful

An [Obsidian](https://obsidian.md) plugin for color-coding your file explorer with **20 visual styles**, flexible subfolder color inheritance, adjustable opacity, and optional automatic color syncing with [Iconic](https://github.com/gfxholo/iconic).

![Folderful — a file explorer with teal field notes, purple projects and orange reading lists](assets/folderful.png)

## Features

- **20 folder styles** — Customize folder rows with styles such as Watercolor, Spine, Outline, and Highlighter.
- **Fine-grained customization** — Personalize folder backgrounds, labels, chevrons, and tree guides, and adjust background opacity independently from the row style.
- **Flexible color inheritance** — Fill just the folder row or an entire branch, with four inheritance modes for nested subfolders.
- **Swatches & custom colors** — Pick from built-in swatches or choose any custom color.
- **Optional Iconic integration** — Automatically follow a folder's [Iconic](https://github.com/gfxholo/iconic) icon color without modifying Iconic's saved settings, or use Folderful completely standalone.
- **Desktop & mobile support** — Works on both desktop and mobile (Obsidian 1.13.0+) and automatically follows Obsidian's language (**English** or **Russian**).
- **Offline & non-destructive** — Works completely offline, saves settings inside your vault's plugin folder, and leaves your notes untouched.

---

## Quick Start: Coloring a Folder

### From the File Explorer
1. **Right-click** a folder on desktop (or **press and hold** on mobile).
2. Choose **Folder color…**.
3. Pick a swatch or a custom color, select a style, and tap **Apply**.

### From the Command Palette
Run **Folderful: Choose a folder to color** from the Command Palette. You can search by full folder path, making it easy to tell folders with the same name apart.

### Resetting a Folder Color
To remove a custom color from a folder, open **Folder color…** on that folder and select **Reset**.

![Nine of the 20 styles, including Watercolor, Spine, Outline and Highlighter](assets/styles.png)

---

## Styling & Inheritance

Open **Settings → Folderful → Style** to control how colors span across your file tree:

- **Fill area** — Set to **Entire branch** to include all files beneath a folder, not just the folder row itself.
- **Background opacity** — Adjust fill transparency independently of the chosen row style.

### Subfolder Inheritance Modes

Under **Inheritance**, choose how subfolders behave inside a colored parent folder:

| Mode | Behavior |
| --- | --- |
| **Independent** | Each colored subfolder keeps its own separate background. |
| **Parent background** | Subfolders share the parent's background while keeping their own accent styles. |
| **Full inheritance** | The parent color carries through labels, chevrons, tree guides, and optional icon tints. |
| **Blend colors** | Nested fills layer transparently so each color shows through the one above it. |

> **Tip:** With **Full inheritance**, turn off **Keep manual colors** if you want one parent color to apply uniformly throughout the entire branch.

---

## Iconic Integration (Optional)

Manual coloring works without any extra plugins. If you also use [Iconic](https://github.com/gfxholo/iconic):

- Choose **From Iconic** in the color picker to automatically match a folder's icon color.
- Folderful leaves Iconic's own saved colors untouched.

---

## Installation

Requires **Obsidian 1.13.0 or later** on desktop or mobile.

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/whoisyonaa/folderful/releases/latest).
2. Put all three files into `.obsidian/plugins/folderful/` inside your vault *(make sure hidden files are visible in your file manager if you don't see `.obsidian`)*.
3. Restart Obsidian and enable **Folderful** under **Settings → Community plugins**.

---

## Localization & Privacy

- **Languages:** Automatically matches Obsidian's interface language (**English** or **Russian**).
- **Data storage:** Works 100% offline. Settings are stored locally in `.obsidian/plugins/folderful/`, and your Markdown notes are never modified.

## License

Licensed under the [MIT License](LICENSE).
