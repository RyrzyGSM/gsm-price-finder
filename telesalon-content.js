const shopId = "telesalon";
const onTelesalon = location.hostname === "telesalon.pl" || location.hostname.endsWith(".telesalon.pl");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "READ_SHOP_RESULTS" || !onTelesalon) return;
  globalThis.TelesalonAdapter.readResults(document)
    .then(sendResponse)
    .catch(error => sendResponse({
      status: "error", items: [], message: `Błąd odczytu wyników: ${error.message}`
    }));
  return true;
});

if (onTelesalon) chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
