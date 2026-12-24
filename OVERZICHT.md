# Tijdkaart: hoe het werkt

Kort overzicht voor Bas: wie wat doet, waar de data vandaan komt en hoe er wordt besloten.
De technische details staan in `README.md`. Bijwerken als er iets verandert. Stand: 24 december 2026.

## De kaart in één alinea

Een zoombare tijdlijn van de oerknal tot nu. De tijdas schuift mee met het zoomen: ver uitgezoomd is
hij logaritmisch (elke stap naar rechts tien keer dichter bij nu), ingezoomd op de laatste paar duizend jaar
lineair, zodat verhoudingen kloppen (Trump 1946–nu is ruim twee keer zo breed als Monroe 1926–1962). De items staan in lagen
(Kosmos, Leven, Personen, …). Per laag krijgt het belangrijkste item de ruimte; wat niet past wordt een
streepje onderaan de laag en verschijnt als je verder inzoomt.

## Belangrijkste features

- **Zoomen en schuiven** met muis, trackpad, touch of toetsen; tijdsprongen (Hele tijdlijn, Dinosauriërs, …).
- **Lagen** aan/uit met chips. Teller in de laagkop ("5 van 1058 in beeld ›"); een klik toont alleen die laag,
  en dan kun je verticaal door de hele laag schuiven.
- **Zoeken** op naam (NL en EN); het gevonden item krijgt altijd een plek in zijn laag.
- **Vergelijken**: "+ Vergelijk" in het infopaneel zet items samen in de laag Selectie (een hele categorie kan ook). Het kaartje zegt of ze
  tegelijk bestonden, hoeveel tijd ertussen zat en hoe oud iemand was ("Einstein was 47 toen Marilyn Monroe werd
  geboren"). Deelbaar via de link (`#s=…`).
- **Categorieën**: groepen zoals Amerikaanse presidenten, farao's of Nederlandse schilders, via zoeken of
  "Hoort bij" in het infopaneel in één keer in de vergelijking. Bas kiest ze in `categorieen.txt`; het script
  zoekt de leden op in Wikidata en Vital articles.
- **Infopaneel** met datum, beschrijving en een samenvatting plus afbeelding van Wikipedia.
- **Deeplinks**: `#i=albert-einstein&j=1837,1952`. `i` = het item, `j` = de jaartallen van de randen.
  Een link toont jaren later nog hetzelfde. Terug-knop werkt.
- **NL/EN**, keuze bewaard in de browser.
- **Eigen data / familielaag**: een GEDCOM-bestand (bijv. uit Gramps) of txt, alleen lokaal in je browser.
- Geen tracking, geen cookies, geen build-stap; alleen localStorage voor je eigen instellingen.

## Waar staan de items?

Alles staat in `data/`, één bestand per laag, met Nederlands en Engels in dezelfde regel. Bas zet eigen toevoegingen
in `data/zelf-toegevoegd.txt`; een korte regel is genoeg. Tot 24 december 2026 waren er "eigen" en "extra" items met een
knop; dat onderscheid zei alleen iets over de herkomst en is weg. De meeste items komen uit Wikidata, de rest is een
eerste aanzet van Claude. Ze zijn niet allemaal nagekeken.

Familiedata ("Eigen data") staat alleen in je browser en gaat nooit naar internet.

## Wie doet wat

**Het script** (`_kandidaten/kandidaten.py`, draait op de Mac, niet op de site):
1. Leest een themapagina van Wikipedia's *Vital articles* (lijsten van de belangrijkste artikelen, door
   Wikipedia-redacteuren samengesteld), bijv. History, Technology of Arts.
2. Zoekt per artikel het Wikidata-item op en haalt daar de datums, de namen en beschrijvingen in NL en EN,
   en het aantal taalversies.
3. Gooit weg wat al op de kaart staat (zelfde ID of zelfde naam) en wat geen bruikbare datum heeft.
4. Zet waarschuwingen bij twijfelgevallen (zie hieronder).
5. Schrijft een lijst met voorstellen in `_kandidaten/`, om door te nemen. Het script schrijft **nooit** in `data/`;
   dat is een bewuste keuze van Bas.

**Claude**:
- draait het script en maakt van de voorstellen een themapakket: 20 tot 40 items met datum, belang en beschrijving;
- neemt over in `data/` wat Bas goedkeurt, met Engelse tekst;
- zet ruis in `_kandidaten/weglaten.tsv`, zodat het script die niet meer voorstelt;
- test lokaal, commit, en pusht pas na akkoord van Bas.

**Bas**: kiest thema's, meldt ruis ("Atol mag weg"), beslist over twijfelgevallen, keurt pushen goed, en kan alles zelf aanpassen in de txt-bestanden.

## Hoe wordt besloten

**Waar waarschuwt het script voor?** Mogelijke dubbels, legendarische figuren, een levensduur boven 110 jaar, een zeer
onzekere datum en een onbekende laag. Dat zijn hints, geen oordelen: Qin- naast Qing-dynastie is terecht.

**In welke laag?** Uit het thema of de sectie van de bronpagina (`LANE_RULES` in het script): History →
Mens & beschaving, Technology → Wetenschap & techniek, Astronomy → Kosmos, Arts → Cultuur & religie.
Personen gaan altijd naar Personen.

**Welke datum?** Uit Wikidata, in deze volgorde: geboren–overleden, begin–eind, opgericht–opgeheven,
ontdekt, tijdstip, gepubliceerd. Daarom kan een nevel op zijn ontdekkingsjaar staan; zulke lijsten
(astronomie, scheikunde) staan nu uit.

**Welk belang?** Het aantal taalversies op Wikipedia als maat voor bekendheid, vergeleken met de items
die al in dezelfde laag staan (rangorde). Het script stelt hoogstens 4 voor; een 5 is een keuze met de hand.
Belang is een rangorde binnen de laag, geen zoomgrens. Bij gelijk belang gaat het item dat het breedst in beeld is voor.
Belang 1–2 tekent de naam grijs, 3 en hoger wit.

## Waar komen de vertalingen vandaan

| Wat | Bron |
| --- | --- |
| Knoppen en vaste teksten | `TEKSTEN` in `app.js` (met de hand) |
| Datums, as, "jaar geleden" | `WORDS` in `tijd.js` (met de hand) |
| Laagnamen | kolom `naam-en` in `lagen.txt` |
| Items | `name` en `description` in `data/`: uit Wikidata, of geschreven door Claude of Bas |
| Samenvatting in het paneel | live van Wikipedia (nl of en artikel bij het Wikidata-ID), met bronvermelding |

## Privacy

- Familiedata komt nooit in de repo en eigen items krijgen nooit een Wikipedia-opvraging.
- De browser van de bezoeker praat alleen met Wikipedia/Wikidata (paneel) en Google Fonts.
- Het script stuurt een algemene User-Agent, geen persoonlijke gegevens.

## Eigen domein

Domein: **timescope.eu**, gekocht door Bas op 21 december 2026. De kaart heeft sinds 23 december 2026 een eigen repo
(`timescope.eu`), met behoud van de historie uit crashalot.com. Tijdkaart blijft de Nederlandse naam op de pagina.
De kaart gebruikt alleen relatieve paden, dus hij werkt op elk adres. Instellingen in localStorage (taal, lagen,
eigen data) horen bij het domein en verhuizen niet mee.
