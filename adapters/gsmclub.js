globalThis.GSMClubAdapter = Object.freeze({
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
          ? "Zaloguj się do GSM Club, aby pobrać ceny hurtowe."
          : "Nie udało się potwierdzić zalogowania do GSM Club; ceny nie zostały pobrane."
      };
    }
    const cards = [...document.querySelectorAll(".product-container")];
    const items = cards.map(readProduct).filter(Boolean).filter(item =>
      qualityFilter === "any" || item.qualityType === qualityFilter
    );
    return { status: items.length ? "ok" : "empty", items };
  }
});

function detectLoginStatus(document) {
  if (document.querySelector(".header_user_info a.login[href]")) return "login_required";
  const accountLink = document.querySelector(".header_user_info a.account[href]");
  const logoutLink = document.querySelector(".header_user_info a.logout[href]");
  if (accountLink && logoutLink) return "logged_in";
  return "session_unknown";
}

function readProduct(card) {
  const link = card.querySelector(".center-block a.product-name[href]")
    || card.querySelector("a.product_img_link[href]");
  const name = card.querySelector(".center-block a.product-name")?.textContent?.trim()
    || link?.getAttribute("title")?.trim();
  if (!name) return null;

  const model = card.querySelector(".product-desc .model")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const description = card.querySelector(".product-desc")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const isPremiumOriginal = Boolean(card.querySelector(".premium-box"));
  const qualityType = classifyQuality(`${name} ${description}`, isPremiumOriginal);

  const image = card.querySelector("a.product_img_link img[src]");
  const priceNode = card.querySelector(".right-block .content_price .product-price")
    || card.querySelector(".content_price .product-price");
  const rawPrice = priceNode?.textContent?.replace(/\s+/g, " ").trim() || "";
  const firstPrice = rawPrice.match(/[\d][\d.,]*\s*zł/i)?.[0]?.trim() || "";
  const priceGross = rawPrice.match(/\(([\d.,]+\s*zł)\s*z\s*VAT\)/i)?.[1]?.trim() || "";
  const priceNet = priceGross ? firstPrice : "";
  const outOfStock = card.querySelector(".availability .out-of-stock, .product-flags .out_of_stock");
  const outOfStockText = outOfStock?.textContent?.replace(/\s+/g, " ").trim() || "";
  const stock = outOfStock ? (outOfStockText || "Niedostępny") : "Dostępny";
  const priceText = priceNet && priceGross
    ? `Netto ${priceNet} · Brutto ${priceGross}`
    : (firstPrice ? `Cena ${firstPrice}` : "");

  return {
    name,
    model,
    url: link ? new URL(link.getAttribute("href"), location.origin).href : "",
    image: image ? new URL(image.getAttribute("src"), location.origin).href : "",
    priceNet,
    priceGross,
    priceText,
    stock,
    quality: qualityType === "original"
      ? (isPremiumOriginal ? "Oryginał · 100% ORG" : "Oryginał ASSEMBLED")
      : (qualityType === "replacement" ? "Zamiennik" : ""),
    qualityType
  };
}

function classifyQuality(text, isPremiumOriginal) {
  if (isPremiumOriginal || /oryg|original/i.test(text)) return "original";
  if (/zamiennik|zamienn|replacement/i.test(text)) return "replacement";
  return "replacement";
}
