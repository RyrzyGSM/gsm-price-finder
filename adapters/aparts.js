globalThis.APartsAdapter = Object.freeze({
  getLoginStatus(document) {
    return getLoginStatus(document);
  },
  async readResults(document) {
    const loginStatus = await waitForLoginStatus(document, 5000);
    if (loginStatus !== "logged_in") {
      return {
        status: loginStatus,
        items: [],
        message: loginStatus === "login_required"
          ? "Zaloguj się do A-Parts, aby pobrać ceny hurtowe."
          : "Nie udało się potwierdzić zalogowania do A-Parts; ceny nie zostały pobrane."
      };
    }
    let cards = findCards(document);
    if (!cards.length) cards = await waitForCards(document, 4000);
    const items = cards.map(readProduct).filter(Boolean);
    return { status: items.length ? "ok" : "empty", items };
  }
});

function getLoginStatus(document) {
  const accountButton = [...document.querySelectorAll('button[aria-haspopup="menu"][title][aria-label]')]
    .find(button => /strefa klienta/i.test(button.getAttribute("title") || "")
      && button.querySelector("svg.lucide-user"));
  if (!accountButton) return "session_unknown";

  const title = accountButton.getAttribute("title")?.trim() || "";
  const label = accountButton.getAttribute("aria-label")?.trim() || "";
  if (/zaloguj się/i.test(title) || /^konto$/i.test(label)) return "login_required";
  if (/^konto\s*:\s*\S+/i.test(label) && /strefa klienta/i.test(title)) return "logged_in";
  return "session_unknown";
}

function waitForLoginStatus(document, timeoutMs) {
  const current = getLoginStatus(document);
  if (current !== "session_unknown") return Promise.resolve(current);
  if (!document.documentElement || typeof MutationObserver === "undefined") return Promise.resolve(current);

  return new Promise(resolve => {
    let finished = false;
    const observer = new MutationObserver(() => {
      const status = getLoginStatus(document);
      if (status !== "session_unknown") finish(status);
    });
    const timer = setTimeout(() => finish(getLoginStatus(document)), timeoutMs);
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

function findCards(document) {
  return [...document.querySelectorAll("article.product-card-press")];
}

function waitForCards(document, timeoutMs) {
  if (!document.body || typeof MutationObserver === "undefined") return Promise.resolve([]);
  return new Promise(resolve => {
    let finished = false;
    const observer = new MutationObserver(() => {
      const cards = findCards(document);
      if (cards.length) finish(cards);
    });
    const timer = setTimeout(() => finish(findCards(document)), timeoutMs);
    function finish(cards) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      observer.disconnect();
      resolve(cards);
    }
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

function readProduct(card) {
  const link = card.querySelector("h3 a[href]");
  const name = link?.textContent?.trim() || link?.getAttribute("aria-label")?.trim();
  if (!name) return null;

  const prices = [...card.querySelectorAll('[data-price="true"]')]
    .map(node => node.textContent.replace(/\s+/g, " ").trim());
  const priceGross = prices[0] || "";
  const priceNet = prices[1] || "";
  const image = card.querySelector("img[src]");
  const availabilityText = card.querySelector(".text-emerald-700")?.textContent?.trim() || "";

  return {
    name,
    url: link ? new URL(link.getAttribute("href"), location.origin).href : "",
    image: image ? new URL(image.getAttribute("src"), location.origin).href : "",
    priceNet,
    priceGross,
    priceText: [priceNet && `Netto ${priceNet}`, priceGross && `Brutto ${priceGross}`].filter(Boolean).join(" · "),
    stock: /^dostępne$/i.test(availabilityText) ? "Dostępne" : "",
    quality: /oryginaln|oryginał/i.test(name) ? "Oryginał" : ""
  };
}
