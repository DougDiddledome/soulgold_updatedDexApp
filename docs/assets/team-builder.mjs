const MAX_TEAM = 6;
const STORAGE_KEY = "soulgold-team-builder";
const TYPES = [
  "TYPE_NORMAL","TYPE_FIRE","TYPE_WATER","TYPE_ELECTRIC","TYPE_GRASS","TYPE_ICE",
  "TYPE_FIGHTING","TYPE_POISON","TYPE_GROUND","TYPE_FLYING","TYPE_PSYCHIC","TYPE_BUG",
  "TYPE_ROCK","TYPE_GHOST","TYPE_DRAGON","TYPE_DARK","TYPE_STEEL","TYPE_FAIRY"
];

const chart = {
  TYPE_NORMAL: { TYPE_ROCK: 0.5, TYPE_GHOST: 0, TYPE_STEEL: 0.5 },
  TYPE_FIRE: { TYPE_FIRE: 0.5, TYPE_WATER: 0.5, TYPE_GRASS: 2, TYPE_ICE: 2, TYPE_BUG: 2, TYPE_ROCK: 0.5, TYPE_DRAGON: 0.5, TYPE_STEEL: 2 },
  TYPE_WATER: { TYPE_FIRE: 2, TYPE_WATER: 0.5, TYPE_GRASS: 0.5, TYPE_GROUND: 2, TYPE_ROCK: 2, TYPE_DRAGON: 0.5 },
  TYPE_ELECTRIC: { TYPE_WATER: 2, TYPE_ELECTRIC: 0.5, TYPE_GRASS: 0.5, TYPE_GROUND: 0, TYPE_FLYING: 2, TYPE_DRAGON: 0.5 },
  TYPE_GRASS: { TYPE_FIRE: 0.5, TYPE_WATER: 2, TYPE_GRASS: 0.5, TYPE_POISON: 0.5, TYPE_GROUND: 2, TYPE_FLYING: 0.5, TYPE_BUG: 0.5, TYPE_ROCK: 2, TYPE_DRAGON: 0.5, TYPE_STEEL: 0.5 },
  TYPE_ICE: { TYPE_FIRE: 0.5, TYPE_WATER: 0.5, TYPE_GRASS: 2, TYPE_ICE: 0.5, TYPE_GROUND: 2, TYPE_FLYING: 2, TYPE_DRAGON: 2, TYPE_STEEL: 0.5 },
  TYPE_FIGHTING: { TYPE_NORMAL: 2, TYPE_ICE: 2, TYPE_POISON: 0.5, TYPE_FLYING: 0.5, TYPE_PSYCHIC: 0.5, TYPE_BUG: 0.5, TYPE_ROCK: 2, TYPE_GHOST: 0, TYPE_DARK: 2, TYPE_STEEL: 2, TYPE_FAIRY: 0.5 },
  TYPE_POISON: { TYPE_GRASS: 2, TYPE_POISON: 0.5, TYPE_GROUND: 0.5, TYPE_ROCK: 0.5, TYPE_GHOST: 0.5, TYPE_STEEL: 0, TYPE_FAIRY: 2 },
  TYPE_GROUND: { TYPE_FIRE: 2, TYPE_ELECTRIC: 2, TYPE_GRASS: 0.5, TYPE_POISON: 2, TYPE_FLYING: 0, TYPE_BUG: 0.5, TYPE_ROCK: 2, TYPE_STEEL: 2 },
  TYPE_FLYING: { TYPE_ELECTRIC: 0.5, TYPE_GRASS: 2, TYPE_FIGHTING: 2, TYPE_BUG: 2, TYPE_ROCK: 0.5, TYPE_STEEL: 0.5 },
  TYPE_PSYCHIC: { TYPE_FIGHTING: 2, TYPE_POISON: 2, TYPE_PSYCHIC: 0.5, TYPE_DARK: 0, TYPE_STEEL: 0.5 },
  TYPE_BUG: { TYPE_FIRE: 0.5, TYPE_GRASS: 2, TYPE_FIGHTING: 0.5, TYPE_POISON: 0.5, TYPE_FLYING: 0.5, TYPE_PSYCHIC: 2, TYPE_GHOST: 0.5, TYPE_DARK: 2, TYPE_STEEL: 0.5, TYPE_FAIRY: 0.5 },
  TYPE_ROCK: { TYPE_FIRE: 2, TYPE_ICE: 2, TYPE_FIGHTING: 0.5, TYPE_GROUND: 0.5, TYPE_FLYING: 2, TYPE_BUG: 2, TYPE_STEEL: 0.5 },
  TYPE_GHOST: { TYPE_NORMAL: 0, TYPE_PSYCHIC: 2, TYPE_GHOST: 2, TYPE_DARK: 0.5 },
  TYPE_DRAGON: { TYPE_DRAGON: 2, TYPE_STEEL: 0.5, TYPE_FAIRY: 0 },
  TYPE_DARK: { TYPE_FIGHTING: 0.5, TYPE_PSYCHIC: 2, TYPE_GHOST: 2, TYPE_DARK: 0.5, TYPE_FAIRY: 0.5 },
  TYPE_STEEL: { TYPE_FIRE: 0.5, TYPE_WATER: 0.5, TYPE_ELECTRIC: 0.5, TYPE_ICE: 2, TYPE_ROCK: 2, TYPE_STEEL: 0.5, TYPE_FAIRY: 2 },
  TYPE_FAIRY: { TYPE_FIRE: 0.5, TYPE_FIGHTING: 2, TYPE_POISON: 0.5, TYPE_DRAGON: 2, TYPE_DARK: 2, TYPE_STEEL: 0.5 },
};

