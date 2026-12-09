# GSM Price Finder

Lokalne rozszerzenie Chrome MV3 do jednoczesnego wyszukiwania części i akcesoriów GSM w hurtowniach.
Autor: **Marcin Płaszczyk + AI**. Wersja beta: **0.1.57**.

Wyszukiwanie uruchamia się na żądanie użytkownika. Rozszerzenie nie ma backendu ani centralnego katalogu produktów i korzysta z istniejących sesji w Chrome. Nie zapisuje haseł ani ciasteczek i nie wykonuje zakupów.

Pełna historia zmian znajduje się w [CHANGELOG.md](CHANGELOG.md).

## Możliwości

- Równoległe wyszukiwanie w włączonych hurtowniach i osobny status każdej z nich, wraz z obsługą błędów oraz timeoutów.
- Nazwy produktów, zdjęcia, linki do ofert, ceny brutto/netto i dostępność — w zakresie, w jakim dana hurtownia udostępnia te dane.
- Ranking wybranej liczby najtańszych pasujących, dostępnych ofert. Można wybrać cenę brutto lub netto.
- W głównym oknie można ustawić cenę minimalną i maksymalną. Zakres stosuje wariant brutto/netto wybrany w ustawieniach, filtruje listy hurtowni i ranking oraz pomija oferty bez odczytywalnej ceny, gdy zakres jest aktywny.
- Przy wyszukiwaniu kodem części ranking może uwzględnić oferty bez kodu na kafelku, jeżeli pasują do modelu i typu części potwierdzonych przez dokładne wyniki. Rozpoznane inne rodzaje części, np. taśmy lub szybki, są pomijane.
- Bardzo niskie ceny są wydzielane do sprawdzenia, gdy są dostępne porównywalne ceny z co najmniej czterech hurtowni.
- Jakość części, np. oryginał lub zamiennik, jest pokazywana, gdy sklep udostępnia takie oznaczenie. Grupowanie rankingu na oryginały i zamienniki nie jest jeszcze dostępne.
- Przy wyszukiwaniu można wybrać oryginał, zamiennik, Refurbished albo dowolny rodzaj części. Filtry oryginału i zamiennika są obsługiwane przez GSMOK, A-Parts, GSM Club, Mar-Cell, MagBoss, MobilePart, MobileParts, MobileSentrix, PartnerTele, TKOM i Telesalon. Filtr Refurbished działa we wszystkich hurtowniach: sprawdza oznaczenie adaptera albo słowa „refurbished”, „refurb” i „odnowiony”; pozostałe oferty są pomijane.
- Panel działa w bocznym panelu Chrome lub w osobnym oknie.

## Ustawienia

Przycisk ⚙ otwiera ustawienia. Można włączać i wyłączać hurtownie, zmieniać ich kolejność, ustawiać liczbę wyników pokazywanych naraz dla każdej hurtowni (1–50, domyślnie 5), wybrać liczbę ofert w rankingu (1–20, domyślnie 3), wybrać cenę brutto lub netto (domyślnie brutto), zdecydować, czy pokazywać niedostępne produkty oraz włączyć tryb testowy pozwalający wyszukiwać bez zalogowania. W trybie testowym sklep może pokazać ceny detaliczne. Ustawienia są przechowywane lokalnie. Przycisk „Sprawdź aktualizacje” porównuje lokalną wersję z `manifest.json` na gałęzi `main` repozytorium GitHub; pliki aktualizacyjne użytkownik pobiera i instaluje ręcznie.

## Stan integracji

