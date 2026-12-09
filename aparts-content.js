const shopId = "aparts";
const onAParts = location.hostname === "a-parts.shop" || location.hostname.endsWith(".a-parts.shop");
const currentUrl = new URL(location.href);
const isProductSearch = currentUrl.pathname === "/szukaj" && currentUrl.searchParams.has("q");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "READ_SHOP_RESULTS" || !onAParts) return;
  const qualityFilter = ["original", "replacement"].includes(message.qualityFilter) ? message.qualityFilter : "any";
  globalThis.APartsAdapter.readResults(document, qualityFilter, message.allowWithoutLogin === true)
    .then(sendResponse)
    .catch(error => sendResponse({
      status: "error", items: [], message: `Błąd odczytu wyników: ${error.message}`
    }));
  return true;
});

if (onAParts) chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
