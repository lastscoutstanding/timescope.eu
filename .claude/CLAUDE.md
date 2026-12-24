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
- `tk.extra`: extra lijsten aan/uit, standaard aan.
- `tk.kaart`: wereldkaart open/dicht, staand/liggend, verhouding (`deel` liggend, `deelStaand` staand), links/rechts, grenzen, tijdlijn volgt kaart, lijst open/dicht, hele tijdvak.

## Tijdkaart

- Lees eerst `README.md`. Kernregels:
  - Geen kleur buiten `theme.css`; `app.css` is alleen layout. Laagkleuren: `--laag-<id>`.
  - `tijd.js` heeft geen DOM-afhankelijkheid.
  - Alleen donker thema (geen lichte variant).
- Taal NL/EN: vaste teksten in `TEKSTEN` (`app.js`), datums in `WORDS` (`tijd.js`), items in `vertaling-en.txt` (sleutel = Nederlandse naam). Nieuw item in `gebeurtenissen.txt` = ook een regel in `vertaling-en.txt`, anders toont de Engelse versie de Nederlandse tekst.
- `lagen.txt`: de lagen, `id | naam | naam-en | gewicht | opties`. Een laag toevoegen = een regel; kleur `--laag-<id>` in `theme.css`, anders een reservekleur.
- `gebeurtenissen.txt`: `start | eind | laag | belang | naam | beschrijving | wikidata | link` (wikidata optioneel, bijv. `Q937`; voedt de Wikipedia-samenvatting in het infopaneel; link optioneel, `k2electronics.nl` of `https://…`, als link in het infopaneel). Datums: jaartal (`-44` = 44 v.Chr.), of `12ka` / `66Ma` / `4.54Ga`; `ca.` = onzeker; `reg.` voor de begindatum = regering in plaats van leven (geboortejaar onbekend; geen leeftijden); `nu` als eind. Lagen: de id's uit `lagen.txt`. Belang 1-5.
- Tijdas (21 december 2026): meeschuivend, `log10(t + c)` met `c` uit de linkerrand (`axis()`, `zoomView`, `dragView`, `fitView` in `tijd.js`). Tot 2000 jaar terug vrijwel lineair, wijder logaritmisch; minimap blijft logaritmisch. Bewuste eigenschappen: binnen één scroll-/knijpbeweging blijft het doel vast (anders glijdt een recent punt weg), dubbelklik zoomt door tot het punt weer onder de muis staat, in- en uitzoomen is niet symmetrisch. Proefpagina `_proef/as.html` (niet gepubliceerd). Knijpen op iPhone getest door Bas: werkt.
- Vergelijken: laag Selectie (`s=` en `c=<categorie>` in de link, veiligheidsgrens 300), kaartje `#vergelijking`, band met duur van de overlap, haaklijnen met de afstand tussen buren die niet overlappen (`drawGaps`). De Selectie-baan krijgt altijd een rij per item en scrolt.
- Scrollen en gebaren (21 december 2026, ontwerp van Bas): elke laag scrolt apart, ook een laag met één zichtbare rij (minimum van 4 rijen weggehaald op verzoek van Bas). Wiel/twee vingers op en neer = laag onder de muis, opzij of Shift = tijd, Ctrl+wiel of knijpen = zoomen; slepen opzij = tijd, op en neer = laag. Richting vast vanaf het begin van de beweging. Schuifbalk rechts in de laag: met de muis breder bij hover en versleepbaar (22 december 2026), niet bij aanraken. Safari-knijpen via `gesture`-events. Getest door Bas in Safari (Mac) en op de iPhone, ook één-vinger-vegen na de fix tegen schokken: werkt.
- Wereldkaart (23 december 2026, indeling A gekozen door Bas): `wereld.js` + `kaart/` (gegenereerd) + `plaatsen.txt` (met de hand, gaat voor Wikidata). Zie "Wereldkaart" in de README. Bij het eerste bezoek dicht; eigen data nooit op de kaart; personen op hun geboorteplaats. De peiljaar-lijn is bewust dun en grijs (`--peillijn`), op verzoek van Bas. Rustiger gemaakt op 23 december 2026 (akkoord Bas op mockup): alleen items rond het peiljaar (knop "Hele tijdvak" voor alles), geen cirkels met getallen, geen tweede kaartje maar de lijst "In deze tijd", één plek voor lijst/info/vergelijking. Generators: `_kaart/mkkaart.py` en `_kandidaten/plaatsen.py`. Grenzen komen uit de GitHub-versie van Cliopatria; de Zenodo-versie mist Wikidata-ID's.
- Indeling (24 december 2026, idee van Bas): staand is standaard vanaf 900 px (`layoutTall` in `wereld.js`), liggend via ⋯. In staand geen inklapknop voor de lijst (geeft geen ruimte aan iets anders). Regiomenu blijft, op verzoek van Bas: handig om te browsen; "Hele wereld" is een aparte knop, alleen zichtbaar bij inzoomen. Nog te testen door Bas in Safari en op de iPhone.
- Categorieën (21 december 2026): `categorieen.txt` (Bas, regels als `P39=Q11696` of `va=People:Explorers`) → `kandidaten.py --categorieen` → `categorie-leden.txt` (gegenereerd, niet met de hand). Pagina vraagt niets aan Wikidata. Te vinden via zoeken en "Hoort bij" in het infopaneel; meer dan 300 leden (veiligheidsgrens): belang, dan taalversies. Beroepen via Vital articles, niet P106 (ruis).
- Infopaneel en vergelijkingskaartje: versleepbaar aan de kop (vaste kop en knoppen, midden scrolt), op ≤ 700 px alleen verticaal; plek niet bewaard.

