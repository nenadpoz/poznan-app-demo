# Kako aplikacija radi (domen)

Ovo je dogovoreni opis aplikacije, izveden iz demoa (HTML prototip, uklonjen 21. nov 2026.; ostaje u git istoriji). Važi ovaj dokument.

Opšta pravila:
- UI na srpskom, latinica. Iznosi `1.234.567 RSD`, datumi `21. okt 2026.`, vreme `08:00`.
- Dva korisnika (Nenad i Jovan), oba admini sa istim pravima.
- Svaka izmena podataka ide u logove (ko, šta, kada, staro i novo).
- Svako brisanje traži potvrdu u prozoru.
- Dugme za čuvanje u formi za izmenu je isključeno dok se nešto ne promeni.
- Glasovna komanda nikad ne čuva direktno, uvek otvara popunjenu formu.
- Tema: svetla, tamna, sistemska; boje samo preko tokena.

## 1. Korisnici i nalozi
- Prva prijava: korisnik postavlja lozinku (dva polja, najmanje 8 karaktera).
- Zaboravljena lozinka: kod za reset na email (u aplikaciji se upisuju kod i nova lozinka, pa je korisnik prijavljen). Svaki admin može da resetuje lozinku drugom; drugi tada postavlja novu pri sledećoj prijavi.
- Automatska odjava posle nekorišćenja: kad je od poslednjeg korišćenja počeo novi dan (i prošlo bar 30 minuta) ili posle 24 sata. Ponovna prijava lozinkom ili biometrijom (otisak prsta, lice), ako je uključena na tom telefonu. Ako je aplikacija otvorena dodirom na obaveštenje, stavka se otvara odmah posle prijave.
- Promena lozinke traži trenutnu lozinku. Postavljanje, promena i reset idu u logove (bez same lozinke).
- Lično po nalogu: tema, boje traka limita, podešavanja obaveštenja, email za obaveštenja.

## 2. Navigacija
- Donji meni: **Pregled, Promet, Poslovi, Zadaci, Klijenti**.
- Kad je stavka menija aktivna, umesto njene ikonice stoji „+“ sa natpisom radnje: **Dodaj promet**, **Dodaj posao** (Poslovi, i na Listi i u Kalendaru), **Dodaj zadatak**, **Dodaj klijenta**.
- Dole desno, iznad menija, na svim glavnim ekranima: dugme sa mikrofonom za **glasovnu komandu** (vidi §17).
- Donji meni i zaglavlje (valuta, zvonce, avatar) vide se na svakom ekranu (zahtev 17. nov 2026.): i na detaljima, Podešavanjima, Logovima, Računima i ostalim stranicama. Na detaljima meni ističe oblast (unos → Promet, posao → Poslovi…), a dodir vodi na taj glavni ekran. Izuzetak su forme za unos (Sačuvaj i Otkaži su dole).
- Na ekranima detalja (posao, klijent, saradnik, firma, zadatak, unos) gornji red ima samo dugmad: nazad, izmena, valuta, zvonce, profil. Naziv i oznake (kategorija, status) su u redu ispod, da se ime ne skraćuje. Zadatak nema naslov jer mu je naziv u prvoj kartici, a napomena zadatka ide ispod natpisa, preko cele širine.
- Gore desno na svakom ekranu: **zvonce** sa crvenim brojem nepročitanih obaveštenja (broj se ne prikazuje kad je 0) i avatar koji otvara Podešavanja.

## 2a. Pretraga
- (zahtev 21. dec 2026.) **Lupa u zaglavlju** svakog ekrana otvara **Pretragu**: jedno polje koje odjednom traži klijente (ime, telefon, mesto, adresa, PIB, šta radi), poslove (klijent, kategorija, komentar, adresa posla), promet (komentar, kategorija, iznos, broj fakture, klijent), zadatke (naziv, napomena), dokumente (naziv, opis), kolekcije i firme.
- Ne pravi razliku između velikih i malih slova ni kvačica („ilic“ nalazi „Ilić“); svaka reč upita mora da se nađe; iznos se nalazi i sa tačkama i bez („117.200“, „117200“) (`searchMatch` u `@poznan/shared`). Pretraga kreće od drugog slova.
- Rezultati su grupisani po vrsti (do 5 po grupi, „Prikaži sve (N)“); dodir otvara stavku.

## 3. Pregled (početna)
Tri kartice, tim redom:
1. **Trake limita**: po jedna traka za svaku firmu koja nije zatvorena. Levo naplaćeno u tekućoj godini, desno preostalo do limita, naziv firme unutar trake (centriran, menja boju preko granice popune). Maksimum je paušal limit iz podešavanja (podrazumevano 6.000.000 RSD), ne ispisuje se. Boja: zelena, žuta od 80%, crvena od 95%; preko limita preostalo je negativno i crveno. Svaki korisnik može svakoj firmi da izabere stalnu boju trake (Podešavanja → Boje traka limita); preostali iznos i dalje menja boju po limitu.
2. **Zarada**: izbor perioda (tabovi **Godina, Mesec, Period**; podrazumevano tekuća godina; Mesec ima mesec + godinu sa strelicama; Period ima od–do, datumi se okreću ako je „od“ posle „do“). Pločice **Ukupno, Preko firme, Keš** sa iznosima. Veliki iznos je **profit** (zarada minus troškovi) za izabranu pločicu, a ispod njega stoje zarada i troškovi te pločice.
3. **Grafik poslednjih 6 meseci**: prihodi, troškovi i profit; prati izbor pločice, ne prati period.

## 4. Firme
### Podaci
| Polje | Napomena |
|---|---|
| naziv (kratko ime u aplikaciji, npr. Poznan Drill), puno i skraćeno poslovno ime (iz APR-a), adresa, PIB, matični broj, delatnost, datum osnivanja | poslovno ime i adresa idu na fakture |
| oblik | `pausal`, `pdv` (preduzetnik u PDV-u), `van_pdv`, `doo` |
| faza | `neaktivna` (podrazumevana za novu firmu), `aktivna`, `mirovanje`, `zatvorena` |
| mesečna obaveza | za paušal: porez + doprinosi (mesečni iznos iz rešenja, unosi se i menja u formi firme) |
| ikonica ili logo | ikonica iz skupa (zgrada, bušilica, kamion, alat, aktovka, kuća) ili ubačen logo; logo ima prednost |
| napomena | |

### Lista firmi (Podešavanja → Firme)
- Tabovi **Sve · Otvorene · Zatvorene** sa brojem. Otvorene su sve koje nisu zatvorene.
- Kartica firme: ikonica/logo, naziv, oblik i šifra delatnosti, faza, prihod u godini i traka paušal limita.

