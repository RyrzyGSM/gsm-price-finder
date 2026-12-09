import { HURTOWNIE } from "./adapters/config.js";
import { filterShopItems, parsePrice, rankOffers } from "./ranking.js";

const query = document.getElementById("query");
const qualityFilterSelect = document.getElementById("quality-filter");
const priceMinInput = document.getElementById("price-min");
const priceMaxInput = document.getElementById("price-max");
const button = document.getElementById("search");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");
const settingsEl = document.getElementById("settings");
const settingsList = document.getElementById("settings-list");
const settingsFeedback = document.getElementById("settings-feedback");
const settingsSave = document.getElementById("settings-save");
const checkUpdatesButton = document.getElementById("check-updates");
const updateFeedback = document.getElementById("update-feedback");
const priceBasisSelect = document.getElementById("price-basis");
const topOfferCountInput = document.getElementById("top-offer-count");
const showUnavailableCheckbox = document.getElementById("show-unavailable");
const allowWithoutLoginCheckbox = document.getElementById("allow-without-login");
const openWindowButton = document.getElementById("open-window");
let preferences = defaultPreferences();
let priceBasis = "gross";
let topOfferCount = 3;
let showUnavailable = true;

const isWindowView = new URLSearchParams(location.search).get("view") === "window";
if (isWindowView) {
  document.body.classList.add("window-view");
  openWindowButton.hidden = true;
}
openWindowButton.addEventListener("click", async () => {
  openWindowButton.disabled = true;
  try {
    await chrome.windows.create({
      url: chrome.runtime.getURL("panel.html?view=window"),
      type: "normal",
      width: 1000,
      height: 850,
      focused: true
    });
  } catch (error) {
    statusEl.textContent = "Nie udało się otworzyć nowego okna: " + error.message;
  } finally {
    openWindowButton.disabled = false;
  }
});

document.getElementById("settings-toggle").addEventListener("click", () => {
  settingsEl.hidden = !settingsEl.hidden;
  if (!settingsEl.hidden) renderSettings();
});
document.getElementById("settings-close").addEventListener("click", () => { settingsEl.hidden = true; });
settingsSave.addEventListener("click", saveSettings);
checkUpdatesButton.addEventListener("click", checkForUpdatesFromPanel);
button.addEventListener("click", run);
query.addEventListener("keydown", event => { if (event.key === "Enter") run(); });
const settingsReady = loadSettings();

async function run() {
  await settingsReady;
  const searchQuery = query.value.trim();
  if (!searchQuery) { statusEl.textContent = "Wpisz nazwę lub model części."; return; }
  const minPrice = parsePriceInput(priceMinInput.value);
  const maxPrice = parsePriceInput(priceMaxInput.value);
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    statusEl.textContent = "Cena „od” nie może być wyższa niż cena „do”.";
    return;
  }
  button.disabled = true;
  statusEl.textContent = "Wyszukiwanie w hurtowniach…";
  resultsEl.replaceChildren();
  try {
    const results = await chrome.runtime.sendMessage({
      type: "SEARCH_ALL",
      query: searchQuery,
      qualityFilter: qualityFilterSelect.value,
      allowWithoutLogin: allowWithoutLoginCheckbox.checked
    });
    const ordered = filterResultsByPrice(results || [], minPrice, maxPrice)
      .sort((a, b) => (preferences[a.shopId]?.order ?? 999) - (preferences[b.shopId]?.order ?? 999));
    renderPriceHighlights(ordered, searchQuery);
    for (const shop of ordered) renderShop(shop);
    statusEl.textContent = ordered.length ? "Wyszukiwanie zakończone." : "Brak włączonych hurtowni. Włącz przynajmniej jedną w ustawieniach.";
  } catch (error) {
    statusEl.textContent = "Błąd: " + error.message;
  } finally { button.disabled = false; }
}

function parsePriceInput(value) {
  return String(value || "").trim() ? parsePrice(value) : null;
}

function filterResultsByPrice(results, minPrice, maxPrice) {
  if (minPrice === null && maxPrice === null) return results;
  return results.map(shop => {
    const allItems = shop.items || [];
    const items = allItems.filter(item => {
      const rawPrice = priceBasis === "net" ? item.priceNet : item.priceGross;
      const value = parsePrice(rawPrice);
      return value !== null
        && (minPrice === null || value >= minPrice)
        && (maxPrice === null || value <= maxPrice);
    });
    return {
      ...shop,
      status: allItems.length && !items.length ? "empty" : shop.status,
      message: allItems.length && !items.length ? "Brak ofert w wybranym zakresie cenowym." : shop.message,
      items
    };
  });
}

