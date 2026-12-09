const shopId = "mobilesentrix";
const onMobileSentrix = location.hostname === "mobilesentrix.eu"
  || location.hostname.endsWith(".mobilesentrix.eu");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "READ_SHOP_RESULTS" || !onMobileSentrix) return;
  const qualityFilter = ["original", "replacement", "refurbished"].includes(message.qualityFilter)
    ? message.qualityFilter
    : "any";
  try {
    sendResponse(globalThis.MobileSentrixAdapter.readResults(document, qualityFilter));
  } catch (error) {
    sendResponse({
      status: "error",
      items: [],
      message: `Błąd odczytu wyników MobileSentrix: ${error.message}`
    });
  }
  return true;
});

if (onMobileSentrix) chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
