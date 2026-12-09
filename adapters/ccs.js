globalThis.CCSAdapter = Object.freeze({
  getLoginStatus(document) {
    return detectLoginStatus(document);
  },
  async readResults(document, allowWithoutLogin = false) {
    const loginStatus = allowWithoutLogin ? "logged_in" : detectLoginStatus(document);
    if (!allowWithoutLogin && loginStatus !== "logged_in") {
      return {
        status: loginStatus,
        items: [],
        message: loginStatus === "login_required"
          ? "Zaloguj się do CCS Online, aby pobrać ceny hurtowe."
          : "Nie udało się potwierdzić zalogowania do CCS Online; ceny nie zostały pobrane."
      };
    }
    const cards = [...document.querySelectorAll("article.product-miniature.js-product-miniature[data-id-product]")];
    const items = cards.map(readProduct).filter(Boolean);
    return { status: items.length ? "ok" : "empty", items };
  }
});

function detectLoginStatus(document) {
  const logoutLink = document.querySelector(
    "#_desktop_user_info details.ccs-account-picker .ccs-account-menu-logout a[href*='mylogout']"
  );
  if (logoutLink) return "logged_in";

  const guestLoginLink = document.querySelector(".home-guest-actions .btn-guest-login[href]");
  if (guestLoginLink || document.querySelector(".home-guest-left")) return "login_required";
  return "session_unknown";
}

function readProduct(card) {
  const link = card.querySelector("h2.mini-name a[href]")
    || card.querySelector("a.thumbnail.product-thumbnail[href]");
  const name = card.querySelector("h2.mini-name a")?.textContent?.trim()
    || link?.getAttribute("title")?.trim();
  if (!name) return null;

  const image = card.querySelector("a.thumbnail.product-thumbnail img[src]");
  const price = card.querySelector(".mini-price")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const availability = card.querySelector(".mini-avail .avail-label")?.textContent?.replace(/\s+/g, " ").trim()
    || card.querySelector(".product-flags .out_of_stock")?.textContent?.replace(/\s+/g, " ").trim()
    || "";

  return {
    name,
    url: link ? new URL(link.getAttribute("href"), location.origin).href : "",
    image: image ? new URL(image.getAttribute("src"), location.origin).href : "",
    // The supplied CCS card does not label its price as net or gross.
    priceText: price ? `Cena ${price}` : "",
    stock: availability,
    quality: ""
  };
}
