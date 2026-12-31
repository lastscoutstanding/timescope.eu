# Tijdkaart

Zoom door de geschiedenis van alles, van de oerknal tot nu, zoals je door een kaart zoomt.
Live op timescope.eu (tot december 2026: crashalot.com/tijdkaart/). Vanilla HTML/CSS/JS, geen build-stap.
Overzicht in gewone taal (wie doet wat, hoe items gekozen worden): `OVERZICHT.md`.

## Bestanden

| Bestand | Rol |
| --- | --- |
| `index.html` | Structuur; vaste teksten krijgen hun tekst uit `TEKSTEN` in `app.js` (via `data-t`) |
| `theme.css` | Alle kleuren, ook de laagkleuren die het canvas gebruikt (`--laag-<id>`) |
| `app.css` | Alleen layout |
| `tijd.js` | Tijdmodel zonder DOM: datums parsen, as-ticks, opmaak per taal (`WORDS`, `setLang`) |
| `app.js` | Canvas tekenen, zoomen/schuiven, zoeken, infopaneel, minimap |
| `wereld.js` | De wereldkaart: tekenen, bediening en data van de kaart. Tijd, items en teksten krijgt hij van `app.js` (`host`) |
| `plaatsen.txt` | Plekken op de kaart, met de hand. Gaat altijd voor Wikidata. Formaat bovenin het bestand |
| `kaart/` | Gegenereerde kaartdata (kust, grenzen, oude kustlijnen, plekken). Niet met de hand bewerken |
| `lagen.txt` | De lagen (swimlanes): volgorde, naam NL/EN, gewicht, opties. Formaat bovenin het bestand |
| `data/<laag>.txt` | De items, één bestand per laag, Nederlands en Engels in dezelfde regel. Met `fetch` geladen, dus testen via `python3 -m http.server` |
| `data/zelf-toegevoegd.txt` | Items die Bas zelf toevoegt; alle lagen door elkaar |
| `themas.txt` | Thema's (filter, knop Thema): `== id | naam | naam-en` met daaronder de items als `naam | Q-nummer`. Met de hand bijgehouden, uitleg bovenin het bestand |
| `categorieen.txt` | Groepen om te vergelijken (heetten eerst categorieën): `naam | naam-en | regel | +Q/-Q`. Uitleg bovenin het bestand |
| `categorie-leden.txt` | Gegenereerd door `kandidaten.py --categorieen`: de Wikidata-ID's van de leden per groep |

## Hoe het werkt

- Intern is elk moment `t` = jaren geleden, opgeslagen als `u = log10(t)`; het beeld is `{a, b}` in u.
- Meeschuivende tijdas (`axis()` in `tijd.js`): op het scherm staat `log10(t + c)`, met `c` afhankelijk van
  de linkerrand `tL`. Tot 2000 jaar terug (`LIN_T0`) is `c = 10·tL`, dus vrijwel lineair: 1946–nu is dan echt
  ruim twee keer zo breed als 1926–1962. Verder terug krimpt `c` snel (`∝ tL^-1,5`), zodat brede beelden
  logaritmisch blijven zoals vroeger (elke stap naar rechts tien keer dichter bij nu). De minimap blijft
  zuiver logaritmisch. Proefpagina met de oude en nieuwe as onder elkaar: `_proef/as.html` (niet gepubliceerd).
- Zoomen (`zoomView`): vergroten op de huidige as rond het punt onder de muis, daarna `c` laten meeschuiven.
  Binnen één scroll- of knijpbeweging blijft het doel vast (`zoomAim`); anders zou een recent punt tijdens de
  overgang naar lineair onder de muis wegglijden. Dubbelklik zoomt door tot het aangeklikte punt weer onder de
  muis staat. Eigenschap: in- en uitzoomen is niet symmetrisch, en uitzoomen vanuit recente tijd kost meer
  stappen; de knop "Hele tijdlijn" blijft de snelle weg terug.
- Slepen (`dragView`): een zuivere verschuiving op de as van het moment dat je begon, dus terugslepen komt
  precies terug; onder de vinger kan het beeld een paar pixels glijden.
- Inpassen van een item, selectie of sprong (`fitView`): de marge telt op de schermas.
  Zoomen en schuiven gebeuren in `u`. Grenzen: ~18 dagen geleden (rechts) tot 20 miljard jaar (links),
  en nooit smaller dan ~3 jaar (de data heeft jaarprecisie).
- Detailniveau zoals bij kaarttegels: per laag worden items gesorteerd op belang en daarna op breedte,
  en greedy in rijen geplaatst. Wat niet past wordt een streepje onderaan de laag ("zoom in voor meer").