const data = { species: [], moves: {}, abilities: {}, ui: null };
let team = [];
let selectedSlot = null;
const baseElement = document.querySelector("base");
const baseUrl = new URL(baseElement?.getAttribute("href") || "../", window.location.href);

async function fetchJson(path) {
  const response = await fetch(new URL(path, baseUrl));
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return response.json();
}

function titleName(constant, prefix) {
  return constant.replace(prefix, "").replaceAll("_", " ").toLowerCase()
    .replace(/\b\w/g, char => char.toUpperCase());
}

const typeName = constant => titleName(constant, "TYPE_");
const moveName = constant => data.moves[constant]?.name || titleName(constant, "MOVE_");
const abilityName = constant => data.abilities[constant]?.name || titleName(constant, "ABILITY_");

function defensiveMultiplier(mon, attackingType) {
  let multiplier = mon.types.reduce((product, defendingType) => product * (chart[attackingType]?.[defendingType] || 1), 1);
  const abilityConstants = [mon.ability, mon.innate].filter(Boolean);
  for (const constant of abilityConstants) {
    const name = constant.toUpperCase();
    if ((name.includes("LEVITATE") && attackingType === "TYPE_GROUND")
      || (name.includes("LIGHTNING_ROD") && attackingType === "TYPE_ELECTRIC")
      || (name.includes("STORM_DRAIN") && attackingType === "TYPE_WATER")
      || (name.includes("SAP_SIPPER") && attackingType === "TYPE_GRASS")
      || (name.includes("EARTH_EATER") && attackingType === "TYPE_GROUND")
      || (name.includes("VOLT_ABSORB") && attackingType === "TYPE_ELECTRIC")
      || (name.includes("WATER_ABSORB") && attackingType === "TYPE_WATER")
      || (name.includes("WATER_BUBBLE") && attackingType === "TYPE_FIRE")
      || (name.includes("FLASH_FIRE") && attackingType === "TYPE_FIRE")
      || (name.includes("DRY_SKIN") && attackingType === "TYPE_WATER")
      || (name.includes("MOTOR_DRIVE") && attackingType === "TYPE_ELECTRIC")
      || (name.includes("PURIFYING_SALT") && attackingType === "TYPE_GHOST")) {
      return 0;
    }
  }
  if (abilityConstants.some(constant => constant.includes("HEATPROOF") && attackingType === "TYPE_FIRE")) multiplier *= 0.5;
  if (abilityConstants.some(constant => constant.includes("THICK_FAT") && (attackingType === "TYPE_FIRE" || attackingType === "TYPE_ICE"))) multiplier *= 0.5;
  if (abilityConstants.some(constant => constant.includes("DRY_SKIN") && attackingType === "TYPE_FIRE")) multiplier *= 1.25;
  return multiplier;
}

function loadSavedTeam() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return;
    team = saved.filter(entry => entry && entry.constant).slice(0, MAX_TEAM);
  } catch {}
}

function saveTeam() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(team));
}

async function init() {
  try {
    [data.species, data.moves, data.abilities, data.ui] = await Promise.all([
      fetchJson("data/species.json"),
      fetchJson("data/moves.json"),
      fetchJson("data/abilities.json"),
      fetchJson("data/ui.json"),
    ]);
    data.moves = Array.isArray(data.moves)
      ? Object.fromEntries(data.moves.map(entry => [entry.constant || entry.id, entry]))
      : data.moves;
    data.abilities = Array.isArray(data.abilities)
      ? Object.fromEntries(data.abilities.map(entry => [entry.constant, entry]))
      : data.abilities;
    loadSavedTeam();
    team = await Promise.all(team.map(async entry => {
      const mon = data.species.find(species => species.constant === entry.constant);
      if (!mon) return null;
      return { ...entry, species: mon, detail: await loadSpeciesDetail(mon) };
    }));
    team = team.filter(Boolean);
    setupTheme();
    setupEvents();
    render();
    document.getElementById("teamStatus").hidden = true;
    document.getElementById("teamBuilder").hidden = false;
  } catch (error) {
    document.getElementById("teamStatus").textContent = `Could not load team builder data: ${error.message}`;
  }
}

