globalThis.MobilePartsAdapter = Object.freeze({
  getLoginStatus(document) {
    return detectLoginStatus(document);
  },
  async searchAndRead(document, query, qualityFilter = "any", allowWithoutLogin = false) {
    const loginStatus = allowWithoutLogin ? "logged_in" : await waitForLoginStatus(document, 5000);
    if (!allowWithoutLogin && loginStatus !== "logged_in") {
      return {
        status: loginStatus,
        items: [],
        message: loginStatus === "login_required"
          ? "Zaloguj się do MobileParts, aby pobrać ceny hurtowe."
          : "Nie udało się potwierdzić zalogowania do MobileParts; ceny nie zostały pobrane."
      };
    }
    const searchBar = await waitForSearchBar(document, 10000);
    const input = searchBar?.querySelector("input[type='text']");
    const searchButton = searchBar?.querySelector("button");
    if (!input || !searchButton) {
      return { status: "error", items: [], message: "Nie pojawił się pasek wyszukiwania MobileParts w ciągu 10 sekund." };
    }

    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    if (setter) setter.call(input, query);
    else input.value = query;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));

    const resultsPromise = waitForProductRows(document, 14000);
    searchButton.click();
    const rows = await resultsPromise;
    if (!rows.length) {
      return { status: "error", items: [], message: "MobileParts nie pokazał wierszy produktów w nakładce wyszukiwania." };
    }
    const parsedItems = rows.map(readProduct).filter(Boolean);
    const items = parsedItems.filter(item =>
      qualityFilter === "any" || item.qualityType === qualityFilter
    );
    if (items.length) return { status: "ok", items };
    if (parsedItems.length) return { status: "empty", items, message: "Brak wyników pasujących do wybranego rodzaju części." };
    return { status: "error", items, message: "Wykryto wiersze MobileParts, ale nie rozpoznano ich pól produktu." };
  }
});

function detectLoginStatus(document) {
  if (document.querySelector(".account-menu-container .login-toggle")) return "login_required";
  if (document.querySelector(".account-menu-container.logged-in .account-menu-toggle")) return "logged_in";
  return "session_unknown";
}

function waitForLoginStatus(document, timeoutMs) {
  const current = detectLoginStatus(document);
  if (current !== "session_unknown") return Promise.resolve(current);
  if (!document.documentElement || typeof MutationObserver === "undefined") return Promise.resolve(current);

  return new Promise(resolve => {
    let finished = false;
    const observer = new MutationObserver(() => {
      const status = detectLoginStatus(document);
      if (status !== "session_unknown") finish(status);
    });
    const timer = setTimeout(() => finish(detectLoginStatus(document)), timeoutMs);
    function finish(status) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      observer.disconnect();
      resolve(status);
    }
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
  });
}

function waitForSearchBar(document, timeoutMs) {
  const findSearchBar = () => document.querySelector(".search-bar");
  const current = findSearchBar();
  if (current) return Promise.resolve(current);
  const target = document.documentElement;
  if (!target || typeof MutationObserver === "undefined") return Promise.resolve(null);

  return new Promise(resolve => {
    let finished = false;
    const observer = new MutationObserver(() => {
      const searchBar = findSearchBar();
      if (searchBar) finish(searchBar);
    });
    const timer = setTimeout(() => finish(findSearchBar()), timeoutMs);
    function finish(searchBar) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      observer.disconnect();
      resolve(searchBar);
    }
    observer.observe(target, { childList: true, subtree: true });
  });
}