- Het geselecteerde item (klik, zoeken, deeplink) gaat altijd vóór, zodat het zichtbaar is in een volle laag.
- Past niet alles, dan staat rechts in de laagkop "22 van 312 in beeld ›"; een klik toont alleen die laag.
- Schuifbalk per laag (`bars`, `barAt`, `barGesture`): met de muis wordt hij breder als je erboven hangt, je kunt
  hem slepen, en een klik ernaast springt daarheen. De schuif loopt één op één met de muis mee, ook in een lage
  laag (grof, bewust: nauwkeurig scrollen doe je in de laag zelf). Bij aanraken doet hij niets: daar veeg je.
- Scrollen per laag: elke laag, hoe laag ook, krijgt alle rijen die nodig zijn (tot `MAX_ROWS`) en scrolt los
  van de andere (`laneScroll`). Past alles al, dan scrolt hij niet. De laagkop toont "312 items ↕" en rechts een
  schuifbalk. Tot 21 december 2026 scrolden alleen lagen met ruimte voor 4 rijen; Bas vond het frustrerend dat
  een lage laag helemaal niet kon. In een scrollende laag gaat
  het geselecteerde item niet naar boven, anders verspringt de lijst onder je klik; na zoeken, een deeplink of Zoom hierheen
  schuift de lijst naar het item. Rekentijd per beeld op een Mac: ~10–20 ms, met Personen uitgeklapt ~25–35 ms.
- Periodes die het hele beeld bedekken (bijv. Fanerozoïcum als je op Rome inzoomt) gaan niet in een rij
  maar in het kruimelpad naast de laagnaam. Voor een geologisch tijdvak staat `›` (die nesten echt);
  verder `·`, want daar zijn het gewoon overlappende periodes. Zo wordt de laag Tijdvakken een adresregel bij het inzoomen.
  In het kruimelpad (`isContext`): tijdvakken, natuur, belang 4 en 5, en eigen data. De rest valt dan weg. Wat nog
  doorloopt (eind `nu`) gaat er ook in als het beeld tot nu reikt.
- Geologische tijdvakken (`geo.` voor het begin, `geo.541Ma`) houden een vaste rij: belang 5 = eon, 4 = era, 3 = periode,
  2 = epoch; elke rang die in het kruimelpad staat schuift de rest een rij op. Buiten beeld houden ze geen rij bezet.
- Laaghoogtes schalen mee met wat er in beeld is, maar rustig: het doel verandert pas bij een duidelijke
  verandering (hysterese, `HYSTERESIS`) en de hoogtes glijden er in de tijd naartoe (`EASE_MS`).
- Elke laag (swimlane) heeft een lichte tint van de laagkleur, de titelstrook een sterkere
  (`--baan-tint`, `--baan-kop-tint`, `--baan-lijn` in `theme.css`).
- `ca.`-datums: gestippelde rand (periodes) of open rondje (momenten).
- `reg.` voor de begindatum (`reg.-690`, `reg.ca.-943`): een regering in plaats van een leven, voor personen zonder
  bekend geboortejaar. Toont "regeerde 26 jaar" en telt niet mee voor leeftijden in de vergelijking.
- Leeftijden (`formatAge`): de data kent alleen jaartallen, dus "werd 73 of 74 jaar"; bij een `ca.`-datum "werd ca. 74 jaar".
- `paar.` (`paar.1867`): twee mensen in een item (gebroeders
  Wright, Grimm), eerste geboorte tot laatste overlijden; daar staat geen duur of leeftijd bij.

## Wereldkaart

- Knop "Wereldkaart"; bij het eerste bezoek dicht, daarna onthoudt `tk.kaart` (localStorage) open/dicht, de
  indeling (staand of liggend), verhouding per indeling, links/rechts, grenzen, tijdlijnitems, "Tijdlijn volgt kaart", lijst open/dicht en "Hele tijdvak". Pas bij openen wordt kaartdata geladen.
- De dunne verticale lijn op de tijdlijn is het peiljaar: de kaart toont dat moment. Hij staat op een vaste plek
  (fractie van de breedte) en is te verslepen aan zijn jaartal; de tijd schuift eronderdoor. Een gekozen item
  haalt de lijn naar zijn eigen tijd. De afspeelknop zit in het jaartal en opent de tijdspeler (zie hieronder).
- Op de kaart staat alleen wat rond het peiljaar speelt (`BAND`: 3% van de tijdlijn aan elke kant), van lagen die
  aan staan. "Hele tijdvak" toont alles wat op de tijdlijn in beeld is; uitgezoomd dan alleen personen met belang 4 of 5.
- De 25 belangrijkste in beeld (12 op een smal scherm) zijn een stip met naam, als daar plek voor is; de rest is een
  klein vaag stipje. Volgorde: belang, met aftrek voor wat veel langer duurt dan de band. Een klik op een plek met
  meer items geeft een lijst. Routes en ruwe gebieden alleen bij het item dat je aanwijst of kiest.