- **GSMOK:** wyszukiwanie przez formularz sklepu; odczyt nazwy, zdjęcia, linku, ceny netto/brutto i jakości. Filtr oryginału/zamiennika wykorzystuje pole `data-oryginal`, rozpoznawalne etykiety jakości oraz oznaczenie w nazwie produktu (np. „ORYGINAŁ”). Pole surowego stanu jest zachowane, ale nie jest pokazywane jako dokładna liczba sztuk.
- **Telesalon:** nazwa, zdjęcie, link, cena brutto i oznaczenie braku dostępności. Przy filtrowaniu jakości adapter sprawdza pozycję „Jakość” na stronie każdego produktu; brak oznaczenia oryginału traktuje jako zamiennik. Sesja jest sprawdzana przez końcowy adres po pobraniu `/login.php`.
- **A-Parts:** nazwa, zdjęcie, link, ceny netto/brutto, widoczne oznaczenie dostępności i jakość rozpoznawana z nazwy produktu, z uwzględnieniem odmian (np. „ORYGINALNY SERVICE PACK”, „ORYGINALNA” i „ASSEMBLED” jako „Oryginał ASSEMBLED”).
- **CCS Online:** nazwa, zdjęcie, link, cena z kafelka i tekstowy stan, w tym brak lub ostatnie sztuki. Strona nie oznacza jednoznacznie, czy cena jest netto czy brutto.
- **GSM Club:** nazwa, model/kod z opisu, zdjęcie, link oraz cena z VAT, gdy jest podana. Jakość jest rozpoznawana w nazwie i opisie; produkty z oznaczeniem `.premium-box` są wyróżniane jako „100% ORG”, a oznaczone jako oryginalne bez tego znacznika jako „Oryginał ASSEMBLED”. Rozpoznawany jest status oczekiwania na dostawę; pozostałe oznaczenia dostępności wymagają dalszej weryfikacji.
- **TKOM:** nazwa, zdjęcie, link, ceny netto/brutto, stan i jakość rozpoznawana na podstawie „ORYG…”, „SERVICE PACK” lub osobnego „SP”; „INCELL”, „OLED” albo brak oznaczenia oryginału oznacza zamiennik. Sesja jest sprawdzana przez ścieżkę końcową `/dane-osobiste` lub `/logowanie`.
- **PartnerTele:** nazwa, zdjęcie, link, ceny netto/brutto, niski stan „MAŁO”, oznaczenie „Outlet” i jakość rozpoznawana po „ServicePack” w nazwie produktu. ServicePack jest traktowany jako oryginał; pozostałe produkty jako zamienniki. Sesja jest sprawdzana na podstawie elementu opiekuna konta; na części widoków może pozostać niepotwierdzona.
- **MagBoss:** nazwa, zdjęcie, link, ceny netto/brutto, jakość rozpoznawana w nazwie lub tekście alternatywnym zdjęcia (np. „Oryginalna”) oraz oznaczenia braku i niskiego stanu. Brak oznaczenia oryginału jest traktowany jako zamiennik. Adapter czeka na załadowanie elementu konta przed odczytem cen.
- **MobilePart:** nazwa, zdjęcie, link, ceny netto/brutto, dostępność z ilością sztuk i etykiety jakości: Zamiennik Premium, Zamiennik, Oryginał. Jakość jest rozpoznawana z naklejki lub nazwy (np. „Zamiennik”, „Oryginalny”); brak oznaczenia oryginału jest traktowany jako zamiennik. Ceny są odczytywane po potwierdzeniu sesji.
- **MobileSentrix:** wyszukiwanie katalogu bez sprawdzania logowania; nazwa, zdjęcie, link, widoczna cena netto lub brutto i ilość ze stanu magazynowego. Jakość jest rozpoznawana z odznaki na miniaturze oraz nazwy w wersji polskiej lub angielskiej: „Service Pack”/„pakiet serwisowy” jako oryginał, „Aftermarket”/„Incell”/„rynek wtórny” jako zamiennik, a „Refurbished”/„odnowione” jako osobna etykieta jakości i opcja filtra. Integracja jest domyślnie wyłączona.
- **MobileParts:** wyszukiwanie w aplikacji dashboardu; odczyt wyników z cenami netto/brutto, jakości z nazwy i etykiety `.article-quality-component` (np. „Original” lub „Refurb”) oraz stanów PL/NL z ilościami. Grafika badge’a nie służy do określania jakości. Brak oznaczenia oryginału jest traktowany jako zamiennik. Linki są kierowane do polskiej wersji strony, jeśli jest dostępna.
- **Mar-Cell:** nazwa, opis, zdjęcie, link, ceny netto/brutto, jakość rozpoznawana w nazwie lub opisie (np. „ORYGINALNY” i „ODNOWIONY” jako „Refurbished”) oraz stany „Niedostępny”, „Ostatnie sztuki” i „Dostępny”. Brak oznaczenia oryginału jest traktowany jako zamiennik.

## Instalacja

1. Otwórz `chrome://extensions` i włącz tryb dewelopera.
2. Wybierz „Załaduj rozpakowane” i wskaż ten katalog.
3. Zaloguj się do wybranych hurtowni w Chrome, otwórz panel rozszerzenia i wykonaj wyszukiwanie.

Rozszerzenie otwiera nieaktywne pomocnicze karty hurtowni, wysyła zapytanie zgodnie z mechanizmem danej strony i zamyka kartę po odczytaniu wyników. Nie omija CAPTCHA ani innych zabezpieczeń. W przypadku ręcznej weryfikacji lub braku dostępu wyszukiwanie może zakończyć się błędem albo timeoutem.

## Pliki

- `CHANGELOG.md` zawiera historię zmian projektu.
- `background.js` koordynuje kartę i odbiera wynik.
- `content.js` obsługuje przepływ formularza GSMOK.
- `adapters/gsmok.js` odczytuje produkty z DOM GSMOK.
- `adapters/telesalon.js` odczytuje produkty z DOM Telesalon.
- `telesalon-content.js` raportuje wyniki wyszukiwania Telesalon do service workera.
- `adapters/aparts.js` odczytuje produkty z DOM A-Parts.
- `aparts-content.js` raportuje wyniki wyszukiwania A-Parts do service workera.
- `adapters/ccs.js` odczytuje produkty z DOM CCS Online.
- `ccs-content.js` raportuje wyniki wyszukiwania CCS Online do service workera.
- `adapters/gsmclub.js` odczytuje produkty z DOM GSM Club.
- `gsmclub-content.js` raportuje wyniki wyszukiwania GSM Club do service workera.
- `adapters/tkom.js` odczytuje produkty z DOM TKOM.
- `tkom-content.js` raportuje wyniki wyszukiwania TKOM do service workera.
- `adapters/partnertele.js` odczytuje produkty z DOM PartnerTele.
- `partnertele-content.js` raportuje wyniki wyszukiwania PartnerTele do service workera.
- `adapters/magboss.js` odczytuje produkty z DOM MagBoss.
- `magboss-content.js` raportuje wyniki wyszukiwania MagBoss do service workera.
- `adapters/mobilepart.js` odczytuje produkty i stan braku wyników z DOM MobilePart.
- `mobilepart-content.js` raportuje wynik wyszukiwania MobilePart do service workera.
- `adapters/mobilesentrix.js` odczytuje produkty, ceny, dostępność i jakość z DOM MobileSentrix.
- `mobilesentrix-content.js` raportuje wyniki wyszukiwania MobileSentrix do service workera.
- `adapters/mobileparts.js` obsługuje wyszukiwarkę dashboardu i odczyt wierszy MobileParts.
- `mobileparts-content.js` koordynuje wyszukiwanie w aplikacji MobileParts.
- `adapters/marcell.js` odczytuje produkty z DOM Mar-Cell.
- `marcell-content.js` raportuje wyniki wyszukiwania Mar-Cell do service workera.
- `adapters/config.js` określa aktywne integracje.
- `panel.js` i `panel.css` wyświetlają wyniki.