### Stranica firme
- **Faza**: dugmad Neaktivna · Aktivna · U mirovanju · Zatvorena. Svaka promena faze otvara prozor sa **datumom promene** (podrazumevano danas) i opcionim **komentarom**.
- Ispod faze jedan red: trenutna faza i od kada važi (npr. „Aktivna od 1. nov 2026.“) i link **Istorija (N)**.
- **Istorija izmena** (prozor): promene faze (sa datumom), promene oblika poslovanja (sa datumom i prethodnim oblikom) i sve ostale izmene podataka firme („Izmena podataka“: polje, staro → novo, ko i kada). Izmena logoa i ikonice se ne beleži u istoriji.
- Prihod u godini, troškovi, profit.
- Za paušal: traka godišnjeg limita, mesečna obaveza, napomena o SEF-u. Za PDV obveznika: PDV za period, rok prijave, prethodni mesec.
- Grafik poslednjih 6 meseci za firmu.
- Tabovi **Sve · Prihodi · Troškovi** sa poslednjim unosima firme.
- **Komentari** firme (vidi 10).
- Osnovni podaci (PIB, MB, delatnost, osnovana, napomena).
- Na dnu crveno dugme **Obriši firmu**. Firma bez prometa se briše posle potvrde; firma sa prometom ne može da se obriše, prozor nudi prebacivanje u fazu Zatvorena.

### Izmena firme
- Dugmad **Sačuvaj izmene** i **Otkaži** (nova firma: **Sačuvaj firmu**). Brisanje nije u formi.
- Kad se promeni faza ili oblik, pojavi se polje **Datum promene**.
- Komentar uz promenu faze ide u istoriju i u komentare firme (drugi korisnik dobija obaveštenje).

### Pravila za paušal i PDV
- Paušal: godišnji limit prihoda 6.000.000 RSD po kalendarskoj godini (podešavanje).
- PDV prag: 8.000.000 RSD u poslednjih 12 meseci (podešavanje).
- Upozorenja: žuto 80%, crveno 95% (podešavanje).
- Preduzetnik u PDV-u: iznosi bez PDV-a uz stopu 20/10/0%; izlazni minus ulazni PDV; rok 15. u mesecu za prethodni mesec.
- Iznose i rokove proveriti sa knjigovođom na početku svake godine.

## 5. Promet (transakcije)
- **Red u listi** odmah kaže odakle je novac došao i gde je otišao: levo ikonica izvora (ikonica firme, novčanica za keš, avatar N/J kad vlasnik plaća iz svog džepa ili ulaže, strelice za prenos). Ispod naslova je rečenica: „Plaćeno sa računa Poznan Drill“, „Plaćeno iz keša“, „Jovan platio iz svog džepa“, „Uplaćeno na račun … · od Marko Ilić“, „Jovan uložio svoj novac u keš“, „Podignut novac sa računa u keš“. Iznos je zelen za prihod, crven za trošak, plav za ulog i prenos (nisu zarada ni trošak).
- **Detalji unosa**: dodir na stavku u Prometu (i na obaveštenje) otvara pregled: iznos (u valuti unosa, uz dinare i kurs za EUR ili USD), datum, odakle je plaćeno, kategorija, klijent i posao (sa linkom), komentar, delovi plaćanja iz više izvora, komentari i istorija (ko je uneo i menjao, i koja polja). Izmena je na ikonici gore desno; prenos i zamena valute imaju izmenu i brisanje (od 18. dec 2026.). Kartice u Prometu ne prikazuju ko je uneo (to je u istoriji na detaljima). Iznad liste je ukupno prihoda i ukupno troškova za izabrani filter (tip i firma).
- **Detalji zadatka**: dodir na zadatak (u listi, na kartici posla ili na obaveštenje) otvara pregled: naziv, status, ko je zadužen, rok, posao, napomena, dugme Završi zadatak ili Vrati kao otvoren, komentari i istorija. Izmena i brisanje su na ikonicama gore desno; forma zadatka nema komentare ni brisanje.
- **Istorija posla i klijenta** (zahtev vlasnika 20. dec 2026.): kartica posla i kartica klijenta na dnu imaju istoriju kao unos u Prometu: ko je uneo i menjao, kada i koja polja, i dodate i uklonjene slike.
- Polja: tip (`prihod` | `trosak`), iznos (RSD, bez PDV-a), datum, firma (opciono), klijent (opciono), kategorija, PDV stopa (samo PDV firma), opis, veza na posao (opciono), broj fakture (opciono).
- Firma se bira **karticama** (kao radio dugme): prva je **Bez firme (keš)** sa ikonicom novca i podrazumevana je; ostale su otvorene firme sa ikonicom ili logom.
- Način naplate se ne bira: bez firme = keš bez računa, sa firmom = preko računa.
- Lista Prometa grupisana po mesecima, filter po tipu (Sve/Prihodi/Troškovi) i po firmi (ili keš).

## 6. Klijenti
- Klijent je kontakt: **vrsta** (fizičko ili pravno lice), ime ili naziv firme, PIB i MB (za pravno lice, nisu obavezni), mesto, adresa, mobilni, email, napomena. Nezavisan od firmi.
- **Adresa sa predlozima** (klijent, saradnik, adresa posla): dok se kuca ulica (i broj), ispod polja se nude ulice iz OpenStreetMap-a (Photon, bez ključa), najbliže Novom Sadu prve, samo u Srbiji, latinicom. Izbor popuni **Adresu** (ulica i broj) i **Mesto** (naselje, npr. Rakovac, a ne opština Beočin), pa Google mape vode na pravo mesto. Predlog nije obavezan: može se upisati bilo šta.
- Stranica Klijenti: tabovi **Fizička lica: N** i **Pravna lica: N**, pretraga po imenu/mestu/telefonu, red sa mestom, telefonom, ukupno naplaćenim i dugmetom za poziv. „+“ dodaje klijenta izabrane vrste.
- Kartica klijenta:
  - kontakt sa dugmićima: telefon (**poziv** + kopiraj), adresa (**Google mape** + kopiraj), email (**novi mejl** + kopiraj), PIB/MB za pravno lice (kopiraj PIB);
  - ukupno naplaćeno, od toga keš, naplata po firmi;
  - **Poslovi** klijenta sa dugmetom **Novi posao** (klijent je već izabran);
  - **Obriši klijenta** (briše i njegove poslove; transakcije i zadaci ostaju bez veze).
