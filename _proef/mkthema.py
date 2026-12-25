#!/usr/bin/env python3
"""Makes _proef/thema-data.js: hand-picked theme labels for the trial page thema.html.

Word matches give a first list, `weg` removes the false hits, `erbij` adds by name,
`cat` adds people from categorie-leden.txt. Only for the trial; writes nothing in data/."""
import glob, json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
D = [[x.strip() for x in l.split('|')] + [''] * 4 for f in sorted(glob.glob('data/*.txt')) for l in open(f) if '|' in l and l[0] != '#']
CAT = {a.strip(): b.split() for a, b in (l.split('|') for l in open('categorie-leden.txt') if '|' in l and l[0] != '#')}
PACK = open('plaatsen.txt').read().split('themapakket Geneeskunde')[1].split('\n# ----')[0].split('\n')[1:]
THEMES = [
    dict(id='oorlogen', nl='Oorlogen', en='Wars', cat=['Legeraanvoerders'],
         rx=r'oorlog|\bwars?\b|slag (bij|om|op)|battle|veldtocht|invasi|beleg van|opstand|kruistocht|bombardement|genocide|market garden|holocaust|revolutie\b',
         weg='''Geschiedenis van de Peloponnesische Oorlogen;Tapijt van Bayeux;Oorlog en vrede;Symfonie nr. 2;The War of the Worlds;Dadaïsme;Pantserkruiser Potjomkin;Abstract expressionisme;Eigentijdse klassieke muziek;Star Wars;Laat Groot Bombardement;Tran-dynastie;Seltsjoekenrijk;Beeldenstorm;Naoorlogse economische groei;IJzeren Gordijn;Holodomor;Muromachiperiode;Moderne tijd;Belle Époque;Interbellum;Uiteenvallen van de Sovjet-Unie;Keizerrijk Japan;Industriële Revolutie;Neolithische revolutie;Culturele Revolutie;Groene revolutie;Tweede industriële revolutie;Seksuele revolutie;Wetenschappelijke revolutie''',
         erbij='Atoombom;Waterstofbom;Manhattanproject;Tank;Rode Kruis;Tempeliers;Moord op Frans Ferdinand van Oostenrijk;Vrede van Versailles;Conferentie van Jalta;Krimoorlog;Strijd tegen terrorisme;Florence Nightingale'),
    dict(id='muziek', nl='Muziek', en='Music', cat=['Musici en componisten'],
         rx=r'muziek|music|componist|composer|symfonie|symphony|opera\b|gitar|guitar|piano|viool|violin|jazz|\balbum|\blied\b|\bsong\b|snaarinstrument|blaasinstrument|accordeon|saxo|muziekinstrument',
         weg='Song-dynastie;Vijf Dynastieën en Tien Koninkrijken;Sydney Opera House;Star Wars;Songhai-rijk;Saksen;Angelsaksen;Roelantslied;De avonturen van Kuifje',
         erbij='Sydney Opera House;Hildegard van Bingen;Notenkraker;Eurovisiesongfestival;Hiphop;Punk'),
    dict(id='geneeskunde', nl='Geneeskunde', en='Medicine', cat=[], rx=None, weg='',
         erbij=';'.join(l.split('|')[0].strip() for l in PACK if '|' in l) + ''';Canon van de geneeskunde;Antonijnse pest;Pest van Justinianus;Zwarte Dood;Spaanse griep;COVID-19-pandemie;Penicilline;Eerste vaccin;Pasteuriseren;Citrusvruchten tegen scheurbuik;Eerste harttransplantatie;Bril;Imhotep;Hippocrates van Kos;Muhammad ibn Zakarīya Rāzi;Abu al-Qasim al-Zahravi;Avicenna;Maimonides;Paracelsus;Andreas Vesalius;William Harvey;Edward Jenner;Claude Bernard;John Snow;Ignaz Semmelweis;Florence Nightingale;Rudolf Virchow;Louis Pasteur;Joseph Lister;Robert Koch;Santiago Ramón y Cajal;Sigmund Freud;Alexander Fleming;Jonas Salk;Margaret Sanger'''),
    dict(id='ruimtevaart', nl='Ruimtevaart', en='Spaceflight', cat=[], rx=None, weg='',
         erbij='The Blue Marble;Ruimtewedloop;Sergej Koroljov;Joeri Gagarin;Valentina Teresjkova;Neil Armstrong;Wernher von Braun;Robert Hutchings Goddard;Spoetnik;NASA;Apolloprogramma;Vostokprogramma;Maanlanding;Europese Ruimtevaartorganisatie;Voyagerprogramma;Mir;Roskosmos;Chinese ruimtevaartorganisatie;Internationaal ruimtestation ISS;James Webb-telescoop'),
    dict(id='sport', nl='Sport', en='Sports', cat=[],
         rx=r'olymp|voetball|football|tennis|\bbokser|\bboxer|atlet|athlete|schaatser|schaker|chess player|wielren|cyclist|basketball|cricket|honkbal|baseball|swimmer|golfer|golfster|coureur|turnster|gymnast|hockey|Elfsteden|sprint',
         weg='Bokseropstand;Marcel Duchamp;Aryabhata;Enzo Ferrari', erbij='Johnny Weissmuller;Sonja Henie'),
]
ok, out = {c[4]: c for c in D}, []
for t in THEMES:
    weg, qids, missing = set(t['weg'].split(';')), {}, []
    if t['rx']:
        for c in D:
            if re.search(t['rx'], ' '.join((c[4], c[5], c[7], c[8])), re.I) and c[4] not in weg and c[2] != 'periode' and (c[2] != 'personen' or t['id'] == 'sport'):
                qids[c[6]] = c[4]
    for n in t['erbij'].split(';'):
        if n in ok: qids[ok[n][6]] = n
        else: missing.append(n)
    for k in t['cat']:
        for q in CAT[k]: qids.setdefault(q, q)
    qids.pop('', None)
    out.append(dict(id=t['id'], nl=t['nl'], en=t['en'], q=list(qids)))
    print(t['id'], len(qids), 'niet op de kaart:', missing)
    if t['id'] in ('oorlogen', 'sport', 'muziek'): print('  ', '; '.join(v for v in qids.values() if not re.match(r'Q\d', v)))
open('_proef/thema-data.js', 'w').write('// Made by mkthema.py: trial labels, five themes.\nwindow.PROEF_THEMAS = ' + json.dumps(out, ensure_ascii=False) + ';\n')
