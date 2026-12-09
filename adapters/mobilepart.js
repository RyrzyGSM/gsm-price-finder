globalThis.MobilePartAdapter = Object.freeze({
  getLoginStatus(document) {
    return detectLoginStatus(document);
  },
  async readResults(document, qualityFilter = "any", allowWithoutLogin = false) {
    const loginStatus = allowWithoutLogin ? "logged_in" : detectLoginStatus(document);
    if (!allowWithoutLogin && loginStatus !== "logged_in") {
      return {
        status: loginStatus,
        items: [],
        message: loginStatus === "login_required"
          ? "Zaloguj się do MobilePart, aby pobrać ceny hurtowe."
          : "Nie udało się potwierdzić zalogowania do MobilePart; ceny nie zostały pobrane."
      };
    }

    const cards = [...document.querySelectorAll("article.product-miniature.js-product-miniature[data-id-product]")];
    const items = cards.map(readProduct).filter(Boolean).filter(item =>
      qualityFilter === "any" || item.qualityType === qualityFilter
    );
    if (items.length) return { status: "ok", items };
    if (document.querySelector("#product-search-no-matches")) {
      return { status: "empty", items: [], message: "MobilePart: brak wyników wyszukiwania." };
    }
    return { status: "error", items: [], message: "Nie rozpoznano układu wyników MobilePart." };
  }
});

function detectLoginStatus(document) {
  const userBlock = document.querySelector("#header .header-top__block--user")
    || document.querySelector(".header-top__block--user");
  if (!userBlock) return "session_unknown";

  if (userBlock.querySelector('a.user-info__panel-link--logout[href], a[href*="mylogout="]')) {
    return "logged_in";
  }

  if (userBlock.querySelector('a[href*="/pl/logowanie"][title*="Zaloguj się"], a[title="Zaloguj się do swojego konta klienta"]')) {
    return "login_required";
  }

  return "session_unknown";
}

function readProduct(card) {
  const link = card.querySelector(".mp-category-product__title a[href]")
    || card.querySelector(".mp-category-product__card-link[href]");
  const name = card.querySelector(".mp-category-product__title a")?.textContent?.trim()
    || link?.getAttribute("aria-label")?.trim();
  if (!name) return null;

  const image = card.querySelector(".product-miniature__thumb img[src]");
  const qualitySticker = card.querySelector(".panda-sticker img[src]");
  const stickerQuality = qualityFromSticker(qualitySticker);
  const qualityType = classifyQuality(name, stickerQuality);
  const grossText = card.querySelector(".price-wrapper .price")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const grossLabel = card.querySelector(".price-wrapper .brutto")?.textContent?.trim() || "";
  const netText = card.querySelector(".mp-category-product__net-price .panda-prive-with-tax > span")
    ?.textContent?.replace(/\s+/g, " ").trim() || "";
  const priceGross = /brutto/i.test(grossLabel) ? parsePrice(grossText) : "";
  const priceNet = parsePrice(netText);

  const stockNode = card.querySelector(".mp-category-product__stock");
  const stockText = stockNode?.textContent?.replace(/\s+/g, " ").trim() || "";
  const availableQuantity = stockNode?.querySelector("strong")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const stock = stockNode?.classList?.contains("is-available")
    ? (availableQuantity ? `${availableQuantity} dostępne` : "Dostępne")
    : stockText;

  return {
    name,
    url: link ? new URL(link.getAttribute("href"), location.origin).href : "",
    image: image ? new URL(image.getAttribute("src"), location.origin).href : "",
    priceNet,
    priceGross,
    priceText: [priceNet && `Netto ${priceNet}`, priceGross && `Brutto ${priceGross}`].filter(Boolean).join(" · "),
    stock,
    quality: stickerQuality || (qualityType === "original" ? "Oryginał" : "Zamiennik"),
    qualityType
  };
}

function classifyQuality(name, stickerQuality) {
  if (/oryg|original/i.test(name)) return "original";
  if (/zamiennik|zamienn|replacement/i.test(name)) return "replacement";
  if (stickerQuality === "Oryginał") return "original";
  return "replacement";
}

function parsePrice(text) {
  return text.match(/[\d][\d.,]*\s*zł/i)?.[0]?.trim() || "";
}

function qualityFromSticker(image) {
  const source = image?.getAttribute("src") || "";
  const alt = image?.getAttribute("alt") || "";
  const value = `${source} ${alt}`.toLowerCase();
  if (value.includes("premium-service-pack-pl.png") || /zamiennik premium/i.test(alt)) return "Zamiennik Premium";
  if (value.includes("aftermarket-pl.png") || /^zamiennik/i.test(alt)) return "Zamiennik";
  if (value.includes("original-service-pack-pl.png") || /oryginał/i.test(alt)) return "Oryginał";
  return "";
}