- Ingezoomd op de kaart toont de tijdlijn alleen de items in dat gebied (uit te zetten). Eigen data
  en het gekozen item blijven altijd staan. Bepalend is het punt van het item, niet zijn gebied. Uitzondering:
  een tijdvak telt mee zodra haar ruwe gebied (cirkels in `plaatsen.txt`) het beeld raakt, en een tijdvak
  zonder plek (alle geologische) geldt overal. Tijdvakken met een plek staan ook in de lijst "In deze tijd".
- Grenzen: per jaar, 3400 v.Chr. tot 2024, uit `kaart/grenzen/<beginjaar>.txt`; één bestand per tijdvak wordt geladen.
  Een rijk hoort bij een item via het Wikidata-ID of `gebied` in `plaatsen.txt`. Lukt laden niet, dan probeert de kaart het nog vier keer.
- Onder ⋯ staan "Grenzen" en "Tijdlijnitems", los van elkaar. Zonder tijdlijnitems geen bolletjes (alleen het gekozen of
  aangewezen item) en meer landsnamen (`realmNames`): groter naarmate het rijk breder is, zo nodig over twee regels; een naam
  die er staat houdt voorrang en vervaagt of schuift rustig mee bij het afspelen. Aanwijzen met de muis toont altijd de naam.
- Vanaf 3 miljoen jaar terug: kustlijnen van toen (tot 545 miljoen jaar), en vindplaatsen die met het continent
  meeschuiven (`kaart/oer-plekken.txt`). Tussen 3 miljoen jaar en nu altijd de kust van nu; ijstijdkusten ontbreken.
- Twee indelingen vanaf 900 px breed, te kiezen onder ⋯ ("Kaart naast de tijdlijn"). Staand (standaard): kaart met de lijst
  eronder in een kolom, de tijdlijn ernaast over de volle hoogte; de scheiding maakt de kaart groter en de lijst lager.
  Standaard 40% van de breedte, of zoveel meer als nodig is voor twee kolommen in de lijst (616 px), mits de tijdlijn minstens de helft houdt:
  vanaf een venster van zo'n 1245 px. Dubbelklik op de scheiding = terug naar de standaard.
  Liggend: kaart en lijst boven de tijdlijn. Smaller dan 900 px altijd liggend.
- Het menu ⋯ sluit na elke keuze, net als Regio. Het vinkje "Kaart links van tijdlijn" heet "Kaart links van lijst" als de
  kaart boven de tijdlijn ligt.
- "Regio" springt naar een werelddeel; "Hele wereld" staat er alleen als de kaart is ingezoomd.
- "Hele tijdvak" staat in de kop van de lijst; is er geen lijst (smal scherm, ingeklapt), dan op de kaart.
- Vanaf 900 px breed staat bij de kaart de lijst "In deze tijd": de 10 belangrijkste items rond het peiljaar, ook
  die zonder plek ("Toon meer (200+)": tot 80, vanaf 100 een rond aantal); ingezoomd alleen wat op de kaart in beeld is. Info en Vergelijking komen
  ernaast (zie Panelen). Inklappen kan alleen liggend en geeft de kaart de hele breedte. Smaller dan 900 px: geen
  lijst, en de panelen zweven zoals zonder kaart.
- Past niet elke laag onder de kaart, dan vallen eerst lege lagen weg en daarna de dunste, met een melding.
- Eigen data (familielaag) komt nooit op de kaart en er wordt niets voor opgezocht.
- Link: `k=w` (hele wereld) of `k=breedte,lengte,breedte in graden`, `p=` plek van de lijn in %. Een link met `k` opent de kaart.

### Tijdspeler

- Openen: spatie of ▶ in het jaartal. De kaart staat dan groot boven de tijdlijn met een smalle lijst "In deze tijd" (op een smal
  scherm zonder lijst); kopregel en voetregel zijn weg. Sluiten (× of `Esc`) geeft de eigen indeling terug.
- Toetsen: spatie = spelen en pauze, `←` `→` = vorig of volgend rond jaar, `Esc` = sluiten, `/` = sluiten en zoeken.
- Begin: waar je bent; bij nu is dat de oerknal. "van … ▾" kiest een ander begin (`STARTS`). Aan het eind begint hij weer daar.
- Tempo: jaren per seconde, afhankelijk van hoe ver terug (`PACE` in `tijd.js`): van de oerknal tot nu zo'n 3,5 minuut,
  vanaf 1900 zo'n 40 seconden. Maal ½, 1, 2 of 4, bewaard in `tk.kaart` (`tempo`). De schuif loopt in speeltijd, niet in jaren.