- **Saradnik je klijent sa oznakom** (zahtev vlasnika 9. nov 2026.): od njega kupujemo materijal ili radi uslugu za nas (bagerista, prevoznik, prodavnica). Može biti fizičko ili pravno lice.
  - Stranica Klijenti ima dva taba, **Fizička** i **Pravna**, a ispod kvačicu **„Samo saradnici“** koja važi za izabrani tab. Saradnik u listi ima oznaku „saradnik“ i šta radi; ako mu još ništa nije naplaćeno, desno piše koliko mu je plaćeno.
  - U formi klijenta: kvačica **„Ovo je saradnik“** i polje **Šta radi** (npr. „PVC cevi“, „Iskop bagerom“). Promena ide u logove.
  - Kartica saradnika je kartica klijenta, sa dodatkom: **Plaćeno saradniku**, broj troškova i lista troškova kod njega (trošak gde je on klijent).
  - Forma troška nema posebno polje Saradnik: saradnik se bira u polju Klijent.
  - Baza: `clients.supplier` i `clients.service`. Stari saradnici (tabela `suppliers`) prebačeni su u klijente sa istim id-jem (migracija `20261109000100`), sa slikama, a troškovi kod njih dobili su ih kao klijenta. Glasovna komanda prepoznaje „novi saradnik …“ i otvara formu klijenta sa označenim saradnikom.
- **Slike**: klijent, saradnik, posao, zadatak i **promet** (prihod, trošak, plata, ulog vlasnika; zahtev 17. nov 2026.) mogu imati jednu ili više slika (do 20). Kod prometa se slike dodaju pri unosu i menjaju na izmeni (dodaj ili ukloni ×), a vide se na detaljima unosa; trošak plaćen iz više izvora ili valuta ima slike uz prvi deo plaćanja. Dodaju se u formi (galerija ili kamera) i na kartici; u izmeni se slika uklanja (×). Slike su privatne (samo vlasnici), a dodavanje i uklanjanje ide u logove.

## 7. Poslovi
### Podaci
- Posao pripada jednom klijentu (jedan klijent može imati više poslova).
- Polja: kategorija, datum i opciono vreme početka, **ko radi** (Nenad, Jovan, Obojica; podrazumevano Obojica), status, datum završetka, opis, slike, opciona **adresa i mesto posla** (ako nisu upisani, koristi se adresa klijenta), komentari, podsetnici, očekivane stavke naplate, veza na prihode.
- Statusi: **Na čekanju → U procesu → Čeka uplatu → Završeno**. Novi posao je Na čekanju. Završeno ide u arhivu i dobija datum završetka.

### Forma „Novi posao“
- Počinje izborom klijenta: vrsta (Fizičko/Pravno lice), pa polje imena sa **pretragom od prvog slova** (samo klijenti izabrane vrste), poslednja stavka **„+ Dodaj novog“**.
- Izbor postojećeg klijenta popunjava i **zaključava** njegova polja („Drugi klijent“ poništava izbor). Novo ime pri čuvanju pravi i novog klijenta.
- „Posao je na drugoj adresi“ otvara polja ulica i mesto.

### Lista i kartica
- Poslovi imaju tabove **Lista** i **Kalendar**.
- Lista: samo aktivni poslovi, prvo oni koji počinju danas ili kasnije (najbliži prvi), zatim započeti (najskoriji prvi); između redova razlika u danima. Red: klijent, kategorija, adresa posla, početak, status, ko radi, dugmad navigacija i poziv. Pretraga i filter kategorije. Ikonica arhive otvara završene poslove.
- **Filter po statusu** (zahtev 21. nov 2026.): iznad liste tabovi **Aktivni** (sve osim završenih), **Na čekanju**, **U procesu**, **Čeka uplatu** i **Završeno**, sa brojem poslova. Završeno zamenjuje arhivu.
- **Cena posla**: svaki posao ima dogovorenu **cenu po metru** (i valutu: RSD, EUR, USD) i **metre** (koliko je iskopano); ukupna cena = cena × metri. Uplaćeno su prihodi vezani za posao (kapara i ostale uplate), u valuti cene; dug = ukupno − uplaćeno (`jobMoney` u `@poznan/shared`). Polja su u formi posla; za stare poslove i poslove bez bušenja nisu obavezna.
- Na kartici u listi, po statusu:
  - **Na čekanju i U procesu**: cena po metru, metri, ukupno, uplaćena kapara i koliko još treba da plati.
  - **Čeka uplatu**: kapara (uplaćeno), dug i zvonce ako postoji podsetnik za naplatu.
  - **Završeno**: cena po metru, metri i ukupno naplaćeno.
- Kartica posla ima blok **Cena i uplate** (isti podaci) i dugme **Upiši kaparu** (otvara prihod vezan za posao, kategorija „Kapara“). Kad posao čeka uplatu: **Podsetnik za naplatu** (datum i vreme, meni ili obojici; baza šalje obaveštenje), lista podsetnika sa brisanjem.
- Kartica posla: status, klijent (link), telefon, adresa posla sa navigacijom (i adresa klijenta ako se razlikuje), ko radi, početak/završetak, naplata, opis, komentar, komentari, slike, **zadaci** vezani za posao (sa dugmetom + Zadatak), **Obriši posao**.

### Početak posla
- Kad dođe datum (i vreme, ako je upisano) početka, a posao je Na čekanju, aplikacija pita: „Da li da prebacim [klijent] · [kategorija] u U procesu?“ (Prebaci / Ne sada). Pita se jednom po korisniku za isti početak; posle promene početka pita se ponovo. U mobilnoj aplikaciji ovo stiže i kao push.

### Naplata (završavanje posla)
- Klik na **Završeno** ili **Čeka uplatu** otvara prozor **Naplata posla**:
  - višestruki izbor kartica **Keš, Poznan Drill, Poznan Trans…** (otvorene firme), za svaku iznos i opis, ukupno;
  - polje **Komentar** (ide u komentare posla, drugi korisnik dobija obaveštenje);
  - dugmad **Naplaćeno, završi posao** · **Čeka se uplata** · **Završi bez naplate** · **Otkaži**.
- **Naplaćeno**: svaka stavka postaje prihod (danas, klijent posla, firma ili keš, veza na posao); posao se završava. Faktura se tada ne nudi.
- **Čeka se uplata**: stavke se pamte na poslu kao očekivane i **ne ulaze u Promet**; status je Čeka uplatu. Za stavke preko firme odmah se nudi **Faktura**.
- Kartica posla u statusu Čeka uplatu: iznosi po stavkama, dugmad za fakture, **Uplaćeno, posao završen** (potvrda „Da li je stigla uplata od … RSD?“ → stavke postaju prihodi, broj fakture ostaje) i **Izmeni iznose** (isti prozor, popunjen).
- Kartica posla posle naplate: „Naplaćeno“ ukupno i po stavkama, i broj izdate fakture kao tekst.

