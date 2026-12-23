"""Build the editor's material atlas from a Java client JAR and its zh_cn.json."""

import argparse
import io
import json
import math
from functools import cache
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, ImageChops, ImageDraw

ROOT = 'assets/minecraft/'
SIZE = 96
COLUMNS = 32
NEAREST = Image.Resampling.NEAREST


def local(resource):
    return resource.removeprefix('minecraft:')


def tint(image, color):
    rgb = ((color >> 16) & 255, (color >> 8) & 255, color & 255)
    result = ImageChops.multiply(image, Image.new('RGBA', image.size, (*rgb, 255)))
    return result


def fit(image):
    box = image.getbbox()
    if not box:
        return image
    image = image.crop(box)
    scale = (SIZE * 7 / 8) / max(image.size)
    image = image.resize(tuple(max(1, round(n * scale)) for n in image.size), NEAREST)
    result = Image.new('RGBA', (SIZE, SIZE))
    result.alpha_composite(image, ((SIZE - image.width) // 2, (SIZE - image.height) // 2))
    return result


def project(x, y, z):
    scale = SIZE / 32
    return (16 + 0.80 * (x - z)) * scale, (18 - 0.98 * y + 0.41 * (x + z)) * scale


def paint_face(canvas, texture, corners):
    (ax, ay), (bx, by), (dx, dy) = corners
    ux, uy, vx, vy = bx - ax, by - ay, dx - ax, dy - ay
    area = ux * vy - vx * uy
    if abs(area) < 0.001:
        return
    u = texture.width / area
    v = texture.height / area
    coeffs = (u * vy, -u * vx, u * (vx * ay - vy * ax),
              -v * uy, v * ux, v * (uy * ax - ux * ay))
    canvas.alpha_composite(texture.transform(canvas.size, Image.Transform.AFFINE, coeffs, NEAREST))


class ClientAssets:
    def __init__(self, jar):
        self.jar = jar
        self.files = set(jar.namelist())

    def read(self, name):
        return json.loads(self.jar.read(ROOT + name))

    @cache
    def model(self, resource):
        path = 'models/' + local(resource) + '.json'
        model = self.read(path) if ROOT + path in self.files else {}
        parent = self.model(model['parent']) if 'parent' in model else {}
        return {**parent, **model, 'textures': {**parent.get('textures', {}), **model.get('textures', {})}}

    @cache
    def texture(self, resource, crop=None):
        path = 'textures/' + local(resource).removeprefix('textures/').removesuffix('.png') + '.png'
        if ROOT + path not in self.files:
            return None
        image = Image.open(io.BytesIO(self.jar.read(ROOT + path))).convert('RGBA')
        if crop:
            return image.crop(crop)
        if ROOT + path + '.mcmeta' in self.files and image.height > image.width:
            return image.crop((0, 0, image.width, image.width))
        return image

    def render_model(self, node):
        model = self.model(node['model'])
        textures = model['textures']
        colors = [item.get('value', item.get('default', -1)) for item in node.get('tints', [])]
        for index, item in enumerate(node.get('tints', [])):
            if local(item['type']) == 'grass':
                colors[index] = 0x80b54e

        def resolve(ref, index=-1):
            while True:
                if isinstance(ref, dict):
                    ref = ref['sprite']
                if not ref.startswith('#'):
                    break
                ref = textures.get(ref[1:], '')
            image = self.texture(ref) if ref else None
            return tint(image, colors[index]) if image and 0 <= index < len(colors) else image

        layers = [resolve('#' + key, int(key[5:])) for key in sorted(textures) if key.startswith('layer')]
        layers = [image for image in layers if image]
        if layers:
            size = max(image.width for image in layers), max(image.height for image in layers)
            result = Image.new('RGBA', size)
            for image in layers:
                result.alpha_composite(image.resize(size, NEAREST))
            return result

        result = Image.new('RGBA', (SIZE, SIZE))
        elements = model.get('elements', [])
        for element in sorted(elements, key=lambda e: sum(e['from']) + sum(e['to'])):
            x, y, z = element['from']
            X, Y, Z = element['to']
            # The camera sees the top and the positive X and Z faces.
            sides = {
                'east': (0.68, [(X, Y, Z), (X, Y, z), (X, y, Z)], (16-Z, 16-Y, 16-z, 16-y)),
                'south': (0.84, [(x, Y, Z), (X, Y, Z), (x, y, Z)], (x, 16-Y, X, 16-y)),
                'up': (1.0, [(x, Y, z), (X, Y, z), (x, Y, Z)], (x, z, X, Z)),
            }
            for side, (shade, corners, default_uv) in sides.items():
                face = element['faces'].get(side)
                if not face:
                    continue
                image = resolve(face['texture'], face.get('tintindex', -1))
                if not image:
                    continue
                uv = face.get('uv', default_uv)
                u, v, U, V = [n * dimension / 16 for n, dimension in zip(uv, image.size * 2)]
                crop = image.crop((min(u, U), min(v, V), max(u, U), max(v, V)))
                if u > U:
                    crop = crop.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                if v > V:
                    crop = crop.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
                if face.get('rotation'):
                    crop = crop.rotate(-face['rotation'], expand=True)
                if crop.width and crop.height:
                    brightness = round(255 * shade)
                    paint_face(result, tint(crop, brightness * 0x010101), [project(*p) for p in corners])
        if result.getbbox():
            return result
        # Thin or rotated models can use a representative texture.
        for key in [*filter(lambda key: key != 'particle', textures), 'particle']:
            if image := resolve('#' + key, 0):
                return image
        return None

    def render_special(self, node):
        kind = local(node['type'])
        resource = local(node.get('texture', ''))
        heads = {
            'creeper': 'creeper/creeper',
            'dragon': 'enderdragon/dragon',
            'piglin': 'piglin/piglin',
            'skeleton': 'skeleton/skeleton',
            'wither_skeleton': 'skeleton/wither_skeleton',
            'zombie': 'zombie/zombie',
        }
        if kind == 'head':
            path = heads[node['kind']]
            crop = (128, 46, 144, 62) if node['kind'] == 'dragon' else (8, 8, 16, 16)
            return self.texture('entity/' + path, crop)
        if kind == 'banner':
            fabric = self.texture('block/' + node['color'] + '_wool')
            banner = self.texture('entity/banner/banner_base', (0, 0, 22, 43))
            if fabric and banner:
                red, green, blue, _ = fabric.resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
                return tint(banner, (red << 16) | (green << 8) | blue)
            return banner
        paths = {
            'chest': ('entity/chest/' + resource, (14, 14, 28, 29)),
            'shulker_box': ('entity/shulker/' + resource, (0, 0, 16, 16)),
            'conduit': ('entity/conduit/break_particle', None),
            'copper_golem_statue': (resource, (8, 8, 16, 16)),
            'decorated_pot': ('entity/decorated_pot/decorated_pot_side', None),
            'player_head': ('entity/player/wide/steve', (8, 8, 16, 16)),
            'shield': ('entity/shield/shield_base_nopattern', (1, 1, 13, 23)),
            'trident': ('item/trident', None),
        }
        return self.texture(*paths[kind]) if kind in paths else None

    def render(self, node):
        kind = local(node.get('type', ''))
        if kind == 'model':
            return self.render_model(node)
        if kind == 'special':
            return self.render_special(node['model']) or self.render_model({'model': node['base']})
        # Choose the default unmodified item state, for example an undrawn bow.
        candidates = [node.get('fallback'), node.get('on_false'), node.get('on_true'), *node.get('models', [])]
        candidates += [entry['model'] for entry in node.get('cases', []) + node.get('entries', [])]
        for child in candidates:
            if child and (image := self.render(child)) and image.getbbox():
                return image
        return None

    def icon(self, name):
        definition = self.read(f'items/{name}.json')['model']
        for image in (self.render(definition), self.texture('item/' + name), self.texture('block/' + name)):
            if image and image.getbbox():
                return fit(image), True
        image = Image.new('RGBA', (SIZE, SIZE))
        inset = SIZE * 3 // 16
        ImageDraw.Draw(image).rectangle(
            (inset, inset, SIZE - inset - 1, SIZE - inset - 1),
            outline='#999999', width=SIZE // 16,
        )
        return image, False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('version')
    parser.add_argument('client', type=Path)
    parser.add_argument('zh_cn', type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parent.parent
    language = json.loads(args.zh_cn.read_text(encoding='utf-8-sig'))
    with ZipFile(args.client) as jar:
        assets = ClientAssets(jar)
        prefix = ROOT + 'items/'
        names = sorted(p[len(prefix):-5] for p in assets.files if p.startswith(prefix) and p.endswith('.json'))
        atlas = Image.new('RGBA', (SIZE * COLUMNS, SIZE * math.ceil(len(names) / COLUMNS)))
        translations = {}
        fallback = []
        for index, name in enumerate(names):
            label = language.get('item.minecraft.' + name) or language['block.minecraft.' + name]
            translations[name] = label
            icon, has_texture = assets.icon(name)
            if not has_texture:
                fallback.append(name)
            atlas.alpha_composite(icon, (index % COLUMNS * SIZE, index // COLUMNS * SIZE))
    atlas.save(root / f'public/image/materials-{args.version}.png', optimize=True)
    catalog = {'version': args.version, 'columns': COLUMNS, 'cellSize': SIZE, 'items': translations}
    (root / 'src/lib/minecraft-materials.json').write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2) + chr(10), encoding='utf-8', newline=chr(10),
    )
    print(f'{len(names)} mapped materials. Placeholder icons: {fallback}')


if __name__ == '__main__':
    main()
