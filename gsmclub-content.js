const shopId = "gsmclub";
const onGSMClub = location.hostname === "gsm-club.pl" || location.hostname.endsWith(".gsm-club.pl");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "READ_SHOP_RESULTS" || !onGSMClub) return;
  globalThis.GSMClubAdapter.readResults(document)
    .then(sendResponse)
    .catch(error => sendResponse({
      status: "error", items: [], message: `Błąd odczytu wyników: ${error.message}`
    }));
  return true;
});

if (onGSMClub) chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