### Faktura
- Pravi se **samo dok posao čeka uplatu**, za svaku stavku preko firme (klijent fizičko ili pravno lice); za keš nikad.
- Sadržaj: izdavalac (naziv, adresa, PIB, MB, delatnost), kupac (naziv, adresa, PIB i MB; za fizičko lice „Fizičko lice“), broj po firmi i godini (npr. `DR-2026-001`), datum prometa i izdavanja, mesto, stavka, ukupno, za paušal napomena da obveznik nije u sistemu PDV-a.
- Broj se dodeljuje pri izdavanju i ne menja se. Kasnije slanje na SEF.
- **U aplikaciji** (od 21. dec 2026.): na kartici posla koji čeka uplatu, za svaku stavku preko firme dugme **Faktura** (posle izdavanja „Faktura DR-2026-001“); posle naplate dugme ostaje kod naplaćenih stavki, a na detaljima prihoda red „Faktura“ otvara istu fakturu. Ekran fakture: datum prometa, rok plaćanja (podrazumevano 8 dana) i mesto izdavanja (iz adrese firme), **Izdaj fakturu** (potvrda), zatim **Otvori PDF**, **Podeli**, **Štampaj**. PDF pravi telefon (expo-print).
- Faktura pamti podatke izdavaoca i kupca iz trenutka izdavanja (tabela `invoices`, RPC `issue_invoice`), pa se kasnije otvara ista. **Izdaj ponovo** upisuje trenutni iznos i podatke (npr. posle „Izmeni iznose“), uz isti broj i datum izdavanja; ekran upozorava kad se iznos stavke razlikuje od iznosa na fakturi.
- Firma ima **Tekući račun** (u izmeni firme); ekran fakture upozorava kad firmi fale adresa, PIB ili tekući račun.
- PDV: preduzetnik u PDV-u i DOO dele ukupan iznos na osnovicu i PDV 20%; paušal i preduzetnik van PDV-a imaju napomenu da obveznik nije u sistemu PDV-a (`invoiceTotals` u `@poznan/shared`).

### Ko nam duguje
- (zahtev 21. dec 2026.) Kartica **Duguju nam** na Pregledu (ukupno i broj klijenata) otvara ekran **Ko nam duguje**: svi poslovi koji čekaju uplatu, grupisani po klijentu. Dug posla je zbir očekivanih stavki (RSD); čeka se od dana kad je naplata upisana („čeka 12 dana“). Klijenti su poređani po tome koliko dugo čekamo, pa po iznosu (`debtors` u `@poznan/shared`).
- Red klijenta: ime, ukupan dug, najduže čekanje, dugme za poziv; ispod poslovi (kategorija, iznos, koliko dana, brojevi faktura, oznaka „kasni N dana“ kad je prošao rok plaćanja na fakturi). Dodir na posao otvara karticu posla, gde su „Uplaćeno, posao završen“ i podsetnik za naplatu.

### Mapa aktivnih poslova
- (zahtev 21. dec 2026.) Ikonica pribadače pored statistike u Poslovima otvara **Mapu**: aktivni poslovi (svi osim završenih) kao tačke u boji statusa, sa filterom po statusu. Dodir na tačku pokazuje klijenta, kategoriju, status i datum; „Otvori posao“ vodi na karticu posla, „Navigacija“ otvara Google mape do tačke.
- Pinovi imaju **redni broj** posla po datumu početka bušenja (pa vremenu; bez datuma na kraju), u okviru izabranog filtera (`mapOrder`). Dodir na pin otvara oblačić iznad njega: broj i klijent, status, početak, kategorija, adresa, ko radi, telefon, metri, i dugmad **Otvori posao** i **Navigacija**. Ispod mape je ista lista sa brojevima.
- Ispod mape je lista aktivnih poslova bez lokacije. Pri otvaranju mape lokacija se **sama traži** za poslove koji je nemaju (jednom po pokretanju aplikacije); „Pronađi po adresi“ ponavlja pretragu i javlja rezultat.
- Pretraga (`geocodeJob`, OpenStreetMap Nominatim, jedan upit u sekundi): prvo **mesto**, pa **ulica i broj** u tom mestu. Ako ulica nije upisana, ne nađe se ili je nađena dalje od 15 km od mesta, pin ide na **sredinu mesta**. Od više mesta istog imena (Rakovac, Popovica…) bira se ono najbliže Novom Sadu. Mesta se nalaze i bez kvačica („Krcedin“). Adresa „Ulica 3, Rakovac“ bez mesta: mesto je deo posle zareza.
- Kad se na poslu promeni klijent ili adresa, a lokacija nije ručno postavljena, stara lokacija se briše i mapa je traži ponovo.
- Lokacija posla (`lat`, `lng`) se postavlja u formi posla: **Po adresi** (adresa i mesto posla, ili klijenta ako ih nema), **Moja lokacija** (GPS telefona, kad si na terenu) ili **Ukloni**. Na kartici posla dugme za navigaciju vodi do tačke na mapi kad je lokacija postavljena.
- Mapa je **Google mapa** na Androidu (react-native-maps; Maps SDK for Android je besplatan za mobilne mape) i Apple mapa na iOS-u. Ključ `GOOGLE_MAPS_ANDROID_KEY` je u EAS okruženju „preview“ (ograničen na paket `rs.poznan.app` i SHA-1 potpisa), ne u repou. Bez ključa build koristi OpenStreetMap (Leaflet u WebView-u). Pretraga adrese šalje samo adresu i mesto, bez imena klijenta.

### Statistika poslova
- (zahtev 21. dec 2026.) Ikonica grafikona u zaglavlju Poslova otvara **Statistiku** za izabrani mesec (strelice levo i desno) ili celu godinu.
- Gore: zarada (naplaćeno), izbušeni metri, broj poslova, prosečna cena po metru i dogovorena vrednost.
- **Po kategoriji posla**: broj poslova, metri, naplaćeno i cena po metru.
- **Najbolji klijenti**: do 5, po naplaćenom u periodu.
- Pravila (`jobStats` u `@poznan/shared`): posao pripada mesecu po datumu završetka (ili početka ako kraj nije upisan) i broji se samo kad je izbušen (Čeka uplatu ili Završeno). Dogovorena vrednost je cena po metru × metri, u RSD po današnjem kursu; prosečna cena po metru računa se samo od poslova koji imaju i cenu i metre. Naplaćeno su prihodi vezani za poslove, po datumu uplate (kapara iz prošlog meseca ide u prošli mesec).

### Podsetnik za uplatu
- Posao u statusu Čeka uplatu može imati podsetnike: datum, vreme, kome (**Samo meni** ili **Oba korisnika**), napomena.
- Kad dođe vreme, stiže obaveštenje „Podsetnik: čeka se uplata“ (klik otvara posao); u pravoj aplikaciji i push/email po ličnim podešavanjima. Posle uplate podsetnici više ne stižu.

## 8. Kalendar
- Kalendar prikazuje **iste poslove** kao Lista, po datumu i vremenu početka. Nema posebnih termina ni posebne forme: dodavanje uvek otvara **Dodaj posao** (iz kalendara sa predloženim izabranim danom).
- Prikazi mesec, nedelja, dan, filter po osobi. U prikazu dana poslovi bez vremena početka stoje ispod vremenske ose.
- Klik na posao u kalendaru otvara karticu posla. Status je status posla.
- U demou su raniji termini pretvoreni u poslove (termini bez klijenta su izostavljeni).

