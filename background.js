import { HURTOWNIE } from "./adapters/config.js";

const SEARCH_TIMEOUT_MS = 25000;

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "CHECK_UPDATE") {
    checkForUpdates().then(sendResponse).catch(error => sendResponse({
      ok: false,
      message: error.message || "Nie udało się sprawdzić aktualizacji."
    }));
    return true;
  }
  if (message?.type !== "SEARCH_ALL") return;
  const query = typeof message.query === "string" ? message.query.trim() : "";
  const qualityFilter = ["original", "replacement", "refurbished"].includes(message.qualityFilter) ? message.qualityFilter : "any";
  const allowWithoutLogin = message.allowWithoutLogin === true;
  if (!query) {
    sendResponse([]);
    return;
  }
  searchAll(query, qualityFilter, allowWithoutLogin).then(sendResponse).catch(error => sendResponse([
    { shop: "GSM Price Finder", status: "error", items: [], message: error.message }
  ]));
  return true;
});

async function checkForUpdates() {
  const currentVersion = chrome.runtime.getManifest().version;
  const manifestUrl = `https://raw.githubusercontent.com/RyrzyGSM/gsm-price-finder/main/manifest.json?check=${Date.now()}`;
  const response = await fetch(manifestUrl, {
    cache: "no-store",
    headers: { Accept: "application/json" }
  });
  if (!response.ok) throw new Error(`GitHub zwrócił błąd HTTP ${response.status}.`);

  const remoteManifest = await response.json();
  const latestVersion = typeof remoteManifest.version === "string" ? remoteManifest.version : "";
  if (!latestVersion) throw new Error("Nie znaleziono numeru wersji w manifeście na GitHubie.");

  return {
    ok: true,
    currentVersion,
    latestVersion,
    updateAvailable: compareVersions(latestVersion, currentVersion) > 0,
    repositoryUrl: "https://github.com/RyrzyGSM/gsm-price-finder"
  };
}

function compareVersions(left, right) {
  const leftParts = left.split(".").map(part => Number.parseInt(part, 10));
  const rightParts = right.split(".").map(part => Number.parseInt(part, 10));
  if ([...leftParts, ...rightParts].some(part => !Number.isInteger(part) || part < 0)) {
    throw new Error("Nieprawidłowy format numeru wersji.");
  }
  const length = Math.max(leftParts.length, rightParts.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (leftParts[index] || 0) - (rightParts[index] || 0);
    if (difference) return difference;
  }
  return 0;
}

async function searchAll(query, qualityFilter, allowWithoutLogin) {
  const saved = (await chrome.storage.local.get("shopSettings")).shopSettings || {};
  const shops = HURTOWNIE
    .filter(shop => typeof saved[shop.id]?.enabled === "boolean" ? saved[shop.id].enabled : shop.enabled)
    .sort((a, b) => (saved[a.id]?.order ?? HURTOWNIE.indexOf(a)) - (saved[b.id]?.order ?? HURTOWNIE.indexOf(b)));
  return Promise.all(shops.map(shop => searchShop(shop, query, qualityFilter, allowWithoutLogin)));
}

async function searchShop(shop, query, qualityFilter, allowWithoutLogin) {
  let tabId;
  try {
    // Install the response listener before navigating, so a fast page cannot
    // report results before the worker starts listening.
    const tab = await chrome.tabs.create({ url: "about:blank", active: false });
    tabId = tab.id;
    let result;
    // Refurbished is filtered centrally so shops can use either generic keywords
    // or a supplier-specific quality marker without older adapter filters hiding it.
    const adapterQualityFilter = qualityFilter === "refurbished" ? "any" : qualityFilter;
    if (shop.mode === "interaction") {
      const readyPromise = waitForReady(tabId, shop.id, SEARCH_TIMEOUT_MS);
      await chrome.tabs.update(tabId, { url: shop.startUrl });
      await readyPromise;
      result = await chrome.tabs.sendMessage(tabId, { type: "START_MOBILEPARTS_SEARCH", query, qualityFilter: adapterQualityFilter, allowWithoutLogin });
    } else if (shop.mode === "direct") {
      const readyPromise = waitForReady(tabId, shop.id, SEARCH_TIMEOUT_MS);
      await chrome.tabs.update(tabId, { url: shop.searchUrl(query) });
      await readyPromise;
      result = await chrome.tabs.sendMessage(tabId, {
        type: "READ_SHOP_RESULTS",
        qualityFilter: ["aparts", "gsmclub", "marcell", "magboss", "mobilepart", "mobilesentrix", "partnertele", "tkom", "telesalon"].includes(shop.id) ? adapterQualityFilter : "any",
        allowWithoutLogin
      });
    } else {
      const readyPromise = waitForReady(tabId, shop.id, SEARCH_TIMEOUT_MS);
      await chrome.tabs.update(tabId, { url: shop.startUrl });
      await readyPromise;
      const resultPromise = waitForResult(tabId, shop.id, SEARCH_TIMEOUT_MS);
      await chrome.tabs.sendMessage(tabId, { type: "START_GSMOK_SEARCH", query, qualityFilter: adapterQualityFilter, allowWithoutLogin });
      result = await resultPromise;
    }
    let items = Array.isArray(result.items) ? result.items : [];
    const gatedStatuses = new Set(["login_required", "session_unknown"]);
    let resultMessage = result.message || "";
    if (qualityFilter === "refurbished" && !gatedStatuses.has(result.status)) {
      const allItems = items;
      items = allItems.filter(isRefurbishedOffer).map(item => ({
        ...item,
        quality: "Refurbished",
        qualityType: "refurbished"
      }));
      if (allItems.length && !items.length) resultMessage = "Brak ofert oznaczonych jako Refurbished.";
    }
    const status = gatedStatuses.has(result.status)
      ? result.status
      : (items.length ? "ok" : (result.status === "ok" ? "empty" : (result.status || "empty")));
    return {
      shopId: shop.id,
      shop: shop.name,
      status,
      // Never show possibly retail prices after a failed or uncertain session check.
      items: gatedStatuses.has(status) ? [] : items,
      message: resultMessage
    };
  } catch (error) {
    return { shopId: shop.id, shop: shop.name, status: error.code === "TIMEOUT" ? "timeout" : "error", items: [], message: error.message };
  } finally {
    if (tabId !== undefined) await chrome.tabs.remove(tabId).catch(() => {});
  }
}

function isRefurbishedOffer(item) {
  if (item.qualityType === "refurbished") return true;
  const searchableText = [item.name, item.model, item.description, item.searchText, item.quality]
    .filter(Boolean)
    .join(" ");
  return /refurb|odnowion/i.test(searchableText);
}

function waitForReady(tabId, shopId, timeoutMs) {
  return waitForMessage(tabId, shopId, "SHOP_READY", timeoutMs);
}

function waitForResult(tabId, shopId, timeoutMs) {
  return waitForMessage(tabId, shopId, "SHOP_RESULTS", timeoutMs);
}

function waitForMessage(tabId, shopId, type, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const error = new Error("Przekroczono czas oczekiwania.");
      error.code = "TIMEOUT";
      finish(null, error);
    }, timeoutMs);
    const listener = (message, sender) => {
      if (sender.tab?.id !== tabId || message?.shopId !== shopId || message?.type !== type) return;
      finish(message.payload || {});
    };
    function finish(value, error) {
      clearTimeout(timer);
      chrome.runtime.onMessage.removeListener(listener);
      if (error) reject(error);
      else resolve(value);
    }
    chrome.runtime.onMessage.addListener(listener);
  });
}