## Open punten

- [ ] Data aanvullen. Kandidatenscript `_kandidaten/kandidaten.py`. Twee routes: controlelijst (Bas vinkt aan, Claude neemt met de hand over in `gebeurtenissen.txt`) of `--extra`: automatische lijst in `extra/`, los van de eigen data, in één keer uit te zetten via `extra/bronnen.txt` of de chip. Het script schrijft nooit in `gebeurtenissen.txt` (wens van Bas). Extra lijsten: History en People (19 december 2026); Nederlandse kopjes van niveau 5 Politicians and leaders (`--niveau 5 --sectie Netherlands`, 21 december; o.a. Willem III der Nederlanden, die niet op niveau 4 staat); Technology, Physical sciences (zonder astronomie en scheikunde), Philosophy and religion, Arts-muziek en Arts-rest (20 december). Astronomie en scheikunde zijn gemaakt maar staan uit in `bronnen.txt` (ontdekkingsjaren, elementen met belang 3). Uitgesloten items na controle toch toestaan via `_kandidaten/toestaan.tsv`; ruis voorgoed weg via `_kandidaten/weglaten.tsv` + `kandidaten.py --opschonen` (gaat voor toestaan). Voorrang blijft zoals gebouwd: eerst belang, bij gelijk belang gaat een eigen item voor een extra item (extra's hoogstens 3). Een extra item met 3 mag dus een eigen item met 2 verdringen; besluit van Bas, 20 december 2026.
- [ ] Wereldkaart (gebouwd 23 december 2026): getest door Bas in Safari en op de iPhone: werkt (24 december 2026). Bas loopt nog `_kandidaten/controle-plekken.txt` en `plaatsen.txt` door (met de hand ingevuld door Claude, niet nagekeken). Later mogelijk: kustlijnen uit de ijstijd. De mockup staat nog in `_proef/wereldkaart.html`; de data ervan (`wereld-data.json`) staat alleen lokaal, niet in de repo.
- [ ] Familielaag werkt lokaal (GEDCOM uit Gramps of txt, `tk.eigen`, test met `_voorbeeld/simpsons.ged`). Wacht op de echte GEDCOM van Bas' broer. Later eventueel versleuteld in de repo. Nooit Wikipedia-opvragingen voor eigen items.
- [ ] Wikidata-ID's zijn ingevuld (18 december 2026); nog na te kijken door Bas. Leeg: Eerste sterren, Atlantische Oceaan opent, K2 Electronics. IJzerbewerking = Q964257 (laagoven), 19 december.