## 9. Zadaci
- Polja: naziv, ko je zadužen (Nenad, Jovan, Obojica), status (Na čekanju, U procesu, Završeno; kod završenog ko i kada), rok (opciono), **vezan za posao** (opciono; podrazumevano ništa; poslovi se prikazuju tek na dodir polja, kao padajuća lista koja se sužava dok se kuca, bez obzira na kvačice), napomena, komentari. Zadatak nema svog klijenta; vidi se preko posla.
- Lista grupisana: kasni, danas, narednih 7 dana, kasnije, bez roka. Filteri u dva reda: **Osobe** (Svi, Nenad, Jovan, Zajednički) i **Statusi** (Svi, Na čekanju, U procesu, Završeno). Svaki red je niz segmenata iste širine sa nazivom i brojem ispod, pa sve opcije uvek staju u red; broj preko hiljadu se skraćuje („1,2 hilj.“, „12 hilj.“).
- Kvačica na listi otvara potvrdu **„Završi zadatak?“**; vraćanje završenog ide bez pitanja.
- Forma: dugmad **Obriši** (crveno, kanta) · **Sačuvaj zadatak** (zeleno) · **Zatvori**; čuvanje isključeno dok nema promene.
- Na listi pored zadatka broj komentara.
- **Podsetnici** (u formi, kad zadatak ima rok): jedan ili više, datum i vreme („Dodaj podsetnik“). Ne mogu u prošlost ni posle dana roka (proverava i baza); kalendar nudi samo dane od danas do roka. Stižu kao push i u zvonce osobi koja je zadužena (obojici kad je zadatak za oba), u izabrano vreme i van vremena slanja: „Ostalo je još 2 dana do završetka zadatka „Organizovati bager““. Na dan roka stiže podsetnik „Danas je rok za zadatak …“ i kad nijedan nije dodat. Vreme tog podsetnika je lično podešavanje (Obaveštenja → „Podsetnik na dan roka“, podrazumevano **06:00**). U formi zadatka može da se izabere drugo vreme samo za taj zadatak (polje je unapred popunjeno iz podešavanja). Kad zadatak nema svoje vreme, svako od zaduženih dobija podsetnik u svoje vreme; promena podešavanja važi i za postojeće zadatke. Završen ili obrisan zadatak ne šalje podsetnike. Poslati podsetnici ostaju u formi kao „Poslat“. Izmena podsetnika ide u logove.
- **Rok je prošao**: dan posle roka u 08:00 (po vremenu slanja), ako zadatak nije završen, zaduženi dobija obaveštenje „Da li je zadatak završen?“. Dodir otvara zadatak, gde gore stoji pitanje sa dugmićima **Završen je** i **Promeni rok** (otvara formu). Pitanje se šalje jednom po roku; posle promene roka ponovo, ako i novi rok prođe.