function renderPriceHighlights(results, searchQuery) {
  const ranking = rankOffers(results, searchQuery, priceBasis);
  const section = document.createElement("section");
  section.className = "price-highlights";
  const heading = document.createElement("h2");
  heading.textContent = formatTopOfferHeading(topOfferCount) + " (" + (priceBasis === "gross" ? "brutto" : "netto") + ")";
  section.append(heading);
  const note = document.createElement("p");
  note.className = "muted";
  note.textContent = "Tylko pasujące wyniki z ceną w wybranym wariancie; znane braki magazynowe są pomijane.";
  section.append(note);

  if (!ranking.offers.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "Brak porównywalnych cen dla dopasowanych wyników.";
    section.append(empty);
  } else {
    const list = document.createElement("div");
    list.className = "rank-list";
    for (const offer of ranking.offers.slice(0, topOfferCount)) list.append(renderRankedOffer(offer));
    section.append(list);
  }

  if (ranking.outliers.length) {
    const details = document.createElement("details");
    details.className = "price-outliers";
    const summary = document.createElement("summary");
    summary.textContent = "Ceny znacznie niższe — sprawdź produkt (" + ranking.outliers.length + ")";
    details.append(summary);
    const list = document.createElement("div");
    list.className = "rank-list";
    for (const offer of ranking.outliers) list.append(renderRankedOffer(offer, true));
    details.append(list);
    section.append(details);
  } else if (ranking.usedOutlierCheck) {
    const hint = document.createElement("p");
    hint.className = "muted outlier-hint";
    hint.textContent = "Przesiew cenowy aktywny: bardzo niskie odchylenia są pokazywane osobno.";
    section.append(hint);
  } else if (ranking.offers.length) {
    const hint = document.createElement("p");
    hint.className = "muted outlier-hint";
    hint.textContent = "Przesiew cenowy wymaga cen z co najmniej 4 hurtowni.";
    section.append(hint);
  }
  resultsEl.append(section);
}

function formatTopOfferHeading(count) {
  const lastTwo = count % 100;
  const last = count % 10;
  if (count === 1) return "1 najtańsza oferta";
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return count + " najtańsze oferty";
  return count + " najtańszych ofert";
}

function renderRankedOffer(offer, outlier = false) {
  const row = document.createElement("div");
  row.className = outlier ? "rank-offer rank-offer-outlier" : "rank-offer";
  const title = document.createElement(offer.item.url ? "a" : "div");
  title.className = "rank-name";
  title.textContent = offer.item.name || "Produkt";
  if (offer.item.url) { title.href = offer.item.url; title.target = "_blank"; title.rel = "noopener noreferrer"; }
  const shop = document.createElement("span");
  shop.className = "rank-shop";
  shop.textContent = offer.shop;
  const price = document.createElement("strong");
  price.className = "rank-price";
  price.textContent = offer.priceText;
  const meta = document.createElement("span");
  meta.className = "muted rank-meta";
  meta.append(document.createTextNode(offer.item.stock || "Dostępność niepotwierdzona"));
  appendQualityBadge(meta, offer.item.quality);
  row.append(title, shop, price, meta);
  if (outlier) {
    const reason = document.createElement("span");
    reason.className = "outlier-reason";
    reason.textContent = "Cena poniżej 35% mediany ofert z innych hurtowni — sprawdź, czy to ta sama część.";
    row.append(reason);
  }
  return row;
}

function appendQualityBadge(container, quality) {
  if (!quality) return;
  if (container.textContent) container.append(document.createTextNode(" · "));
  const badge = document.createElement("span");
  badge.className = "quality-badge";
  badge.textContent = quality;
  container.append(badge);
}