async function loadSpeciesDetail(mon) {
  return fetchJson(`data/species-details/${mon.slug}.json`);
}

function setupTheme() {
  const button = document.getElementById("themeToggle");
  const sync = () => {
    const light = document.documentElement.dataset.theme === "light";
    button.setAttribute("aria-pressed", String(light));
    button.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
  };
  button.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("soulgold-docs-theme", next);
    sync();
  });
  sync();
}

function setupEvents() {
  document.querySelector(".tabs [data-tab='team-builder']")?.classList.add("active");
  document.getElementById("clearTeam").addEventListener("click", () => {
    team = [];
    saveTeam();
    render();
  });
  const dialog = document.getElementById("speciesDialog");
  document.getElementById("closeSpeciesDialog").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => { selectedSlot = null; });
  document.getElementById("speciesSearch").addEventListener("input", event => renderSpeciesResults(event.target.value));
}

async function openSpeciesPicker(slotIndex) {
  selectedSlot = slotIndex;
  const dialog = document.getElementById("speciesDialog");
  document.getElementById("speciesSearch").value = "";
  renderSpeciesResults("");
  dialog.showModal();
  document.getElementById("speciesSearch").focus();
}

function renderSpeciesResults(query) {
  const normalized = query.trim().toLowerCase();
  const results = data.species
    .filter(mon => !normalized || mon.name.toLowerCase().includes(normalized) || String(mon.dex).includes(normalized))
    .slice(0, 80);
  document.getElementById("speciesResults").innerHTML = results.map(mon => `
    <button class="species-result" type="button" data-constant="${mon.constant}">
      <img src="${mon.sprite}" alt="">
      <span><strong>#${mon.dex || mon.id} ${mon.name}</strong><small>${mon.types.map(typeName).join(" / ")}</small></span>
    </button>
  `).join("");
  document.querySelectorAll(".species-result").forEach(button => {
    button.addEventListener("click", () => addSpecies(button.dataset.constant));
  });
}

async function addSpecies(constant) {
  const mon = data.species.find(species => species.constant === constant);
  if (!mon) return;
  let slot = selectedSlot;
  if (slot === null || slot >= MAX_TEAM) slot = team.findIndex(entry => !entry);
  if (slot < 0) slot = team.length;
  if (slot >= MAX_TEAM) return;
  const detail = await loadSpeciesDetail(mon);
  const ability = mon.regularAbilities?.[0] || mon.abilities?.[0] || "";
  const innate = mon.innates?.[0] || "";
  const moveConstants = [...new Set([
    ...(detail.levelUp || []).map(entry => entry.move),
    ...(detail.tmhm || []),
    ...(detail.tutors || []),
    ...(detail.eggMoves || []),
  ])];
  const moves = moveConstants.slice(0, 4);
  team[slot] = { constant, species: mon, detail, ability, innate, moves };
  saveTeam();
  document.getElementById("speciesDialog").close();
  render();
}

function optionList(values, selected, nameFn) {
  return values.map(value => `<option value="${value}" ${value === selected ? "selected" : ""}>${nameFn(value)}</option>`).join("");
}

