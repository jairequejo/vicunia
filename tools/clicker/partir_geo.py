"""Parte la malla del clicker (clicker-geo.bin, salida de clickers-vicunia/oficial.py):
comun.bin trae teclas, letras y dibujos; bN.bin solo la base de N teclas.
Así el cliente baja una base y no las diez. Uso: python3 tools/clicker/partir_geo.py"""
import json, re, zlib
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
WEB = RAIZ / "landing-nueva"
crudo = zlib.decompress((Path(__file__).parent / "clicker-geo.bin").read_bytes())
man = json.loads(re.search(r"MAN = (\{.*?\});", (WEB / "js/clicker/geo-manifest.js").read_text("utf8")).group(1))
largo = lambda v, t: v * 6 + t * 6
bases = {k: v for k, v in man.items() if k.startswith("b:")}
inicio = min(o for o, _, _ in bases.values()) if bases["b:1"][0] else None
if inicio is None:
    raise SystemExit("El manifiesto ya está partido: usa el que genera oficial.py")
salida = WEB / "vendor/clicker"
salida.mkdir(parents=True, exist_ok=True)
(salida / "comun.bin").write_bytes(zlib.compress(crudo[:inicio], 9))
for k, (o, v, t) in bases.items():
    (salida / f"b{k[2:]}.bin").write_bytes(zlib.compress(crudo[o:o + largo(v, t)], 9))
    man[k] = [0, v, t]
f = WEB / "js/clicker/geo-manifest.js"
f.write_text(re.sub(r"MAN = \{.*?\};", lambda _: "MAN = " + json.dumps(man, ensure_ascii=False, separators=(",", ":")) + ";", f.read_text("utf8")), "utf8", newline="\n")
print({p.name: p.stat().st_size for p in sorted(salida.iterdir())})