- De tijdlijn zoomt mee: er staat steeds zo'n 18 seconden speeltijd in beeld (`IN_BEELD` in `wereld.js`).
- Groot jaartal op de kaart. Boven 12.000 jaar terug een vast aantal decimalen (`formatRunning`) en tijdens het spelen hooguit elke
  220 ms een nieuw getal (`REST`), anders flitst de tekst.
- Koppen: wat begint licht op zijn plek op de kaart op en staat onder het jaartal; klikken pauzeert en opent de uitleg. Alleen belang 2
  en hoger, geen personen en geen tijdvakken, volgens de lagen, het thema en het kaartgebied. De zwaarste kiezen eerst hun moment, met minstens
  2,4 seconde ertussen (`planNews`). Zonder tijdlijnitems op de kaart staan ze alleen onder het jaartal.

Data maken (alleen nodig bij nieuwe items of nieuwe brondata):

- Plekken: `python3 _kandidaten/plaatsen.py`. Vraagt Wikidata naar plekken van alle items met een ID,
  schrijft `kaart/plekken.txt` en `kaart/namen-nl.txt`, en de lokale lijst `_kandidaten/controle-plekken.txt`.
- Kust, grenzen, oude kustlijnen: `_kaart/mkkaart.py`; bronnen en gebruik staan bovenin.
- Vindplaatsen in de oertijd: `python3 _kaart/mkkaart.py oerplekken` (na een nieuw item ouder dan 3 miljoen jaar).

Bronnen (staan ook onder ⋯ op de kaart): Cliopatria (Seshat) en PaleoMAP PaleoCoastlines (Kocsis & Scotese), beide
CC BY 4.0 en vereenvoudigd; Natural Earth; Wikidata; GPlates.

## Lagen

Zes sinds 30 december 2026 (waren er acht), in overleg met Bas. Het pad naar binnen is laag → thema → groep:
- Een laag is een vast domein; elk item hoort in precies een laag. Een thema filtert dwars door de lagen, een groep
  is om te vergelijken. Een nieuw idee is dus bijna altijd een thema of groep, geen laag.
- **Tijdvakken** (geologische tijd en historische perioden) en **Natuur** (kosmos, aarde, leven en de mensachtigen,
  ook natuurrampen) lopen de hele tijdlijn door. De andere vier gaan pas open als de mens er is.
- **Maatschappij**: staten, oorlogen, politiek, epidemieën, rampen door mensen. **Wetenschap & techniek**.
  **Cultuur & religie**. **Personen**: alleen mensen.
- Een organisatie staat bij wat zij doet: een band in Cultuur & religie, een horlogemerk in Wetenschap & techniek.

### Een laag toevoegen

Een regel in `lagen.txt` (`id | naam | naam-en | gewicht`) en een bestand `data/<id>.txt`, geen codewijziging.
Kleur: `--laag-<id>` in `theme.css`; zonder eigen kleur krijgt de laag de eerstvolgende
reservekleur (`--laag-reserve-1` t/m `-4`). Verborgen lagen in `tk.lagen` die niet meer bestaan worden genegeerd.

## Data

Alles op de kaart staat in `data/`: een bestand per laag, oudste eerst, plus `zelf-toegevoegd.txt`. Alles is gewoon
met de hand te wijzigen; geen script schrijft erin. Eén regel per item:

`start | eind | laag | belang | naam | beschrijving | wikidata | name | description | link`

- **start, eind**: `1453`, `-44` (v.Chr., er is geen jaar 0), `12ka`, `66Ma`, `4.54Ga`; `ca.` ervoor = onzeker; `reg.` voor
  het begin = regering, voor personen zonder bekend geboortejaar; `paar.` = twee mensen samen;
  `geo.` = geologisch tijdvak met een vaste rij. Eind leeg = een moment; `nu` = loopt door.
- **laag**: een id uit `lagen.txt`. **belang**: 1 t/m 5, een rangorde binnen de laag, geen zoomgrens. Bij
  `geo.` bepaalt het ook de rij: 5 = eon, 4 = era, 3 = periode, 2 = epoch.
- **wikidata** (`Q937`): voedt de Wikipedia-samenvatting, de plek op de wereldkaart en de groepen.
- **name, description**: Engels; leeg = de Nederlandse tekst. **link**: `k2electronics.nl` of `https://…`, in het infopaneel.
- Verplicht zijn alleen de eerste vijf velden. Een regel van hoogstens 7 velden mag eindigen op een ID of een link.
- Een ID dat al in een ander bestand staat wordt overgeslagen, met een melding. Andere fouten ook; de rest laadt gewoon.
- Links gebruiken de Nederlandse naam. Bij gelijke namen (nu zes paren, zoals Jin-dynastie) krijgt de tweede in het
  bestand `-2`: laat hun onderlinge volgorde zo.

