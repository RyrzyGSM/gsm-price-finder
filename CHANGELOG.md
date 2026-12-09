# Historia zmian

Zmiany wprowadzone w tym projekcie od początku tej sesji.

## 0.1.57

- Dodano ręczne sprawdzanie wersji w ustawieniach przez porównanie lokalnego numeru z manifestem na GitHubie.
- Przy dostępnej aktualizacji panel wyświetla numer nowej wersji i link do repozytorium; pobieranie oraz instalacja pozostają ręczne.

## 0.1.56

- Filtr „Refurbished” sprawdza oznaczenia rozpoznane przez adaptery oraz słowa „refurbished”, „refurb” i „odnowiony” w danych oferty.
- Gdy adapter nie rozpoznaje własnego oznaczenia jakości, filtr nadal uwzględnia ofertę, jeśli jej dane zawierają „refurb”, „refurbished” lub „odnowion”; pozostałe oferty pomija.

## 0.1.55

- Dodano „Refurbished” jako trzecią opcję filtra jakości.
- Mar-Cell rozpoznaje „ODNOWIONY”, a MobileParts „Refurb” jako odrębną jakość „Refurbished”.
- Filtr „Refurbished” obsługują Mar-Cell, MobileParts i MobileSentrix.

## 0.1.54

- Dodano integrację MobileSentrix EU, domyślnie wyłączoną; wyniki są odczytywane bez sprawdzania logowania.
- Rozpoznawane są oryginalne „Service Pack”/„pakiet serwisowy”, zamienniki „Aftermarket”/„Incell”/„rynek wtórny” i osobna etykieta „Refurbished”/„odnowione”.
- Odczytywane są ceny wyświetlane przez sklep oraz ilość magazynowa z kafelka produktu.

## 0.1.53

- A-Parts rozpoznaje „ASSEMBLED” w nazwie produktu jako „Oryginał ASSEMBLED”.
- GSM Club oznacza jako „Oryginał ASSEMBLED” produkty opisane jako oryginalne bez znacznika `.premium-box` na miniaturze.
- Etykiety jakości we wszystkich wynikach i rankingu są wyświetlane pogrubionym pomarańczowym badge’em.

## 0.1.52

- PartnerTele rozpoznaje „ServicePack” w nazwie produktu jako oryginał i uwzględnia tę klasyfikację w filtrze jakości.
- Pozostałe produkty PartnerTele są klasyfikowane jako zamienniki; oznaczenie „Outlet” pozostaje widoczne obok jakości.

## 0.1.51

- Dodano w głównym oknie wyszukiwania zakres ceny „od–do”. Zakres działa na listach hurtowni i rankingu, używając wariantu brutto/netto z ustawień.
- Oferty bez ceny w wybranym wariancie są pomijane, gdy ustawiono co najmniej jedną granicę.

## 0.1.50

- Dodano w ustawieniach tryb testowy pozwalający wyszukiwać bez potwierdzonego logowania we wszystkich hurtowniach.
- Tryb testowy jest domyślnie wyłączony i zapamiętywany lokalnie. Przy braku logowania sklep może zwrócić ceny detaliczne.

## 0.1.49

- Dodano filtrowanie jakości Telesalon na podstawie pola „Jakość” na stronie produktu.
- Strony produktów są sprawdzane tylko wtedy, gdy wybrano „Oryginał” lub „Zamiennik”; pobieranie odbywa się z limitem równoległości.
- Brak oznaczenia oryginału jest traktowany jako zamiennik. Nieudane pobranie strony pozostawia jakość nierozpoznaną.

## 0.1.48

- Dodano filtr jakości TKOM. „ORYG…”, „SERVICE PACK” i osobne „SP” oznaczają oryginał; „INCELL”, „OLED” lub brak oznaczenia oryginału oznacza zamiennik.

## 0.1.47

- MobileParts rozpoznaje jakość z nazwy produktu i etykiety `.article-quality-component`.
- Wykluczono grafikę badge’a z rozpoznawania jakości.

## 0.1.46

- Dodano filtr jakości MobileParts. „Original” w nazwie lub etykiecie oznacza oryginał; brak oznaczenia oryginału oznacza zamiennik.

## 0.1.45

- Dodano filtr jakości MobilePart, odczytujący oznaczenia z nazwy oraz naklejki jakości, w tym „Oryginalny”, „Zamiennik” i „Zamiennik Premium”.
- Brak oznaczenia oryginału jest traktowany jako zamiennik.

## 0.1.44

- Dodano filtr jakości MagBoss, rozpoznający odmiany „oryginalny/oryginalna” w nazwie i tekście alternatywnym zdjęcia.
- Brak oznaczenia oryginału jest traktowany jako zamiennik.

## 0.1.43

- Dodano filtr jakości Mar-Cell, sprawdzający nazwę i opis produktu, w tym odmiany „ORYGINALNY”.
- Brak oznaczenia oryginału jest traktowany jako zamiennik.

## 0.1.42

- Ujednolicono regułę GSMOK, A-Parts i GSM Club: brak rozpoznanego oznaczenia oryginału klasyfikuje ofertę jako zamiennik.

## 0.1.41

- Dodano filtr jakości GSM Club, rozpoznający oznaczenie oryginału w nazwie i opisie.
- Element `.premium-box` jest wyświetlany jako oznaczenie „100% ORG”.

## 0.1.40

- Rozszerzono rozpoznawanie odmian słowa „oryginalny” w nazwach A-Parts, np. „ORYGINALNY”, „ORYGINALNA” i „ORYGINALNEGO”.

## 0.1.39

- Dodano przy wyszukiwaniu wybór jakości: dowolna, oryginał lub zamiennik.
- Podłączono filtrowanie GSMOK i A-Parts; wyniki o nierozpoznanej jakości były pomijane przy wyborze konkretnego rodzaju.

## 0.1.38

- Rozszerzono rozpoznawanie GSMOK o oznaczenia jakości występujące w tytule produktu, np. „ORYGINAŁ”.

## 0.1.37

- Dodano w panelu wybór jakości produktu i przekazanie filtra z wyszukiwania do adaptera GSMOK.
- Rozpoznawanie GSMOK korzysta z `data-oryginal` oraz rozpoznawalnych etykiet jakości.
