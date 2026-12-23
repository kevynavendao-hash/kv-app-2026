import re, json, sys, os, glob
src = sys.argv[1]; out = sys.argv[2]
TIT = {}
chunks = []
pat = re.compile(r'^\s{0,24}(\d{1,2}(?:\.\d{1,2}){0,4})\.?\s{1,}(\S.*)$')
# Lo que se salta: el índice de contenidos (con puntos suspensivos) y el pie de cada página. El nombre del pliego en el
# pie va solo en su línea; dentro de un punto, «Pliego Técnico Normativo RIC N°05» es texto de la norma y se conserva.
skip = re.compile(r'\.{5,}|^\s*SEC - División de Ingeniería de Electricidad|^\s*SUPERINTENDENCIA DE ELECTRICIDAD Y COMBUSTIBLES – U.*\d\s*$|P\s?á\s?g\s?i\s?n\s?a\s*\d+\s*\|\s*\d|^\s*PLIEGO TÉCNICO NORMATIVO\b')
pie = re.compile(r'^\s*Pliego Técnico Normativo RIC N°\s?(\d+)(?: – \d{4})?\s*$')
# Una línea que empieza con número y minúscula suele ser una cita cortada («7.1. de este pliego»), salvo que siga la numeración
cita = re.compile(r'(de|del|y|al|a|e|o|será|serán|precedente)\b')
# «…cumpliendo el punto» al final de la línea anterior: el número que viene es el de la cita, no un punto nuevo
corte = re.compile(r'\b(el|del|al|los|la) (puntos?|secci[oó]n)\s*$')
def sigue(num, ant):
    n, a = num.split('.'), (ant or '').split('.')
    if len(n) < 3 or not a[0]:
        return False
    if n[-1] == '1' and n[:-1] == a:
        return True
    return len(a) >= len(n) and n[:-1] == a[:len(n) - 1] and int(n[-1]) == int(a[len(n) - 1]) + 1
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
                cut = cut + 1 if cut > 600 else txt.rfind(' ', 0, 1500) # sin partir palabras ni cifras
                chunks.append({'p': cur['p'], 'n': cur['n'], 'x': txt[:cut].strip()})
                txt = txt[cut:].strip()
            chunks.append({'p': cur['p'], 'n': cur['n'], 'x': txt})
    lineas = [l for l in open(f, encoding='utf-8', errors='ignore').read().replace('\f', '').split('\n') if l.strip()]
    for i, line in enumerate(lineas):
        if skip.search(line):
            continue
        m = pie.match(line)
        if m and code == f'RIC N°{int(m.group(1)):02d}' and any(skip.search(l) for l in lineas[max(i - 1, 0):i] + lineas[i + 1:i + 2]):
            continue
        m = pat.match(line)
        if m and not re.match(r'^\d+([.,]\d+)?\s+(mm|m|A|V|kW|W|kVA|MVA|MW|%|°C|ºC)\b', line.strip()):
            num = m.group(1)
            rest = m.group(2)
            # evitar filas de tablas numéricas
            if re.fullmatch(r'[\d\s,.\-–/a-zA-Z]{0,20}', rest) and not re.search(r'[A-Za-zÁÉÍÓÚÑáéíóúñ]{4,}', rest):
                cur['t'].append(line); continue
            # un título empieza con mayúscula; "5 segundos", "30 1 1 1" o "cm2 libres" son texto o tablas
            if not re.match(r'[A-ZÁÉÍÓÚÑ¿“"(]', rest) and (cita.match(rest) or not sigue(num, cur['n'])):
                cur['t'].append(line); continue
            if cur['t'] and corte.search(cur['t'][-1]):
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