function renderShop(shop) {
  const allItems = shop.items || [];
  const items = filterShopItems(allItems, showUnavailable);
  const hiddenCount = allItems.length - items.length;
  const pageSize = preferences[shop.shopId]?.pageSize || 5;
  let visibleCount = 0;
  const card = document.createElement("article");
  card.className = "shop";
  const head = document.createElement("div");
  head.className = "shophead";
  const name = document.createElement("span"); name.textContent = shop.shop;
  const state = document.createElement("span"); state.className = "muted";
  state.textContent = hiddenCount && !items.length
    ? "Niedostępne ukryte"
    : (({ ok: "Znaleziono", empty: "Brak wyników", timeout: "Limit czasu", login_required: "Wymagane logowanie", session_unknown: "Nie potwierdzono logowania", error: "Błąd" })[shop.status] || "Błąd");
  head.append(name, state); card.append(head);
  if (shop.message) { const msg = document.createElement("p"); msg.className = "muted"; msg.textContent = shop.message; card.append(msg); }
  if (hiddenCount > 0 && items.length > 0) {
    const filteredNote = document.createElement("p");
    filteredNote.className = "muted filtered-note";
    filteredNote.textContent = "Ukryto niedostępne produkty: " + hiddenCount + ".";
    card.append(filteredNote);
  }
  if (hiddenCount > 0 && items.length === 0) {
    const filteredNote = document.createElement("p");
    filteredNote.className = "muted filtered-note";
    filteredNote.textContent = "Wszystkie znalezione produkty są niedostępne.";
    card.append(filteredNote);
  }
  const list = document.createElement("div");
  card.append(list);

  function showNextBatch() {
    const nextCount = Math.min(visibleCount + pageSize, items.length);
    for (const item of items.slice(visibleCount, nextCount)) {
      const row = document.createElement("div"); row.className = "product";
      const title = document.createElement(item.url ? "a" : "div"); title.textContent = item.name || "Produkt";
      if (item.url) { title.href = item.url; title.target = "_blank"; title.rel = "noopener noreferrer"; }
      if (item.image) { const image = document.createElement("img"); image.src = item.image; image.alt = ""; image.loading = "lazy"; image.className = "product-image"; row.append(image); }
      const price = document.createElement("div"); price.className = isUnavailable(item) ? "price unavailable" : "price"; price.textContent = item.priceText || "";
      const meta = document.createElement("div"); meta.className = "muted product-meta";
      if (item.stock) meta.append(document.createTextNode(item.stock));
      appendQualityBadge(meta, item.quality);
      row.append(title, price, meta); list.append(row);
    }
    visibleCount = nextCount;
    const remaining = items.length - visibleCount;
    if (remaining > 0) {
      if (moreButton) moreButton.textContent = "Pokaż kolejne " + Math.min(pageSize, remaining) + " (" + remaining + " pozostało)";
    }
    else moreButton?.remove();
  }

  let moreButton;
  if (items.length > 0) showNextBatch();
  if (items.length > pageSize) {
    moreButton = document.createElement("button");
    moreButton.type = "button";
    moreButton.className = "show-more";
    moreButton.addEventListener("click", showNextBatch);
    card.append(moreButton);
    const remaining = items.length - visibleCount;
    moreButton.textContent = "Pokaż kolejne " + Math.min(pageSize, remaining) + " (" + remaining + " pozostało)";
  }
  resultsEl.append(card);
}

function defaultPreferences() {
  return Object.fromEntries(HURTOWNIE.map((shop, order) => [shop.id, { enabled: shop.enabled, order, pageSize: 5 }]));
}

async function loadSettings() {
  try {
    const storedSettings = await chrome.storage.local.get(["shopSettings", "priceBasis", "showUnavailable", "topOfferCount", "allowWithoutLogin"]);
    const stored = storedSettings.shopSettings || {};
    priceBasis = storedSettings.priceBasis === "net" ? "net" : "gross";
    priceBasisSelect.value = priceBasis;
    topOfferCount = Number.isInteger(storedSettings.topOfferCount)
      ? Math.min(20, Math.max(1, storedSettings.topOfferCount))
      : 3;
    topOfferCountInput.value = String(topOfferCount);
    showUnavailable = typeof storedSettings.showUnavailable === "boolean" ? storedSettings.showUnavailable : true;
    showUnavailableCheckbox.checked = showUnavailable;
    allowWithoutLoginCheckbox.checked = storedSettings.allowWithoutLogin === true;
    const defaults = defaultPreferences();
    for (const shop of HURTOWNIE) {
      const saved = stored[shop.id] || {};
      defaults[shop.id] = {
        enabled: typeof saved.enabled === "boolean" ? saved.enabled : shop.enabled,
        order: Number.isInteger(saved.order) ? saved.order : defaults[shop.id].order,
        pageSize: Number.isInteger(saved.pageSize) ? Math.min(50, Math.max(1, saved.pageSize)) : 5
      };
    }
    preferences = defaults;
    renderSettings();
  } catch (error) {
    settingsFeedback.textContent = "Nie udało się wczytać ustawień: " + error.message;
  }
}

