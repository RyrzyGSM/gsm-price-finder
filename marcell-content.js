const shopId = "marcell";
const onMarCell = location.hostname === "mar-cell.pl" || location.hostname.endsWith(".mar-cell.pl");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "READ_SHOP_RESULTS" || !onMarCell) return;
  const qualityFilter = ["original", "replacement", "refurbished"].includes(message.qualityFilter) ? message.qualityFilter : "any";
  globalThis.MarCellAdapter.readResults(document, qualityFilter, message.allowWithoutLogin === true)
    .then(sendResponse)
    .catch(error => sendResponse({
      status: "error", items: [], message: `Błąd odczytu wyników: ${error.message}`
    }));
  return true;
});

if (onMarCell) chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
