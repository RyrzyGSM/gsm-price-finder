const TOKEN_GROUPS = [
  ["lcd", "display", "wyswietlacz", "ekran", "screen", "oled"],
  ["bateria", "battery"]
];
const DISPLAY_PART_EXCLUSIONS = new Set([
  "tasma", "flex", "cable", "kabel", "przewod", "szybka", "szklo", "glass", "zlacze", "socket"
]);

export function rankOffers(shopResults, query, priceBasis = "gross") {
  const queryTokens = [...new Set(normalizeTokens(query))];
  if (!queryTokens.length) return { offers: [], outliers: [], usedOutlierCheck: false };

  const modelTokens = queryTokens.filter(token => /\d/.test(token));
  const candidates = [];
  for (const shopResult of shopResults || []) {
    if (["login_required", "session_unknown", "error", "timeout"].includes(shopResult.status)) continue;
    for (const item of shopResult.items || []) {
      if (isUnavailable(item)) continue;
      const searchableText = [item.name, item.model, item.searchText].filter(Boolean).join(" ");
      const score = getTextMatchScore(queryTokens, searchableText);
      const productTokens = normalizeTokens(searchableText);
      const hasModelCode = modelTokens.some(token => tokenMatches(token, productTokens));
      const directMatch = score >= 0.6 && (!modelTokens.length || hasModelCode);

      const rawPrice = priceBasis === "net" ? item.priceNet : item.priceGross;
      const priceValue = parsePrice(rawPrice);
      if (priceValue === null) continue;
      candidates.push({
        shopId: shopResult.shopId || shopResult.shop,
        shop: shopResult.shop || "Hurtownia",
        item,
        searchableText,
        score,
        directMatch,
        priceValue,
        priceText: formatPrice(priceValue)
      });
    }
  }

  let eligibleCandidates = candidates.filter(candidate => candidate.directMatch);
  if (modelTokens.length && eligibleCandidates.length) {
    const referenceProfiles = eligibleCandidates
      .map(candidate => getProductProfile(candidate.searchableText, queryTokens))
      .filter(profile => profile.modelTokens.length && profile.categoryGroups.length);
    const familyMatches = candidates.filter(candidate => !candidate.directMatch
      && !hasConflictingPartCode(candidate.searchableText, queryTokens)
      && referenceProfiles.some(profile => matchesProductProfile(candidate.searchableText, profile)));
    eligibleCandidates = [...eligibleCandidates, ...familyMatches];
  }

  const supplierMinimums = new Map();
  for (const candidate of eligibleCandidates) {
    const current = supplierMinimums.get(candidate.shopId);
    if (current === undefined || candidate.priceValue < current) supplierMinimums.set(candidate.shopId, candidate.priceValue);
  }
  const usedOutlierCheck = supplierMinimums.size >= 4;
  for (const candidate of eligibleCandidates) {
    const otherSupplierPrices = [...supplierMinimums]
      .filter(([shopId]) => shopId !== candidate.shopId)
      .map(([, price]) => price)
      .sort((a, b) => a - b);
    if (otherSupplierPrices.length < 3) continue;
    const middle = Math.floor(otherSupplierPrices.length / 2);
    const median = otherSupplierPrices.length % 2
      ? otherSupplierPrices[middle]
      : (otherSupplierPrices[middle - 1] + otherSupplierPrices[middle]) / 2;
    candidate.isOutlier = candidate.priceValue < median * 0.35;
  }

  const sortByPrice = (a, b) => a.priceValue - b.priceValue || b.score - a.score;
  return {
    offers: eligibleCandidates.filter(candidate => !candidate.isOutlier).sort(sortByPrice),
    outliers: eligibleCandidates.filter(candidate => candidate.isOutlier).sort(sortByPrice),
    usedOutlierCheck
  };
}

function hasConflictingPartCode(value, queryTokens) {
  const tokens = normalizeTokens(value);
  const queryPartNumber = queryTokens.find(token => /^\d{4,}[a-z]?$/i.test(token));
  if (!queryPartNumber) return false;
  const sharesPartPrefix = tokens.some(token => /^gh\d+$/i.test(token) && queryTokens.includes(token));
  if (!sharesPartPrefix) return false;
  return tokens.some(token => /^\d{4,}[a-z]?$/i.test(token) && token !== queryPartNumber);
}

function getProductProfile(value, queryTokens) {
  const tokens = normalizeTokens(value);
  const modelTokens = [...new Set(tokens.filter(token =>
    /^[a-z]{1,2}\d{2,4}$/i.test(token)
    && !/^gh\d+$/i.test(token)
    && !queryTokens.includes(token)
  ))];
  const categoryGroups = TOKEN_GROUPS
    .map((group, index) => group.some(alias => tokenMatches(alias, tokens)) ? index : -1)
    .filter(index => index >= 0);
  return { modelTokens, categoryGroups };
}

function matchesProductProfile(value, profile) {
  const tokens = normalizeTokens(value);
  const sameModel = profile.modelTokens.some(model => tokenMatches(model, tokens));
  const sameCategory = profile.categoryGroups.some(index =>
    TOKEN_GROUPS[index].some(alias => tokenMatches(alias, tokens))
  );
  if (!sameModel || !sameCategory) return false;

  const hasDifferentDisplayPart = profile.categoryGroups.includes(0)
    && tokens.some(token => DISPLAY_PART_EXCLUSIONS.has(token));
  return !hasDifferentDisplayPart;
}

export function filterShopItems(items, showUnavailable) {
  const safeItems = Array.isArray(items) ? items : [];
  return showUnavailable ? safeItems : safeItems.filter(item => !isUnavailable(item));
}

function getTextMatchScore(queryTokens, productName) {
  const productTokens = normalizeTokens(productName);
  const matches = queryTokens.filter(token => tokenMatches(token, productTokens)).length;
  return matches / queryTokens.length;
}

function tokenMatches(queryToken, productTokens) {
  const group = TOKEN_GROUPS.find(tokens => tokens.includes(queryToken)) || [queryToken];
  return group.some(alias => productTokens.some(token =>
    token === alias || (alias.length >= 3 && token.includes(alias))
  ));
}

function normalizeTokens(value) {
  return String(value || "")
    .toLocaleLowerCase("pl-PL")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .match(/[a-z0-9]+/g) || [];
}

export function parsePrice(value) {
  if (typeof value === "number") return Number.isFinite(value) && value >= 0 ? value : null;
  const raw = String(value || "").trim();
  if (!raw) return null;
  const cleaned = raw.replace(/(?:zł|pln)/gi, "").replace(/\s/g, "").trim();
  if (!/^\d+(?:[.,]\d+)*$/.test(cleaned)) return null;

  const lastSeparator = Math.max(cleaned.lastIndexOf(","), cleaned.lastIndexOf("."));
  if (lastSeparator < 0) return Number(cleaned);
  const decimals = cleaned.length - lastSeparator - 1;
  if (decimals === 1 || decimals === 2) {
    const whole = cleaned.slice(0, lastSeparator).replace(/[.,]/g, "");
    const fraction = cleaned.slice(lastSeparator + 1);
    return Number(whole + "." + fraction);
  }
  return Number(cleaned.replace(/[.,]/g, ""));
}

function formatPrice(value) {
  return new Intl.NumberFormat("pl-PL", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value) + " zł";
}

function isUnavailable(item) {
  if (typeof item.available === "boolean") return !item.available;
  return /niedostęp|oczekiwan|brak|wyprzedan|out of stock|unavailable/i.test(String(item.stock || ""));
}
