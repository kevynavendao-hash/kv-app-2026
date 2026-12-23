# Arma normas-extra.json para el buscador: pliegos RPTD (DS 109), Norma Técnica de conexión y
# operación de equipamientos de generación (net billing, 2019) y Guía de buenas y malas prácticas FV.
# También la ITG RIC N°9.1/2021 (FV aisladas) y la guía "Sistemas de almacenamiento con energía solar FV en Chile" (GIZ, 2020).
# Uso: python3 tools/indexar-extra.py <carpeta con RPTD-NN.txt, nt.txt y guia-fv.txt> normas-extra.json
# Los .txt de RPTD y de la guía salen de "pdftotext -layout"; nt.txt de "pdftotext" sin -layout.
import re, json, sys, os, glob

src, out = sys.argv[1], sys.argv[2]
TIT = {}
chunks = []
pat = re.compile(r'^\s{0,24}(\d{1,2}(?:\.\d{1,2}){0,4})\.?\s{1,}(\S.*)$')
skip = re.compile(r'\.{5,}|\t{2,}|^\s*Pliego Técnico (Normativo )?R(IC|PTD) N°\s?\d+\s*$|SEC - División|^\s*SUPERINTENDENCIA DE ELECTRICIDAD Y COMBUSTIBLES – Unidad de .*\d\s*$|P\s?á\s?g\s?i\s?n\s?a\s*\d|^\s*—–——–\s*$|^\s*\d{1,3}\s*$', re.I)


def agregar(code, n, partes):
    txt = re.sub(r'\s+', ' ', ' '.join(partes).replace('', '•').replace('', '•')).strip()
    if len(txt) <= 40:
        return
    while len(txt) > 1600:
        cut = txt.rfind('. ', 0, 1500)
        cut = cut + 1 if cut > 600 else txt.rfind(' ', 0, 1500)  # sin partir palabras ni cifras
        chunks.append({'p': code, 'n': n, 'x': txt[:cut].strip()})
        txt = txt[cut:].strip()
    chunks.append({'p': code, 'n': n, 'x': txt})


# En la guía de almacenamiento los títulos llevan el número al final: "LA BATERÍA      3.1"
alt = re.compile(r'^\s*([A-ZÁÉÍÓÚÑ0-9][A-ZÁÉÍÓÚÑ0-9 :,()\-/]{3,90}?)\s{3,}(\d(?:\.\d{1,2}){1,3})\s*$')


def por_numeros(f, code, desde=0, titulo_al_final=False):
    cur = {'n': '', 't': []}
    for i, line in enumerate(open(f, encoding='utf-8', errors='ignore')):
        if i < desde:
            continue
        line = line.rstrip('\n')
        if skip.search(line) or not line.strip():
            continue
        if titulo_al_final:
            ma = alt.match(line)
            if ma:
                agregar(code, cur['n'], cur['t'])
                cur = {'n': ma.group(2), 't': [ma.group(1).capitalize() + ':']}
                continue
        m = pat.match(line)
        if m and not re.match(r'^\d+([.,]\d+)?\s+(mm|m|A|V|kV|kW|W|kVA|MVA|MW|%|°C|ºC)\b', line.strip()):
            num, rest = m.group(1), m.group(2)
            if re.fullmatch(r'[\d\s,.\-–/a-zA-Z]{0,20}', rest) and not re.search(r'[A-Za-zÁÉÍÓÚÑáéíóúñ]{4,}', rest):
                cur['t'].append(line); continue
            if not re.match(r'[A-ZÁÉÍÓÚÑ¿“"(]', rest):
                cur['t'].append(line); continue
            agregar(code, cur['n'], cur['t'])
            cur = {'n': num, 't': [rest]}
        else:
            cur['t'].append(line)
    agregar(code, cur['n'], cur['t'])


# Pliegos RPTD
for f in sorted(glob.glob(os.path.join(src, 'RPTD-*.txt'))):
    num = int(re.search(r'RPTD-(\d+)', f).group(1))
    code = f'RPTD N°{num:02d}'
    texto = open(f, encoding='utf-8', errors='ignore').read()
    m = re.search(r'MATERIA\s*:\s*(.+?)(?:\n\s*\n|FUENTE)', texto, re.S)
    TIT[code] = re.sub(r'\s+', ' ', m.group(1)).strip(' .').capitalize() if m else f'Pliego RPTD {num}'
    por_numeros(f, code)

# Norma técnica net billing: los artículos no traen número en el PDF; se separa por los títulos del índice
nt = os.path.join(src, 'nt.txt')
if os.path.exists(nt):
    code = 'NT Net Billing'
    TIT[code] = 'Norma técnica de conexión y operación de equipamientos de generación en BT (2019)'
    lineas = [l.strip() for l in open(nt, encoding='utf-8', errors='ignore')]
    idx = set()
    for l in lineas[:60]:
        m = re.match(r'^(.+?)\s*\.{3,}\s*\d+$', l)
        if m:
            idx.add(m.group(1).strip().lower())
    extra = {'generalidades', 'alcances', 'normas asociadas', 'definiciones', 'abreviaciones', 'protección ri', 'interruptor de acoplamiento'}
    heads = idx | extra
    cur = {'n': 'Generalidades', 't': []}
    empezado = False
    for l in lineas:
        if not empezado:
            if l.upper() == 'TERMINOLOGÍA Y ALCANCES':
                empezado = True
            continue
        if not l or skip.search(l):
            continue
        if l.lower() in heads and len(l) < 90:
            agregar(code, cur['n'], cur['t'])
            cur = {'n': l[0].upper() + l[1:].lower() if l.isupper() else l, 't': []}
        else:
            cur['t'].append(l)
    agregar(code, cur['n'], cur['t'])

# Guía de buenas y malas prácticas FV (Ministerio de Energía y SEC)
g = os.path.join(src, 'guia-fv.txt')
if os.path.exists(g):
    code = 'Guía FV SEC'
    TIT[code] = 'Guía de buenas y malas prácticas de instalaciones fotovoltaicas sobre techos (anexo checklist TE4)'
    por_numeros(g, code)

# ITG RIC N°9.1/2021: sistemas fotovoltaicos aislados de la red
itg = os.path.join(src, 'itg-9.1.txt')
if os.path.exists(itg):
    code = 'ITG RIC N°9.1'
    TIT[code] = 'Instalaciones fotovoltaicas aisladas de la red de distribución (off-grid, 2021)'
    por_numeros(itg, code)

# Guía de almacenamiento con energía solar FV (GIZ, Ministerio de Energía y SEC, 2020); se salta el índice
alm = os.path.join(src, 'guia-almacenamiento.txt')
if os.path.exists(alm):
    code = 'Guía almacenamiento'
    TIT[code] = 'Sistemas de almacenamiento con energía solar fotovoltaica en Chile (GIZ, Ministerio de Energía y SEC, 2020)'
    por_numeros(alm, code, desde=260, titulo_al_final=True)

chunks = [c for c in chunks if c['n'] and c['n'] != '0']  # portadas e índices sin número
for c in chunks:
    if c['p'] == 'Guía FV SEC':  # quita los números de página del índice de prácticas
        c['x'] = re.sub(r' \d{1,2} (?=[a-z]\. )', ' ', re.sub(r'^([^.]{3,60}?) \d{1,2} (?=a\. )', r'\1: ', c['x']))
json.dump({'titulos': TIT, 'chunks': chunks}, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(chunks), os.path.getsize(out))
from collections import Counter
print(Counter(c['p'] for c in chunks))
