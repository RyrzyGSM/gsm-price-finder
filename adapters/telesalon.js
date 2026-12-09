globalThis.TelesalonAdapter = Object.freeze({
  async getLoginStatus(document) {
    return detectLoginStatus();
  },
  async readResults(document, qualityFilter = "any", allowWithoutLogin = false) {
    const loginStatus = allowWithoutLogin ? "logged_in" : await detectLoginStatus();
    if (!allowWithoutLogin && loginStatus !== "logged_in") {
      return {
        status: loginStatus,
        items: [],
        message: loginStatus === "login_required"
          ? "Zaloguj się do Telesalon, aby pobrać ceny hurtowe."
          : "Nie udało się potwierdzić zalogowania do Telesalon; ceny nie zostały pobrane."
      };
    }

    const cards = [...document.querySelectorAll(".product[data-product_id]")];
    let items = cards.map(readProduct).filter(Boolean);
    if (qualityFilter !== "any") {
      await mapWithConcurrency(items, 4, async item => {
        const quality = await readProductQuality(item.url);
        item.qualityType = quality;
        item.quality = quality === "original" ? "Oryginał" : (quality === "replacement" ? "Zamiennik" : "");
      });
      items = items.filter(item => item.qualityType === qualityFilter);
    }
    if (items.length) return { status: "ok", items };
    if (document.querySelector("section.noproduct, .noproduct__label")) {
      return { status: "empty", items: [], message: "Telesalon: szukany produkt nie został znaleziony." };
    }
    return { status: "empty", items: [], message: "Telesalon nie zwrócił produktów dla tego wyszukiwania." };
  }
});

async function detectLoginStatus() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(new URL("/login.php", location.origin), {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal
    });
    if (!response.ok) return "session_unknown";

    const path = new URL(response.url).pathname.replace(/\/$/, "");
    if (path === "/login.php") return "logged_in";
    if (path === "/signin.php") return "login_required";
    return "session_unknown";
  } catch {
    return "session_unknown";
  } finally {
    clearTimeout(timeout);
  }
}

function readProduct(card) {
  const link = card.querySelector("a.product__name") || card.querySelector("a.product__icon[href]");
  const name = card.querySelector("a.product__name")?.textContent?.trim()
    || link?.getAttribute("title")?.trim();
  if (!name) return null;

  const image = card.querySelector("a.product__icon img");
  const unavailableLabel = card.querySelector(".label.--disable")?.textContent?.trim();
  const unavailable = card.getAttribute("data-product_disable") === "true"
    || /chwilowo niedostępny|aktualnie brak/i.test(unavailableLabel || "");
  // The first .price in this block can be an Omnibus/regular-price label.
  // The current selling price is the strong.price element.
  const priceNode = card.querySelector(".product__prices strong.price");
  let priceGross = "";
  if (priceNode) {
    const currentPrice = priceNode.cloneNode(true);
    currentPrice.querySelectorAll("del").forEach(oldPrice => oldPrice.remove());
    const priceText = currentPrice.textContent.replace(/\s+/g, " ").trim();
    priceGross = priceText.match(/[\d][\d\s.,]*\s*(?:zł|PLN)/i)?.[0]?.trim() || "";
  }

  return {
    name,
    url: link ? new URL(link.getAttribute("href"), location.origin).href : "",
    image: image ? new URL(image.getAttribute("src"), location.origin).href : "",
    priceGross,
    priceText: priceGross ? `Brutto ${priceGross}` : "",
    // The supplied result markup does not expose a confirmed stock quantity or status.
    stock: unavailable ? (unavailableLabel || "Chwilowo niedostępny") : "Dostępne",
    quality: "",
    qualityType: "unknown"
  };
}

async function readProductQuality(url) {
  if (!url) return "unknown";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal
    });
    if (!response.ok) return "unknown";
    const html = await response.text();
    const productDocument = new DOMParser().parseFromString(html, "text/html");
    const qualityLine = [...productDocument.querySelectorAll(
      "#projector_productname .product_name__block.--description li"
    )].map(node => node.textContent?.replace(/\s+/g, " ").trim() || "")
      .find(text => /^jakość\s*:/i.test(text));
    if (!qualityLine) return "replacement";
    return /oryg|original/i.test(qualityLine) ? "original" : "replacement";
  } catch {
    return "unknown";
  } finally {
    clearTimeout(timeout);
  }
}

async function mapWithConcurrency(items, limit, callback) {
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      await callback(items[index]);
    }
  });
  await Promise.all(workers);
}
