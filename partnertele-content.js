const shopId = "partnertele";
const onPartnerTele = location.hostname === "partnertele.com" || location.hostname.endsWith(".partnertele.com");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "READ_SHOP_RESULTS" || !onPartnerTele) return;
  globalThis.PartnerTeleAdapter.readResults(
    document,
    message.qualityFilter || "any",
    message.allowWithoutLogin === true
  )
    .then(sendResponse)
    .catch(error => sendResponse({
      status: "error", items: [], message: `Błąd odczytu wyników: ${error.message}`
    }));
  return true;
});

if (onPartnerTele) chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