## 10. Komentari
- Linkovi (https://…, www.…) u komentarima i napomenama su dodirljivi i otvaraju se u pregledaču: komentari, napomena zadatka, opis posla, napomena klijenta i saradnika, komentar prometa, komentar promene faze firme.
- Postoje na **zadacima, poslovima, firmama i svakom unosu u Prometu** (prihod, trošak, ulog vlasnika, prenos), na detaljima unosa iznad istorije.
- Komentar: ko, kada, tekst. Na svaki komentar može da se **odgovori** (jedan nivo, uvučeno). Čuvaju se odmah. Svako briše samo svoje; brisanje komentara briše i odgovore. Sve ide u logove.
- Svaki komentar i odgovor šalje obaveštenje drugom korisniku.

## 11. Obaveštenja
- **Produži iz liste** (zahtev 22. nov 2026.): obaveštenje o zadatku (rok, podsetnik, kasni, dodeljen) ima „Produži rok“, podsetnik za naplatu posla „Podseti ponovo“, a početak posla „Pomeri početak“: +1 dan, +3 dana, +7 dana (od roka, ili od danas ako je rok prošao) ili „Drugi datum“ (otvara izmenu). Posle toga obaveštenje je pročitano.
- **Zvonce** (u aplikaciji): dva taba. **Nove** (otvoren pri ulasku) je lista nepročitanih, „Označi sve kao pročitano“ i kvačica na svakom obaveštenju (označi samo to kao pročitano, bez otvaranja), „Nema novih obaveštenja.“ kad je prazno. Vrste: komentar, odgovor, podsetnik za uplatu (kasnije i početak posla, rok zadatka, limit firme). Klik otvara zadatak/posao/firmu i skroluje do komentara (kratko istakne). Otvaranje zadatka ili posla označava njegova obaveštenja kao pročitana. **Viđene** je lista već pročitanih (poslednjih 100, najnovije prvo): dodir ponovo otvara promenu na koju se odnosi (obrisani unos nema link).
- **Push** (Podešavanja → Obaveštenja, lično po nalogu): uključeno/isključeno, vreme slanja od–do (podrazumevano 07:00–21:00; van tog vremena čeka početak). Email je uklonjen iz podešavanja 21. dec 2026. (nema servisa za slanje); polja u profilu ostaju neiskorišćena. Vrste: Početak posla, Zadaci (novi dodeljen meni, podsetnici, rok danas, rok prošao), Limit firme (80% i 95%), Promet. Sve što stiže u zvonce stiže i kao push na telefon (Android preko Firebase-a, iOS kasnije). Izmene ne idu u logove (lično podešavanje).
- **Nov prihod ili trošak**: kad jedan vlasnik unese prihod ili trošak (i platu, i naplatu posla), drugi dobija obaveštenje „Jovan je uneo trošak“ sa iznosom u valuti unosa i kategorijom ili komentarom. Trošak iz više izvora daje jedno obaveštenje sa ukupnim iznosom. Dodir otvara detalje unosa.
- **Ceo promet**: drugi vlasnik dobija obaveštenje i za nov prenos („Jovan je uneo prenos“), nov ulog, izmenu prihoda, troška, uloga, prenosa ili zamene valute („je izmenio promet“) i brisanje bilo kog unosa („je obrisao promet“). Ulog koji nastaje sam uz trošak koji je platio vlasnik ne šalje se posebno. Izmena ili brisanje troška iz više izvora daje jedno obaveštenje.
- **Baner u aplikaciji**: novo obaveštenje dok je aplikacija otvorena pojavi se na vrhu ekrana (uživo preko Realtime-a, i bez push-a); dodir otvara stavku, sklanja se posle 6 s ili na ×.

## 12. Podešavanja
- **Prostor** (zahtev 25. nov 2026.): na vrhu Podešavanja dve trake, **Baza** (npr. 35 MB od 500 MB) i **Fajlovi** (slike, dokumenti, kolekcije; npr. 8 MB od 1 GB), granice Supabase besplatnog plana. Do 70% zeleno, od 70% narandžasto, od 85% crveno sa porukom da je vreme za veći plan (Pro: 25 USD mesečno, baza 8 GB, fajlovi 100 GB). Granice su u `settings.db_limit_mb` i `storage_limit_mb` (menjaju se posle prelaska na veći plan); zauzeće vraća funkcija `storage_usage()` (samo čita, samo za vlasnike).
- Firme, Logovi, Kategorije poslova, Kategorije prometa, Boje traka limita (lično), Obaveštenja (lično), Odjava, **Glasovna komanda** (lično: prekidač „Prikaži dugme sa mikrofonom“, podrazumevano uključen).
- U pravoj aplikaciji i: tema, lozinka, limiti i upozorenja, backup.
- **Kategorije prometa**: dve liste, prihodi i troškovi; dodaju se i brišu u Podešavanjima. U formi prometa kategorija se bira iz padajuće liste. Unos čuva naziv, pa brisanje kategorije ne menja postojeće unose. „Plata“ nije u listi (postavlja je isplata plate). Tabela `tx_categories`.
- **Kategorije poslova**: lista za poslove; naziv (jedinstven) i boja od šest. Brisanje kategorije ne briše poslove, samo im uklanja kategoriju.

## 13. Logovi (audit)
- Zapis: vreme, korisnik, entitet (`posao`, `termin`, `zadatak`, `klijent`, `firma`, `transakcija`, `podesavanja`, `backup`, `nalog`), akcija, naziv, lista promena (polje, staro, novo).
- Prikaz po danima, filteri po entitetu, korisniku, periodu i tekstu.
- Log slike kaže uz šta je (zahtev 17. nov 2026.): „Dodata slika · Trošak 42.511 RSD · Delovi za kamion“ ili „Uklonjena slika · Klijent Marko Ilić“. Komentar takođe dobija na šta se odnosi.
- Dodir na log otvara stavku na koju se odnosi (promet, ulog, prenos, klijent, posao, zadatak, firma; za sliku i komentar njihovu stavku), ako stavka još postoji. Takva stavka ima strelicu desno.
- Ne beleže se lična podešavanja prikaza na nalogu (valuta prikaza EUR/USD/RSD, tema, boje traka limita, obaveštenja): menjaju samo izgled za tog korisnika. Izmena imena i emaila se beleži.

## 14. Backup
- Svake noći na Google Drive (folder „Poznan backup“), čuva se poslednjih 30 dana. Sadrži kompletan dump baze (uloge, šema, svi podaci uključujući naloge i logove) i posebno podatke aplikacije za brzo vraćanje.
- Pravi ga GitHub Actions (`.github/workflows/backup.yml`), ne aplikacija; svaki backup se upisuje u tabelu `backups` (veličina, putanja), pa i u logove.
- Vraćanje: ručno pokretanje „Vrati backup“ sa nazivom backupa i potvrdom. Pre vraćanja se automatski pravi backup trenutnog stanja. Vraćaju se podaci aplikacije; šema i nalozi ostaju. U logove ide zapis „backup vraćen“.
- **Fajlovi** (zahtev 21. dec 2026.): slike, dokumenti i kolekcije (Storage) svake noći se kopiraju u „Poznan backup/Fajlovi“ (šalju se samo novi). Fajl obrisan u aplikaciji čuva se još 30 dana u „Fajlovi obrisani“. Vraćanje backupa vraća i fajlove koji nedostaju.

## 15. Stanje novca i valuta
Zahtev vlasnika od 2. nov 2026. Urađeno u core-u (v0.2.0), mobilnoj aplikaciji i HTML demou (u demou je kurs fiksan ako pregledač ne može da preuzme današnji).

**Računi (izvori novca)**
- Svaka firma ima svoj račun, plus jedna zajednička **zaliha keša**.
- Stanje svakog računa i keša se vidi u svakom trenutku.
- **Naslovna strana** ima brojač stanja: koliko je na računu svake firme i koliko u kešu. Osvežava se posle svake promene.

**Svaka promena novca bira izvor**
- **Naplata (prihod):** bira se gde novac ulazi, na račun jedne od firmi ili u keš. Isto važi i za naplatu posla (stavka Keš puni zalihu keša, stavka firme puni račun te firme).
- **Trošak / plaćanje:** bira se odakle novac izlazi, sa računa firme ili iz keša.
- **Podizanje novca:** prebacivanje sa računa firme u keš (i obrnuto, polaganje keša na račun). To nije prihod ni trošak, samo prenos između računa, i ne ulazi u paušal limit ni u profit.
- Uz svaku promenu piše **ko je izvršio** transakciju (Nenad ili Jovan) i kada.
- Početno stanje računa i keša se unosi jednom (ili kasnije kao korekcija, koja ide u logove).

**Valuta EUR / USD / RSD**
- Prikaz je podrazumevano u **evrima**. Dugme valute u zaglavlju otvara meni: **RSD, EUR, USD**, uz današnji kurs za EUR i USD; izbor preračunava ceo prikaz (stanja, zbirove, listu prometa). Izbor se pamti po nalogu.
- **Promet uvek kreće u dinarima** (zahtev 19. dec 2026.): svaki dolazak na Promet prikazuje RSD, bez obzira na izbor na ostalim stranama. Na Prometu se valuta može promeniti, ali taj izbor važi samo dok si na Prometu i ne menja ostale strane.
- Kurs je **srednji kurs NBS za taj dan** (preuzima se automatski jednom dnevno; ako za danas još nema kursa, koristi se poslednji objavljeni).
- Pri unosu prihoda ili troška bira se valuta iznosa (dinari, evri ili dolari); isto važi za prenos i ulog vlasnika. Čuva se originalni iznos i valuta, plus kurs tog dana, da se stari iznosi ne menjaju kad se kurs promeni.
- **Iznosi se prikazuju bez decimala** i u evrima i dolarima (zahtev 22. nov 2026.): `1.235 EUR`, `1.234.567 RSD`. Unos i dalje prima decimale, a u bazi ostaju tačni iznosi.
- **Paušal limit i PDV prag se uvek računaju u dinarima** (zakonski su u RSD), bez obzira na izabrani prikaz. Format: `1.234.567 RSD` (bez decimala) i `1.234,56 EUR` / `1.234,56 USD` (dve decimale). Izvor kursa: kurs.resenje.org (prenosi kursnu listu NBS). Za vikend i praznike važi poslednja lista pre tog dana. Devizni unos (EUR ili USD) za dan za koji još nema nijedne liste sa tom valutom se odbija.

**Uticaj na model (za implementaciju)**
- Nova tabela `accounts` (firma ili keš) i `transfers` (podizanje/polaganje).
- `transactions`: `account_id` (izvor/odredište), `currency` (`RSD`/`EUR`/`USD`), `amount_original`, `fx_rate`, iznos u RSD za limite; `created_by` se prikazuje uz stavku.
- `fx_rates` (datum, srednji kurs EUR i USD), puni ga Edge Function iz pg_cron-a.
- `profiles.currency` za izabrani prikaz.
- Trošak može da se plati iz više izvora odjednom: račun firme, keš i novčanik vlasnika (npr. Jovan 400 €, Nenad 500 €). Svaki izvor je jedan red troška sa istim id-jem plaćanja. Deo koji plati vlasnik nema račun ni firmu (novac nije izašao ni sa firme ni iz keša) i baza mu automatski upisuje ulog istog iznosa, takođe bez računa: stanje nijednog računa se ne menja, trošak ulazi u profit, a ulog u plate i uloge. Izmena ili brisanje troška menja i taj ulog.
- U listi Prometa takav ulog (nastao uz trošak iz novčanika vlasnika) nije poseban red: trošak je jedan red sa oznakom „platio …“, a ulog se vidi na detaljima troška i u Platama i ulozima. Ulog unet ručno (sopstveni novac na račun ili u keš) se i dalje vidi u listi.
- Stanje računa = početno stanje + prihodi − troškovi ± prenosi + ulozi (view u bazi). Bez početnog stanja broji se sav promet, i unet unazad; uz početno stanje broji se promet od njegovog datuma.

**Stanje po valutama** (zahtev vlasnika 12. nov 2026.)
- Svaki račun i keš vode **dinare, evre i dolare odvojeno**, u iznosu kako je uneto. Primer: Poznan Drill 1.000 EUR · 300.000 RSD · 200 USD; Keš 2.000 EUR · 100.000 RSD. Valuta na nuli se ne prikazuje.
- Ulog ili zarada u evrima ostaje u evrima: ulog od 17.400 EUR je i posle promene kursa 17.400 EUR, i na kartici stanja i u listi Prometa (iznos unet u valuti prikaza prikazuje se tačno kako je unet).
- **Ukupno** u izabranoj valuti prikaza je zbir svih valuta po **današnjem kursu**. Ispod je zbir po valutama.
- **Trošak i plata iz više valuta:** posle iznosa i računa, „Plaćeno iz“ ima polje za svaku valutu koju račun ima, sa tekstom koliko ima. „Ostatak“ upisuje razliku do iznosa troška po današnjem kursu (zaokruženo na cent ili dinar). Primer: prikolica 2.200 EUR, u kešu 2.000 EUR i 100.000 RSD: može 2.000 EUR + ostatak u dinarima, 100.000 RSD + ostatak u evrima, ili 23.000 RSD i ostatak u evrima (tada nedostaje 4,48 EUR, pa mora iz druge valute). Sačuvaj radi tek kad je sve raspoređeno (razlika manja od 1 dinara).
- **Ne može se platiti više nego što ima:** polje u valuti ne sme preći stanje te valute („najviše 2.000,00 EUR“). Plata obojici skida dvostruko, pa je najviše pola stanja. Važi i za prenos. Provera je u aplikaciji (`@poznan/shared`, `overdrawn`, `transferProblem`); baza ne odbija, da sinhronizacija unosa napravljenih bez interneta ne pukne. Novčanik vlasnika („iz svog džepa“) se ne proverava.
- Svaki deo plaćanja je jedan red troška u svojoj valuti, sa istim id-jem plaćanja (kao trošak iz više izvora). Dinarski iznos svakog reda (po kursu tog dana) ide u limite, PDV i profit.
- **Zamena valute:** prenos može da menja valutu, i na istom računu (npr. u kešu 100.000 RSD → 845 EUR). Predlog primljenog iznosa je po srednjem kursu NBS, a upisuje se stvarno dobijen iznos. Umesto primljenog iznosa može se upisati kurs zamene („1 EUR = 117,5 RSD“; kod EUR↔USD „1 EUR = x USD“) i primljeno se računa po njemu; važi i obrnuto. Kurs zamene se vidi i na detaljima (`exchangePair`, `exchangeByRate`, `exchangeRateOf`). Zamena nije prihod ni trošak. Zamena i prenos imaju datum (podrazumevano današnji, menja se i pri izmeni); bez upisanog kursa predlog primljenog je po srednjem kursu NBS za taj dan (poslednja lista do tog dana). Zamena i prenos se mogu izmeniti (iznosi, valute, računi, datum, komentar); pri izmeni je raspoloživo stanje izvora uvećano za ono što je ta stavka već skinula.
- Početno stanje računa se unosi po valuti (dinari, evri, dolari).
- Baza: `accounts.opening_eur`, `opening_usd`; `transfers.to_currency`, `to_amount_original`; view `account_balances` ima `rsd`, `eur`, `usd` i `balance` (sve u dinarima po današnjem kursu).

## 16. Plate i ulozi vlasnika
Urađeno u HTML demou, core-u (v0.3.0) i mobilnoj aplikaciji.
- **Plata**: trošak označen kao **Isplata plate**, bira se Nenad, Jovan ili **Obojica** (dva unosa sa istim iznosom, sa računa se skida dvostruko). Kategorija je uvek „Plata“, bez klijenta. Smanjuje stanje računa sa kog je isplaćena i ulazi u troškove i profit.
- **Ulog vlasnika**: kod prihoda polje **Ulog vlasnika (sopstveni novac)**, bira se ko je uložio i na koji račun (firma ili keš). Nije prihod: ne ulazi u limite, PDV ni profit, samo povećava stanje računa. U Prometu se vidi pod **Sve** i **Prenosi**, sa oznakom „ulog“.
- **Neto** po vlasniku = plate − ulozi. **Razlika** poredi neto iznose (ko je neto dobio više).
- Pregled ima karticu **Vlasnici: plate i ulozi** za poslednji mesec tekuće godine (isplaćena plata, uložio, neto, razlika). Klik otvara ekran **Plate i ulozi** sa filterom **Mesec / Godina / Sve** (strelice za prethodni i sledeći period) i jednom tabelom za izabrani period, sa dugmadima **Isplati platu** i **Dodaj ulog**. Kad neto iznosi nisu jednaki, dugme **Isplati razliku [vlasniku]** otvara isplatu plate onome ko je dobio manje, sa iznosom razlike za izabrani period.
- Ispod tabele na ekranu Plate i ulozi je **lista svih plata i uloga** u izabranom periodu, sa filterom po osobi (Svi, Nenad, Jovan) i vrsti (Sve, Plate, Ulozi, Iz džepa = trošak koji je vlasnik platio iz svog džepa). Ispod filtera je zbir za izabrani filter, po vrsti (isplaćene plate, ulozi, plaćeno iz džepa, sa brojem stavki). Redovi izgledaju kao u Prometu, a dodir otvara detalje unosa.
- Iznosi se prikazuju u izabranoj valuti (EUR/USD/RSD).
- Za bazu: `transactions.salary_to`, nova tabela `owner_contributions` (vlasnik, račun, iznos, valuta, kurs, datum, komentar, ko je uneo); stanje računa je uključuje.

## 17. Glasovna komanda
Zahtev vlasnika od 6. nov 2026.
- Dugme sa mikrofonom dole desno, iznad menija. Svako ga može sakriti za svoj nalog (Podešavanja → Glasovna komanda; `profiles.voice_button`, ne ide u logove). Dugme se pomera: posle 2 sekunde držanja se podigne (malo veće, sa okvirom), prevuče se i ostaje gde se pusti; mesto se pamti na tom telefonu i uvek ostaje na ekranu, iznad menija. Kratak dodir otvara glasovnu komandu. Otvara prozor preko celog ekrana: veliko polje za tekst, mikrofon, **Obradi** i **Otkaži**, primeri komandi dok je polje prazno.
- Diktat ide preko prepoznavača govora na telefonu (na Androidu Googleov, isti kao na tastaturi), srpski jezik. Tekst se pojavljuje dok se priča, a novi diktat se dodaje na kraj. Tekst može da se ispravi kucanjem. Ponovni dodir mikrofona zaustavlja slušanje.
- **Obradi** šalje tekst AI-ju (Edge Function `voice-parse`, Google Gemini 3.5 Flash-Lite). AI prepozna šta se traži: **novi klijent, novi posao, novi zadatak ili novi promet** (prihod ili trošak), i izvuče polja (imena i mesta u nominativu, adresa „ulica broj“, mesto posebno, telefon, iznos, valuta, firma ili keš, kategorija, datumi kao „sutra“ ili „u petak“).
- Otvara se odgovarajuća forma, popunjena, sa napomenom „Popunjeno iz glasovne komande. Proveri podatke pre čuvanja.“ Ništa se ne čuva samo: vlasnik proveri i klikne **Sačuvaj**.
- Klijent i saradnik se traže po imenu na telefonu (i u padežu: „Marka Ilića“ → Marko Ilić). Kad posao pominje klijenta koji ne postoji, forma nudi **+ Dodaj klijenta [ime]**, pa se posle čuvanja klijent sam izabere u poslu.
- Promet ide na račun pomenute firme; keš ili kad firma nije rečena ide u keš.
- AI dobija samo tekst, današnji datum i nazive firmi i kategorija. **Imena klijenata se ne šalju.**
- Bez interneta obrada ne radi („Obrada komande nije uspela…“), a tekst ostaje. Kad AI ne prepozna nameru, piše šta može da se kaže.
- Cena: besplatno (besplatan nivo Gemini API-ja, sa dnevnim ograničenjem broja zahteva). Na besplatnom nivou Google može da koristi poslate tekstove za poboljšanje svojih modela, a razgovor se kod Google-a ne čuva (`store: false`). Model se menja samo u funkciji `voice-parse` (npr. Claude Haiku ili lokalni model preko Ollama), aplikacija ostaje ista.

## 18. Dokumentacija
Zahtev vlasnika od 21. nov 2026. Podešavanja → **Dokumentacija**: lista dokumenata (ugovori, dozvole, polise…) i dugme za nov dokument.
- **Dokument**: naziv (obavezan), jedan ili više fajlova (**PDF, PNG ili JPG**, do 20 fajlova po 20 MB; zahtev 14. dec 2026., npr. obe strane sertifikata; bira se više odjednom ili se slika kamerom, a na izmeni se dodaju i uklanjaju), datum isteka, opis i komentari (kao na zadatku).
- **Lista**: naziv, fajlovi („PDF“, „3 slike“) i istek. Istekao je crven, „ističe za N dana“ (do 30 dana) narandžast; prvo idu oni koji uskoro ističu.
- **Detalji**: pregled fajlova sa strelicama za prethodni i sledeći; slika se na dodir otvara preko celog ekrana sa zumom, a PDF u pregledaču telefona; **Preuzmi** (čuvanje ili deljenje fajla), svi podaci, zadatak za istek (link), komentari i istorija. Izmena je na ikonici olovke; brisanje je na izmeni.
- **Podsetnik za istek**: pri unosu (i izmeni) dokumenta sa datumom isteka uključeno je „Napravi zadatak za istek“. Aplikacija odmah pravi **zadatak** „Ističe dokument: <naziv>“ sa rokom na dan isteka i biraš ko je zadužen (Nenad, Jovan, Obojica). Podrazumevani podsetnik je **mesec dana pre isteka u 08:00** (ako je taj dan već prošao, ostaje podsetnik na dan roka), a mogu se dodati i drugi podsetnici (datum i vreme). Zadatak se vidi u Zadacima i ima link na dokument; promena datuma isteka menja rok zadatka. Brisanje dokumenta briše i njegov nezavršen zadatak.
- Fajlovi su privatni (samo vlasnici), link za pregled važi sat vremena. Dodavanje, izmena i brisanje idu u logove.
- Istorija i Logovi pokazuju srpske nazive polja, nikad nazive kolona iz baze; dodavanje i uklanjanje fajla se vide po nazivu fajla.
- (zahtev 21. dec 2026.) Svaka izmena u Istoriji i Logovima pokazuje i staru i novu vrednost polja, npr. „Status: U procesu → Čeka uplatu“. Klijent, kategorija, račun i posao se pišu imenom (obrisani kao „obrisano“), datumi i iznosi u formatu aplikacije, dug tekst skraćen.
- Baza: tabele `documents` i `document_files` (fajlovi), bucket `documents`, `tasks.document_id`; komentari i obaveštenja i na dokumentu (`document`).

## 19. Kolekcije
Zahtev vlasnika od 24. nov 2026. Podešavanja → **Kolekcije**: folderi sa nazivom (npr. „Osnove geologije“) i opisom.
- U kolekciji su **PDF-ovi, slike (PNG, JPG) i linkovi**. Fajlovi se dodaju više odjednom (do 30), do 20 MB po fajlu; link ima naziv i adresu (https:// se dodaje sam).
- Lista u kolekciji: po nazivu (brojevi kao brojevi: „Deo 2“ pre „Deo 10“), sa vrstom i veličinom; slike imaju sličicu.
- **Pregled**: slika preko celog ekrana (strelice za sledeću i prethodnu sliku), PDF u ugrađenom PDF pregledaču telefona (Android: sistemski pregledač; iOS: pregled u aplikaciji), link se otvara u pregledaču. Uz fajl su **Preuzmi** (čuvanje ili deljenje), **Preimenuj** i **Obriši**.
- Kolekcija se može preimenovati i obrisati (briše i sve stavke). Sve izmene idu u logove.
- Baza: `collections`, `collection_files` (fajl: `storage_path`, `content_type`; link: `url`), fajlovi u bucketu `documents` pod `kolekcije/<id>/`.