De meeste gegevens komen uit Wikidata en zijn niet allemaal nagekeken (tot 24 december 2026 heetten die "extra" en
hadden ze een eigen knop). Het infopaneel zegt dat er fouten in kunnen staan.

## Taal (NL/EN)

- Schuifknop NL/EN in de kop. Keuze in localStorage `tk.taal`,
  ook via `?taal=nl` / `?taal=en`; anders de browsertaal.
- Vaste teksten: `TEKSTEN` in `app.js`. Datums, as en duur: `WORDS` in `tijd.js`.
  Laagnamen: kolom `naam-en` in `lagen.txt`. Tijdsprongen: `en` in `PRESETS`.
- Items: de velden `name` en `description` in `data/`. Zoeken vindt items in beide talen.
- Wikipedia: eerst het artikel in de gekozen taal, dan de andere.
- Foutmeldingen over de databestanden blijven Nederlands (die zijn voor wie de data bijhoudt).

## Eigen data (familielaag)

- Knop "Eigen data" achter de laagchips. Je kiest een bestand op je eigen computer; het wordt in de browser
  gelezen en als items opgeslagen in localStorage `tk.eigen`. Er gaat niets naar internet of GitHub,
  en eigen items krijgen nooit een Wikipedia-opvraging (in welke laag ze ook staan).
- **GEDCOM** (`.ged`, bijv. export uit Gramps): per persoon een levensbalk (geboorte of doop tot overlijden
  of begrafenis; zonder overlijden en jonger dan 105 jaar tot nu, anders alleen een punt), per huwelijk
  een punt. `ABT`, `EST`, `BEF`, `AFT`, `BET … AND …` worden "ca.". Bewaard worden alleen naam, geslacht,
  datums, plaatsen en wie ouder/partner van wie is; notities, bronnen en media niet.
  Laag: `familie` ("Familie"/"Family"), kleur `--laag-familie`. Die id is daarvoor gereserveerd in `lagen.txt`.
- **Ik ben**: het belang wordt berekend vanaf die persoon: ik 5; voorouders, nakomelingen en partner 4;
  hun broers en zussen (ook half) en partners 3; de rest 2; huwelijken één lager. Standaard de eerste
  persoon in het bestand.
- **txt** met regels als `1946 | nu | personen | 3 | Naam | Beschrijving` (zie de korte vorm onder Data): lagen uit `lagen.txt` plus `familie`.
- Infopaneel: volledige datum, plaats, ouders, partner, kinderen en broers/zussen; namen springen naar die persoon.
- Testbestand: `_voorbeeld/simpsons.ged` (fictief). Mappen met `_` publiceert GitHub Pages niet.
- Later: een versleutelde versie in de repo (zelfde opslag, met wachtwoord geopend).

## Wikipedia in het infopaneel

- Klik op een item: het paneel haalt een samenvatting en afbeelding op uit Wikipedia (`fetchWiki` in `app.js`).
- Met een Wikidata-ID (7e veld, bijv. `Q937`): via `wbgetentities` het gekoppelde nl-artikel, anders het en-artikel,
  daarna de samenvatting via de REST-API (`/api/rest_v1/page/summary/`).
- Zonder ID: alleen een nl-artikel met precies de naam als titel (redirects mogen). Geen zoekgok,
  zodat het paneel nooit tekst over iets anders toont. Doorverwijspagina's worden overgeslagen.
- De samenvatting staat er helemaal, naast en onder de afbeelding; past ze niet, dan scrolt het midden van het paneel.
  Zwevend boven de tijdlijn en onder de wereldkaart werkt dat hetzelfde. Een volgend item begint weer bovenaan.
- Niets gevonden: het blok blijft weg en de knop zoekt op Wikipedia, zoals voorheen.
- Resultaten worden per sessie in het geheugen gecachet; niets in localStorage.
- Let op bij het opzoeken van ID's: een nl-titel kan een doorverwijspagina zijn met een eigen item
  (zo is Q1361212 de doorverwijspagina "Val van Constantinopel"; de gebeurtenis van 1453 is Q160077).
- De browser van de bezoeker praat hierbij met wikidata.org, wikipedia.org en upload.wikimedia.org.
- Bronvermelding (CC BY-SA) staat onder het blok; die moet blijven.

## Bediening

- Zoomen: knijpen (trackpad, telefoon) of Ctrl+scroll (muiswiel of twee vingers met Ctrl; de browser meldt
  knijpen ook zo). Safari op de Mac geeft knijpen als `gesture`-events, die apart worden opgevangen. Verder
  dubbelklik, de knoppen en `+`/`-`.
- Scrollen (wiel, twee vingers): op en neer = de laag onder de muis, opzij of Shift+wiel = door de tijd.
- Slepen (muis, één vinger): opzij = door de tijd, op en neer = de laag waar je begon.
- Bij scrollen en slepen ligt de richting vast vanaf het begin van de beweging (`wheelLock`, `gesture.dir`),
  zodat verticaal scrollen niet ook door de tijd glijdt.
