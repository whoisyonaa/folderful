![Folderful — a file explorer with teal field notes, purple projects and orange reading lists](./assets/folderful.png)

## Color a folder

Right-click a folder in Obsidian’s file explorer, or press and hold it on mobile. Choose **Folder color…**, pick a swatch or a custom color, then select a style and tap **Apply**.

You can also run **Folderful: Choose a folder to color** from the command palette. Search by path to tell folders with the same name apart.

![Nine of the 20 styles, including Watercolor, Spine, Outline and Highlighter](./assets/styles.png)

## Choose what inherits the color

In **Settings → Folderful → Style**, set the fill area to **Entire branch** to include the files below a folder. Adjust background opacity separately from the row style.

Under **Inheritance**, choose how subfolders look.

| Mode | What changes |
| --- | --- |
| Independent | Each colored subfolder has its own background. |
| Parent background | Subfolders share the background and keep their own accents. |
| Full inheritance | The parent color carries through the labels, chevrons, guides and optional icon tints. |
| Blend colors | Each fill shows through the one above it. |

With **Full inheritance**, turn off **Keep manual colors** to use one color throughout a branch. To remove a folder override, open **Folder color… → Reset**.

## Use Iconic colors

If you use [Iconic](https://github.com/gfxholo/iconic), choose **From Iconic** to follow a folder’s icon color. Folderful leaves Iconic’s saved colors alone. Manual colors work without any other plugins.

## Install from GitHub

Requires Obsidian 1.13.0 or later on desktop or mobile.

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/whoisyonaa/folderful/releases/latest).
2. Put the three files in `.obsidian/plugins/folderful/` inside your vault.
3. Restart Obsidian and enable **Folderful** under **Settings → Community plugins**.

Folderful follows Obsidian’s language (English or Russian) and works offline. It saves settings in the vault’s plugin folder and leaves your notes untouched.
