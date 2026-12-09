const shopId = "gsmok";
const pendingKey = "gsm-price-finder.pending-search";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "START_GSMOK_SEARCH" || typeof message.query !== "string") return;
  try {
    const form = document.querySelector("form#mainSearch");
    const input = form?.querySelector('input[name="search_phrase"]');
    const category = form?.querySelector('select[name="search_category"]');
    const allowWithoutLogin = message.allowWithoutLogin === true;
    const loginStatus = globalThis.GSMOKAdapter?.getLoginStatus(document) || "session_unknown";
    if (!allowWithoutLogin && loginStatus !== "logged_in") {
      const message = loginStatus === "login_required"
        ? "Zaloguj się do GSMOK, aby pobrać ceny hurtowe."
        : "Nie udało się potwierdzić zalogowania do GSMOK; ceny nie zostały pobrane.";
      chrome.runtime.sendMessage({ type: "SHOP_RESULTS", shopId, payload: {
        status: loginStatus, items: [], message
      }});
      sendResponse({ ok: false, status: loginStatus });
      return;
    }
    if (!form || !input || !category) {
      chrome.runtime.sendMessage({ type: "SHOP_RESULTS", shopId, payload: {
        status: "error", items: [], message: "Nie znaleziono formularza wyszukiwania GSMOK."
      }});
      sendResponse({ ok: false });
      return;
    }
    const qualityFilter = ["original", "replacement", "refurbished"].includes(message.qualityFilter) ? message.qualityFilter : "any";
    sessionStorage.setItem(pendingKey, JSON.stringify({ query: message.query, qualityFilter, allowWithoutLogin, startedAt: Date.now() }));
    input.value = message.query;
    category.value = "0";
    const submitter = form.querySelector('[name="submit_search"]');
    if (typeof form.requestSubmit === "function") form.requestSubmit(submitter || undefined);
    else form.submit();
    sendResponse({ ok: true });
  } catch (error) {
    sessionStorage.removeItem(pendingKey);
    chrome.runtime.sendMessage({ type: "SHOP_RESULTS", shopId, payload: {
      status: "error", items: [], message: `Nie udało się uruchomić wyszukiwania: ${error.message}`
    }});
    sendResponse({ ok: false });
  }
  return true;
});

if (location.hostname === "gsmok.pl" || location.hostname.endsWith(".gsmok.pl")) {
  chrome.runtime.sendMessage({ type: "SHOP_READY", shopId });
  readPendingSearch();
}

async function readPendingSearch() {
  let pending;
  try { pending = JSON.parse(sessionStorage.getItem(pendingKey) || "null"); }
  catch { sessionStorage.removeItem(pendingKey); return; }
  if (!pending || !pending.query) return;

  // The POST form navigates to /search. Keep the pending query in this tab's
  // session storage so the content script on the resulting document can read it.
  if (location.pathname.replace(/\/$/, "") !== "/search") return;
  const adapter = globalThis.GSMOKAdapter;
  if (!adapter) return;

  try {
    const payload = await adapter.readResults(document, pending.qualityFilter, pending.allowWithoutLogin === true);
    sessionStorage.removeItem(pendingKey);
    chrome.runtime.sendMessage({ type: "SHOP_RESULTS", shopId, payload });
  } catch (error) {
    sessionStorage.removeItem(pendingKey);
    chrome.runtime.sendMessage({ type: "SHOP_RESULTS", shopId, payload: {
      status: "error", items: [], message: `Błąd odczytu wyników: ${error.message}`
    }});
  }
}
