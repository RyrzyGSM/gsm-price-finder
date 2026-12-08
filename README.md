# GSM Price Finder

Lokalne rozszerzenie Chrome MV3 do jednoczesnego wyszukiwania części i akcesoriów GSM w hurtowniach.
Autor: **Marcin Płaszczyk + AI**. Wersja beta: **0.1.36**.

Wyszukiwanie uruchamia się na żądanie użytkownika. Rozszerzenie nie ma backendu ani centralnego katalogu produktów i korzysta z istniejących sesji w Chrome. Nie zapisuje haseł ani ciasteczek i nie wykonuje zakupów.

## Możliwości

- Równoległe wyszukiwanie w włączonych hurtowniach i osobny status każdej z nich, wraz z obsługą błędów oraz timeoutów.
- Nazwy produktów, zdjęcia, linki do ofert, ceny brutto/netto i dostępność — w zakresie, w jakim dana hurtownia udostępnia te dane.
- Ranking wybranej liczby najtańszych pasujących, dostępnych ofert. Można wybrać cenę brutto lub netto.
- Przy wyszukiwaniu kodem części ranking może uwzględnić oferty bez kodu na kafelku, jeżeli pasują do modelu i typu części potwierdzonych przez dokładne wyniki. Rozpoznane inne rodzaje części, np. taśmy lub szybki, są pomijane.
- Bardzo niskie ceny są wydzielane do sprawdzenia, gdy są dostępne porównywalne ceny z co najmniej czterech hurtowni.
- Jakość części, np. oryginał lub zamiennik, jest pokazywana, gdy sklep udostępnia takie oznaczenie. Grupowanie rankingu na oryginały i zamienniki nie jest jeszcze dostępne.
- Panel działa w bocznym panelu Chrome lub w osobnym oknie.

## Ustawienia

Przycisk ⚙ otwiera ustawienia. Można włączać i wyłączać hurtownie, zmieniać ich kolejność, ustawiać liczbę wyników pokazywanych naraz dla każdej hurtowni (1–50, domyślnie 5), wybrać liczbę ofert w rankingu (1–20, domyślnie 3), wybrać cenę brutto lub netto (domyślnie brutto) oraz zdecydować, czy pokazywać niedostępne produkty. Ustawienia są przechowywane lokalnie.

## Stan integracji

- **GSMOK:** wyszukiwanie przez formularz sklepu; odczyt nazwy, zdjęcia, linku, ceny netto/brutto i oznaczenia oryginału. Pole surowego stanu jest zachowane, ale nie jest pokazywane jako dokładna liczba sztuk.
- **Telesalon:** nazwa, zdjęcie, link, cena brutto i oznaczenie braku dostępności. Sesja jest sprawdzana przez końcowy adres po pobraniu `/login.php`.
- **A-Parts:** nazwa, zdjęcie, link, ceny netto/brutto i widoczne oznaczenie dostępności.
- **CCS Online:** nazwa, zdjęcie, link, cena z kafelka i tekstowy stan, w tym brak lub ostatnie sztuki. Strona nie oznacza jednoznacznie, czy cena jest netto czy brutto.
- **GSM Club:** nazwa, model/kod z opisu, zdjęcie, link oraz cena z VAT, gdy jest podana. Rozpoznawany jest status oczekiwania na dostawę; pozostałe oznaczenia dostępności wymagają dalszej weryfikacji.
- **TKOM:** nazwa, zdjęcie, link, ceny netto/brutto i stan. Sesja jest sprawdzana przez ścieżkę końcową `/dane-osobiste` lub `/logowanie`.
- **PartnerTele:** nazwa, zdjęcie, link, ceny netto/brutto, niski stan „MAŁO” i oznaczenie „Outlet”. Sesja jest sprawdzana na podstawie elementu opiekuna konta; na części widoków może pozostać niepotwierdzona.
- **MagBoss:** nazwa, zdjęcie, link, ceny netto/brutto oraz oznaczenia braku i niskiego stanu. Adapter czeka na załadowanie elementu konta przed odczytem cen.
- **MobilePart:** nazwa, zdjęcie, link, ceny netto/brutto, dostępność z ilością sztuk i etykiety jakości: Zamiennik Premium, Zamiennik, Oryginał. Ceny są odczytywane po potwierdzeniu sesji.
- **MobileParts:** wyszukiwanie w aplikacji dashboardu; odczyt wyników z cenami netto/brutto, jakości oraz stanów PL/NL z ilościami. Linki są kierowane do polskiej wersji strony, jeśli jest dostępna.
- **Mar-Cell:** nazwa, zdjęcie, link, ceny netto/brutto, jakość z nazwy oraz stany „Niedostępny”, „Ostatnie sztuki” i „Dostępny”.

## Instalacja

1. Otwórz `chrome://extensions` i włącz tryb dewelopera.
2. Wybierz „Załaduj rozpakowane” i wskaż ten katalog.
3. Zaloguj się do wybranych hurtowni w Chrome, otwórz panel rozszerzenia i wykonaj wyszukiwanie.

Rozszerzenie otwiera nieaktywne pomocnicze karty hurtowni, wysyła zapytanie zgodnie z mechanizmem danej strony i zamyka kartę po odczytaniu wyników. Nie omija CAPTCHA ani innych zabezpieczeń. W przypadku ręcznej weryfikacji lub braku dostępu wyszukiwanie może zakończyć się błędem albo timeoutem.

## Pliki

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
- `adapters/mobileparts.js` obsługuje wyszukiwarkę dashboardu i odczyt wierszy MobileParts.
- `mobileparts-content.js` koordynuje wyszukiwanie w aplikacji MobileParts.
- `adapters/marcell.js` odczytuje produkty z DOM Mar-Cell.
- `marcell-content.js` raportuje wyniki wyszukiwania Mar-Cell do service workera.
- `adapters/config.js` określa aktywne integracje.
- `panel.js` i `panel.css` wyświetlają wyniki.
