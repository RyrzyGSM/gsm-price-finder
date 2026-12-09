export const HURTOWNIE = [
  { id: "gsmok", name: "GSMOK", enabled: true, mode: "form", startUrl: "https://gsmok.pl/" },
  { id: "telesalon", name: "Telesalon", enabled: true, mode: "direct",
    searchUrl: query => `https://telesalon.pl/search.php?text=${encodeURIComponent(query)}` },
  { id: "aparts", name: "A-Parts", enabled: true, mode: "direct",
    searchUrl: query => `https://a-parts.shop/szukaj?q=${encodeURIComponent(query)}` },
  { id: "ccs", name: "CCS Online", enabled: true, mode: "direct",
    searchUrl: query => `https://ccsonline.biz.pl/szukaj?controller=search&s=${encodeURIComponent(query)}` },
  { id: "gsmclub", name: "GSM Club", enabled: true, mode: "direct",
    searchUrl: query => {
      const params = new URLSearchParams({
        controller: "search", orderby: "position", orderway: "desc",
        search_query: query, submit_search: ""
      });
      return `https://gsm-club.pl/szukaj?${params}`;
    } },
  { id: "tkom", name: "TKOM", enabled: true, mode: "direct",
    searchUrl: query => `https://tkom.pl/szukaj?s=${encodeURIComponent(query)}&controller=search` },
  { id: "partnertele", name: "PartnerTele", enabled: true, mode: "direct",
    searchUrl: query => `https://partnertele.com/products/search?query=${encodeURIComponent(query)}` },
  { id: "magboss", name: "MagBoss", enabled: true, mode: "direct",
    searchUrl: query => `https://magboss.pl/search?phrase=${encodeURIComponent(query)}&inDesc=true` },
  { id: "mobilepart", name: "MobilePart", enabled: true, mode: "direct",
    searchUrl: query => `https://mobilepart.pl/pl/szukaj?s=${encodeURIComponent(query)}` },
  { id: "mobilesentrix", name: "MobileSentrix", enabled: false, mode: "direct",
    searchUrl: query => `https://www.mobilesentrix.eu/catalogsearch/result/?q=${encodeURIComponent(query)}` },
  { id: "mobileparts", name: "MobileParts", enabled: true, mode: "interaction",
    startUrl: "https://www.mobileparts.shop/en/dashboard" },
  { id: "marcell", name: "Mar-Cell", enabled: true, mode: "direct",
    searchUrl: query => `https://mar-cell.pl/szukaj?controller=search&s=${encodeURIComponent(query)}` }
];
