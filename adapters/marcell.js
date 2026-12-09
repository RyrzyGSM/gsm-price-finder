globalThis.MarCellAdapter = Object.freeze({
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
          ? "Zaloguj się do Mar-Cell, aby pobrać ceny hurtowe."
          : "Nie udało się potwierdzić zalogowania do Mar-Cell; ceny nie zostały pobrane."
      };
    }
    const cards = [...document.querySelectorAll("article.product_show_list.product-miniature.js-product-miniature[data-id-product]")];
    const items = cards.map(readProduct).filter(Boolean).filter(item =>
      qualityFilter === "any" || item.qualityType === qualityFilter
    );
    return { status: items.length ? "ok" : "empty", items };
  }
});

function detectLoginStatus(document) {
  const userInfo = document.querySelector("#_desktop_user_info .user-info");
  if (!userInfo) return "session_unknown";
  if (userInfo.querySelector("a.logout[href]")) return "logged_in";

  const accountLink = userInfo.querySelector("a[href]");
  const title = accountLink?.getAttribute("title") || "";
  const label = accountLink?.textContent?.replace(/\s+/g, " ").trim() || "";
  if (/zaloguj się/i.test(title) || /^zaloguj się$/i.test(label)) return "login_required";
  return "session_unknown";
}

function readProduct(card) {
  const link = card.querySelector(".product-description .product-title a[href]")
    || card.querySelector("a.product-thumbnail[href]");
  const name = card.querySelector(".product-title a")?.textContent?.trim()
    || link?.getAttribute("title")?.trim();
  if (!name) return null;
  const description = card.querySelector(".product-description")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const qualityType = classifyQuality(`${name} ${description}`);

  const image = card.querySelector("a.product-thumbnail img[src]");
  const grossText = card.querySelector(".product-price-and-shipping .price")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const netText = card.querySelector(".product-price-and-shipping .pric.netto")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const priceGross = parsePrice(grossText);
  const priceNet = parsePrice(netText);

  const availabilityNode = card.querySelector("#product-availability");
  const availabilityText = availabilityNode?.textContent?.replace(/\s+/g, " ").trim() || "";
  const outOfStock = availabilityNode?.querySelector(".brak") || /\bbrak\b/i.test(availabilityText);
  const lastItems = availabilityNode?.querySelector(".product-last-items") || /ostatnie szt/i.test(availabilityText);
  const addButton = card.querySelector("button.add-to-cart");
  let stock = availabilityText;
  let available = null;
  if (outOfStock) {
    stock = "Niedostępny";
    available = false;
  } else if (lastItems) {
    stock = "Ostatnie sztuki";
    available = true;
  } else if (addButton) {
    stock = addButton.disabled ? "Niedostępny" : "Dostępny";
    available = !addButton.disabled;
  }

  return {
    name,
    url: link ? new URL(link.getAttribute("href"), location.origin).href : "",
    image: image ? new URL(image.getAttribute("src"), location.origin).href : "",
    priceNet,
    priceGross,
    priceText: [priceNet && `Netto ${priceNet}`, priceGross && `Brutto ${priceGross}`].filter(Boolean).join(" · "),
    stock,
    available,
    quality: qualityType === "refurbished" ? "Refurbished" : (qualityType === "original" ? "Oryginał" : "Zamiennik"),
    qualityType
  };
}

function classifyQuality(text) {
  if (/odnowion|refurb/i.test(text)) return "refurbished";
  if (/oryg|original/i.test(text)) return "original";
  if (/zamiennik|zamienn|replacement/i.test(text)) return "replacement";
  return "replacement";
}

function parsePrice(text) {
  const amount = text.match(/[\d][\d.,]*\s*zł/i)?.[0]?.trim() || "";
  return amount.replace(/\.(?=\d{2}\s*zł$)/i, ",");
}
