"use strict";

// Fullscreen library and settings share one controller-driven focus system.
// Gamepad state is tracked PER device: a connected idle gamepad must never
// block actions from another Xbox/PlayStation controller.
async function openBigPicture() {
  if (document.querySelector(".big-picture")) return;
  const defaults = {
    view: "grid", background: "hero", buttonStyle: "auto", showTitle: true,
    showPlatform: true, blurBackground: true, dim: 65,
    scrollDirection: "vertical", columns: 4, rows: 2, iconSize: 100,
    defaultBackgroundHeroColor: false, cartridgeSpacing: 24,
    showHeading: true, showClock: true, showControls: true,
    animateWaves: true, glowStrength: 70, heroBlur: 25,
  };
  const prefs = { ...defaults, ...(await api.BigPictureOptions()) };
  if (!["auto", "xbox", "playstation"].includes(prefs.buttonStyle)) prefs.buttonStyle = "auto";
  if (!["vertical", "horizontal"].includes(prefs.scrollDirection)) prefs.scrollDirection = "vertical";
  prefs.columns = Number.isInteger(prefs.columns) ? Math.max(1, Math.min(8, prefs.columns)) : 4;
  prefs.rows = Number.isInteger(prefs.rows) ? Math.max(1, Math.min(4, prefs.rows)) : 2;
  prefs.iconSize = Number.isFinite(prefs.iconSize)
    ? Math.max(80, Math.min(180, Math.round(prefs.iconSize / 10) * 10)) : 100;
  prefs.cartridgeSpacing = Number.isFinite(prefs.cartridgeSpacing)
    ? Math.max(0, Math.min(48, Math.round(prefs.cartridgeSpacing / 4) * 4)) : 24;
  prefs.glowStrength = Number.isFinite(prefs.glowStrength)
    ? Math.max(0, Math.min(100, Math.round(prefs.glowStrength / 10) * 10)) : 70;
  prefs.heroBlur = Number.isFinite(prefs.heroBlur)
    ? Math.max(0, Math.min(40, Math.round(prefs.heroBlur / 5) * 5)) : 25;
  const iconPack = window.VoyagerGamepadIcons;
  const previous = document.activeElement;
  const panel = el("section", null, "big-picture");
  panel.setAttribute("aria-label", "Big Picture");
  const background = el("div", null, "bp-hero-background");
  // Original layered wave artwork: no video, canvas loop or external assets.
  // CSS moves these paths very slowly while the standard background is active.
  const waves = el("div", null, "bp-default-waves");
  waves.setAttribute("aria-hidden", "true");
  waves.innerHTML = `
    <svg class="bp-waves-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" focusable="false">
      <defs>
        <linearGradient id="bp-wave-blue" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stop-color="#102d68" stop-opacity="0"/>
          <stop offset=".32" stop-color="#2368cb" stop-opacity=".25"/>
          <stop offset=".72" stop-color="#1d9deb" stop-opacity=".43"/>
          <stop offset="1" stop-color="#223b99" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="bp-wave-cyan" x1="0" x2="1" y1="0" y2=".15">
          <stop offset="0" stop-color="#2658c7" stop-opacity="0"/>
          <stop offset=".48" stop-color="#44b7f2" stop-opacity=".24"/>
          <stop offset="1" stop-color="#5b5ac3" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="bp-wave-violet" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stop-color="#193877" stop-opacity="0"/>
          <stop offset=".56" stop-color="#5969c6" stop-opacity=".18"/>
          <stop offset="1" stop-color="#172c75" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <g class="bp-wave-drift bp-wave-drift-back">
        <path class="bp-wave-path" fill="url(#bp-wave-violet)" d="M-190 690 C200 410 370 800 770 530 S1330 370 1790 600 L1790 1020 L-190 1020 Z"/>
        <path class="bp-wave-path" fill="url(#bp-wave-blue)" d="M-170 715 C120 540 340 820 690 635 S1300 435 1760 705 L1760 990 L-170 990 Z"/>
      </g>
      <g class="bp-wave-drift bp-wave-drift-front">
        <path class="bp-wave-path" fill="url(#bp-wave-cyan)" d="M-180 780 C250 585 390 900 770 675 S1310 535 1790 730 L1790 1010 L-180 1010 Z"/>
        <path class="bp-wave-path" fill="url(#bp-wave-blue)" d="M-180 855 C240 715 410 975 820 785 S1450 645 1790 820 L1790 1040 L-180 1040 Z"/>
      </g>
    </svg>`;
  // Give each scene its own gradient IDs; two complete scenes crossfade as
  // one composited image so bottom waves never lag the background tint.
  const waveMarkup = waves.innerHTML;
  const waveScenes = [0, 1].map(slot => {
    const scene = el("div", null, "bp-wave-scene");
    scene.innerHTML = waveMarkup.replace(/bp-wave-(blue|cyan|violet)/g,
      (_match, name) => `bp-wave-${name}-${slot}`);
    return scene;
  });
  waveScenes[0].classList.add("is-active");
  waves.replaceChildren(...waveScenes);
  const heroLayers = [
    el("div", null, "bp-hero-layer"),
    el("div", null, "bp-hero-layer"),
  ];
  background.append(waves, ...heroLayers);
  const logo = el("img", null, "bp-logo");
  logo.src = "/icon.ico";
  logo.alt = "Voyager";
  const platformHeading = el("h1", "Biblioteca de jogos");
  const heading = add(el("div", null, "bp-heading"), logo, add(
    el("div"), el("small", "BIBLIOTECA DE JOGOS"), platformHeading,
  ));
  const clock = el("time", "", "bp-clock");
  clock.setAttribute("aria-label", "Horário local");
  const clockDivider = el("span", "|", "bp-clock-divider");
  clockDivider.setAttribute("aria-hidden", "true");
  const settingsButton = btn("", () => showSettings(true), "bp-open-settings");
  settingsButton.setAttribute("aria-label", "Configurações (Select)");
  const exit = btn("", close, "bp-exit");
  exit.setAttribute("aria-label", "Sair do Big Picture");
  const headerActions = add(
    el("div", null, "bp-header-actions"), clock, clockDivider, settingsButton, exit,
  );
  const grid = el("div", null, "bp-grid");
  grid.setAttribute("aria-label", "Jogos da categoria selecionada");
  const libraryNav = el("nav", null, "bp-library-nav");
  libraryNav.setAttribute("aria-label", "Categorias de jogos");
  const libraryNavHeading = el("span", "EXPLORAR", "bp-library-nav-heading");
  const libraryFilters = el("div", null, "bp-library-filters");
  libraryNav.append(libraryNavHeading, libraryFilters);
  const sectionLabel = el("span", "TODOS OS JOGOS", "bp-library-kicker");
  const featuredTitle = el("h2", "Biblioteca de jogos", "bp-library-title");
  const featuredDescription = el("p", "Selecione um jogo para começar.", "bp-library-description");
  const sectionCount = el("span", "", "bp-library-count");
  const libraryIntro = add(el("div", null, "bp-library-intro"),
    add(el("div", null, "bp-library-featured"), sectionLabel, featuredTitle, featuredDescription), sectionCount);
  const libraryContent = add(el("div", null, "bp-library-content"), libraryIntro, grid);
  const libraryShell = add(el("div", null, "bp-library-shell"), libraryNav, libraryContent);
  const status = el("p", "", "bp-status");
  status.setAttribute("role", "status");
  const hints = el("div", null, "bp-controls");
  const footer = add(el("footer"), status, hints);
  const settingsView = el("section", null, "bp-settings");
  settingsView.setAttribute("aria-label", "Configurações do Big Picture");
  settingsView.hidden = true;
  const settingsSurface = el("div", null, "bp-settings-surface");
  const settingsHeader = el("div", null, "bp-settings-header");
  const settingsKicker = el("span", "VOYAGER  /  BIG PICTURE", "bp-settings-kicker");
  const settingsTitle = el("h2", "Configurações");
  const settingsDescription = el("p", "Escolha uma categoria para personalizar sua biblioteca.");
  settingsHeader.append(settingsKicker, settingsTitle, settingsDescription);
  const settingsBody = el("div", null, "bp-settings-body");
  const settingsCategories = el("nav", null, "bp-settings-categories");
  settingsCategories.setAttribute("aria-label", "Categorias de configurações");
  const settingsList = el("div", null, "bp-settings-list");
  settingsBody.append(settingsCategories, settingsList);
  const settingsHelp = el("div", null, "bp-settings-help");
  settingsSurface.append(settingsHeader, settingsBody, settingsHelp);
  settingsView.append(settingsSurface);
  const rows = [...games].sort((a, b) =>
    (a.Config.title || a.ID).localeCompare(b.Config.title || b.ID, "pt-BR"));
  const categoryOf = game => game.Config.category?.trim() || game.Config.platform?.trim() || "Jogos";
  const categoryKey = name => name.toLocaleLowerCase("pt-BR");
  const grouped = new Map();
  for (const game of rows) {
    const name = categoryOf(game), key = categoryKey(name);
    if (!grouped.has(key)) grouped.set(key, { key, name, count: 0 });
    grouped.get(key).count++;
  }
  const groups = [{ key: "", name: "Todos os jogos", count: rows.length },
    ...[...grouped.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))];
  let activeGroup = "", visibleIndices = [];
  const filterButtons = groups.map((group, index) => {
    const button = btn("", () => applyGroup(group.key), "bp-library-filter");
    button.append(el("span", group.name, "bp-filter-name"),
      el("span", String(group.count), "bp-filter-count"));
    button.setAttribute("aria-label", group.name + ", " + group.count + " jogos");
    button.dataset.category = group.key;
    button.onfocus = () => { if (!settingsOpen) libraryNav.dataset.focusIndex = index; };
    libraryFilters.append(button);
    return button;
  });
  const cards = [];
  const covers = [];
  const titles = [];
  const platforms = [];
  let selected = 0, frame = 0, busy = false, closing = false;
  let settingsOpen = false, settingsIndex = 0, settingsPage = "categories";
  let settingsCategory = "library", settingsEditor = null;
  let settingsFocus = [], categoryButtons = [];
  let currentFamily = "", renderedButtonStyle = "", lastDetectedFamily = "xbox", activePadIndex = null, saveChain = Promise.resolve();
  const accentCache = new Map();
  let accentRequestSerial = 0;
  const accentRequests = new Map();
  let heroAccent = "", waveColor = "", waveSlot = 0;
  const heldByPad = new Map();
  let heroSlot = 0, heroRequestedId = "", heroSerial = 0;

  for (const [i, game] of rows.entries()) {
    const title = game.Config.title || game.ID;
    const card = btn("", () => start(i), "bp-card");
    const cover = el("div", title.slice(0, 1), "bp-cover");
    const name = el("strong", title, "bp-card-title");
    const platform = el("small", game.Config.platform || "", "bp-card-platform");
    card.append(cover, name, platform);
    card.onfocus = () => { if (!settingsOpen) select(i, false); };
    grid.append(card);
    cards.push(card);
    covers.push(cover);
    titles.push(name);
    platforms.push(platform);
  }
  if (!rows.length) grid.append(el("p", "Adicione jogos no modo desktop para começar.", "bp-library-empty"));

  const categories = [
    ["library", "▦", "Biblioteca", "Capas, cartuchos e informações dos jogos."],
    ["layout", "▥", "Organização", "Rolagem, tamanho e espaçamento."],
    ["background", "◉", "Fundo e cores", "Hero, ondas e destaque da seleção."],
    ["interface", "◫", "Interface", "Textos, relógio e dicas na tela."],
    ["controls", "✣", "Controles", "Ícones e navegação por controle."],
  ];
  // [category, key, title, description, choices | [min, max, step, unit] | null (toggle)]
  const options = [
    ["library", "view", "Arte dos jogos", "Capas verticais ou cartuchos transparentes.", [["grid", "Capas Grid"], ["cartridge", "Cartuchos"]]],
    ["library", "showTitle", "Nome dos jogos", "Exibir abaixo da arte."],
    ["library", "showPlatform", "Plataforma dos jogos", "Exibir abaixo de cada jogo."],
    ["layout", "scrollDirection", "Direção da rolagem", "Vertical ou horizontal.", [["vertical", "Vertical"], ["horizontal", "Horizontal"]]],
    ["layout", "columns", "Colunas visíveis", "Jogos lado a lado.", [1, 8, 1, ""]],
    ["layout", "rows", "Linhas visíveis", "Linhas por tela.", [1, 4, 1, ""]],
    ["layout", "iconSize", "Tamanho da arte", "Escala das capas e cartuchos.", [80, 180, 10, "%"]],
    ["layout", "cartridgeSpacing", "Espaço entre cartuchos", "Distância entre as imagens.", [0, 48, 4, " px"]],
    ["background", "background", "Imagem de fundo", "Hero do jogo ou ondas do Voyager.", [["hero", "Hero do jogo"], ["solid", "Ondas padrão"]]],
    ["background", "defaultBackgroundHeroColor", "Cor das ondas", "Segue a Hero ou a cor do tema.", [[false, "Cor do tema"], [true, "Seguir cor da Hero"]]],
    ["background", "animateWaves", "Animar ondas", "Movimento suave no fundo padrão."],
    ["background", "blurBackground", "Desfocar Hero", "Suaviza a imagem de fundo."],
    ["background", "heroBlur", "Intensidade do desfoque", "Raio do desfoque da Hero.", [0, 40, 5, " px"]],
    ["background", "dim", "Escurecer Hero", "Melhora a leitura sobre imagens claras.", [10, 90, 5, "%"]],
    ["background", "glowStrength", "Brilho do cartucho", "Intensidade do contorno na cor da Hero.", [0, 100, 10, "%"]],
    ["interface", "showHeading", "Cabeçalho da biblioteca", "Nome da plataforma no topo."],
    ["interface", "showClock", "Relógio", "Horário no canto superior."],
    ["interface", "showControls", "Dicas de controle", "Comandos na parte inferior."],
    ["controls", "buttonStyle", "Ícones dos botões", "Automático segue o controle usado por último.", [["auto", "Automático"], ["xbox", "Xbox"], ["playstation", "PlayStation"]]],
  ];
  const optionValue = spec => {
    const choice = spec[4];
    if (!choice) return prefs[spec[1]] ? "Ativado" : "Desativado";
    if (typeof choice[0] === "number") return prefs[spec[1]] + choice[3];
    return choice.find(([value]) => value === prefs[spec[1]])?.[1] || "";
  };
  function commitOption(spec, value) {
    if (prefs[spec[1]] === value) return;
    prefs[spec[1]] = value;
    renderPreferences();
    queueSave();
    if (settingsOpen) {
      settingsList.querySelector(`[data-setting="${spec[1]}"] .bp-setting-value`)?.replaceChildren(optionValue(spec));
      const display = settingsList.querySelector(".bp-value-display");
      if (display && settingsPage === "editor") display.textContent = optionValue(spec);
      const slider = settingsList.querySelector(".bp-value-slider");
      if (slider && document.activeElement !== slider) slider.value = value;
    }
  }
  function focusSettings(index) {
    settingsIndex = Math.max(0, Math.min(settingsFocus.length - 1, index));
    const target = settingsFocus[settingsIndex];
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function registerFocus(button) {
    const index = settingsFocus.length;
    button.onfocus = () => { settingsIndex = index; };
    settingsFocus.push(button);
    return button;
  }
  function renderSettings(focus = true) {
    if (!settingsOpen) return;
    const group = categories.find(item => item[0] === settingsCategory) || categories[0];
    settingsTitle.textContent = settingsPage === "categories" ? "Configurações" :
      settingsPage === "options" ? group[2] : settingsEditor[2];
    settingsDescription.textContent = settingsPage === "categories"
      ? "Personalize sua biblioteca. As alterações aparecem imediatamente."
      : settingsPage === "options" ? group[3] : settingsEditor[3];
    settingsCategories.replaceChildren();
    settingsList.replaceChildren();
    settingsCategories.classList.toggle("is-browsing", settingsPage === "categories");
    settingsSurface.classList.toggle("is-editor", settingsPage === "editor");
    settingsFocus = [];
    categoryButtons = categories.map((item, index) => {
      const button = btn("", () => {
        settingsCategory = item[0]; settingsPage = "options"; settingsIndex = 0; renderSettings();
      }, "bp-category");
      button.onfocus = () => { if (settingsPage === "categories") settingsIndex = index; };
      button.classList.toggle("is-selected", item[0] === settingsCategory && settingsPage !== "categories");
      button.append(el("span", item[1], "bp-category-icon"), el("span", item[2]), el("span", "›", "bp-category-chevron"));
      settingsCategories.append(button);
      return button;
    });
    if (settingsPage === "categories") {
      settingsFocus = categoryButtons;
      settingsList.append(el("div", "ESCOLHA UMA CATEGORIA", "bp-settings-eyebrow"),
        el("p", "Navegue com o direcional ou as setas. Use A ou Enter para abrir; B ou Esc para voltar.", "bp-settings-intro"),
        el("div", "Suas escolhas são salvas automaticamente.", "bp-settings-note"));
    } else if (settingsPage === "options") {
      settingsList.append(el("div", group[2].toUpperCase(), "bp-settings-eyebrow"));
      for (const spec of options.filter(item => item[0] === settingsCategory)) {
        const button = btn("", () => {
          if (!spec[4]) { commitOption(spec, !prefs[spec[1]]); focusSettings(settingsIndex); }
          else { settingsEditor = spec; settingsPage = "editor";
            settingsIndex = typeof spec[4][0] === "number" ? 0 :
              Math.max(0, spec[4].findIndex(([value]) => value === prefs[spec[1]]));
            renderSettings(); }
        }, "bp-setting");
        button.dataset.setting = spec[1];
        button.append(add(el("span", null, "bp-setting-copy"), el("strong", spec[2]), el("small", spec[3])),
          el("span", optionValue(spec), "bp-setting-value"), el("span", spec[4] ? "›" : "", "bp-setting-chevron"));
        registerFocus(button);
        settingsList.append(button);
      }
      settingsList.append(registerFocus(btn("←  Todas as categorias", settingsBack, "bp-settings-back")));
    } else if (typeof settingsEditor[4][0] !== "number") {
      settingsList.append(el("div", "ESCOLHA UMA OPÇÃO", "bp-settings-eyebrow"));
      for (const [value, label] of settingsEditor[4]) {
        const button = btn("", () => { commitOption(settingsEditor, value); settingsBack(); }, "bp-setting bp-setting-choice");
        button.append(el("span", label), el("span", prefs[settingsEditor[1]] === value ? "✓" : "", "bp-choice-check"));
        settingsList.append(registerFocus(button));
      }
    } else {
      const spec = settingsEditor;
      settingsList.append(el("div", "AJUSTE O VALOR", "bp-settings-eyebrow"));
      const adjust = step => commitOption(spec,
        Math.max(spec[4][0], Math.min(spec[4][1], prefs[spec[1]] + step * spec[4][2])));
      const editor = el("div", null, "bp-value-editor");
      const minus = btn("−", () => adjust(-1), "bp-value-step");
      minus.setAttribute("aria-label", "Diminuir " + spec[2]);
      const plus = btn("+", () => adjust(1), "bp-value-step");
      plus.setAttribute("aria-label", "Aumentar " + spec[2]);
      const slider = el("input", null, "bp-value-slider");
      slider.type = "range"; slider.min = spec[4][0]; slider.max = spec[4][1];
      slider.step = spec[4][2]; slider.value = prefs[spec[1]];
      slider.setAttribute("aria-label", spec[2]);
      slider.oninput = () => commitOption(spec, Number(slider.value));
      editor.append(minus, el("strong", optionValue(spec), "bp-value-display"), plus, slider);
      settingsList.append(editor, registerFocus(btn("Concluir ajuste", settingsBack, "bp-settings-back")),
        el("p", "Esquerda/direita para ajustar. A ou Enter para concluir.", "bp-settings-tip"));
    }
    settingsHelp.textContent = settingsPage === "editor" && typeof settingsEditor[4][0] === "number"
      ? "◀ ▶  Ajustar     A / Enter  Concluir     B / Esc  Voltar"
      : "↑ ↓  Navegar     A / Enter  Selecionar     B / Esc  Voltar";
    if (focus) focusSettings(settingsIndex);
  }
  function settingsBack() {
    if (settingsPage === "editor") {
      const key = settingsEditor[1]; settingsPage = "options";
      settingsIndex = options.filter(item => item[0] === settingsCategory).findIndex(item => item[1] === key);
      settingsEditor = null; renderSettings();
    } else if (settingsPage === "options") {
      settingsPage = "categories"; settingsIndex = categories.findIndex(item => item[0] === settingsCategory);
      renderSettings();
    } else showSettings(false);
  }

  panel.append(background, add(el("header", null, "bp-topbar"), heading, headerActions),
    libraryShell, footer, settingsView);
  document.body.append(panel);
  updateClock();
  const clockInterval = window.setInterval(updateClock, 10000);
  main.inert = document.querySelector("aside").inert = true;
  window.runtime.WindowFullscreen();
  renderPreferences();
  applyGroup("");
  if (!cards.length) settingsButton.focus();
  refreshGlyphs("xbox");
  document.addEventListener("keydown", key, true);
  // In horizontal mode a regular vertical mouse-wheel gesture scrolls sideways.
  grid.addEventListener("wheel", (event) => {
    if (prefs.scrollDirection !== "horizontal" || settingsOpen ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
        grid.scrollWidth <= grid.clientWidth) return;
    grid.scrollLeft += event.deltaY;
    event.preventDefault();
  }, { passive: false });
  frame = requestAnimationFrame(poll);

  function updateClock() {
    const now = new Date();
    clock.textContent = String(now.getHours()).padStart(2, "0") + ":" +
      String(now.getMinutes()).padStart(2, "0");
  }
  function queueSave() {
    const snapshot = { ...prefs };
    const task = saveChain.catch(() => {}).then(() => api.SaveBigPictureOptions(snapshot));
    saveChain = task;
    safe(async () => await task);
  }
  function renderPreferences() {
    panel.dataset.view = prefs.view;
    panel.classList.toggle("bp-cartridges", prefs.view === "cartridge");
    panel.classList.toggle("bp-scroll-horizontal", prefs.scrollDirection === "horizontal");
    grid.style.setProperty("--bp-columns", String(prefs.columns));
    grid.style.setProperty("--bp-rows", String(prefs.rows));
    // The new displayed 100% equals the previous release's 80%.
    // Applies to both cover types and the subtly enlarged selected cartridge.
    const effectiveScale = prefs.iconSize / 100 * 0.8;
    grid.style.setProperty("--bp-icon-scale", String(Number(effectiveScale.toFixed(3))));
    grid.style.setProperty("--bp-selected-scale", String(Number((effectiveScale * 1.055).toFixed(3))));
    grid.style.setProperty("--bp-cartridge-spacing", prefs.cartridgeSpacing + "px");
    // Even when CSS grid gap is 0, each transparent cartridge PNG contains
    // invisible side margins. Compact the tracks an extra 22% at 0px, keeping
    // the rendered artwork at the requested size with inverse cover scaling.
    // Restore the ordinary track width progressively as spacing increases.
    const compactness = 0.78 + 0.22 * (prefs.cartridgeSpacing / 48);
    const trackScale = Math.min(1, effectiveScale * compactness);
    const coverScale = effectiveScale / trackScale;
    grid.style.setProperty("--bp-cartridge-track-scale", String(Number(trackScale.toFixed(3))));
    grid.style.setProperty("--bp-cartridge-visual-scale", String(Number(coverScale.toFixed(3))));
    grid.style.setProperty("--bp-cartridge-visual-selected-scale", String(Number((coverScale * 1.055).toFixed(3))));
    grid.style.setProperty("--bp-neighbor-push", Math.min(7, 2 + prefs.cartridgeSpacing / 6).toFixed(1) + "px");
    panel.classList.toggle("bp-hide-title", !prefs.showTitle);
    panel.classList.toggle("bp-hide-platform", !prefs.showPlatform);
    panel.classList.toggle("bp-hide-heading", !prefs.showHeading);
    panel.classList.toggle("bp-hide-clock", !prefs.showClock);
    panel.classList.toggle("bp-hide-controls", !prefs.showControls);
    panel.classList.toggle("bp-pause-waves", !prefs.animateWaves);
    panel.classList.toggle("bp-blur-hero", prefs.blurBackground);
    panel.style.setProperty("--bp-dim", String(prefs.dim / 100));
    panel.style.setProperty("--bp-hero-blur", prefs.heroBlur + "px");
    refreshGlow();
    for (let i = 0; i < covers.length; i++) {
      const game = rows[i], cover = covers[i];
      const kind = prefs.view === "cartridge" ? "cartridge" : "grid";
      // Changing rows/columns/size should not reload artwork and flicker.
      if (cover.dataset.kind === kind) continue;
      const img = image(game.ID, kind);
      if (kind === "cartridge") {
        img.onerror = () => {
          if (img.isConnected) img.replaceWith(image(game.ID, "grid"));
        };
      }
      cover.replaceChildren(el("span", (game.Config.title || game.ID).slice(0, 1)), img);
      cover.dataset.kind = kind;
    }
    refreshSelectionSpacing();
    if (cards[selected]) {
      cards[selected].scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    refreshBackground();
    refreshWaveColor(heroAccent || themeAccent());
    refreshGlyphs(lastDetectedFamily);
  }
  function applyGroup(key) {
    activeGroup = groups.some(group => group.key === key) ? key : "";
    const current = groups.find(group => group.key === activeGroup);
    visibleIndices = rows.flatMap((game, index) =>
      !activeGroup || categoryKey(categoryOf(game)) === activeGroup ? [index] : []);
    cards.forEach((card, index) => { card.hidden = !visibleIndices.includes(index); });
    filterButtons.forEach(button => {
      const active = button.dataset.category === activeGroup;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    sectionLabel.textContent = activeGroup ? "CATEGORIA" : "SUA BIBLIOTECA";
    sectionCount.textContent = visibleIndices.length + (visibleIndices.length === 1 ? " JOGO" : " JOGOS");
    libraryNav.dataset.focusIndex = groups.findIndex(group => group.key === activeGroup);
    grid.scrollTop = 0;
    grid.scrollLeft = 0;
    if (visibleIndices.length) select(visibleIndices.includes(selected) ? selected : visibleIndices[0]);
    else {
      featuredTitle.textContent = current.name;
      featuredDescription.textContent = "Adicione um jogo no modo desktop para preencher esta categoria.";
    }
  }
  function moveCategory(step) {
    const index = groups.findIndex(group => group.key === activeGroup);
    const next = Math.max(0, Math.min(groups.length - 1, index + step));
    if (next !== index) applyGroup(groups[next].key);
  }
  function refreshSelectionSpacing() {
    // Push only the immediate side neighbors, by a few pixels. Respect the
    // different grid ordering in horizontal (column-first) mode.
    for (const card of cards) {
      card.classList.remove("bp-neighbor-left", "bp-neighbor-right");
    }
    if (!cards[selected]) return;
    const horizontal = prefs.scrollDirection === "horizontal";
    const position = visibleIndices.indexOf(selected);
    if (position < 0) return;
    const track = horizontal ? prefs.rows : prefs.columns;
    if (horizontal || position % track !== 0)
      cards[visibleIndices[position - (horizontal ? track : 1)]]?.classList.add("bp-neighbor-left");
    if (horizontal || position % track !== track - 1)
      cards[visibleIndices[position + (horizontal ? track : 1)]]?.classList.add("bp-neighbor-right");
  }
  function refreshBackground() {
    const solid = prefs.background !== "hero";
    panel.classList.toggle("bp-default-background", solid);
    if (solid || !rows[selected]) return;
    const id = rows[selected].ID;
    // Do not reload the Hero when adjusting visual settings.
    if (id === heroRequestedId) return;
    heroRequestedId = id;
    const serial = ++heroSerial;
    const nextSlot = 1 - heroSlot;
    const art = image(id, "hero");
    art.alt = "";
    art.onload = () => {
      if (serial !== heroSerial || !panel.isConnected) return;
      heroLayers[nextSlot].classList.add("is-active");
      heroLayers[heroSlot].classList.remove("is-active");
      heroSlot = nextSlot;
    };
    art.onerror = () => {
      if (serial === heroSerial) heroRequestedId = "";
      art.remove();
    };
    heroLayers[nextSlot].replaceChildren(art);
  }
  // App preferences -> "Aparência e loading / Cor de destaque" sets --accent.
  function normalizedColor(value) {
    return /^#[0-9a-f]{6}$/i.test(value || "") ? value.toUpperCase() : "#B6BDC8";
  }
  function themeAccent() {
    return normalizedColor(getComputedStyle(document.documentElement).getPropertyValue("--accent").trim());
  }
  function refreshWaveColor(color) {
    const followHero = !!prefs.defaultBackgroundHeroColor;
    panel.classList.toggle("bp-wave-follows-hero", followHero);
    const hex = followHero ? normalizedColor(color) : themeAccent();
    // The kicker always follows the same palette mode, even with a Hero
    // photo as the visible background rather than the animated waves.
    panel.style.setProperty("--bp-heading-accent", hex);
    if (waveColor === hex) return;
    const [r,g,b] = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255);
    const max = Math.max(r,g,b), min = Math.min(r,g,b), delta = max-min;
    let hue = 214;
    if (delta > 0.0001) {
      if (max === r) hue = ((g-b)/delta)%6;
      else if (max === g) hue = (b-r)/delta+2;
      else hue = (r-g)/delta+4;
      hue = (hue*60+360)%360;
    }
    const h = Math.round(hue);
    const palette = {
      "--bp-wave-deep": `hsl(${h} 60% 7%)`,
      "--bp-wave-mid": `hsl(${h} 68% 16%)`,
      "--bp-wave-light": `hsl(${h} 72% 23%)`,
      "--bp-wave-hue-shift": `${Math.round(hue-214)}deg`,
    };
    // Recolor an invisible, independent background+SVG scene. A single
    // opacity fade changes ALL wave bands and backdrop together; never
    // interpolate hue-rotate through unwanted intermediate green colors.
    const slot = 1-waveSlot;
    const next = waveScenes[slot];
    for (const [name,value] of Object.entries(palette)) next.style.setProperty(name,value);
    next.dataset.accent = hex;
    next.classList.add("is-active");
    waveScenes[waveSlot].classList.remove("is-active");
    waveSlot = slot;
    waveColor = hex;
  }
  function refreshGlyphs(detectedFamily) {
    lastDetectedFamily = detectedFamily || "xbox";
    const family = prefs.buttonStyle === "auto" ? lastDetectedFamily : prefs.buttonStyle;
    if (family === currentFamily && renderedButtonStyle === prefs.buttonStyle) return;
    currentFamily = family;
    renderedButtonStyle = prefs.buttonStyle;
    panel.dataset.controller = family;
    exit.replaceChildren(
      iconPack?.button(1, family, "") || el("span", "B"), el("span", "Sair"),
    );
    settingsButton.replaceChildren(
      iconPack?.button(8, family, "Select") || el("span", "Select"),
      el("span", "Configurações"),
    );
    const hint = (icons, label) => {
      const wrapper = el("span", null, "bp-hint");
      const artwork = el("span", null, "bp-hint-icons");
      artwork.append(...icons.filter(Boolean));
      wrapper.append(artwork, el("span", label));
      return wrapper;
    };
    hints.replaceChildren(
      hint([iconPack?.icon("generic_dpad_up"), iconPack?.stick("left")], "Navegar"),
      hint([iconPack?.button(0, family)], "Selecionar / jogar"),
      ...(groups.length > 1 ? [hint([iconPack?.button(4, family), iconPack?.button(5, family)], "Categorias")] : []),
      hint([iconPack?.button(1, family)], "Voltar"),
      hint([iconPack?.button(8, family)], "Configurações"),
    );
  }
  // Cache current and neighboring games' dominant Hero colors.
  // Keep the previous complete palette visible until the new color is ready,
  // then change the glow, kicker and BOTH wave layers in one update.
  function requestAccent(id) {
    if (accentCache.has(id)) return Promise.resolve(accentCache.get(id));
    if (accentRequests.has(id)) return accentRequests.get(id);
    const task = api.BigPictureAccent(id)
      .then(value => normalizedColor(value))
      .catch(() => themeAccent())
      .then(color => { accentCache.set(id,color); return color; })
      .finally(() => accentRequests.delete(id));
    accentRequests.set(id,task);
    return task;
  }
  function prefetchNeighborAccents() {
    const offset = prefs.scrollDirection === "horizontal" ? prefs.rows : 1;
    const position = visibleIndices.indexOf(selected);
    for (const i of [visibleIndices[position-offset],visibleIndices[position+offset]]) {
      const id=rows[i]?.ID;
      if (id) requestAccent(id);
    }
  }
  function refreshAccent() {
    const id = rows[selected]?.ID;
    const serial = ++accentRequestSerial;
    const apply = color => {
      if (serial !== accentRequestSerial || !panel.isConnected) return;
      heroAccent = normalizedColor(color);
      refreshGlow();
      refreshWaveColor(heroAccent);
    };
    if (!id) { apply(themeAccent()); return; }
    // Never flash a neutral or stale background on an uncached game.
    if (accentCache.has(id)) apply(accentCache.get(id));
    else requestAccent(id).then(apply);
    prefetchNeighborAccents();
  }
  function refreshGlow() {
    const color = normalizedColor(heroAccent || themeAccent());
    const alpha = opacity => Math.round(opacity * prefs.glowStrength / 100 * 255)
      .toString(16).padStart(2, "0");
    panel.style.setProperty("--bp-glow-color", color + alpha(1));
    panel.style.setProperty("--bp-glow-soft", color + alpha(.53));
    panel.style.setProperty("--bp-glow-wide", color + alpha(.31));
  }
  function select(index, focus = true) {
    if (!cards[index] || cards[index].hidden) return;
    cards[selected]?.classList.remove("selected");
    selected = index;
    platformHeading.textContent = rows[index]?.Config?.platform?.trim() || "Biblioteca de jogos";
    featuredTitle.textContent = rows[index].Config.title || rows[index].ID;
    featuredDescription.textContent = (rows[index].Config.description || "").trim() ||
      (categoryOf(rows[index]) + " · Pronto para jogar");
    cards[index].classList.add("selected");
    refreshSelectionSpacing();
    if (focus) cards[index].focus({ preventScroll: true });
    cards[index].scrollIntoView({ block: "nearest", inline: "nearest" });
    refreshBackground();
    refreshAccent();
  }
  function showSettings(open) {
    settingsOpen = open;
    settingsView.hidden = !open;
    grid.inert = open;
    libraryNav.inert = open;
    settingsButton.inert = open;
    exit.inert = open;
    if (open) {
      settingsPage = "categories";
      settingsIndex = Math.max(0, categories.findIndex(item => item[0] === settingsCategory));
      renderSettings();
    }
    else if (cards[selected]) cards[selected].focus({ preventScroll: true });
    else settingsButton.focus({ preventScroll: true });
  }
  async function close() {
    if (closing) return;
    closing = true;
    // When B closes fullscreen immediately after customization, guarantee
    // every queued preference write has finished before leaving the view.
    await saveChain.catch(() => {});
    cancelAnimationFrame(frame);
    clearInterval(clockInterval);
    document.removeEventListener("keydown", key, true);
    panel.remove();
    main.inert = document.querySelector("aside").inert = false;
    window.runtime.WindowUnfullscreen();
    previous?.focus();
  }
  async function start(i) {
    if (busy || !rows[i]) return;
    const game = rows[i];
    if (game.Problem) { status.textContent = game.Problem; return; }
    busy = true;
    status.textContent = "Abrindo " + (game.Config.title || game.ID) + "…";
    try {
      await api.Run(game.ID, "--game");
    } catch (e) {
      status.textContent = String(e);
    } finally {
      setTimeout(() => {
        busy = false;
        if (status.textContent.startsWith("Abrindo ")) status.textContent = "";
      }, 1000);
    }
  }
  function act(action) {
    if (closing) return;
    if (action === "settings") { showSettings(!settingsOpen); return; }
    if (action === "back") {
      if (settingsOpen) settingsBack();
      else close();
      return;
    }
    if (settingsOpen) {
      if (settingsPage === "editor" && typeof settingsEditor[4][0] === "number") {
        if (action === "left" || action === "right") {
          const spec = settingsEditor;
          commitOption(spec, Math.max(spec[4][0], Math.min(spec[4][1],
            prefs[spec[1]] + (action === "right" ? 1 : -1) * spec[4][2])));
        } else if (action === "play") settingsBack();
        return;
      }
      if (action === "play") {
        settingsFocus[settingsIndex]?.click();
      } else {
        if (action === "left" && settingsPage === "options") settingsBack();
        else if (action === "right" && settingsPage === "options") {
          settingsFocus[settingsIndex]?.click();
        } else if (action === "left" && settingsPage === "editor") settingsBack();
        else focusSettings(settingsIndex + ({ up: -1, left: -1, down: 1, right: 1 }[action] || 0));
      }
      return;
    }
    if (action === "categoryPrev" || action === "categoryNext") {
      moveCategory(action === "categoryPrev" ? -1 : 1);
      return;
    }
    if (document.activeElement?.classList.contains("bp-library-filter")) {
      const index = Number(libraryNav.dataset.focusIndex) || 0;
      if (action === "play") { filterButtons[index]?.click(); return; }
      if (action === "right") { cards[selected]?.focus({ preventScroll: true }); return; }
      if (action === "up" || action === "down") {
        const next = Math.max(0, Math.min(groups.length - 1, index + (action === "down" ? 1 : -1)));
        applyGroup(groups[next].key);
        filterButtons[next]?.focus({ preventScroll: true });
        filterButtons[next]?.scrollIntoView({ block: "nearest" });
        return;
      }
    }
    if (!cards.length) return;
    if (action === "play") { start(selected); return; }
    // The browser places games row-major vertically and column-major horizontally.
    const horizontal = prefs.scrollDirection === "horizontal";
    const track = horizontal ? prefs.rows : prefs.columns;
    const position = visibleIndices.indexOf(selected);
    const cross = position % track;
    let next = position;
    if (horizontal) {
      if (action === "left") next -= track;
      if (action === "right") next += track;
      if (action === "up" && cross > 0) next--;
      if (action === "down" && cross < track - 1) next++;
    } else {
      if (action === "up") next -= track;
      if (action === "down") next += track;
      if (action === "left" && cross > 0) next--;
      if (action === "right" && cross < track - 1) next++;
    }
    if (action === "left" && ((horizontal && position < track) || (!horizontal && cross === 0))) {
      filterButtons[groups.findIndex(group => group.key === activeGroup)]?.focus({ preventScroll: true });
      return;
    }
    if (next >= 0 && next < visibleIndices.length && next !== position) select(visibleIndices[next]);
  }
  function key(e) {
    const action = {
      ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
      Escape: "back", Enter: "play", " ": "play", F1: "settings",
      s: "settings", S: "settings",
      PageUp: "categoryPrev", PageDown: "categoryNext",
    }[e.key];
    if (!action) return;
    e.preventDefault();
    if (action === "play" && !settingsOpen && document.activeElement === exit) {
      close();
      return;
    }
    if (action === "play" && !settingsOpen && document.activeElement === settingsButton) {
      showSettings(true);
      return;
    }
    if (action === "play" && !settingsOpen &&
        document.activeElement?.classList.contains("bp-library-filter")) {
      document.activeElement.click();
      return;
    }
    // Tab and mouse can focus the persistent category rail independently of
    // the gamepad cursor. Enter activates the actual focused category.
    if (action === "play" && settingsOpen &&
        document.activeElement?.classList.contains("bp-category")) {
      document.activeElement.click();
      return;
    }
    if (!e.repeat || !["play", "back", "settings"].includes(action)) act(action);
  }
  function poll(now) {
    if (!panel.isConnected) return;
    frame = requestAnimationFrame(poll);
    const pads = navigator.getGamepads?.() || [];
    let candidate = "";
    let family = "";
    let candidateIndex = null;
    let defaultFamily = "";
    const seen = new Set();
    for (let index = 0; index < pads.length; index++) {
      const pad = pads[index];
      if (!pad?.connected || (pad.mapping !== "standard" && pad.buttons?.length < 16)) continue;
      seen.add(index);
      if (!defaultFamily) defaultFamily = iconPack?.detect(pad) || "xbox";
      const pressed = (i) => !!pad.buttons?.[i]?.pressed;
      let action = "";
      // Standard Gamepad API: 8 = Select/Back, 9 = Start/Menu.
      // Settings must be opened by Select; leave Start unused for future actions.
      if (pressed(8)) action = "settings";
      else if (pressed(1)) action = "back";
      else if (pressed(4)) action = "categoryPrev";
      else if (pressed(5)) action = "categoryNext";
      else if (pressed(0)) action = "play";
      else if (pressed(12) || pad.axes?.[1] < -.55) action = "up";
      else if (pressed(13) || pad.axes?.[1] > .55) action = "down";
      else if (pressed(14) || pad.axes?.[0] < -.55) action = "left";
      else if (pressed(15) || pad.axes?.[0] > .55) action = "right";
      if (!action) { heldByPad.delete(index); continue; }
      const last = heldByPad.get(index);
      const directional = ["left", "right", "up", "down"].includes(action);
      if (!last || last.action !== action) {
        heldByPad.set(index, { action, repeatAt: now + 390 });
        if (!candidate) { candidate = action; candidateIndex = index; family = iconPack?.detect(pad) || "xbox"; }
      } else if (directional && now >= last.repeatAt) {
        last.repeatAt = now + 155;
        if (!candidate) { candidate = action; candidateIndex = index; family = iconPack?.detect(pad) || "xbox"; }
      }
    }
    for (const index of heldByPad.keys()) {
      if (!seen.has(index)) heldByPad.delete(index);
    }
    if (candidate) {
      activePadIndex = candidateIndex;
      refreshGlyphs(family);
      act(candidate);
    } else if (activePadIndex !== null && seen.has(activePadIndex)) {
      // Keep the last controller's icons even with controller 0 idle.
      refreshGlyphs(iconPack?.detect(pads[activePadIndex]) || "xbox");
    } else if (defaultFamily && heldByPad.size === 0) {
      activePadIndex = null;
      refreshGlyphs(defaultFamily);
    }
  }
}
