const shopId = "mobileparts";
const onMobileParts = location.hostname === "www.mobileparts.shop" || location.hostname.endsWith(".mobileparts.shop");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "START_MOBILEPARTS_SEARCH" || !onMobileParts) return;
  const qualityFilter = ["original", "replacement", "refurbished"].includes(message.qualityFilter) ? message.qualityFilter : "any";
  globalThis.MobilePartsAdapter.searchAndRead(document, String(message.query || ""), qualityFilter, message.allowWithoutLogin === true)
    .then(sendResponse)
    .catch(error => sendResponse({
      status: "error", items: [], message: `Błąd wyszukiwania MobileParts: ${error.message}`
    }));
  return true;
});

if (onMobileParts) chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
