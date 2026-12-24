"""Models Furrow's farm and writes it as faces and lines for the home page.

Run:  blender -b --factory-startup --python art/farm.py
Out:  site/img/farm.bin  (4-byte header length, JSON header, then 16-bit whole numbers)

One block of land, in metres. x is across the furrows, y runs along them, z is up.
Groups 0 to 5 are the six checks in order, 6 is the farm itself, 7 is the block of land.
"""
import json
import math
import struct
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

OUT = Path(__file__).resolve().parent.parent / "site" / "img" / "farm.bin"
SCALE = 500  # 2 mm steps
STOPS = [5, 10.5, 16, 21.5, 27, 32.5]
faces, lines = [], []  # (group, three points) and (group, two points)


def put(bm, group, at=(0, 0, 0), turn=0.0, sharp=25):
    """Adds a mesh to the drawing. An edge becomes a line where the surface bends by more than `sharp` degrees."""
    m = Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(turn), 4, "Z")
    bm.transform(m)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for e in bm.edges:
        if len(e.link_faces) != 2 or e.calc_face_angle(0) > math.radians(sharp):
            lines.append((group, [v.co.copy() for v in e.verts]))
    bmesh.ops.triangulate(bm, faces=bm.faces)
    faces.extend((group, [v.co.copy() for v in f.verts]) for f in bm.faces)
    bm.free()


def stroke(points, group, at=(0, 0, 0), turn=0.0):
    m = Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(turn), 4, "Z")
    p = [m @ Vector(q) for q in points]
    lines.extend((group, [a, b]) for a, b in zip(p, p[1:]))


