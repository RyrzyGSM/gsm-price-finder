globalThis.MobileSentrixAdapter = Object.freeze({
  readResults(document, qualityFilter = "any") {
    const cards = [...document.querySelectorAll("li.item")]
      .filter(card => card.querySelector("a.product-image.figure[href] .product-name"));
    const items = cards.map(readProduct).filter(Boolean).filter(item =>
      qualityFilter === "any" || item.qualityType === qualityFilter
    );
    return {
      status: items.length ? "ok" : "empty",
      items,
      message: items.length ? "" : "MobileSentrix: brak wyników wyszukiwania."
    };
  }
});

function readProduct(card) {
  const link = card.querySelector("a.product-image.figure[href]");
  const nameNode = card.querySelector("h2.product-name");
  const name = nameNode?.textContent?.replace(/\s+/g, " ").trim()
    || link?.getAttribute("title")?.trim();
  if (!name || !link) return null;

  const badge = card.querySelector("img.product-badges");
  const badgeText = [
    badge?.getAttribute("alt"),
    badge?.getAttribute("title"),
    badge?.getAttribute("src")
  ].filter(Boolean).join(" ");
  const titleText = link.getAttribute("title") || "";
  const qualityType = classifyQuality(`${badgeText} ${name} ${titleText}`);
  const quality = describeQuality(`${badgeText} ${name} ${titleText}`, qualityType);

  const priceNode = card.querySelector(".price-info-span");
  const priceText = priceNode?.textContent?.replace(/\s+/g, " ").trim() || "";
  const priceValue = priceText.match(/[\d][\d.,]*/)?.[0] || "";
  const priceQualifier = card.querySelector(".ex-vat")?.textContent?.replace(/\s+/g, " ").trim() || "";
  const isNetPrice = /ex\.?\s*vat|netto/i.test(priceQualifier);
  const isGrossPrice = /inc\.?\s*vat|brutto/i.test(priceQualifier);
  const priceNet = isNetPrice && priceValue ? `${priceValue} zł` : "";
  const priceGross = isGrossPrice && priceValue ? `${priceValue} zł` : "";
  const stockQuantity = Number(card.querySelector("input.productqty")?.value);
  const stock = Number.isFinite(stockQuantity) && stockQuantity >= 0
    ? (stockQuantity === 0 ? "Niedostępny" : `${stockQuantity} dostępne`)
    : "";

  return {
    name,
    url: new URL(link.getAttribute("href"), location.origin).href,
    image: card.querySelector("img.small-img[src]")
      ? new URL(card.querySelector("img.small-img[src]").getAttribute("src"), location.origin).href
      : "",
    priceNet,
    priceGross,
    priceText: [
      priceNet && `Netto ${priceNet}`,
      priceGross && `Brutto ${priceGross}`
    ].filter(Boolean).join(" · ") || (priceValue ? `${priceValue} zł${priceQualifier ? ` · ${priceQualifier}` : ""}` : ""),
    stock,
    quality,
    qualityType
  };
}

function classifyQuality(text) {
  if (/refurbished|odnowion/i.test(text)) return "refurbished";
  if (/service\s*pack|pakiet\s+serwisowy/i.test(text)) return "original";
  if (/aftermarket|incell|rynek\s+wt[oó]rny/i.test(text)) return "replacement";
  return "replacement";
}

function describeQuality(text, qualityType) {
  if (/refurbished|odnowion/i.test(text)) return "Refurbished";
  if (qualityType === "original") return "Oryginał · Service Pack";

  const details = [];
  if (/aftermarket/i.test(text)) details.push("Aftermarket");
  if (/incell/i.test(text)) details.push("Incell");
  if (/rynek\s+wt[oó]rny/i.test(text) && !details.length) details.push("rynek wtórny");
  return ["Zamiennik", ...details].join(" · ");
}