function waitForProductRows(document, timeoutMs) {
  const findRows = () => [...document.querySelectorAll("article.view-list")];
  const current = findRows();
  if (current.length) return Promise.resolve(current);
  if (!document.body || typeof MutationObserver === "undefined") return Promise.resolve([]);

  return new Promise(resolve => {
    let finished = false;
    const observer = new MutationObserver(() => {
      const rows = findRows();
      if (rows.length) finish(rows);
    });
    const timer = setTimeout(() => finish(findRows()), timeoutMs);
    function finish(rows) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      observer.disconnect();
      resolve(rows);
    }
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

function readProduct(card) {
  const titleLink = card.querySelector("a.article-title[href]");
  const code = card.querySelector(".article-metadata a.number")?.textContent?.trim() || "";
  const name = titleLink?.textContent?.trim();
  if (!titleLink || !name) return null;

  const grossText = card.querySelector(".currency.gross.price")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const netText = card.querySelector(".currency.net.price")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const qualityText = card.querySelector(".article-quality-component")?.textContent?.trim() || "";
  const qualityType = classifyQuality(name, qualityText);
  const mediaStyle = card.querySelector("a.article-media")?.getAttribute("style") || "";
  const imagePath = mediaStyle.match(/url\(["']?([^"')]+)["']?\)/i)?.[1] || "";
  const statuses = [...card.querySelectorAll(".article-status .status-item")].map(readLocationStatus);
  const availableStates = statuses.map(item => item.available).filter(value => value !== null);
  const available = availableStates.length ? availableStates.some(Boolean) : null;

  return {
    name: code ? `${code} | ${name}` : name,
    url: localizedProductUrl(titleLink.getAttribute("href")),
    image: imagePath ? new URL(imagePath, location.origin).href : "",
    priceNet: formatPrice(netText),
    priceGross: formatPrice(grossText),
    priceText: [formatPrice(netText) && `Netto ${formatPrice(netText)}`, formatPrice(grossText) && `Brutto ${formatPrice(grossText)}`].filter(Boolean).join(" · "),
    stock: statuses.map(item => item.text).filter(Boolean).join(" · "),
    available,
    quality: qualityType === "refurbished"
      ? "Refurbished"
      : (normalizeQuality(qualityText) || (qualityType === "original" ? "Oryginał" : "Zamiennik")),
    qualityType
  };
}

function localizedProductUrl(href) {
  const url = new URL(href, location.origin);
  if (url.hostname === "www.mobileparts.shop" && /^\/en(?=\/|$)/.test(url.pathname)) {
    url.pathname = url.pathname.replace(/^\/en(?=\/|$)/, "/pl");
  }
  return url.href;
}

function readLocationStatus(item) {
  const location = item.querySelector(".location")?.textContent?.trim() || "";
  const color = item.querySelector(".color[title]");
  const textNode = item.querySelector(".text");
  const raw = textNode?.getAttribute("title") || color?.getAttribute("title") || textNode?.textContent?.trim() || "";
  if (/not available|unavailable/i.test(raw)) {
    return { text: `${location}: Niedostępny`, available: false };
  }
  if (/in stock/i.test(raw)) {
    const quantity = raw.match(/\(([^)]+)\)/)?.[1] || textNode?.textContent?.trim() || "";
    return { text: `${location}: ${quantity} szt.`, available: true };
  }
  if (/available/i.test(raw)) {
    let label = raw;
    if (/longer delivery time/i.test(raw)) label = "Dłuższy czas dostawy";
    else if (/^available$/i.test(raw)) label = "Dostępny";
    return { text: `${location}: ${label}`, available: true };
  }
  return { text: raw ? `${location}: ${raw}` : "", available: null };
}

function normalizeQuality(value) {
  if (/^original$/i.test(value)) return "Oryginał";
  if (/premium/i.test(value)) return "Zamiennik Premium";
  if (/aftermarket|replacement/i.test(value)) return "Zamiennik";
  return value;
}

function classifyQuality(name, qualityText) {
  const label = `${name} ${qualityText}`;
  if (/refurb/i.test(label)) return "refurbished";
  if (/oryg|original/i.test(label)) return "original";
  if (/zamiennik|aftermarket|replacement|premium/i.test(label)) return "replacement";
  return "replacement";
}

function formatPrice(value) {
  const amount = value.match(/[\d][\d.,]*/)?.[0] || "";
  return amount ? `${amount.replace(/\.(?=\d{2}$)/, ",")} zł` : "";
}
