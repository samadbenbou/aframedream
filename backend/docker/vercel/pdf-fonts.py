"""Makes the Madani Arabic fonts of the PDFs from the web fonts in resources/fonts/madani-arabic.

mPDF needs one .ttf per weight; the web fonts are split in a Latin and an Arabic part.
Usage: python3 pdf-fonts.py <folder of the .woff2 files> <output folder>
"""
import os
import sys

from fontTools.merge import Merger

source, target = sys.argv[1:3]
os.makedirs(target, exist_ok=True)
for weight in ("Regular", "Bold"):
    font = Merger().merge([f"{source}/MadaniArabic-{weight}-{part}.woff2" for part in ("latin", "arabic")])
    font.flavor = None
    font.save(f"{target}/MadaniArabic-{weight}.ttf")
