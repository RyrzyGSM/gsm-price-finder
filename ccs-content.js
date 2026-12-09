const shopId = "ccs";
const onCCS = location.hostname === "ccsonline.biz.pl" || location.hostname.endsWith(".ccsonline.biz.pl");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "READ_SHOP_RESULTS" || !onCCS) return;
  globalThis.CCSAdapter.readResults(document, message.allowWithoutLogin === true)
    .then(sendResponse)
    .catch(error => sendResponse({
      status: "error", items: [], message: `Błąd odczytu wyników: ${error.message}`
    }));
  return true;
});

if (onCCS) chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
