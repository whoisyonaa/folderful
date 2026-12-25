const {
  getLanguage,
  moment,
  Plugin,
  PluginSettingTab,
  TFolder,
  Modal,
  Setting,
  Notice,
  setIcon,
  SuggestModal,
} = require("obsidian");

function isRu() {
  const lang = getLanguage?.() || moment?.locale?.() || "en";
  return /^ru(?:[-_]|$)/i.test(lang);
}
function tr(ru, en) {
  return isRu() ? ru : en;
}
function catalog() {
  const styles = [
    tr("Акварель", "Watercolor"),
    tr("Отблеск слева", "Left glow"),
    tr("Закат", "Sunset"),
    tr("Свет в центре", "Spotlight"),
    tr("Два края", "Twin edges"),
    tr("Корешок", "Spine"),
    tr("Закладка", "Bookmark"),
    tr("Двойной штрих", "Double stroke"),
    tr("Подчёркивание", "Underline"),
    tr("Верхняя линия", "Top line"),
    tr("Контур", "Outline"),
    tr("Витраж", "Stained glass"),
    tr("Уголки", "Corners"),
    tr("Скобки", "Brackets"),
    tr("Пунктир", "Dashed line"),
    tr("Искра", "Spark"),
    tr("Созвездие", "Constellation"),
    tr("Штриховка", "Hatching"),
    tr("Цветное имя", "Colored label"),
    tr("Маркер", "Highlighter"),
  ];
  const conflicts = {
    full: tr("Полное наследование", "Full inheritance"),
    child: tr("Свой фон подпапки", "Independent"),
    parent: tr("Фон родителя", "Parent background"),
    blend: tr("Смешивать цвета", "Blend colors"),
  };
  const parts = [
    ["arrow", tr("Стрелка", "Chevron")],
    ["guide", tr("Линия дерева", "Tree guide")],
    ["title", tr("Название папки", "Folder label")],
  ];
  const scopes = {
    branch: tr("Вся ветка", "Entire branch"),
    row: tr("Вся строка", "Full row"),
    none: tr("Только стиль", "Style only"),
  };
  return { styles, conflicts, parts, scopes };
}
const partKeys = ["arrow", "guide", "title"];
const palette = [
  "#eaac08",
  "#f5cc00",
  "#f99054",
  "#ec646b",
  "#e87fba",
  "#bb96f7",
  "#8797ff",
  "#5aaeff",
  "#46c2ca",
  "#66c890",
  "#adca59",
  "#98a7b8",
];
const selector = '[data-type="file-explorer"] .nav-folder-title[data-path]';
const defaults = {
  mode: "auto",
  style: 1,
  color: palette[0],
  alpha: 65,
  arrow: "folder",
  guide: "folder",
  title: "theme",
  scope: "branch",
  strength: 13,
  radius: 6,
  guideWidth: 2,
  fallback: false,
  overlap: "child",
  align: true,
  localFiles: true,
  selection: "soft",
  external: "manual",
  manualWins: true,
  inheritIcon: true,
  guideAlpha: 100,
  activeAlpha: 20,
  hideUnderline: false,
  folderWeight: 0,
};

