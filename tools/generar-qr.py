#!/usr/bin/env python3
"""
Genera los códigos QR de Vicunia para los carteles de tiendas y puestos.

Uso:
    python3 tools/generar-qr.py [URL_BASE]

Por defecto usa https://vicuniacax.com. Cuando la web esté publicada en otro
dominio, pasa la URL base como argumento y vuelve a ejecutar el script:

    python3 tools/generar-qr.py https://tudominio.com

Requisitos: pip install qrcode pillow
Salida: landing-nueva/assets/qr/qr-<linea>.png
"""
import os
import sys

import qrcode
from qrcode.constants import ERROR_CORRECT_M

BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://vicuniacax.com").rstrip("/")
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESTINO = os.path.join(RAIZ, "landing-nueva", "assets", "qr")

# línea -> texto del cartel y ruta viva en landing-nueva/
CARTELES = {
    "portada": ("Conoce VICUNIA Cajamarca", ""),
    "souvenirs": ("Souvenirs de bautizo, cumpleaños y eventos", "souvenirs"),
    "clicker": ("Diseña tu propio Clicker 3D", "clicker"),
    "personalizar": ("Estudio de Nombres 3D (lápiz, llavero y esfera)", "personalizar"),
    "catalogo": ("Ver el catálogo completo", "#catalogo"),
    "empresas": ("Lotes y merchandising para empresas", "#empresas"),
}


def main() -> None:
    os.makedirs(DESTINO, exist_ok=True)
    for linea, (_, ruta) in CARTELES.items():
        if not ruta:
            url = f"{BASE}/"
        elif ruta.startswith("#"):
            url = f"{BASE}/{ruta}"
        else:
            url = f"{BASE}/{ruta}"
        qr = qrcode.QRCode(
            version=None,
            error_correction=ERROR_CORRECT_M,
            box_size=12,
            border=2,
        )
        qr.add_data(url)
        qr.make(fit=True)
        imagen = qr.make_image(fill_color="#222446", back_color="#FFFFFF").convert("RGB")
        ruta_png = os.path.join(DESTINO, f"qr-{linea}.png")
        imagen.save(ruta_png, "PNG", optimize=True)
        print(f"{ruta_png}  ->  {url}")


if __name__ == "__main__":
    main()