- Klik = details.
- Zoeken op een jaartal: `1815`, `-44`, `44 v.Chr.`, `44 BC`, `12ka` of `66 Ma` geeft bovenaan de regel "Ga naar …" (`parseMoment`
  in `tijd.js`), dus Enter gaat erheen; gewone treffers staan eronder. Bij een los getal van één of twee cijfers staat de regel
  onderaan. Jaren in de toekomst geven geen regel. Lagen en thema blijven staan; het peiljaar van de wereldkaart gaat mee.
Laagfilter: "Alle lagen" toont alles. Klik dan een laag = alleen die laag; volgende klikken voegen lagen
toe of halen ze weg. Klik op de enige laag die nog aanstaat keert de keuze om: alles behalve die laag. Drie klikken op
dezelfde laag zijn dus: alleen deze, alles behalve deze, alles. Alle lagen aan geeft weer "Alle lagen".
Toetsen: `+` `-` `←` `→`, `0` = alles wat nu meedoet in beeld (de vergelijking, anders wat thema, lagen en kaartgebied overlaten, anders de hele tijdlijn; bij een kaartgebied tellen alleen items met een plek mee), `/` = zoeken, `Esc` = paneel sluiten, spatie = tijdspeler.
De view staat in de URL als jaartallen van de linker- en rechterrand: `#j=1836,1951` (`-44` = 44 v.Chr.),
afgerond op wat het zoomniveau nodig heeft (hele jaren bij Einstein, miljoenen bij de dinosaurussen).
`nu` als rechterrand = de rechterkant van de kaart (~18 dagen geleden), alleen als het beeld daar eindigt.
Zo toont een link jaren later nog hetzelfde. Oude links met `v=a,b` (log10 van jaren geleden, dus relatief
aan het moment van openen) werken nog; de kaart schrijft ze om naar `j=`.
Een geopend item staat er ook in: `#i=romeinse-keizerrijk&j=…`. De slug komt uit de Nederlandse
naam (`Tijd.slug`), dus NL en EN delen dezelfde link; bij dubbele namen krijgt de tweede `-2`.
Een naam wijzigen in `data/` breekt oude links naar dat item. Zonder `v=` zoomt de kaart
naar het item; staat het in een verborgen laag, dan gaat die laag aan. Openen en sluiten van een item
maakt een stap in de geschiedenis, zodat Terug werkt; schuiven en zoomen niet. Eigen items krijgen nooit een `i=`.

## Vergelijken (laag Selectie)

- "+ Vergelijk" in het infopaneel zet een item in de vergelijking (veiligheidsgrens 300, `MAX_PICKS`); je ziet
  dus eerst wat het is. Bovenaan verschijnt de laag "Selectie (n)": de items oudste eerst, altijd één rij per item
  (de laag scrolt als ze niet passen), in hun eigen laagkleur. Ze blijven ook in hun eigen laag staan, met een ring eromheen.
- Delen ze allemaal een stuk tijd, dan ligt daar een lichte band achter (`--overlap-band`) met de duur, bijvoorbeeld
  "tegelijk 29 jaar" (de jaartallen staan in het kaartje). Past dat niet in de band, dan staat het ernaast; daarvoor
  heeft de baan een strook onder de rijen (`SEL_FOOT`).
- Tussen buren in tijd die elkaar niet overlappen een gestippelde haaklijn (`drawGaps`) van het eind van de een naar
  het begin van de volgende, met de jaren ertussen. Alleen als elk item een eigen rij heeft; ook naar een randlabel
  als een van beide buiten beeld is. Geen lijn als er geen ruimte is (balk of label in de weg).
  Items buiten beeld krijgen een pijltje aan de rand ("‹ Napoleon").
- Kaartje linksonder (`renderCompare`): gezamenlijke periode en de paren met de langste overlap, of anders de
  volgorde met wat er tussen elk item en het volgende zit ("58 jaar ertussen", "29 jaar tegelijk"). Plus leeftijden:
  "Einstein was 46 of 47 toen Marilyn Monroe werd geboren", "… was 25 of 26 bij Speciale relativiteitstheorie (1905)". Alleen met
  jaartallen (geen diepe tijd); de data heeft jaarprecisie, vandaar de twee leeftijden. Familie-items
  met volledige datum rekenen exact. De berekening (`Tijd.compare`) staat in `tijd.js`, zonder DOM.
- Knoppen: Zoom op selectie, Alleen selectie (ook via "alleen selectie ›" in de laagkop; terug met "selectie + lagen",
  dat alleen de actieve lagen terugzet); × per item. De × rechtsboven
  wist de hele selectie en sluit het kaartje.
