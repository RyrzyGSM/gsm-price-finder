globalThis.GSMOKAdapter = Object.freeze({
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
          ? "Zaloguj się do GSMOK, aby pobrać ceny hurtowe."
          : "Nie udało się potwierdzić zalogowania do GSMOK; ceny nie zostały pobrane."
      };
    }
    const cards = [...document.querySelectorAll("li.product-block")];
    const items = cards.map(readProduct).filter(Boolean).filter(item =>
      qualityFilter === "any" || item.qualityType === qualityFilter
    );
    return { status: items.length ? "ok" : "empty", items };
  }
});

function detectLoginStatus(document) {
  const label = document.querySelector("#userPanelToggle")?.textContent
    ?.replace(/\s+/g, " ").trim().toLocaleLowerCase("pl-PL");
  if (label === "logowanie") return "login_required";
  if (label === "panel użytkownika") return "logged_in";
  return "session_unknown";
}

function readProduct(card) {
  const link = card.querySelector("a[href]");
  const name = card.querySelector("h3.title")?.textContent?.trim()
    || card.getAttribute("data-name")?.trim()
    || link?.getAttribute("title")?.trim();
  if (!name) return null;

  const image = card.querySelector("picture img");
  const original = card.getAttribute("data-oryginal");
  const qualityBadges = [...card.querySelectorAll(".badge-org, .badge")]
    .map(badge => badge.textContent?.trim())
    .filter(Boolean);
  const qualityBadge = qualityBadges.find(label => /oryginał|oryginal|original|zamiennik|zamienn|replacement/i.test(label)) || "";
  const qualityType = classifyQuality(original, qualityBadge, name);
  const availability = card.getAttribute("data-availability");
  const priceNet = card.querySelector(".netto .pn")?.textContent?.trim() || "";
  const priceGross = card.querySelector(".brutto .pb")?.textContent?.trim() || "";
  const available = availability === "1" ? true : availability === "0" ? false : null;

  return {
    name,
    url: link ? new URL(link.getAttribute("href"), location.origin).href : "",
    image: image ? new URL(image.getAttribute("src"), location.origin).href : "",
    priceNet,
    priceGross,
    priceText: [priceNet && `Netto ${priceNet}`, priceGross && `Brutto ${priceGross}`].filter(Boolean).join(" · "),
    stock: available === true ? "Dostępny" : available === false ? "Niedostępny" : "",
    available,
    quality: qualityType === "original" ? "Oryginał" : (qualityBadge || (qualityType === "replacement" ? "Zamiennik" : "")),
    qualityType,
    // Keep the source value for later verification; data-stock is not presented
    // as an exact piece count until GSMOK's meaning for it is confirmed.
    sourceStock: card.getAttribute("data-stock") || ""
  };
}

function classifyQuality(original, badge, name) {
  if (original === "1") return "original";
  if (original === "0") return "replacement";
  const label = `${badge || ""} ${name || ""}`.toLocaleLowerCase("pl-PL");
  if (/oryginał|oryginal|original/.test(label)) return "original";
  if (/zamiennik|zamienn|replacement/.test(label)) return "replacement";
  return "replacement";
}
