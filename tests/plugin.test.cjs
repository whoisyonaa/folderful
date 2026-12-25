const { test } = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const fs = require("node:fs");
const path = require("node:path");
const manifest = require("../manifest.json");
const versions = require("../versions.json");
const original = Module._load;
let lang = "en";
const api = {
  getLanguage: () => lang,
  Plugin: class {},
  PluginSettingTab: class {},
  Modal: class {},
  SuggestModal: class {},
  TFolder: class {},
};
Module._load = function (name, ...args) {
  if (name === "obsidian") return api;
  return original.call(this, name, ...args);
};
let Folderful;
try {
  Folderful = require("../main.js");
} finally {
  Module._load = original;
}
test("release files and metadata", () => {
  assert.match(manifest.id, /^[a-z-]+$/);
  assert.equal(versions[manifest.version], manifest.minAppVersion);
  assert.equal(manifest.isDesktopOnly, false);
  assert.ok(
    manifest.description.endsWith(".") && manifest.description.length <= 250,
  );
  for (const file of [
    "main.js",
    "manifest.json",
    "styles.css",
    "LICENSE",
    "README.md",
    "assets/folderful.png",
    "assets/styles.png",
  ]) {
    assert.ok(fs.statSync(path.join(__dirname, "..", file)).size > 0);
  }
});
test("rename and delete respect path boundaries", () => {
  const p = new Folderful();
  p.persist = () => {};
  p.rules = new Map([
    ["Art", {}],
    ["Art/Ink", {}],
    ["Artist", {}],
  ]);
  p.move("Art", "Archive/Art");
  assert.deepEqual(
    [...p.rules.keys()],
    ["Artist", "Archive/Art", "Archive/Art/Ink"],
  );
  p.move("Archive", null);
  assert.deepEqual([...p.rules.keys()], ["Artist"]);
});
test("manual colors and nested inheritance resolve off-screen ancestors", () => {
  const p = new Folderful();
  p.base = { overlap: "full", manualWins: true };
  p.auto = true;
  p.rules = new Map([
    ["Root", { mode: "manual", color: "#aa2200" }],
    ["Root/Child", { mode: "manual", color: "#11aabb" }],
  ]);
  assert.equal(p.parentColor("Root/Child/Leaf"), "#11aabb");
  p.base.manualWins = false;
  assert.equal(p.parentColor("Root/Child/Leaf"), "#aa2200");
  p.rules.set("Root/Child", { mode: "off" });
  assert.equal(p.parentColor("Root/Child/Leaf"), "");
});
test("folder menu uses the active language and ignores files", async () => {
  const p = new Folderful(),
    events = {},
    commands = [];
  const on = (k, f) => {
    events[k] = f;
  };
  p.app = { workspace: { on, onLayoutReady() {} }, vault: { on } };
  p.loadData = async () => null;
  p.addSettingTab = p.registerEvent = () => {};
  p.addCommand = (c) => commands.push(c.id);
  await p.onload();
  assert.ok(commands.includes("choose-folder"));
  const folder = new api.TFolder();
  folder.isRoot = () => false;
  const titles = [];
  const item = {
    setTitle(s) {
      titles.push(s);
      return this;
    },
    setIcon() {
      return this;
    },
    setSection() {
      return this;
    },
    onClick() {},
  };
  const menu = {
    addItem(cb) {
      cb(item);
    },
  };
  events["file-menu"](menu, {});
  events["file-menu"](menu, folder);
  lang = "ru-RU";
  events["file-menu"](menu, folder);
  assert.deepEqual(titles, ["Folder color…", "Цвет папки…"]);
  p.onunload();
});

test("stylesheet avoids high-cost descendant queries and forced overrides", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");
  assert.doesNotMatch(css, /!\s*important\b|:has\s*\(/i);
});
test("the build and release versions agree", () => {
  assert.equal(require("../package.json").version, manifest.version);
  assert.equal(require("../package-lock.json").version, manifest.version);
});
