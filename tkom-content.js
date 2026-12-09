const shopId = "tkom";
const onTKOM = location.hostname === "tkom.pl" || location.hostname.endsWith(".tkom.pl");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "READ_SHOP_RESULTS" || !onTKOM) return;
  const qualityFilter = ["original", "replacement"].includes(message.qualityFilter) ? message.qualityFilter : "any";
  globalThis.TKOMAdapter.readResults(document, qualityFilter, message.allowWithoutLogin === true)
    .then(sendResponse)
    .catch(error => sendResponse({
      status: "error", items: [], message: `Błąd odczytu wyników: ${error.message}`
    }));
  return true;
});

if (onTKOM) chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
