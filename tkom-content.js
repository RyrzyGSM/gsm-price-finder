const shopId = "tkom";
const onTKOM = location.hostname === "tkom.pl" || location.hostname.endsWith(".tkom.pl");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "READ_SHOP_RESULTS" || !onTKOM) return;
  globalThis.TKOMAdapter.readResults(document)
    .then(sendResponse)
    .catch(error => sendResponse({
      status: "error", items: [], message: `Błąd odczytu wyników: ${error.message}`
    }));
  return true;
});

if (onTKOM) chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