def box(size, at=(0, 0, 0), tilt=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    r = Matrix.Rotation(math.radians(tilt[2]), 4, "Z") @ Matrix.Rotation(math.radians(tilt[1]), 4, "Y") @ Matrix.Rotation(math.radians(tilt[0]), 4, "X")
    bm.transform(Matrix.Translation(Vector(at)) @ r @ Matrix.Diagonal((*size, 1)))
    return bm


def turned(profile, n=12, at=(0, 0, 0)):
    """A solid of revolution from (radius, height) pairs."""
    bm = bmesh.new()
    rings = []
    for radius, z in profile:
        if radius == 0:
            rings.append([bm.verts.new((at[0], at[1], at[2] + z))])
        else:
            rings.append([bm.verts.new((at[0] + radius * math.cos(i * math.tau / n), at[1] + radius * math.sin(i * math.tau / n), at[2] + z)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            bm.faces.new(list(dict.fromkeys(q)))
    return bm


def ring(radius, tube, n=28, k=6):
    """A ring standing upright, facing along y."""
    bm = bmesh.new()
    v = [[bm.verts.new(((radius + tube * math.cos(b)) * math.cos(a), tube * math.sin(b), (radius + tube * math.cos(b)) * math.sin(a)))
          for b in (j * math.tau / k for j in range(k))] for a in (i * math.tau / n for i in range(n))]
    for i in range(n):
        for j in range(k):
            bm.faces.new([v[i][j], v[(i + 1) % n][j], v[(i + 1) % n][(j + 1) % k], v[i][(j + 1) % k]])
    return bm


def leaf(length, width, rise, droop, turn=0, at=(0, 0, 0), n=7):
    """A blade that rises, then bends over. Two strips, so the middle vein is a line."""
    bm = bmesh.new()
    rows = []
    for i in range(n + 1):
        t = i / n
        half = width * math.sin(math.pi * min(1, 0.12 + t * 0.88)) * (1 - 0.25 * t)
        c = Vector((length * t, 0, rise * t - droop * t * t))
        rows.append([bm.verts.new(c + Vector((0, s * half, abs(s) * half * 0.35))) for s in (-1, 0, 1)])
    for a, b in zip(rows, rows[1:]):
        for j in (0, 1):
            bm.faces.new([a[j], a[j + 1], b[j + 1], b[j]])
    bm.transform(Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(turn), 4, "Z"))
    return bm


def union(parts):
    """Joins overlapping solids into one, so no line shows inside."""
    objects = []
    for bm in parts:
        mesh = bpy.data.meshes.new("part")
        bm.to_mesh(mesh)
        bm.free()
        o = bpy.data.objects.new("part", mesh)
        bpy.context.scene.collection.objects.link(o)
        objects.append(o)
    base = objects[0]
    for o in objects[1:]:
        mod = base.modifiers.new("join", "BOOLEAN")
        mod.operation, mod.object, mod.solver = "UNION", o, "EXACT"
    done = bmesh.new()
    done.from_object(base, bpy.context.evaluated_depsgraph_get())
    for o in objects:
        bpy.data.objects.remove(o)
    return done


def ball(radius, at, squash=1.0):
    """One clump of leaves: a rough ball, so it reads as a tree and not as a dome."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=radius)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(24), verts=bm.verts, edges=bm.edges)
    bm.transform(Matrix.Translation(Vector(at)) @ Matrix.Diagonal((1, 1, squash, 1)))
    return bm


def sprout(group, at, height, pairs, size=1.0):
    put(turned([(0.035 * size, 0), (0.02 * size, height)], 5, at), group, sharp=40)
    for i in range(pairs):
        z = height * (0.45 + 0.55 * (i + 1) / pairs)
        reach = size * (0.62 - 0.12 * i)
        for side in (0, 180):
            put(leaf(reach, 0.15 * size, 0.42 * size, 0.38 * size, side + i * 70 + 20, (at[0], at[1], at[2] + z - 0.02)), group, sharp=20)


# The six checks. Each stands beside the furrow, about as tall as a person.
def your_field(g, at):
    x, y, z = at
    put(box((0.1, 0.1, 1.9), (x - 0.05, y, 0.95)), g)
    put(box((1.5, 0.08, 0.95), (x - 0.05, y - 0.16, 1.6)), g)
    for row in range(3):  # a season's days on the board
        stroke([(x - 0.65, y - 0.21, 1.85 - row * 0.25), (x + 0.55, y - 0.21, 1.85 - row * 0.25)], g)
        for k in range(6 if row < 2 else 3):
            cx = x - 0.62 + k * 0.23
            stroke([(cx + 0.045 * math.cos(a * math.tau / 8), y - 0.21, 1.85 - row * 0.25 + 0.045 * math.sin(a * math.tau / 8)) for a in range(9)], g)
    sprout(g, (x - 1.0, y - 0.75, 0), 0.32, 1, 0.7)
    sprout(g, (x - 0.1, y - 0.85, 0), 0.6, 2, 0.95)
    sprout(g, (x + 0.95, y - 0.7, 0), 1.0, 3, 1.15)


def the_signs(g, at):
    x, y, _ = at
    # The blade stands on edge, facing the reader, so its spots can be seen.
    def spine(t):
        return Vector((x - 1.35 + 2.7 * t, y, 0.2 + 1.95 * t - 0.55 * t * t))
    big, rows, n = bmesh.new(), [], 16
    for i in range(n + 1):
        t = i / n
        half = 0.34 * math.sin(math.pi * min(1, 0.1 + t * 0.9)) ** 0.8 * (1 - 0.3 * t) + 0.004
        rows.append([big.verts.new(spine(t) + Vector((-0.45 * s, -0.1 * abs(s), 0.85 * s)) * half) for s in (-1, 0, 1)])
    for a, b in zip(rows, rows[1:]):
        for k in (0, 1):
            big.faces.new([a[k], b[k], b[k + 1], a[k + 1]])
    put(big, g, sharp=8)
    for t, s, off in ((0.3, 0.8, 0.09), (0.44, 1.0, -0.1), (0.58, 1.35, 0.06), (0.68, 1.0, -0.09), (0.8, 0.7, 0.03)):  # spots pointed at both ends, as leaf blast looks
        along = (spine(t + 0.02) - spine(t - 0.02)).normalized()
        across = Vector((-0.45, 0, 0.85)).normalized()
        c = spine(t) + across * off + Vector((0, -0.07, 0))
        for size in (1, 0.45):
            stroke([c + along * (0.17 * s * size * math.cos(a)) + across * (0.075 * s * size * math.sin(a) * abs(math.sin(a))) for a in (k * math.tau / 16 for k in range(17))], g)
    glass = ring(0.62, 0.055)
    glass.transform(Matrix.Translation((x + 0.3, y - 0.75, 1.28)))
    put(glass, g, sharp=50)
    handle = turned([(0, 0), (0.07, 0), (0.085, 0.75), (0, 0.8)], 8)
    handle.transform(Matrix.Translation((x + 0.72, y - 0.75, 0.82)) @ Matrix.Rotation(math.radians(135), 4, "Y"))
    put(handle, g, sharp=40)


def the_rain(g, at):
    x, y, _ = at
    puffs = [(-0.78, 2.02, 0.3), (-0.3, 2.24, 0.42), (0.32, 2.16, 0.38), (0.8, 2.0, 0.28)]
    def top(u):  # the cloud's upper edge: the highest puff at this point
        return max([cz + math.sqrt(r * r - (u - cx) ** 2) for cx, cz, r in puffs if abs(u - cx) < r] + [1.74])
    edge = [(-1.08 + 2.16 * i / 54, top(-1.08 + 2.16 * i / 54)) for i in range(55)] + [(1.02, 1.74), (-1.02, 1.74)]
    cloud = bmesh.new()
    front, rear = ([cloud.verts.new((x + u, y + d, z)) for u, z in edge] for d in (-0.22, 0.22))
    cloud.faces.new(front)
    cloud.faces.new(rear[::-1])
    for k in range(len(edge)):
        m = (k + 1) % len(edge)
        cloud.faces.new([front[k], rear[k], rear[m], front[m]])
    put(cloud, g, sharp=38)
    for i in range(16):
        px, py = x - 0.95 + (i * 0.618 % 1) * 1.9, y - 0.35 + (i * 0.381 % 1) * 0.7
        top = 1.62 - (i * 0.27 % 1) * 0.45
        stroke([(px, py, top), (px - 0.05, py, top - 0.3)], g)
    put(turned([(0, 0.02), (0.2, 0.02), (0.2, 0.78), (0.31, 0.94), (0.28, 0.94), (0.17, 0.78), (0.17, 0.4), (0, 0.4)], 14, (x, y - 0.2, 0)), g, sharp=30)
    for k in range(6):
        stroke([(x - 0.12, y - 0.375, 0.14 + k * 0.1), (x + (0.06 if k % 2 else 0.0), y - 0.405, 0.14 + k * 0.1)], g)


def the_label(g, at):
    x, y, _ = at
    put(turned([(0, 0), (0.5, 0), (0.54, 0.06), (0.54, 1.15), (0.42, 1.38), (0.17, 1.5), (0.17, 1.62)], 16, at), g, sharp=28)
    put(turned([(0, 1.6), (0.23, 1.6), (0.23, 1.86), (0, 1.86)], 12, at), g, sharp=28)
    def on(a, z):  # a point on the bottle's front, a in degrees from straight ahead
        r = math.radians(-90 + a)
        return (x + 0.56 * math.cos(r), y + 0.56 * math.sin(r), z)
    arc = range(-58, 59, 12)
    stroke([on(a, 0.25) for a in arc] + [on(a, 1.05) for a in reversed(arc)] + [on(-58, 0.25)], g)
    for z, a, b in ((0.92, -46, 26), (0.8, -46, 44), (0.7, -46, 38), (0.6, -46, 8), (0.42, -46, 30)):
        stroke([on(t, z) for t in range(a, b + 1, 9)], g)
    put(box((0.62, 0.24, 0.5), (x + 0.86, y - 0.62, 0.27), (0, 0, 14)), g)  # the padlock: no label, no dose
    n = [(0.2 * math.cos(a), 0, 0.68 + 0.24 * math.sin(a)) for a in (i * math.pi / 10 for i in range(11))]
    for d in (-0.05, 0.05):
        stroke([(0.2, d, 0.5)] + [(p[0], d, p[2]) for p in n] + [(-0.2, d, 0.5)], g, (x + 0.86, y - 0.62, 0), 14)
    stroke([(0, -0.125, 0.33), (0, -0.125, 0.2)], g, (x + 0.86, y - 0.62, 0), 14)


def the_cost(g, at):
    x, y, _ = at
    put(turned([(0, 0), (0.42, 0), (0.42, 0.08), (0.07, 0.16), (0.055, 1.95), (0, 2.05)], 10, at), g, sharp=30)
    tilt = math.radians(9)
    end = lambda s: (x + s * 1.05 * math.cos(tilt), y, 1.86 - s * 1.05 * math.sin(tilt))
    put(box((2.15, 0.07, 0.09), (x, y, 1.86), (0, 9, 0)), g)
    for s in (-1, 1):
        ex, ey, ez = end(s)
        pan = ez - 1.0
        for a in (30, 150, 270):
            r = math.radians(a)
            stroke([(ex, ey, ez), (ex + 0.46 * math.cos(r), ey + 0.46 * math.sin(r), pan)], g)
        put(turned([(0, -0.1), (0.3, -0.08), (0.48, 0), (0.46, 0.02), (0, 0.0)], 16, (ex, ey, pan)), g, sharp=30)
        if s < 0:  # what the treatment costs
            for k in range(3):
                put(turned([(0, 0), (0.17, 0), (0.17, 0.06), (0, 0.06)], 12, (ex - 0.05 + 0.03 * k, ey, pan + 0.02 + k * 0.065)), g, sharp=30)
        else:  # the crop at risk
            sack = turned([(0, 0), (0.26, 0.02), (0.31, 0.2), (0.27, 0.42), (0.1, 0.52), (0.15, 0.64), (0, 0.6)], 10, (ex, ey, pan + 0.02))
            put(sack, g, sharp=33)


def the_source(g, at):
    x, y, _ = at
    put(turned([(0, 0), (0.36, 0), (0.36, 0.07), (0.07, 0.14), (0.07, 1.05), (0, 1.05)], 8, at), g, sharp=30)
    tip = Matrix.Translation((x, y, 1.28)) @ Matrix.Rotation(math.radians(38), 4, "X")
    for s in (-1, 1):  # two curved pages
        bm = bmesh.new()
        n = 8
        def lift(t):
            return 0.16 * math.sin(math.pi * min(1, t * 1.15) ** 0.7) * (1 - t * 0.55)
        top = [[bm.verts.new((s * 0.95 * i / n, d, lift(i / n) + 0.07)) for d in (-0.6, 0.6)] for i in range(n + 1)]
        low = [[bm.verts.new((s * 0.95 * i / n, d, lift(i / n) * 0.6 - 0.02)) for d in (-0.6, 0.6)] for i in range(n + 1)]
        for a, b, c, d in zip(top, top[1:], low, low[1:]):
            bm.faces.new([a[0], b[0], b[1], a[1]])
            bm.faces.new([c[1], d[1], d[0], c[0]])
            bm.faces.new([c[0], d[0], b[0], a[0]])
            bm.faces.new([a[1], b[1], d[1], c[1]])
        bm.faces.new([top[-1][0], low[-1][0], low[-1][1], top[-1][1]])
        bm.transform(tip)
        put(bm, g, sharp=32)
        for k in range(6):
            length = (0.82, 0.86, 0.6, 0.84, 0.8, 0.42)[k]
            stroke([tip @ Vector((s * (0.1 + (length - 0.1) * i / 6), 0.42 - k * 0.16, lift((0.1 + (length - 0.1) * i / 6) / 0.95) + 0.085)) for i in range(7)], g)


def house(at, turn=0):
    g, w, d, h = 6, 5.2, 3.8, 2.4
    put(box((w + 0.8, d + 2.0, 0.25), (0, -0.6, 0.125)), g, at, turn)
    put(box((w, d, h), (0, 0, 0.25 + h / 2)), g, at, turn)
    roof = bmesh.new()
    e, r, y0, y1 = w / 2 + 0.45, 1.55, -d / 2 - 1.5, d / 2 + 0.4
    v = [roof.verts.new(p) for p in ((-e, y0, 2.35), (e, y0, 2.35), (e, y1, 2.62), (-e, y1, 2.62), (-e, 0.1, 2.62 + r), (e, 0.1, 2.62 + r))]
    for f in ((0, 1, 5, 4), (3, 4, 5, 2), (0, 4, 3), (1, 2, 5)):
        roof.faces.new([v[i] for i in f])
    put(roof, g, at, turn)
    for i in range(1, 16):  # tile courses
        t = i / 16
        x = -e + 2 * e * t
        stroke([(x, y0, 2.36), (x, 0.1, 2.63 + r), (x, y1, 2.63)], g, at, turn)
    for x in (-e + 0.35, -1.0, 1.0, e - 0.35):
        put(box((0.13, 0.13, 2.1), (x, y0 + 0.25, 1.3)), g, at, turn)
    f = -d / 2 - 0.01
    stroke([(-0.45, f, 0.25), (-0.45, f, 2.0), (0.45, f, 2.0), (0.45, f, 0.25)], g, at, turn)
    for x in (-1.7, 1.7):
        stroke([(x - 0.4, f, 1.1), (x - 0.4, f, 1.9), (x + 0.4, f, 1.9), (x + 0.4, f, 1.1), (x - 0.4, f, 1.1)], g, at, turn)
        stroke([(x, f, 1.1), (x, f, 1.9)], g, at, turn)


def tree(at, size, turn=0):
    put(turned([(0.17 * size, 0), (0.11 * size, 1.5 * size)], 7, at), 6, sharp=40)
    x, y, z = at
    a = math.radians(turn)
    crowns = [(1.0, 0, 0, 2.35), (0.78, 0.75, 0.1, 2.0), (0.74, -0.7, 0.25, 2.1), (0.68, 0.1, -0.65, 1.95)]
    put(union([ball(r * size, (x + size * (u * math.cos(a) - w * math.sin(a)), y + size * (u * math.sin(a) + w * math.cos(a)), z + q * size), 0.85) for r, u, w, q in crowns]), 6, sharp=22)


def palm(at, height, lean):
    x, y, z = at
    pts = [(x + lean * (i / 9) ** 2, y, z + height * i / 9) for i in range(10)]
    for a, b in zip(pts, pts[1:]):
        bm = turned([(0.13, 0), (0.1, 1)], 6)
        bm.transform(Matrix.Translation(a) @ Vector((0, 0, 1)).rotation_difference(Vector(b) - Vector(a)).to_matrix().to_4x4() @ Matrix.Diagonal((1, 1, (Vector(b) - Vector(a)).length, 1)))
        put(bm, 6, sharp=50)
    for i in range(9):
        put(leaf(2.3, 0.26, 0.9 - 0.25 * (i % 3), 1.7, i * 40, pts[-1], 6), 6, sharp=16)


def farm():
    house((-8.6, 34.4, 0), 0)
    tree((-3.9, 37.2, 0), 1.15, 20)
    tree((11.4, 37.4, 0), 1.3, 80)
    tree((-12.6, 29.6, 0), 0.9, 140)
    palm((4.6, 37.6, 0), 6.2, 0.9)
    palm((6.3, 36.6, 0), 5.0, -0.7)
    put(turned([(1.0, 0), (1.0, 0.75), (0.78, 0.75), (0.78, 0)], 16, (8.6, 33.0, 0)), 6, sharp=30)  # the well
    for s in (-1, 1):
        put(box((0.12, 0.12, 2.1), (8.6 + s * 0.95, 33.0, 1.05)), 6)
    put(box((2.2, 0.12, 0.12), (8.6, 33.0, 2.1)), 6)
    stroke([(8.6, 33.0, 2.05), (8.6, 33.0, 0.9)], 6)
    put(turned([(0.13, 0.62), (0.18, 0.92), (0.17, 0.92)], 8, (8.6, 33.0, 0)), 6, sharp=30)
    # The block of land, and a low bank round each plot.
    put(box((28, 40, 1.6), (0, 20, -1.02)), 7)
    for x0, x1, y0, y1 in PLOTS:
        for size, at in (((x1 - x0 + 0.3, 0.3, 0.3), ((x0 + x1) / 2, y0, 0.02)), ((x1 - x0 + 0.3, 0.3, 0.3), ((x0 + x1) / 2, y1, 0.02)),
                         ((0.3, y1 - y0 - 0.3, 0.3), (x0, (y0 + y1) / 2, 0.02)), ((0.3, y1 - y0 - 0.3, 0.3), (x1, (y0 + y1) / 2, 0.02))):
            put(box(size, at), 7)


PLOTS = [(-13, -3.2, 1.2, 26.5), (4.8, 13, 1.2, 14), (4.8, 13, 16, 28.5)]  # paddy, cotton, tomato

for i, make in enumerate((your_field, the_signs, the_rain, the_label, the_cost, the_source)):
    make(i, (1.5, STOPS[i], 0))
farm()

faces.sort(key=lambda f: f[0])
lines.sort(key=lambda l: l[0])
whole = lambda rows: [max(-32768, min(32767, round(c * SCALE))) for _, pts in rows for p in pts for c in p]
count = lambda rows: [sum(1 for r in rows if r[0] == g) for g in range(8)]
head = json.dumps({"scale": SCALE, "faces": count(faces), "lines": count(lines), "stops": STOPS, "plots": PLOTS}, separators=(",", ":")).encode()
head += b" " * (-len(head) % 4)
a, b = whole(faces), whole(lines)
OUT.write_bytes(struct.pack("<I", len(head)) + head + struct.pack(f"<{len(a)}h", *a) + struct.pack(f"<{len(b)}h", *b))
print("FARM", len(faces), "faces", len(lines), "lines", OUT.stat().st_size, "bytes", head.decode())
