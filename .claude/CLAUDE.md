# timescope.eu

De Tijdkaart: zoombare tijdlijn van de oerknal tot nu, met lagen en een wereldkaart. Project van Bas.
Repo: github.com/lastscoutstanding/timescope.eu, voor GitHub Pages (timescope.eu, via `CNAME`; DNS bij Webreus).
Op 23 december 2026 met git-historie overgezet uit de map `tijdkaart/` van de repo crashalot.com. Daar staat op `tijdkaart/` een doorstuurpagina.

## Werkwijze in Claude Code

- Werk direct in deze lokale repo. Begin een taak met `git pull`; Bas past vaak zelf bestanden aan via GitHub.
- Eén logische wijziging = één commit. Push pas na akkoord van Bas: de site staat live.
- Testen via `python3 -m http.server 8011`, niet via `file://`: de txt-bestanden worden met `fetch` geladen.
- Werk dit bestand bij na elke grotere wijziging.
- Mappen met `_` en `.` worden niet gepubliceerd (Jekyll). Geen `.nojekyll` toevoegen.
- Alleen relatieve paden gebruiken, zodat de kaart op elk adres werkt.

localStorage-keys:
- `tk.taal`: taalkeuze (heette `crashalot-taal` op crashalot.com).
- `tk.lagen`: verborgen lagen.
- `tk.eigen`: eigen data / familielaag; blijft lokaal.
- `tk.kaart`: wereldkaart open/dicht, staand/liggend, verhouding (`deel` liggend, `deelStaand` staand), links/rechts, grenzen, tijdlijn volgt kaart, lijst open/dicht, hele tijdvak.

## Tijdkaart

- Lees eerst `README.md`. Kernregels:
  - Geen kleur buiten `theme.css`; `app.css` is alleen layout. Laagkleuren: `--laag-<id>`.
  - `tijd.js` heeft geen DOM-afhankelijkheid.
  - Alleen donker thema (geen lichte variant).
