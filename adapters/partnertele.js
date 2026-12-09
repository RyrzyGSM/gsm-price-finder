globalThis.PartnerTeleAdapter = Object.freeze({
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
          ? "Zaloguj się do PartnerTele, aby pobrać ceny hurtowe."
          : "Nie udało się potwierdzić zalogowania do PartnerTele; ceny nie zostały pobrane."
      };
    }

    const cards = [...document.querySelectorAll("[data-qa-product_id]")];
    const items = cards.map(readProduct).filter(Boolean).filter(item =>
      qualityFilter === "any" || item.qualityType === qualityFilter
    );
    return { status: items.length ? "ok" : "empty", items };
  }
});

function detectLoginStatus(document) {
  const header = document.querySelector(".eV_sm");
  if (!header) return "session_unknown";

  if (header.querySelector('button img[alt="Account manager"]')) return "logged_in";
  if (header.querySelector('[data-qa-go_to_customer] button')) return "login_required";
  return "session_unknown";
}

async function waitForLoginStatus(document) {
  const deadline = Date.now() + 2000;
  let status = detectLoginStatus(document);
  while (status !== "logged_in" && Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 200));
    status = detectLoginStatus(document);
  }
  return status;
}

function readProduct(card) {
  const link = card.querySelector("a[data-qa-product_name][href]");
  const name = link?.getAttribute("data-qa-product_name")?.trim() || link?.textContent?.trim();
  if (!name) return null;

  const image = card.querySelector("img[src][alt]");
  const prices = [...card.querySelectorAll("[data-qa-product_price]")]
    .map(node => node.textContent.replace(/\s+/g, " ").trim());
  const priceNet = prices.find(text => /netto/i.test(text))?.match(/[\d][\d.,]*\s*zł/i)?.[0]?.trim() || "";
  const priceGross = prices.find(text => /brutto/i.test(text))?.match(/[\d][\d.,]*\s*zł/i)?.[0]?.trim() || "";
  const stockText = card.querySelector('[data-name="W magazynie"] .cu_ts')?.textContent?.replace(/\s+/g, " ").trim() || "";
  const stock = /mało/i.test(stockText) ? "Mało w magazynie" : stockText;
  const qualityType = classifyQuality(name);
  const outlet = card.querySelector(".flag-wyprzedaz")?.textContent?.trim() || "";
  const quality = qualityType === "original"
    ? "Oryginał · ServicePack"
    : "Zamiennik";

  return {
    name,
    url: link ? new URL(link.getAttribute("href"), location.origin).href : "",
    image: image ? new URL(image.getAttribute("src"), location.origin).href : "",
    priceNet,
    priceGross,
    priceText: [priceNet && `Netto ${priceNet}`, priceGross && `Brutto ${priceGross}`].filter(Boolean).join(" · "),
    stock,
    quality: [quality, outlet].filter(Boolean).join(" · "),
    qualityType
  };
}

function classifyQuality(name) {
  return /service\s*pack/i.test(name) ? "original" : "replacement";
}
