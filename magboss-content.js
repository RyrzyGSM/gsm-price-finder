const shopId = "magboss";
const onMagBoss = location.hostname === "magboss.pl" || location.hostname.endsWith(".magboss.pl");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "READ_SHOP_RESULTS" || !onMagBoss) return;
  globalThis.MagBossAdapter.readResults(document)
    .then(sendResponse)
    .catch(error => sendResponse({
      status: "error", items: [], message: `Błąd odczytu wyników: ${error.message}`
    }));
  return true;
});

if (onMagBoss) chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
