"""
Desenha a marca da Vitrine e gera os ícones, a imagem da abertura e os ícones da loja.

Uso (na pasta do projeto, com Pillow instalado: python -m pip install pillow):
    python scripts/gerar-icones.py [pasta com clipik.png e pulso-icon.png]

A marca são quatro quadrados arredondados (uma grade de apps), brancos e com brilho suave,
sobre o degradê da loja: o azul do Pulso indo para o violeta (#2386F0 → #7A5CF5).
"""

import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent
IMAGENS = RAIZ / 'assets' / 'images'
APPS = RAIZ / 'assets' / 'apps'
LOJA = RAIZ / 'catalogo' / 'icones'
AZUL = (35, 134, 240)
VIOLETA = (122, 92, 245)
ESCALA = 4


def degrade(lado, topo=AZUL, base=VIOLETA):
    """Degradê na diagonal (de cima à esquerda para baixo à direita)."""
    pequeno = 64
    img = Image.new('RGB', (pequeno, pequeno))
    for y in range(pequeno):
        for x in range(pequeno):
            t = (x * 0.35 + y) / (pequeno * 1.35)
            img.putpixel((x, y), tuple(round(a + (b - a) * t) for a, b in zip(topo, base)))
    return img.resize((lado, lado), Image.BICUBIC)


def mascara_grade(lado, area):
    """Máscara (L) da grade 2×2 ocupando `area` (fração do lado), centrada."""
    g = lado * ESCALA
    m = Image.new('L', (g, g), 0)
    d = ImageDraw.Draw(m)
    total = g * area
    vao = total * 0.14
    q = (total - vao) / 2
    raio = q * 0.32
    x0 = (g - total) / 2
    for linha in range(2):
        for coluna in range(2):
            x = x0 + coluna * (q + vao)
            y = x0 + linha * (q + vao)
            d.rounded_rectangle((x, y, x + q, y + q), radius=raio, fill=255)
    return m.resize((lado, lado), Image.LANCZOS)


def marca(lado, area, brilho=True):
    """Grade branca com leve degradê azulado e um halo suave atrás, em fundo transparente."""
    m = mascara_grade(lado, area)
    cor = Image.new('RGBA', (lado, lado))
    # branco em cima, um toque azulado embaixo (vidro)
    for y in range(lado):
        t = y / max(1, lado - 1)
        c = tuple(round(255 + (v - 255) * t * 0.5) for v in (226, 236, 255))
        ImageDraw.Draw(cor).line([(0, y), (lado, y)], fill=c + (255,))
    # o quadrado de cima à direita fica translúcido, como uma vitrine de vidro
    alfa = m.copy()
    tr = Image.new('L', (lado, lado), 0)
    meio = lado // 2
    tr.paste(m.crop((meio, 0, lado, meio)), (meio, 0))
    alfa = ImageChops.subtract(alfa, tr.point(lambda v: v * 0.45))
    cor.putalpha(alfa)
    if not brilho:
        return cor
    halo = Image.new('RGBA', (lado, lado), (255, 255, 255, 0))
    halo.putalpha(m.filter(ImageFilter.GaussianBlur(lado * 0.04)).point(lambda v: v * 0.35))
    return Image.alpha_composite(halo, cor)


def icone_vitrine(lado, area=0.5):
    fundo = degrade(lado).convert('RGBA')
    return Image.alpha_composite(fundo, marca(lado, area))


def icone_em_fundo(logo: Image.Image, lado, area, fundo=(255, 255, 255)):
    """Logo centrado num quadrado de cor (os cantos a loja arredonda na tela)."""
    base = Image.new('RGBA', (lado, lado), fundo + (255,))
    logo = logo.convert('RGBA')
    logo.thumbnail((int(lado * area), int(lado * area)), Image.LANCZOS)
    base.alpha_composite(logo, ((lado - logo.width) // 2, (lado - logo.height) // 2))
    return base


def main():
    IMAGENS.mkdir(parents=True, exist_ok=True)
    APPS.mkdir(parents=True, exist_ok=True)
    LOJA.mkdir(parents=True, exist_ok=True)

    # Ícone do app (iOS/web) e ícone adaptativo do Android (zona segura de 66%)
    icone_vitrine(1024).convert('RGB').save(IMAGENS / 'icon.png')
    degrade(1024).save(IMAGENS / 'android-icon-background.png')
    marca(1024, 0.36).save(IMAGENS / 'android-icon-foreground.png')
    mono = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
    mono.putalpha(mascara_grade(1024, 0.36))
    mono.save(IMAGENS / 'android-icon-monochrome.png')
    # Abertura: só a marca, branca, sobre o azul (o fundo vem do app.json)
    marca(456, 0.84).save(IMAGENS / 'splash-icon.png')
    marca(228, 0.84).save(IMAGENS / 'vitrine-marca.png')
    icone_vitrine(48).convert('RGB').save(IMAGENS / 'favicon.png')

    # Ícones da loja (512 px, quadrados; a Vitrine arredonda os cantos)
    loja = icone_vitrine(512).convert('RGB')
    origem = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    icones = {'vitrine': loja}
    if origem:
        clipik = Image.open(origem / 'clipik.png')
        icones['clipik'] = icone_em_fundo(clipik, 512, 0.62).convert('RGB')
        icones['pulso'] = Image.open(origem / 'pulso-icon.png').convert('RGB').resize((512, 512), Image.LANCZOS)
    for nome, img in icones.items():
        img.save(LOJA / f'{nome}.png', optimize=True)
        img.resize((256, 256), Image.LANCZOS).save(APPS / f'{nome}.png', optimize=True)
    print('Ícones gerados:', ', '.join(icones))


if __name__ == '__main__':
    main()
