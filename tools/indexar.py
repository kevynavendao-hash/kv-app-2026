import re, json, sys, os, glob
src = sys.argv[1]; out = sys.argv[2]
TIT = {}
chunks = []
pat = re.compile(r'^\s{0,24}(\d{1,2}(?:\.\d{1,2}){0,4})\.?\s{1,}(\S.*)$')
skip = re.compile(r'\.{5,}|Pliego Técnico Normativo|SEC - División|P\s?á\s?g\s?i\s?n\s?a|Página\s*\d', re.I)
for f in sorted(glob.glob(os.path.join(src, '*.txt'))):
    base = os.path.basename(f)[:-4]
    m = re.match(r'(RIC|RGR)-N-?0?(\d+)', base)
    code = f"{m.group(1)} N°{int(m.group(2)):02d}" if m else base
    titulo = re.sub(r'^(RIC|RGR)-N-?\d+-?', '', base).replace('-', ' ')
    titulo = re.sub(r'\s*(V1\.1|1\d{5}|0\d{5}|Version 2024|2021)\s*.*$', '', titulo).strip()
    TIT[code] = titulo
    cur = {'p': code, 'n': '', 't': []}
    last_num = None
    def flush():
        txt = re.sub(r'\s+', ' ', ' '.join(cur['t']).replace('\uf0b7', '•').replace('\uf0a7', '•').replace('Él es quema', 'El esquema')).strip()
        if len(txt) > 40:
            # dividir textos largos
            while len(txt) > 1600:
                cut = txt.rfind('. ', 0, 1500)
                cut = cut + 1 if cut > 600 else 1500
                chunks.append({'p': cur['p'], 'n': cur['n'], 'x': txt[:cut].strip()})
                txt = txt[cut:].strip()
            chunks.append({'p': cur['p'], 'n': cur['n'], 'x': txt})
    for line in open(f, encoding='utf-8', errors='ignore'):
        line = line.rstrip('\n')
        if skip.search(line) or not line.strip():
            continue
        m = pat.match(line)
        if m and not re.match(r'^\d+([.,]\d+)?\s+(mm|m|A|V|kW|W|%|°C|ºC)\b', line.strip()):
            num = m.group(1)
            rest = m.group(2)
            # evitar filas de tablas numéricas
            if re.fullmatch(r'[\d\s,.\-–/a-zA-Z]{0,20}', rest) and not re.search(r'[A-Za-zÁÉÍÓÚÑáéíóúñ]{4,}', rest):
                cur['t'].append(line); continue
            # un título empieza con mayúscula; "5 segundos", "30 1 1 1" o "cm2 libres" son texto o tablas
            if not re.match(r'[A-ZÁÉÍÓÚÑ¿“"(]', rest):
                cur['t'].append(line); continue
            flush()
            cur = {'p': code, 'n': num, 't': [rest]}
        else:
            cur['t'].append(line)
    flush()
TIT['RGR N°01'] = 'Comunicación de energización de generadoras residenciales y almacenamiento (TE4)'
TIT['RGR N°02'] = 'Instalaciones fotovoltaicas conectadas a redes de distribución'
TIT['RGR N°03'] = 'Instalaciones de generación eólica conectadas a redes de distribución'
TIT['RGR N°04'] = 'Centrales hidroeléctricas conectadas a redes de distribución'
TIT['RGR N°05'] = 'Cogeneración eficiente conectada a redes de distribución'
TIT['RGR N°06'] = 'Sistemas de almacenamiento de energía con baterías'
TIT['RIC N°15'] = 'Infraestructura para la recarga de vehículos eléctricos'
TIT['RIC N°02'] = 'Tableros eléctricos'
json.dump({'titulos': TIT, 'chunks': chunks}, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(chunks), os.path.getsize(out))