- In de link: `#s=albert-einstein,frank-sinatra,marilyn-monroe` (naast `i=` en `j=`). Niet in localStorage: een
  nieuw bezoek begint leeg. Eigen items kunnen in de vergelijking, maar komen niet in de link.
- Kleine schermen: het kaartje verdwijnt zolang het infopaneel open is.

## Thema's

- `themas.txt`, met de hand bijgehouden: `== id | naam | naam-en` begint een thema, daaronder een item per regel
  (`naam | Q-nummer`). Het menu, het infopaneel en zoeken tonen de thema's op alfabet, per taal (`themasAZ`). Het Q-nummer mag weg als de naam maar een keer voorkomt. Een item mag in meer thema's staan.
  Regels die geen item vinden, staan in de console. Nieuw item in `data/` = zelf ook in `themas.txt` zetten.
- Een thema is een filter (een groep is een vergelijking): tijdlijn, wereldkaart, lijst en minimap tonen alleen de
  items van het thema, en lagen zonder zulke items verdwijnen. Vergeleken items blijven altijd zichtbaar.
- Kiezen via de knop Thema, via zoeken ("◈ Toon alleen: Muziek · thema"; "thema" typen toont ze allemaal) of via de laagregel in het infopaneel. De tijdlijn opent
  waar de meeste items liggen (`crowdSpan` in `tijd.js`): bevat een helft van het beeld minder dan een vijfde van de
  items, dan valt aan die kant het buitenste item af, samen hooguit een kwart. Alleen als het beeld er minstens een
  vijfde korter van wordt, zodat er niet net een item buiten valt. De drie getallen staan in `CROWD`.
- Liggen er items buiten beeld, dan staat aan die kant van de as een knop met het aantal ("‹ 19 eerder", "3 later ›").
  Een klik toont het hele thema. Daarna staat op die plek "› themazoom" voor de weg terug, behalve als de themazoom
  niets weglaat. `0` wisselt net zo, en hetzelfde thema opnieuw kiezen gaat altijd naar de themazoom.
- In de link als `t=<id>`, niet in localStorage. Naar een item buiten het thema gaan zet het thema uit.
- Eigen en familie-items horen nooit bij een thema.

## Groepen

Heetten tot 25 december 2026 categorieën; de bestandsnamen, `c=` in de link en `cat` in de code zijn gebleven.
Een groep is bedoeld om te vergelijken: reeksen en kleine groepen. Dekt een thema een brede groep al (musici,
schrijvers, filmmakers, beeldend kunstenaars, legeraanvoerders), dan is er geen groep van.

- Bas houdt `categorieen.txt` bij: per regel een naam (NL en EN) en een regel. Regels zijn Wikidata-eigenschappen
  (`P39=Q11696` functie, `P27=Q170072,Q29999` nationaliteit met een komma voor "of", `&` voor "en", bijv.
  `P27=… & P106=Q1028181` voor Nederlandse schilders) of een kopje van Vital articles (`va=People:Explorers`).
  Beroepen liever via Vital articles: Wikidata's P106 telt bijberoepen mee (Goethe en Leonardo als componist).
  `+Q…` en `-Q…` aan het eind zetten een item erbij of eraf. Met `hand` als regel telt alleen die lijst (Bluesmuzikanten).
- `python3 _kandidaten/kandidaten.py --categorieen` zoekt de leden op en schrijft `categorie-leden.txt`
  (leden met de meeste Wikipedia-taalversies eerst) plus een leesbare controlelijst
  `_kandidaten/categorieen-controle.txt` (lokaal). Cache in `_kandidaten/.cache/`, 30 dagen.
- De pagina leest alleen die twee bestanden; geen Wikidata tijdens het gebruik. Een groep telt de items die nu
  op de kaart staan.
- Zoeken vindt groepen ("▦ Vergelijk: Amerikaanse presidenten · groep · 17"); "groep" typen toont ze allemaal, met
  gewone items eronder. In het infopaneel staat onder "Hoort bij" een knop per groep van het item, en "alle groepen ›". Kiezen zet de leden in de vergelijking en zoomt erop; het kaartje noemt de
  groep. In de link als `c=<slug>`, losse items erbij in `s=`. Meer dan 300 leden (komt nu niet voor): de
  belangrijkste 300 (belang, dan taalversies). De groep blijft genoemd zolang al haar leden erin staan.
- Eigen en familie-items hebben geen Wikidata-ID en vallen dus nooit in een groep.

## Panelen (infopaneel, vergelijking)

- Vaste kop (laag of titel, met ×), een midden dat scrolt en een vaste knoppenbalk (`.paneel-kop`,
  `.paneel-midden`, `.paneel-voet`).