function render() {
  const slotContainer = document.getElementById("teamSlots");
  slotContainer.innerHTML = Array.from({ length: MAX_TEAM }, (_, index) => {
    const entry = team[index];
    if (!entry) return `
      <article class="data-panel team-slot team-slot-empty">
        <button class="tab" type="button" data-add-slot="${index}">+ Add Pokémon</button>
      </article>`;
    const mon = entry.species;
    const abilities = [...new Set([...(mon.regularAbilities || []), ...(mon.hiddenAbilities || [])])];
    const innates = mon.innates || [];
    const moveConstants = [...new Set([
      ...(entry.detail.levelUp || []).map(item => item.move),
      ...(entry.detail.tmhm || []),
      ...(entry.detail.tutors || []),
      ...(entry.detail.eggMoves || []),
    ])].sort((a, b) => moveName(a).localeCompare(moveName(b)));
    const moveOptions = moveConstants.map(move => `<option value="${move}">${moveName(move)}</option>`).join("");
    return `
      <article class="data-panel team-slot" data-slot="${index}">
        <div class="team-slot-head">
          <img class="team-slot-sprite" src="${mon.sprite}" alt="">
          <div class="team-slot-title"><h3>#${mon.dex || mon.id} ${mon.name}</h3><p>${mon.types.map(typeName).join(" / ")}</p></div>
          <button class="team-remove" type="button" data-remove="${index}" aria-label="Remove ${mon.name}">×</button>
        </div>
        <div class="team-fields">
          <div class="team-field">
            <label for="ability-${index}">Ability</label>
            <select id="ability-${index}" data-ability="${index}">
              ${optionList(abilities, entry.ability, abilityName)}
            </select>
          </div>
          <div class="team-field">
            <label for="innate-${index}">Innate</label>
            <select id="innate-${index}" data-inmate="${index}">
              <option value="">None</option>
              ${optionList(innates, entry.innate, abilityName)}
            </select>
          </div>
          <div class="team-move-grid">
            ${Array.from({ length: 4 }, (_, moveIndex) => `
              <div class="team-field">
                <label for="move-${index}-${moveIndex}">Move ${moveIndex + 1}</label>
                <select id="move-${index}-${moveIndex}" data-move="${index}" data-move-index="${moveIndex}">
                  <option value="">None</option>
                  ${moveOptions.replace(
                    `value="${entry.moves?.[moveIndex] || ""}"`,
                    `value="${entry.moves?.[moveIndex] || ""}" selected`
                  )}
                </select>
              </div>`).join("")}
          </div>
        </div>
      </article>`;
  }).join("");

  document.querySelectorAll("[data-add-slot]").forEach(button => button.addEventListener("click", () => openSpeciesPicker(Number(button.dataset.addSlot))));
  document.querySelectorAll("[data-remove]").forEach(button => button.addEventListener("click", () => {
    team.splice(Number(button.dataset.remove), 1);
    saveTeam();
    render();
  }));
  document.querySelectorAll("[data-ability]").forEach(select => select.addEventListener("change", () => {
    team[Number(select.dataset.ability)].ability = select.value;
    saveTeam();
    renderCoverage();
  }));
  document.querySelectorAll("[data-inmate]").forEach(select => select.addEventListener("change", () => {
    team[Number(select.dataset.inmate)].innate = select.value;
    saveTeam();
    renderCoverage();
  }));
  document.querySelectorAll("[data-move]").forEach(select => select.addEventListener("change", () => {
    const entry = team[Number(select.dataset.move)];
    entry.moves ||= [];
    entry.moves[Number(select.dataset.moveIndex)] = select.value;
    saveTeam();
  }));
  renderCoverage();
}

function renderCoverage() {
  const selected = team.filter(Boolean);
  const rows = TYPES.map(type => {
    const multipliers = selected.map(mon => defensiveMultiplier({ ...mon.species, ability: mon.ability, innate: mon.innate }, type));
    const average = multipliers.length ? multipliers.reduce((sum, value) => sum + value, 0) / multipliers.length : 1;
    const weak = multipliers.filter(value => value >= 2).length;
    const resist = multipliers.filter(value => value < 1).length;
    return { type, average, weak, resist };
  });

  const weaknesses = rows.filter(row => row.average >= 1.25).sort((a, b) => b.average - a.average);
  const resisted = rows.filter(row => row.average <= 0.75).sort((a, b) => a.average - b.average);
  const balanced = rows.filter(row => row.average > 0.75 && row.average < 1.25)
    .sort((a, b) => Math.abs(1 - a.average) - Math.abs(1 - b.average));

  const group = (title, items) => `
    <div class="coverage-group">
      <div class="coverage-group-title">${title}</div>
      <div class="coverage-types">${items.length
        ? items.map(item => `<span class="type" data-type="${item.type}" title="${item.average.toFixed(2)}x average">${typeName(item.type)} ${item.average.toFixed(2)}x</span>`).join("")
        : `<span class="muted">None yet</span>`}
      </div>
    </div>`;
  document.getElementById("coverageSummary").innerHTML =
    group("Weak to", weaknesses) + group("Resisted", resisted) + group("Balanced", balanced);

  document.getElementById("typeMatchups").innerHTML = rows.map(row => {
    const percent = Math.max(4, Math.min(100, (row.average / 2) * 100));
    const color = row.average >= 1.25 ? "#c4512f" : row.average <= 0.75 ? "#4a8f72" : "#6f7d77";
    return `
      <div class="type-matchup-row" title="${row.resist} resisted, ${row.weak} weak">
        <span class="type" data-type="${row.type}">${typeName(row.type)}</span>
        <div class="matchup-bar"><span style="width:${percent}%;background:${color}"></span></div>
        <span class="matchup-value">${selected.length ? row.average.toFixed(2) : "—"}x</span>
      </div>`;
  }).join("");
}

init();
