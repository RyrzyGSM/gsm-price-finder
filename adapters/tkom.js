globalThis.TKOMAdapter = Object.freeze({
  async getLoginStatus() {
    return detectLoginStatus();
  },
  async readResults(document) {
    const loginStatus = await detectLoginStatus();
    if (loginStatus !== "logged_in") {
      return {
        status: loginStatus,
        items: [],
        message: loginStatus === "login_required"
          ? "Zaloguj się do TKOM, aby pobrać ceny hurtowe."
          : "Nie udało się potwierdzić zalogowania do TKOM; ceny nie zostały pobrane."
      };
    }

    const cards = [...document.querySelectorAll(".product-miniature__container")];
    const items = cards.map(readProduct).filter(Boolean);
    return { status: items.length ? "ok" : "empty", items };
  }
});

async function detectLoginStatus() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(new URL("/moje-konto", location.origin), {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal
    });
    if (!response.ok) return "session_unknown";

    const finalPath = new URL(response.url).pathname.replace(/\/$/, "");
    if (finalPath === "/dane-osobiste") return "logged_in";
    if (finalPath === "/logowanie") return "login_required";

    const html = await response.text();
    const accountPage = new DOMParser().parseFromString(html, "text/html");
    const heading = accountPage.querySelector(".page-title.cms-title")
      ?.textContent?.replace(/\s+/g, " ").trim().toLocaleLowerCase("pl") || "";
    if (heading === "twoje dane osobiste") return "logged_in";
    if (heading === "logowanie i rejestracja") return "login_required";
    return "session_unknown";
  } catch {
    return "session_unknown";
  } finally {
    clearTimeout(timeout);
  }
}

function readProduct(card) {
  const link = card.querySelector(".product-miniature__title a[href]")
    || card.querySelector(".product-miniature__thumb-link[href]");
  const name = card.querySelector(".product-miniature__title a")?.textContent?.trim()
    || link?.getAttribute("title")?.trim();
  if (!name) return null;

  const image = card.querySelector("img.product-miniature__thumb-primary[src]");
  const grossText = card.querySelector(".product-miniature__pricing .price")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const netText = card.querySelector(".product-miniature__pricing .price-tax-excluded")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const priceGross = grossText.match(/[\d][\d.,]*\s*zł/i)?.[0]?.trim() || "";
  const priceNet = netText.match(/[\d][\d.,]*\s*zł/i)?.[0]?.trim() || "";
  const availability = card.querySelector(".product-miniature__info [class*='product-miniature__availability'] span")
    ?.textContent?.replace(/\s+/g, " ").trim() || "";

  return {
    name,
    url: link ? new URL(link.getAttribute("href"), location.origin).href : "",
    image: image ? new URL(image.getAttribute("src"), location.origin).href : "",
    priceNet,
    priceGross,
    priceText: [priceNet && `Netto ${priceNet}`, priceGross && `Brutto ${priceGross}`].filter(Boolean).join(" · "),
    stock: availability,
    quality: /service pack/i.test(name) ? "Service Pack" : ""
  };
}