- Taal NL/EN: vaste teksten in `TEKSTEN` (`app.js`), datums in `WORDS` (`tijd.js`), items in de velden `name` en `description` in `data/`. Nieuw item = ook Engels invullen, anders toont de Engelse versie de Nederlandse tekst.
- `lagen.txt`: de lagen, `id | naam | naam-en | gewicht | opties`. Een laag toevoegen = een regel; kleur `--laag-<id>` in `theme.css`, anders een reservekleur.
- `data/<laag>.txt` (één per laag) en `data/zelf-toegevoegd.txt` (van Bas): `start | eind | laag | belang | naam | beschrijving | wikidata | name | description | link`; uitleg in de README onder Data. Datums: jaartal (`-44`), of `12ka` / `66Ma` / `4.54Ga`; `ca.` = onzeker; `reg.` = regering in plaats van leven; `nu` als eind. Belang 1-5. Samengevoegd op 24 december 2026 (akkoord Bas): geen onderscheid meer tussen eigen en extra, geen knop Extra; geen script schrijft in `data/`. Niveaukeuze 1-5 bewust niet gebouwd. Zes paren items hebben dezelfde naam: hun volgorde bepaalt de links.
- Tijdas (21 december 2026): meeschuivend, `log10(t + c)` met `c` uit de linkerrand (`axis()`, `zoomView`, `dragView`, `fitView` in `tijd.js`). Tot 2000 jaar terug vrijwel lineair, wijder logaritmisch; minimap blijft logaritmisch. Bewuste eigenschappen: binnen één scroll-/knijpbeweging blijft het doel vast (anders glijdt een recent punt weg), dubbelklik zoomt door tot het punt weer onder de muis staat, in- en uitzoomen is niet symmetrisch. Proefpagina `_proef/as.html` (niet gepubliceerd). Knijpen op iPhone getest door Bas: werkt.
- Vergelijken: laag Selectie (`s=` en `c=<categorie>` in de link, veiligheidsgrens 300), kaartje `#vergelijking`, band met duur van de overlap, haaklijnen met de afstand tussen buren die niet overlappen (`drawGaps`). De Selectie-baan krijgt altijd een rij per item en scrolt.
- Scrollen en gebaren (21 december 2026, ontwerp van Bas): elke laag scrolt apart, ook een laag met één zichtbare rij (minimum van 4 rijen weggehaald op verzoek van Bas). Wiel/twee vingers op en neer = laag onder de muis, opzij of Shift = tijd, Ctrl+wiel of knijpen = zoomen; slepen opzij = tijd, op en neer = laag. Richting vast vanaf het begin van de beweging. Schuifbalk rechts in de laag: met de muis breder bij hover en versleepbaar (22 december 2026), niet bij aanraken. Safari-knijpen via `gesture`-events. Getest door Bas in Safari (Mac) en op de iPhone, ook één-vinger-vegen na de fix tegen schokken: werkt.
- Wereldkaart (23 december 2026, indeling A gekozen door Bas): `wereld.js` + `kaart/` (gegenereerd) + `plaatsen.txt` (met de hand, gaat voor Wikidata). Zie "Wereldkaart" in de README. Bij het eerste bezoek dicht; eigen data nooit op de kaart; personen op hun geboorteplaats. De peiljaar-lijn is bewust dun en grijs (`--peillijn`), op verzoek van Bas. Rustiger gemaakt op 23 december 2026 (akkoord Bas op mockup): alleen items rond het peiljaar (knop "Hele tijdvak" voor alles), geen cirkels met getallen, geen tweede kaartje maar de lijst "In deze tijd", één plek voor lijst/info/vergelijking. Generators: `_kaart/mkkaart.py` en `_kandidaten/plaatsen.py`. Grenzen komen uit de GitHub-versie van Cliopatria; de Zenodo-versie mist Wikidata-ID's.
- Indeling (24 december 2026, idee van Bas): staand is standaard vanaf 900 px (`layoutTall` in `wereld.js`), liggend via ⋯. In staand geen inklapknop voor de lijst (geeft geen ruimte aan iets anders). Regiomenu blijft, op verzoek van Bas: handig om te browsen; "Hele wereld" is een aparte knop, alleen zichtbaar bij inzoomen. Nog te testen door Bas in Safari en op de iPhone.
- Thema's (25 december 2026, idee van Bas): `themas.txt`, met de hand, 12 thema's; filter via knop Thema, zoeken en infopaneel, `t=` in de link. Zie "Thema's" in de README. Keuzes van Bas: Historische perioden niet tonen bij een thema (maakt het overzicht te breed), thema's klein in de kopregel van het infopaneel en categorieën als rustige regel onderaan (ruimte is daar schaars), "Oorlog en revolutie" als een thema. Plek van de knop naast Wereldkaart: voorlopig, Bas twijfelt nog. Bij een nieuw themapakket de items ook in `themas.txt` zetten. Personen zijn grotendeels per Wikipedia-rubriek ingedeeld, niet stuk voor stuk nagekeken. Sport (3 zaken) en Ruimtevaart (14) zijn nog dun: goede kandidaten voor een aanvulpakket.
- Toets `0` (25 december 2026, idee van Bas): past alles wat nu meedoet in beeld (`allView`): de vergelijking, anders wat thema, lagen en kaartgebied overlaten, anders de hele tijdlijn. De knop "Hele tijdlijn" gaat altijd naar oerknal tot nu.
- Categorieën (21 december 2026): `categorieen.txt` (Bas, regels als `P39=Q11696` of `va=People:Explorers`) → `kandidaten.py --categorieen` → `categorie-leden.txt` (gegenereerd, niet met de hand). Pagina vraagt niets aan Wikidata. Te vinden via zoeken en "Hoort bij" onderaan het infopaneel; meer dan 300 leden (veiligheidsgrens): belang, dan taalversies. Beroepen via Vital articles, niet P106 (ruis).
- Infopaneel en vergelijkingskaartje: versleepbaar aan de kop (vaste kop en knoppen, midden scrolt), op ≤ 700 px alleen verticaal; plek niet bewaard.
- Lagen en plekken nagelopen (25 december 2026, akkoord Bas; `_kandidaten/voorstel-lagen-plekken.txt`, lokaal). Regel van Bas: natuurrampen (aarde en weer, ook stormvloeden) staan in Kosmos & aarde; epidemieen, hongersnoden en rampen door mensen of techniek in Mens & beschaving. Kerkgeschiedenis in Cultuur & religie, geneeskundige en wiskundige boeken in Wetenschap & techniek. Let op bij nieuwe plekken: noemt Wikidata alleen een land of rijk, dan ligt het punt in het midden daarvan (Rusland = Siberie); zet dan een plek in `plaatsen.txt`. Zeven plekken en Vallei der Koningen bewust gelaten. Personen alleen op grove plekken bekeken.
- Ophalen bij Wikidata en Wikipedia (25 december 2026, op verzoek van Bas; we liepen hier vaker tegen HTTP 429 aan). Veilige snelheden uit ervaring, het echte maximum is niet gemeten:
  - Altijd een verzoek tegelijk, nooit parallel. Drie tegelijk met alle gegevens (`claims`) gaf op Wikidata meteen 429.
  - Wikidata: 50 items per verzoek, 1,5 seconde pauze, alleen de velden die nodig zijn. Namen en omschrijvingen: zo'n 450 items in 13 seconden.
  - Wikipedia: inleidingen per 20 titels met 6 tot 8 seconden pauze; losse hele artikelen met 2,5 seconde.
  - Bij 429: wachten zoals `Retry-After` zegt (anders 30 seconden), daarna alleen het ontbrekende opnieuw. Resultaat steeds tussentijds bewaren en aan het eind tellen of alles binnen is.