function renderSettings() {
  settingsList.replaceChildren();
  const orderedShops = [...HURTOWNIE].sort((a, b) => preferences[a.id].order - preferences[b.id].order);
  orderedShops.forEach((shop, index) => {
    const row = document.createElement("div");
    row.className = "settings-row";
    const checkLabel = document.createElement("label");
    checkLabel.className = "shop-enable";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = preferences[shop.id].enabled;
    checkbox.addEventListener("change", () => { preferences[shop.id].enabled = checkbox.checked; });
    const name = document.createElement("span"); name.textContent = shop.name;
    checkLabel.append(checkbox, name);

    const sizeLabel = document.createElement("label");
    sizeLabel.className = "page-size-label";
    sizeLabel.append(document.createTextNode("Na porcję"));
    const sizeInput = document.createElement("input");
    sizeInput.type = "number"; sizeInput.min = "1"; sizeInput.max = "50"; sizeInput.value = String(preferences[shop.id].pageSize);
    sizeInput.setAttribute("aria-label", "Liczba wyników na porcję: " + shop.name);
    sizeInput.addEventListener("change", () => {
      const value = Number(sizeInput.value);
      preferences[shop.id].pageSize = Number.isFinite(value) ? Math.min(50, Math.max(1, Math.round(value))) : 5;
      sizeInput.value = String(preferences[shop.id].pageSize);
    });
    sizeLabel.append(sizeInput);

    const move = document.createElement("div"); move.className = "move-buttons";
    for (const [label, delta, disabled] of [["↑", -1, index === 0], ["↓", 1, index === orderedShops.length - 1]]) {
      const moveButton = document.createElement("button");
      moveButton.type = "button"; moveButton.className = "move-button"; moveButton.textContent = label; moveButton.disabled = disabled;
      moveButton.setAttribute("aria-label", (delta < 0 ? "Przenieś wyżej: " : "Przenieś niżej: ") + shop.name);
      moveButton.addEventListener("click", () => {
        const other = orderedShops[index + delta];
        [preferences[shop.id].order, preferences[other.id].order] = [preferences[other.id].order, preferences[shop.id].order];
        renderSettings();
      });
      move.append(moveButton);
    }
    row.append(checkLabel, sizeLabel, move);
    settingsList.append(row);
  });
}

async function saveSettings() {
  settingsSave.disabled = true;
  settingsFeedback.textContent = "Zapisywanie…";
  try {
    priceBasis = priceBasisSelect.value === "net" ? "net" : "gross";
    const requestedCount = Number(topOfferCountInput.value);
    topOfferCount = Number.isFinite(requestedCount) ? Math.min(20, Math.max(1, Math.round(requestedCount))) : 3;
    topOfferCountInput.value = String(topOfferCount);
    showUnavailable = showUnavailableCheckbox.checked;
    await chrome.storage.local.set({ shopSettings: preferences, priceBasis, showUnavailable, topOfferCount, allowWithoutLogin: allowWithoutLoginCheckbox.checked });
    settingsFeedback.textContent = "Ustawienia zapisane.";
  } catch (error) {
    settingsFeedback.textContent = "Nie udało się zapisać ustawień: " + error.message;
  } finally { settingsSave.disabled = false; }
}

async function checkForUpdatesFromPanel() {
  const currentVersion = chrome.runtime.getManifest().version;
  checkUpdatesButton.disabled = true;
  updateFeedback.textContent = `Sprawdzam GitHub… (wersja lokalna: ${currentVersion})`;
  try {
    const result = await chrome.runtime.sendMessage({ type: "CHECK_UPDATE" });
    if (!result?.ok) throw new Error(result?.message || "Nie udało się sprawdzić aktualizacji.");

    updateFeedback.replaceChildren();
    if (result.updateAvailable) {
      updateFeedback.append(document.createTextNode(`Dostępna wersja ${result.latestVersion} (masz ${result.currentVersion}). `));
      const link = document.createElement("a");
      link.href = result.repositoryUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Pobierz z GitHuba";
      updateFeedback.append(link);
    } else if (result.latestVersion === result.currentVersion) {
      updateFeedback.textContent = `Masz aktualną wersję ${result.currentVersion}.`;
    } else {
      updateFeedback.textContent = `Lokalna wersja ${result.currentVersion} jest nowsza niż ${result.latestVersion} na GitHubie.`;
    }
  } catch (error) {
    updateFeedback.textContent = `Nie udało się sprawdzić wersji na GitHubie: ${error.message}`;
  } finally {
    checkUpdatesButton.disabled = false;
  }
}

function isUnavailable(item) {
  if (typeof item.available === "boolean") return !item.available;
  return /niedostęp|oczekiwan|brak|wyprzedan|out of stock|unavailable/i.test(String(item.stock || ""));
}