function details(node, c, color) {
  if (!node) return;
  const active = color && c.mode !== "off";
  const keys = [];
  if (active && c.nativeLayout) keys.push("native");
  const ancestor =
    active && node.parentElement?.closest('[data-if-parts~="branch"]');
  const inherit = ancestor && (c.overlap === "parent" || c.inherited);
  const scope =
    active && !inherit && c.strength && c.scope !== "none" ? c.scope : "";
  const backing =
    ancestor && c.overlap === "child"
      ? "var(--background-secondary, Canvas)"
      : "transparent";
  if (active && c.inherited) keys.push("inherited");
  if (active && c.inherited && c.inheritIcon) keys.push("icon");
  if (active && c.hideUnderline) keys.push("quiet");
  if (active && c.folderWeight) keys.push("weight");
  if (active && c.localFiles) keys.push("local");
  if (active && c.selection === "soft") keys.push("soft");
  if (scope) keys.push(scope);
  const vars = {
    "--if-weight": active && c.folderWeight ? String(c.folderWeight) : "",
    "--if-icon": active && c.inherited && c.inheritIcon ? color : "",
    "--if-active-alpha": active ? (c.activeAlpha ?? 20) + "%" : "",
    "--if-accent": active && c.selection === "soft" ? color : "",
    "--if-fill": scope
      ? "color-mix(in srgb, " + color + " " + c.strength + "%, " + backing + ")"
      : "",
    "--if-radius": scope ? c.radius + "px" : "",
    "--if-width":
      active && c.guide !== "theme" ? (c.guideWidth ?? 2) + "px" : "",
  };
  for (const [name, value] of Object.entries(vars)) {
    if (node.style.getPropertyValue(name) !== value)
      node.style.setProperty(name, value);
  }
  for (const key of partKeys) {
    const mode = c?.[key] ?? defaults[key];
    const value =
      active && mode !== "theme" ? (mode === "folder" ? color : mode) : "";
    const prop = "--if-" + key;
    if (value) keys.push(key);
    const paintValue =
      key === "guide" && value && c.guideAlpha < 100
        ? "color-mix(in srgb, " + value + " " + c.guideAlpha + "%, transparent)"
        : value;
    if (node.style.getPropertyValue(prop) !== paintValue)
      node.style.setProperty(prop, paintValue);
  }
  const flags = keys.join(" ");
  if (flags && node.dataset.ifParts !== flags) node.dataset.ifParts = flags;
  if (!flags && node.hasAttribute("data-if-parts")) delete node.dataset.ifParts;
}
// Off-screen ancestors may be absent from Obsidian's virtualized tree.
function ancestorColor(path, colors, plugin) {
  const i = path.lastIndexOf("/");
  if (i < 0) return "";
  const key = path.slice(0, i);
  if (colors.has(key)) return colors.get(key);
  const rule = plugin.rules.get(key);
  const c = { ...defaults, ...plugin.base, ...rule };
  const parent = c.overlap === "full" ? ancestorColor(key, colors, plugin) : "";
  const own =
    c.mode === "manual"
      ? c.color
      : plugin.auto || rule
        ? iconicFallback(plugin.app, key) || (c.fallback ? c.color : "")
        : "";
  const value =
    c.mode === "off"
      ? ""
      : parent && !(c.manualWins && rule?.mode === "manual")
        ? parent
        : own;
  colors.set(key, value);
  return value;
}
function paint(el, c, color) {
  if (el.parentElement?.classList.contains("nav-folder"))
    details(el.parentElement, c, color);
  const offset =
    color && c.align && c.mode !== "off" && c.alpha && c.style < 18
      ? Math.max(0, -parseFloat(el.style.marginInlineStart || "0"))
      : 0;
  const shift = offset ? offset + "px" : "";
  if (el.style.getPropertyValue("--if-offset") !== shift)
    el.style.setProperty("--if-offset", shift);
  if (shift && !el.hasAttribute("data-if-inset"))
    el.setAttribute("data-if-inset", "");
  if (!shift && el.hasAttribute("data-if-inset"))
    el.removeAttribute("data-if-inset");
  if (!color || !c.alpha || c.mode === "off") {
    if (el.hasAttribute("data-if-style")) {
      delete el.dataset.ifStyle;
      for (const k of ["--if-color", "--if-alpha"]) el.style.removeProperty(k);
    }
    return;
  }
  if (el.dataset.ifStyle !== String(c.style)) el.dataset.ifStyle = c.style;
  for (const [k, v] of [
    ["--if-color", color],
    ["--if-alpha", c.alpha + "%"],
  ])
    if (el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v);
}
function iconColor(row, app) {
  const icon = row?.querySelector(
    '.iconic-icon .svg-icon,svg.iconic-icon,.iconic-icon[style*="color"],.collapse-icon .svg-icon[style*="color"]',
  );
  const direct =
    icon?.style.color || icon?.closest(".iconic-icon")?.style.color;
  if (direct) return direct;
  if (row?.querySelector(".iconic-emoji"))
    return iconicFallback(app, row.dataset.path);
  return "";
}
// Optional Iconic integration for emoji and folders outside the rendered tree.
function iconicFallback(app, path) {
  try {
    const plugin = app?.plugins?.getPlugin("iconic");
    const item =
      plugin?.ruleManager?.checkRuling?.("folder", path) ??
      plugin?.getFileItem?.(path);
    const value = item?.color || "";
    if (/^#[0-9a-f]{6}$/i.test(value)) return value;
    if (/^(red|orange|yellow|green|cyan|blue|purple|pink)$/.test(value))
      return "var(--color-" + value + ")";
  } catch {
    return "";
  }
  return "";
}

// The command also works when the Files pane is closed on a phone.
class FolderSearch extends SuggestModal {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
    this.setPlaceholder(tr("Найти папку", "Find a folder"));
  }
  getSuggestions(query) {
    const q = query.trim().toLocaleLowerCase();
    return this.app.vault
      .getAllFolders(false)
      .filter(
        (folder) =>
          !folder.isRoot() && folder.path.toLocaleLowerCase().includes(q),
      )
      .sort((a, b) => a.path.localeCompare(b.path));
  }
  renderSuggestion(folder, el) {
    el.setText(folder.path);
  }
  onChooseSuggestion(folder) {
    new Picker(this.plugin, folder).open();
  }
}
class Picker extends Modal {
  constructor(plugin, folder, done) {
    super(plugin.app);
    Object.assign(this, { plugin, folder, done });
  }
  onOpen() {
    const { styles, conflicts, parts, scopes } = catalog();
    this.modalEl.addClass("if-modal");
    const root = this.contentEl,
      p = this.plugin,
      f = this.folder;
    root.addClass("if-panel");
    const c = { ...p.base, ...(f ? p.rules.get(f.path) : {}) };
    const inheritedColor = f ? p.parentColor(f.path) : "";
    if (c.mode === "off") c.mode = "auto";
    this.setTitle(f ? f.name : tr("Общий стиль папок", "Default folder style"));
    const row = () => root.createDiv("if-row");
    function btn(container, label, handler, cls = "") {
      const b = container.createEl("button", { text: label, cls });
      b.onclick = handler;
      return b;
    }
    const source = row();
    const auto = btn(source, tr("Из Iconic", "From Iconic"), () => {
      c.mode = "auto";
      refresh();
    });
    const manual = f
      ? btn(source, tr("Вручную", "Manual"), () => {
          c.mode = "manual";
          refresh();
        })
      : null;
    const hint = root.createDiv("if-info");
    const strip = root.createDiv("if-palette");
    const dots = [];
    if (f) {
      for (const value of palette) {
        const b = btn(strip, "", () => {
          c.color = value;
          c.mode = "manual";
          refresh();
        });
        b.style.setProperty("--if-dot", value);
        b.setAttribute("aria-label", value);
        dots.push(b);
      }
      const input = strip.createEl("input", { type: "color" });
      input.value = c.color;
      input.setAttribute("aria-label", tr("Свой цвет", "Custom color"));
      input.oninput = () => {
        c.mode = "manual";
        c.color = input.value;
        refresh();
      };
      strip.sync = () => (input.value = c.color);
    }
    const line = row();
    line.createSpan({ text: tr("Прозрачность стиля", "Style transparency") });
    const slider = line.createEl("input", { type: "range" });
    slider.setAttribute("aria-label", tr("Прозрачность", "Transparency"));
    slider.min = "0";
    slider.max = "100";
    slider.value = 100 - c.alpha;
    const readout = line.createEl("output");
    slider.oninput = () => {
      c.alpha = 100 - Number(slider.value);
      refresh();
    };
    const preview = root.createDiv("if-tree");
    const head = preview.createDiv("if-sample");
    setIcon(head.createSpan({ cls: "if-chevron" }), "chevron-down");
    setIcon(head.createSpan(), "folder-open");
    head.createSpan({
      cls: "if-label",
      text: f?.name || tr("Ворлдбилдинг", "Worldbuilding"),
    });
    preview.createDiv({ cls: "if-branch", text: tr("Заметка", "Note") });
    const panel = root.createEl("details", { cls: "if-parts" });
    panel.createEl("summary", {
      text: tr(
        "Стрелка, линия, название и фон",
        "Chevron, guide, label and background",
      ),
    });
    const controls = parts.map(([key, label]) => {
      const group = panel.createDiv("if-part");
      group.createSpan({ text: label });
      const select = group.createEl("select");
      select.setAttribute("aria-label", label);
      for (const [value, text] of [
        ["folder", tr("Как у папки", "Folder color")],
        ["theme", tr("Как в теме", "Theme default")],
        ["custom", tr("Свой цвет", "Custom color")],
      ]) {
        const o = select.createEl("option", { text });
        o.value = value;
      }
      const input = group.createEl("input", { type: "color" });
      input.setAttribute(
        "aria-label",
        label + tr(" • свой цвет", " • custom color"),
      );
      const custom = c[key].startsWith("#");
      input.value = custom ? c[key] : c.color;
      select.value = custom ? "custom" : c[key];
      input.hidden = !custom;
      select.onchange = input.oninput = () => {
        input.hidden = select.value !== "custom";
        c[key] = input.hidden ? select.value : input.value;
        refresh();
      };
      return [key, select, input];
    });
    if (f) {
      const fill = panel.createDiv("if-part");
      fill.createSpan({ text: tr("Фон папки", "Background") });
      const pick = fill.createEl("select");
      pick.setAttribute("aria-label", tr("Фон папки", "Background"));
      for (const [value, text] of Object.entries({
        inherit: tr("Общий режим", "Use default"),
        ...scopes,
      })) {
        pick.createEl("option", { text }).value = value;
      }
      pick.value = p.rules.get(f.path)?.scope ?? "inherit";
      pick.onchange = () => {
        c.scope = pick.value === "inherit" ? p.base.scope : pick.value;
        refresh();
      };
      panel.getScope = () => pick.value;
      const nested = panel.createDiv("if-part");
      nested.createSpan({ text: tr("Наследование", "Inheritance") });
      const policy = nested.createEl("select");
      policy.setAttribute("aria-label", tr("Наследование", "Inheritance"));
      for (const [value, text] of Object.entries({
        inherit: tr("Общее правило", "Use default"),
        ...conflicts,
      }))
        policy.createEl("option", { text }).value = value;
      policy.value = p.rules.get(f.path)?.overlap ?? "inherit";
      policy.onchange = () => {
        c.overlap = policy.value === "inherit" ? p.base.overlap : policy.value;
        refresh();
      };
      panel.getPolicy = () => policy.value;
    }
    const grid = root.createDiv("if-grid");
    const samples = styles.map((name, i) => {
      const b = btn(grid, "", () => {
        c.style = i;
        refresh();
      });
      b.createEl("small", { text: String(i + 1).padStart(2, "0") });
      const sample = b.createSpan({ cls: "if-sample" });
      setIcon(sample.createSpan(), "folder");
      sample.createSpan({ cls: "if-label", text: name });
      b.title = name;
      return [b, sample];
    });
    const press = (b, on) => b.setAttribute("aria-pressed", String(on));
    function refresh() {
      const actual = f
        ? iconColor(
            [...root.ownerDocument.querySelectorAll(selector)].find(
              (el) => el.dataset.path === f.path,
            ),
            p.app,
          ) || iconicFallback(p.app, f.path)
        : "";
      const inherited =
        c.overlap === "full" &&
        inheritedColor &&
        !(c.manualWins && c.mode === "manual");
      const color = inherited
        ? inheritedColor
        : c.mode === "manual"
          ? c.color
          : actual || (c.fallback ? c.color : palette[0]);
      hint.setText(
        inherited
          ? tr(
              "Цвет берётся из родительской папки.",
              "Using the parent folder color.",
            )
          : c.mode === "manual"
            ? c.color.toUpperCase()
            : actual
              ? tr(
                  "Цвет значка будет обновляться автоматически.",
                  "Follows the icon color automatically.",
                )
              : c.fallback
                ? tr(
                    "Если цвет Iconic не задан, используется запасной цвет.",
                    "Uses the fallback color when Iconic has no color.",
                  )
                : tr(
                    "Пример. Выберите цвет вручную или задайте его в Iconic.",
                    "Preview only. Choose a color here or in Iconic.",
                  ),
      );
      press(auto, c.mode === "auto");
      if (manual) press(manual, c.mode === "manual");
      strip.sync?.();
      dots.forEach((b, i) =>
        press(b, c.mode === "manual" && palette[i] === color),
      );
      details(
        preview,
        inherited
          ? { ...c, arrow: "folder", title: "folder", guide: "folder" }
          : c,
        color,
      );
      head.dataset.ifStyle = c.style;
      head.style.setProperty("--if-color", color);
      head.style.setProperty("--if-alpha", c.alpha + "%");
      for (const [key, select, input] of controls) {
        const locked = key === "title" && c.style === 18;
        select.options[1].disabled = locked;
        select.options[1].textContent = locked
          ? tr("Цвет стиля №19", "Style 19 color")
          : tr("Как в теме", "Theme default");
      }
      readout.setText(slider.value + " %");
      samples.forEach(([b, s], i) => {
        press(b, i === c.style);
        s.style.setProperty("--if-color", color);
        s.style.setProperty("--if-alpha", c.alpha + "%");
        s.dataset.ifStyle = i;
      });
    }
    refresh();
    const chosen = samples[c.style]?.[0];
    if (chosen)
      grid.scrollTop = Math.max(0, chosen.offsetTop - grid.offsetTop - 8);
    const foot = root.createDiv("if-foot");
    const commit = (value) => {
      if (f) {
        if (p.app.vault.getAbstractFileByPath(f.path) !== f) {
          this.close();
          return;
        }
        if (value) {
          const rule = { ...value };
          for (const key of [
            "strength",
            "radius",
            "guideWidth",
            "fallback",
            "align",
            "localFiles",
            "selection",
            "external",
            "inheritIcon",
            "manualWins",
            "activeAlpha",
            "hideUnderline",
            "guideAlpha",
            "folderWeight",
          ])
            delete rule[key];
          if (panel.getScope() === "inherit") delete rule.scope;
          if (panel.getPolicy() === "inherit") delete rule.overlap;
          for (const [key] of parts)
            if (rule[key] === p.base[key]) delete rule[key];
          if (rule.mode === "auto") delete rule.color;
          p.rules.set(f.path, rule);
        } else p.rules.delete(f.path);
      } else p.base = value;
      p.persist();
      this.close();
      this.done?.();
    };
    if (f) {
      btn(foot, tr("Сбросить", "Reset"), () => commit(null));
      btn(foot, tr("Без окраски", "No color"), () =>
        commit({ ...c, mode: "off" }),
      );
    }
    btn(foot, tr("Отмена", "Cancel"), () => this.close());
    btn(foot, tr("Применить", "Apply"), () => commit(c), "mod-cta");
  }
  onClose() {
    this.contentEl.empty();
  }
}
class Options extends PluginSettingTab {
  display() {
    const { styles, conflicts, parts, scopes } = catalog();
    const p = this.owner,
      el = this.containerEl,
      b = p.base;
    el.empty();
    el.addClass("ff-settings");
    const tabs = el.createDiv("ff-tabs");
    const panes = [];
    let pane;
    function show(index) {
      panes.forEach(([btn, body], i) => {
        btn.setAttribute("aria-pressed", String(index === i));
        body.hidden = index !== i;
      });
    }
    const group = (index, name) => {
      const btn = tabs.createEl("button", { text: name });
      pane = el.createDiv("ff-page");
      panes[index] = [btn, pane];
      btn.onclick = () => {
        this.page = index;
        show(index);
      };
    };
    const setting = (name, desc) => {
      const item = new Setting(pane).setName(name);
      if (desc) item.setDesc(desc);
      return item;
    };
    const section = (name) => setting(name).setHeading();
    const preview = el.createDiv("if-panel");
    el.insertBefore(preview, tabs);
    const tree = preview.createDiv("if-tree");
    const head = tree.createDiv("if-sample");
    setIcon(head.createSpan({ cls: "if-chevron" }), "chevron-down");
    setIcon(head.createSpan(), "folder-open");
    head.createSpan({
      cls: "if-label",
      text: tr("Ворлдбилдинг", "Worldbuilding"),
    });
    const branch = tree.createDiv("if-branch");
    for (const title of [tr("Персонажи", "Characters")])
      branch.createDiv({ text: title, cls: "if-example" });
    const child = branch.createDiv("if-tree");
    const nestedHead = child.createDiv("if-sample");
    setIcon(nestedHead.createSpan(), "folder-open");
    nestedHead.createSpan({ cls: "if-label", text: tr("Магия", "Magic") });
    child.createDiv({ cls: "if-branch", text: tr("Заклинания", "Spells") });
    function update() {
      details(tree, b, b.color);
      head.style.setProperty("--if-color", b.color);
      head.style.setProperty("--if-alpha", b.alpha + "%");
      head.dataset.ifStyle = b.style;
      const full = b.overlap === "full";
      const accent = full ? b.color : "#569dff";
      details(
        child,
        full
          ? {
              ...b,
              inherited: true,
              arrow: "folder",
              guide: "folder",
              title: "folder",
            }
          : b,
        accent,
      );
      nestedHead.dataset.ifStyle = b.style;
      nestedHead.style.setProperty("--if-color", accent);
      nestedHead.style.setProperty("--if-alpha", b.alpha + "%");
    }
    update();
    const save = (key, value) => {
      b[key] = value;
      update();
      p.persist();
    };
    const range = (label, key, min, max, unit, reverse = false) => {
      const item = setting(label);
      const render = (v) => item.setName(label + " · " + v + unit);
      const value = reverse ? 100 - b[key] : b[key];
      render(value);
      item.addSlider((t) =>
        t
          .setLimits(min, max, 1)
          .setValue(value)
          .setDynamicTooltip()
          .onChange((v) => {
            render(v);
            save(key, reverse ? 100 - v : v);
          }),
      );
    };
    group(0, tr("Стиль", "Style"));
    section(tr("Фон папок", "Background"));
    setting(
      tr("Область заливки", "Fill area"),
      tr(
        "Вся ветка включает строку папки, вложенные папки и файлы. «Только стиль» убирает дополнительный фон.",
        "Entire branch includes files and subfolders. Style only removes the extra fill.",
      ),
    ).addDropdown((d) =>
      d
        .addOptions(scopes)
        .setValue(b.scope)
        .onChange((v) => save("scope", v)),
    );
    range(
      tr("Непрозрачность фона", "Background opacity"),
      "strength",
      0,
      100,
      " %",
    );
    range(tr("Скругление фона", "Corner radius"), "radius", 0, 20, " px");
    section(tr("Оформление строки", "Row style"));
    setting(tr("Стиль по умолчанию", "Default style"))
      .addDropdown((d) => {
        styles.forEach((name, i) => d.addOption(String(i), name));
        d.setValue(String(b.style)).onChange((v) => save("style", Number(v)));
      })
      .addButton((btn) =>
        btn
          .setButtonText(tr("Все 20 стилей", "All 20 styles"))
          .onClick(() => new Picker(p, null, () => this.display()).open()),
      );
    range(
      tr("Прозрачность стиля", "Style transparency"),
      "alpha",
      0,
      100,
      " %",
      true,
    );
    section(tr("Цвета дерева", "Tree colors"));
    for (const [key, label] of parts) {
      const custom = b[key].startsWith("#");
      const item = setting(
        label,
        key === "title"
          ? tr(
              "Стиль № 19 сам окрашивает название.",
              "Style 19 already colors the label.",
            )
          : "",
      );
      item.addDropdown((d) =>
        d
          .addOptions({
            folder: tr("Как у папки", "Folder color"),
            theme: tr("Как в теме", "Theme default"),
            custom: tr("Свой цвет", "Custom color"),
          })
          .setValue(custom ? "custom" : b[key])
          .onChange((v) => {
            save(key, v === "custom" ? b.color : v);
            this.display();
          }),
      );
      if (custom)
        item.addColorPicker((cp) =>
          cp.setValue(b[key]).onChange((v) => save(key, v)),
        );
    }
    range(tr("Толщина линии дерева", "Guide width"), "guideWidth", 1, 6, " px");
    range(
      tr("Непрозрачность линий", "Guide opacity"),
      "guideAlpha",
      0,
      100,
      " %",
    );
    setting(tr("Начертание названий", "Label weight")).addDropdown((d) =>
      d
        .addOptions({
          0: tr("Как в теме", "Theme default"),
          400: tr("Обычное", "Regular"),
          500: tr("Среднее", "Medium"),
          600: tr("Полужирное", "Semibold"),
          700: tr("Жирное", "Bold"),
        })
        .setValue(String(b.folderWeight))
        .onChange((v) => save("folderWeight", +v)),
    );
    group(2, tr("Цвета", "Colors"));
    section(tr("Цвет по умолчанию", "Default color"));
    setting(
      tr("Автоокраска по Iconic", "Follow Iconic"),
      tr(
        "Настройки из меню конкретной папки имеют приоритет.",
        "Individual folder settings take precedence.",
      ),
    ).addToggle((t) =>
      t.setValue(p.auto).onChange((v) => {
        p.auto = v;
        p.persist();
      }),
    );
    setting(
      tr(
        "Окрашивать папки без цвета Iconic",
        "Color folders without an icon color",
      ),
      tr(
        "Если цвет значка не задан, использовать запасной цвет.",
        "Use the fallback color when Iconic has no color.",
      ),
    ).addToggle((t) =>
      t.setValue(b.fallback).onChange((v) => save("fallback", v)),
    );
    setting(
      tr("Запасной цвет", "Fallback color"),
      tr(
        "Этот оттенок также используется в примере выше.",
        "Also used in the preview above.",
      ),
    ).addColorPicker((cp) =>
      cp.setValue(b.color).onChange((v) => save("color", v)),
    );
    group(1, tr("Наследование", "Inheritance"));
    section(tr("Цвета подпапок", "Subfolder colors"));
    setting(
      tr("Вложенные папки", "Subfolders"),
      tr(
        "Полное наследование передаёт цвет родителя всем уровням, включая папки без значка. «Фон родителя» сохраняет собственные акценты подпапок.",
        "Full inheritance passes the parent color down every level, even without an icon. Parent background keeps each subfolder’s accents.",
      ),
    ).addDropdown((d) =>
      d
        .addOptions(conflicts)
        .setValue(b.overlap)
        .onChange((v) => {
          save("overlap", v);
          fullSettings.hidden = v !== "full";
        }),
    );
    const fullSettings = pane.createDiv("ff-full");
    const toggle = (container, label, desc, key) =>
      new Setting(container)
        .setName(label)
        .setDesc(desc)
        .addToggle((t) => t.setValue(b[key]).onChange((v) => save(key, v)));
    toggle(
      fullSettings,
      tr("Сохранить ручные цвета", "Keep manual colors"),
      tr(
        "Ручной цвет начинает новую ветку наследования.",
        "A manual color starts a new branch.",
      ),
      "manualWins",
    );
    toggle(
      fullSettings,
      tr("Перекрашивать значки Iconic", "Tint Iconic icons"),
      tr(
        "Меняется только вид значка в проводнике.",
        "Only affects the file explorer.",
      ),
      "inheritIcon",
    );
    fullSettings.hidden = b.overlap !== "full";
    section(tr("Выделение", "Highlights"));
    setting(
      tr("Выравнивать по уровню папки", "Align with folder depth"),
      tr(
        "Полоса и эффект строки начинаются у края своей ветки.",
        "Start the accent at the edge of its branch.",
      ),
    ).addToggle((t) => t.setValue(b.align).onChange((v) => save("align", v)));
    setting(
      tr("Ограничить подсветку файлов", "Keep highlights inside branches"),
      tr(
        "Выделение и наведение остаются внутри ветки и не перекрывают линии дерева.",
        "Keep file highlights clear of tree guides.",
      ),
    ).addToggle((t) =>
      t.setValue(b.localFiles).onChange((v) => save("localFiles", v)),
    );
    setting(
      tr("Активный файл", "Active file"),
      tr(
        "Можно заменить яркий акцент ITS мягкой подсветкой в цвет папки.",
        "Use a subtle folder tint instead of the theme accent.",
      ),
    ).addDropdown((d) =>
      d
        .addOptions({
          theme: tr("Как в теме", "Theme default"),
          soft: tr("Цвет папки", "Folder color"),
        })
        .setValue(b.selection)
        .onChange((v) => save("selection", v)),
    );
    range(
      tr("Непрозрачность выделения", "Highlight opacity"),
      "activeAlpha",
      0,
      60,
      " %",
    );
    toggle(
      pane,
      tr("Скрыть подчёркивание", "Hide underline"),
      tr(
        "Для активного файла в цвете папки.",
        "Applies to the folder-colored highlight.",
      ),
      "hideUnderline",
    );
    section(tr("Совместимость", "Compatibility"));
    setting(
      "Explorer Colors",
      tr(
        "Определяет, какие папки с правилами Explorer Colors дополнительно оформляет этот плагин.",
        "Choose which folders managed by Explorer Colors also get Folderful styling.",
      ),
    ).addDropdown((d) =>
      d
        .addOptions({
          manual: tr("Только вручную", "Manual rules only"),
          other: tr("Пропускать все", "Skip all"),
          ours: tr("Оформлять все", "Style all"),
        })
        .setValue(b.external)
        .onChange((v) => save("external", v)),
    );
    group(3, tr("Правила", "Rules") + " · " + p.rules.size);
    tabs.insertBefore(panes[1][0], panes[2][0]);
    show(this.page ?? 0);
    section(tr("Индивидуальные настройки", "Folder rules"));
    setting(
      tr("Папок с отдельными правилами · ", "Custom rules · ") + p.rules.size,
      tr(
        "Откройте меню папки → «Цвет папки…» → «Сбросить», чтобы вернуть общие настройки.",
        "Right-click a folder and choose Folder color… → Reset to restore defaults.",
      ),
    );
    const rows = [];
    if (p.rules.size > 4) {
      const search = pane.createEl("input", {
        type: "search",
        cls: "ff-search",
      });
      search.placeholder = tr("Найти папку", "Find a folder");
      search.setAttribute("aria-label", search.placeholder);
      search.oninput = () => {
        for (const [path, node] of rows)
          node.hidden = !path
            .toLowerCase()
            .includes(search.value.trim().toLowerCase());
      };
    }
    for (const path of [...p.rules.keys()].sort((a, b) =>
      a.localeCompare(b, isRu() ? "ru" : "en"),
    )) {
      const folder = p.app.vault.getAbstractFileByPath(path);
      const item = setting(path);
      rows.push([path, item.settingEl]);
      if (folder instanceof TFolder)
        item.addButton((t) =>
          t
            .setButtonText(tr("Изменить", "Edit"))
            .onClick(() => new Picker(p, folder, () => this.display()).open()),
        );
      item.addButton((t) =>
        t.setButtonText(tr("Сбросить", "Reset")).onClick(() => {
          p.rules.delete(path);
          p.persist();
          this.display();
        }),
      );
    }
    // Tag the finished controls once instead of matching their descendants on every layout.
    for (const control of el.querySelectorAll(
      ".ff-page .setting-item-control",
    )) {
      const select = control.querySelector("select");
      const range = control.querySelector('input[type="range"]');
      if (select) control.classList.add("ff-select");
      if (range) control.classList.add("ff-range");
      if (select || range || control.querySelector("button")) {
        control.closest(".setting-item")?.classList.add("ff-stack");
      }
    }
  }
}
module.exports = class Folderful extends Plugin {
  async onload() {
    const data = (await this.loadData()) || {};
    this.auto = data.auto ?? true;
    this.base = { ...defaults, ...data.base };
    this.rules = new Map(Object.entries(data.rules || {}));
    this.saves = Promise.resolve();
    const tab = new Options(this.app, this);
    tab.owner = this;
    this.addSettingTab(tab);
    const w = this.app.workspace,
      v = this.app.vault;
    this.registerEvent(
      w.on("file-menu", (menu, file) => {
        if (file instanceof TFolder && !file.isRoot())
          menu.addItem((item) =>
            item
              .setTitle(tr("Цвет папки…", "Folder color…"))
              .setIcon("palette")
              .setSection("action")
              .onClick(() => new Picker(this, file).open()),
          );
      }),
    );
    this.addCommand({
      id: "choose-folder",
      name: tr("Выбрать папку для окраски", "Choose a folder to color"),
      callback: () => new FolderSearch(this).open(),
    });
    this.addCommand({
      id: "styles",
      name: tr("Выбрать общий стиль папок", "Choose the default folder style"),
      callback: () => new Picker(this, null).open(),
    });
    this.registerEvent(
      v.on("rename", (f, old) => {
        if (f instanceof TFolder) this.move(old, f.path);
      }),
    );
    this.registerEvent(
      v.on("delete", (f) => {
        if (f instanceof TFolder) this.move(f.path, null);
      }),
    );
    this.docs = new Map();
    w.onLayoutReady(() => {
      if (!this.docs) return;
      this.watch(document);
      this.registerEvent(
        w.on("css-change", () => {
          for (const { refreshTheme } of this.docs.values()) refreshTheme();
        }),
      );
      w.iterateAllLeaves((leaf) =>
        this.watch(leaf.containerEl?.ownerDocument || document),
      );
      this.registerEvent(
        w.on("window-open", (_, win) => this.watch(win.document)),
      );
      this.registerEvent(
        w.on("window-close", (_, win) => this.unwatch(win.document)),
      );
    });
  }
  parentColor(path) {
    const parent = path.slice(0, Math.max(0, path.lastIndexOf("/")));
    return parent ? ancestorColor(path, this.colors || new Map(), this) : "";
  }
  move(old, next) {
    let changed = false;
    for (const [path, c] of [...this.rules])
      if (path === old || path.startsWith(old + "/")) {
        this.rules.delete(path);
        if (next) this.rules.set(next + path.slice(old.length), c);
        changed = true;
      }
    if (changed) this.persist();
  }
  persist() {
    for (const { schedule } of this.docs.values()) schedule();
    const data = {
      base: this.base,
      auto: this.auto,
      rules: Object.fromEntries(this.rules),
    };
    this.saves = this.saves
      .then(() => this.saveData(data))
      .catch((e) => {
        console.error(e);
        new Notice(
          tr(
            "Folderful • Не удалось сохранить настройки",
            "Folderful • Could not save settings",
          ),
        );
      });
  }
  watch(doc) {
    if (this.docs.has(doc)) return;
    const win = doc.defaultView;
    let frame = 0;
    let nativeLayout = false;
    // Detect the explorer's layout on load and on theme changes, never on scroll.
    const refreshTheme = () => {
      const tokens = win.getComputedStyle(doc.body);
      nativeLayout =
        doc.body.dataset.theme !== "ITS Theme" &&
        !tokens.getPropertyValue("--explorer-item-padding").trim();
      schedule();
    };
    const schedule = () => {
      if (frame) return;
      frame = win.requestAnimationFrame(() => {
        frame = 0;
        for (const node of doc.querySelectorAll(".nav-folder[data-if-parts]")) {
          if (!node.querySelector(":scope > .nav-folder-title[data-path]"))
            details(node, null, "");
        }
        const colors = new Map();
        if (doc === document) this.colors = colors;
        for (const row of doc.querySelectorAll(selector)) {
          const rule = this.rules.get(row.dataset.path);
          const c = { ...defaults, ...this.base, ...rule, nativeLayout };
          const external = row.closest(
            ".explorer-color-enabled,.explorer-cascade-enabled",
          );
          const skip =
            external &&
            (c.external === "other" || (!rule && c.external === "manual"));
          const path = row.dataset.path;
          const parent =
            c.overlap === "full" ? ancestorColor(path, colors, this) : "";
          const blocked =
            skip || c.mode === "off" || (!rule && !this.auto && !parent);
          const own =
            c.mode === "manual"
              ? c.color
              : iconColor(row, this.app) || (c.fallback ? c.color : "");
          const follow =
            !blocked &&
            parent &&
            c.overlap === "full" &&
            !(c.manualWins && rule?.mode === "manual");
          const color = blocked ? "" : follow ? parent : own;
          colors.set(path, color);
          if (follow)
            Object.assign(c, {
              inherited: true,
              arrow: "folder",
              guide: "folder",
              title: "folder",
            });
          paint(row, c, color);
        }
      });
    };
    // Leave room for keyboard focus rings and inline renaming.
    const explorer = '[data-type="file-explorer"]';
    const outlined =
      ".nav-file-title:is(.has-focus,.is-being-renamed,.has-active-menu)";
    const syncOutline = (title) => {
      const file = title.parentElement;
      if (file?.matches(".nav-file") && file.closest(explorer)) {
        file.toggleAttribute("data-ff-unclip", title.matches(outlined));
      }
    };
    doc.querySelectorAll(outlined).forEach(syncOutline);
    const observer = new win.MutationObserver((records) => {
      for (const m of records) {
        if (
          m.attributeName === "class" &&
          m.target.matches?.(".nav-file-title")
        ) {
          syncOutline(m.target);
          continue;
        }
        const inside = m.target.closest?.(explorer);
        if (inside) schedule();
        for (const node of m.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (
            !inside &&
            !node.matches(explorer) &&
            !node.querySelector(explorer)
          )
            continue;
          if (node.matches(".nav-file-title")) syncOutline(node);
          node.querySelectorAll(outlined).forEach(syncOutline);
          schedule();
        }
      }
    });
    observer.observe(doc.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-path", "class", "style", "data-type"],
    });
    this.docs.set(doc, {
      schedule,
      refreshTheme,
      stop: () => {
        observer.disconnect();
        for (const file of doc.querySelectorAll("[data-ff-unclip]"))
          file.removeAttribute("data-ff-unclip");
        win.cancelAnimationFrame(frame);
        for (const row of doc.querySelectorAll(
          "[data-if-style].nav-folder-title",
        ))
          paint(row, null, "");
        for (const node of doc.querySelectorAll(".nav-folder[data-if-parts]"))
          details(node, null, "");
      },
    });
    refreshTheme();
  }
  unwatch(doc) {
    this.docs.get(doc)?.stop();
    this.docs.delete(doc);
  }
  onunload() {
    for (const doc of this.docs.keys()) this.unwatch(doc);
    this.docs = null;
  }
};