- De knoppenbalk is één lage rij met korte teksten, zodat er meer tekst in beeld past; de volledige uitleg staat in `title`.
  Krap als info en vergelijking samen bij de kaart staan: een langere knoptekst loopt dan over naar een tweede rij.
- Versleepbaar aan de kop, met muis of vinger, en altijd helemaal binnen de kaart; wat je het laatst pakt ligt
  bovenop. Op kleine schermen (≤ 700 px) alleen omhoog en omlaag.
- Schaalbaar aan elke rand en hoek (`resizable`), boven 700 px; dubbelklik op een rand zet maat en plek terug op standaard.
- Maat en plek worden bewaard in `tk.venster`: één maat overal, de plek apart voor de tijdlijn naast de kaart (`kaart`) en de
  tijdlijn alleen (`tijdlijn`), gerekend vanaf de dichtstbijzijnde zijkant. Past het niet in een kleiner venster, dan schuift het
  paneel tijdelijk op; het bewaarde blijft.
- Met de kaart open (vanaf 900 px) staan de panelen bij de kaart, naast de lijst "In deze tijd" (`besideList` in `wereld.js`).
  Is de kolom daarvoor te smal, dan wijkt de lijst. De knop naast × laat een paneel boven de tijdlijn zweven (`zweef` in
  `tk.kaart`); in de tijdspeler geldt dat niet.
- Kiezen uit de lijst laat het peiljaar staan, zodat de lijst niet verandert; het gekozen item is erin gemarkeerd.

localStorage: `tk.lagen` (verborgen lagen), `tk.eigen` (eigen data), `tk.taal` (taal), `tk.kaart` (wereldkaart), `tk.venster` (maat en plek van de panelen).

## Infografic (`tijdkaart.pdf`)

A4 liggend met uitleg voor nieuwe bezoekers, op timescope.eu/tijdkaart.pdf (geen link op de site). De bron staat in `_infografic/` (niet gepubliceerd). Opnieuw maken: lokale server op poort 8011 starten,
`mkfoto.sh` (schermafbeeldingen), eventueel teksten aanpassen in `infografic.html`, dan `mkpdf.sh`. Nodig: de headless Chromium van Playwright.

## Nieuwe items zoeken (`_kandidaten/`)

`_kandidaten/kandidaten.py` maakt een lijst met voorstellen uit Wikipedia's *Vital articles*. Het schrijft nooit in
`data/`: wat erin moet wordt na controle met de hand overgenomen. `_kandidaten/weglaten.tsv` (in git) noemt ID's die het
niet meer voorstelt (ruis: verkeerd jaartal, vondstjaar, verkeerde laag). Alleen standaardbibliotheek, Python 3.9+.
`--sectie Music` / `--zonder Music` filteren op het kopje van de sectie op de Wikipedia-pagina.

```
python3 _kandidaten/kandidaten.py History
python3 _kandidaten/kandidaten.py "People/Scientists, inventors, and mathematicians"
python3 _kandidaten/kandidaten.py --niveau 3          # de 1000 kernonderwerpen
python3 _kandidaten/kandidaten.py History --max 0     # alle kandidaten, niet alleen de top 150
```

- Thema = deelpagina van `Wikipedia:Vital articles/Level/4/…` (History, Technology, Arts, People/…).
- Valt weg: zelfde Wikidata-ID of zelfde naam (NL of EN) als een item op de kaart, geen datum, onmogelijke datum.
- Waarschuwingen (`!`): lijkt op een bestaande naam, naam komt voor in een bestaande beschrijving,
  Wikidata-verband (deel van, volgt op, …) met een bestaand item, onzekere of legendarische datum,
  geen Nederlandse naam, laag onbekend. Het blijven hints; Qin- naast Qing-dynastie is bijvoorbeeld terecht.
- Belang: rangvergelijking op het aantal taalversies met de items in dezelfde laag, hoogstens 4.
- Laag: uit het thema van de bronpagina (`LANE_RULES`); personen altijd `personen`.
- De lijsten (`*.txt`) en de Wikidata-cache (`.cache/`, 30 dagen) staan in `.gitignore`. De map begint met `_`,
  dus GitHub Pages publiceert hem niet.
- Wikipedia en Wikidata remmen af bij veel verzoeken (HTTP 429); het script wacht dan vanzelf.

## Rechten

© 2026 timescope.eu, alle rechten voorbehouden; zie `LICENSE`. Materiaal van anderen (Wikipedia, Wikidata, Cliopatria,
PaleoMAP, Natural Earth) houdt zijn eigen licentie. Een nieuwe bron ook in `LICENSE` zetten.

## Ideeën voor later

- Kaartlaag: wereldkaart met tijdschuif (OpenHistoricalMap voor grenzen).
- Toekomst: geplande en voorspelde gebeurtenissen, visueel duidelijk anders.
- Correctie voor westerse/recente vertekening in de data.
