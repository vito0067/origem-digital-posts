# Folha de conferência: todas as cenas (Reel) ou todos os cartões (carrossel) lado a lado.
import glob, os, re, sys
from PIL import Image
pasta = sys.argv[1]
fs = glob.glob(os.path.join(pasta, "cena-*.jpg")) or glob.glob(os.path.join(pasta, "slide-*.jpg"))
if not fs:
    sys.exit("sem imagens em " + pasta)
fs.sort(key=lambda f: int(re.findall(r"(\d+)\.jpg$", f)[0]))
alt = 480 if "cena-" in os.path.basename(fs[0]) else 338
folha = Image.new("RGB", (280 * len(fs), alt), "white")
for k, f in enumerate(fs):
    folha.paste(Image.open(f).convert("RGB").resize((270, alt)), (k * 280, 0))
folha.save(os.path.join(pasta, "folha.jpg"), quality=85)
