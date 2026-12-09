globalThis.MagBossAdapter = Object.freeze({
  async getLoginStatus(document) {
    return waitForLoginStatus(document);
  },
  async readResults(document, qualityFilter = "any", allowWithoutLogin = false) {
    const loginStatus = allowWithoutLogin ? "logged_in" : await waitForLoginStatus(document);
    if (!allowWithoutLogin && loginStatus !== "logged_in") {
      return {
        status: loginStatus,
        items: [],
        message: loginStatus === "login_required"
          ? "Zaloguj się do MagBoss, aby pobrać ceny hurtowe."
          : "Nie udało się potwierdzić zalogowania do MagBoss; ceny nie zostały pobrane."
      };
    }
    const cards = [...document.querySelectorAll('article[role="listitem"]')];
    const items = cards.map(readProduct).filter(Boolean).filter(item =>
      qualityFilter === "any" || item.qualityType === qualityFilter
    );
    return { status: items.length ? "ok" : "empty", items };
  }
});

function detectLoginStatus(document) {
  const accountLinks = [...document.querySelectorAll('a[href]')]
    .map(link => {
      let path = "";
      try { path = new URL(link.getAttribute("href"), location.origin).pathname.replace(/\/$/, ""); }
      catch { /* Ignore malformed or non-URL links. */ }
      return { path, label: link.textContent?.replace(/\s+/g, " ").trim() || "" };
    })
    .filter(link => /moje konto/i.test(link.label));

  if (accountLinks.some(link => link.path === "/user/login")) return "login_required";
  if (accountLinks.some(link => link.path === "/account")) return "logged_in";
  return "session_unknown";
}

async function waitForLoginStatus(document) {
  const deadline = Date.now() + 6000;
  let status = detectLoginStatus(document);
  while (status === "session_unknown" && Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 200));
    status = detectLoginStatus(document);
  }
  return status;
}

function readProduct(card) {
  const link = card.querySelector("a[href][title]");
  const name = link?.getAttribute("title")?.trim() || link?.textContent?.trim();
  if (!name) return null;

  const image = card.querySelector("img[src][alt]");
  const qualityType = classifyQuality(`${name} ${image?.getAttribute("alt") || ""}`);
  const grossText = card.querySelector(".font-medium.text-2xl")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const netText = [...card.querySelectorAll("span.text-muted-foreground.text-sm")]
    .map(node => node.textContent.replace(/\s+/g, " ").trim())
    .find(text => /netto/i.test(text)) || "";
  const priceGross = grossText.match(/[\d][\d.,]*\s*zł/i)?.[0]?.trim() || "";
  const priceNet = netText.match(/[\d][\d.,]*\s*zł/i)?.[0]?.trim() || "";

  const badgeText = card.querySelector('[data-slot="badge"]')?.textContent?.replace(/\s+/g, " ").trim() || "";
  const stockHint = card.querySelector('[role="progressbar"][title]')?.getAttribute("title")?.trim() || "";
  const unavailable = /niedostęp|brak|out of stock|unavailable/i.test(badgeText);
  const stock = unavailable
    ? badgeText
    : (/ostatnie sztuki/i.test(stockHint) ? "Ostatnie sztuki w magazynie" : "Dostępny");

  return {
    name,
    url: link ? new URL(link.getAttribute("href"), location.origin).href : "",
    image: image ? new URL(image.getAttribute("src"), location.origin).href : "",
    priceNet,
    priceGross,
    priceText: [priceNet && `Netto ${priceNet}`, priceGross && `Brutto ${priceGross}`].filter(Boolean).join(" · "),
    stock,
    quality: qualityType === "original" ? "Oryginał" : "Zamiennik",
    qualityType
  };
}

function classifyQuality(text) {
  if (/oryg|original/i.test(text)) return "original";
  if (/zamiennik|zamienn|replacement/i.test(text)) return "replacement";
  return "replacement";
}
