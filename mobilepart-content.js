const shopId = "mobilepart";
const onMobilePart = location.hostname === "mobilepart.pl" || location.hostname.endsWith(".mobilepart.pl");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "READ_SHOP_RESULTS" || !onMobilePart) return;
  globalThis.MobilePartAdapter.readResults(document)
    .then(sendResponse)
    .catch(error => sendResponse({
      status: "error", items: [], message: `Błąd odczytu wyników: ${error.message}`
    }));
  return true;
});

if (onMobilePart) chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
