#!/usr/bin/env python3
"""Image/text/edge fixtures -> audit/fixtures/."""
import os
from PIL import Image, ImageDraw

F = '/home/z/my-project/audit/fixtures'
os.makedirs(F, exist_ok=True)
img = Image.new('RGB', (800, 600), (200, 60, 60))
d = ImageDraw.Draw(img)
d.rectangle([50, 50, 750, 550], outline=(255, 255, 255), width=8)
d.text((100, 280), 'SAMPLE 800x600', fill=(255, 255, 255))
img.save(f'{F}/img-small.jpg', quality=85)
big = Image.new('RGB', (4000, 3000), (60, 120, 200))
d = ImageDraw.Draw(big)
for i in range(0, 4000, 200): d.line([(i, 0), (i, 3000)], fill=(255, 255, 255), width=3)
d.text((200, 1400), '12MP EXIF-ROTATED FIXTURE', fill=(255, 255, 0))
exif = Image.Exif(); exif[274] = 6
big.save(f'{F}/img-12mp-exif-rot.jpg', quality=80, exif=exif)
t = Image.new('RGBA', (600, 600), (0, 0, 0, 0))
d = ImageDraw.Draw(t)
d.ellipse([100, 100, 500, 500], fill=(0, 150, 80, 128), outline=(0, 0, 0, 255), width=6)
t.save(f'{F}/img-transparent.png')
img.save(f'{F}/img-small.webp', quality=80)
Image.new('RGB', (10, 10), (0, 0, 0)).save(f'{F}/img-tiny.png')
open(f'{F}/empty.pdf', 'wb').close(); open(f'{F}/empty.png', 'wb').close()
open(f'{F}/fake-pdf.txt', 'w').write('this is not a pdf, just text pretending')
open(f'{F}/wrong-type.jpg', 'w').write('not an image at all, plain text')
open(f'{F}/' + 'a' * 190 + '.pdf', 'wb').write(b'%PDF-1.4 minimal placeholder')
words = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua '
open(f'{F}/long-text.txt', 'w').write(words * 400)
open(f'{F}/word-60chars.txt', 'w').write('a' * 80 + '\n' + 'SUPERCALIFRAGILISTICEXPIALICIOUS' * 3)
open(f'{F}/emoji-rtl.txt', 'w').write('مرحبا بالعالم — Hello — 你好 — 🎉🚀📊 — עברית טקסט\n' * 5)
print('fixtures:', len(os.listdir(F)))