## Open punten

- [ ] Data aanvullen met themapakketten van 20-40 items: eerst een lijst ter goedkeuring (`_kandidaten/voorstel-*.txt`, lokaal), dan in `data/`. Klaar: Historische perioden (24 december 2026, 58 items; staten en dynastieën blijven in Mens & beschaving). `_kandidaten/kandidaten.py` levert alleen ideeën; ruis in `_kandidaten/weglaten.tsv`. Perioden hebben een ruw gebied in `plaatsen.txt` (geschat door Claude, niet nagekeken); Oude Steentijd, Moderne tijd, Ontdekkingsreizen, Interbellum e.d. bewust zonder, die gelden overal. Open: Afrika ten zuiden van de Sahara ontbreekt. Klaar: Nederland (25 december 2026, 42 items; belang bewust laag op verzoek van Bas: 16 op 1, 19 op 2, 7 op 3; plekken in `plaatsen.txt`, deels geschat). Acht kandidaten staan nog uit in `voorstel-nederland.txt`. Klaar: Geneeskunde (25 december 2026, 43 items; 12 op belang 1, 26 op 2, 5 op 3; plekken geschat). Thema-ideeën: rechten en vrijheid, eten en drinken, reizen en ontdekken.
- [ ] Opschonen: eerste ronde klaar (25 december 2026, 187 punten akkoord Bas, `_kandidaten/voorstel-opschonen.txt`, lokaal): 107 jaartallen, 26 dubbele items weg, 37 namen, 17 beschrijvingen. Regel: werken en bouwwerken staan op het jaar van verschijnen, première, voltooiing of opening, niet op het beginjaar (Wikidata P571 is vaak het beginjaar). Niet elk ander item is stuk voor stuk nagezocht. Beschrijvingen: 480 lege of nietszeggende teksten vervangen (25 december 2026, akkoord Bas), geschreven door Claude uit eigen kennis; daarna vergeleken met de inleiding van Engelse Wikipedia, bij twijfel met het hele artikel, en 12 verbeterd. Open: personen nog niet nagelopen (62 zonder Nederlandse beschrijving). Oude extra lijsten astronomie en scheikunde (stonden uit) staan nog in de git-historie, map `extra/`.
- [ ] Wereldkaart (gebouwd 23 december 2026): getest door Bas in Safari en op de iPhone: werkt (24 december 2026). Bas loopt nog `_kandidaten/controle-plekken.txt` en `plaatsen.txt` door (met de hand ingevuld door Claude, niet nagekeken). Later mogelijk: kustlijnen uit de ijstijd. De mockup staat nog in `_proef/wereldkaart.html`; de data ervan (`wereld-data.json`) staat alleen lokaal, niet in de repo.
- [ ] Familielaag werkt lokaal (GEDCOM uit Gramps of txt, `tk.eigen`, test met `_voorbeeld/simpsons.ged`). Wacht op de echte GEDCOM van Bas' broer. Later eventueel versleuteld in de repo. Nooit Wikipedia-opvragingen voor eigen items.
- [ ] Wikidata-ID's zijn ingevuld (18 december 2026); nog na te kijken door Bas. Leeg: Eerste sterren, Atlantische Oceaan opent, K2 Electronics. IJzerbewerking = Q964257 (laagoven), 19 december.
