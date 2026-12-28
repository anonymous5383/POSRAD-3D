"""Optional build tool. Run python tools/patient.py /path/to/base.obj with NumPy.
Source: MakeHuman hm08, CC0 (see README). Synthetic shapes only, no clinical landmarks.
Decimetres in authoring space. The glTF origin is on the floor.
"""

import hashlib, json, struct, sys
from pathlib import Path
import numpy as np
from collections import defaultdict

path = Path(sys.argv[1])
assert (
    hashlib.sha256(path.read_bytes()).hexdigest()
    == "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c"
)
v = []
groups = defaultdict(list)
for line in path.read_text().splitlines():
    p = line.split()
    if not p:
        continue
    if p[0] == "v":
        v.append(list(map(float, p[1:])))
    if p[0] == "g":
        group = p[1]
    if p[0] == "f":
        groups[group].append([int(s.split("/")[0]) - 1 for s in p[1:]])
v = np.array(v)
f = np.array(groups["body"])
skin = "a8664a"
hair = "251d21"
scrubs = "74b5df"
piping = "387aaf"
pants = "314763"


def add(points, faces, col):
    points = np.array(points)
    faces = np.array(faces)
    if faces.shape[1] == 4:
        faces = np.vstack((faces[:, [0, 1, 2]], faces[:, [2, 3, 0]]))
    used, idx = np.unique(faces.flatten(), return_inverse=True)
    out.append(
        (
            points[used],
            idx.reshape(-1, 3),
            np.tile((np.array(list(bytes.fromhex(col))) / 255) ** 2.2, (len(used), 1)),
        )
    )


def rings(points, col, closed=True):
    rows, n, _ = np.shape(points)
    faces = []
    for i in range(rows - 1):
        for j in range(n if closed else n - 1):
            a = i * n + j
            b = i * n + (j + 1) % n
            faces.append((a, b, b + n, a + n))
    add(np.array(points).reshape(-1, 3), faces, col)


def ball(c, r, col, seg=18):
    # Horizontal rings, bottom up
    rings(
        [
            [
                (
                    c[0] + r[0] * np.cos(b) * np.sin(a),
                    c[1] + r[1] * np.sin(b),
                    c[2] + r[2] * np.cos(b) * np.cos(a),
                )
                for a in np.arange(seg) * 2 * np.pi / seg
            ]
            for b in np.linspace(-np.pi / 2, np.pi / 2, seg)
        ],
        col,
    )


def fabric(profile, col, fold=0.012, axis="y", n=42):
    rows = []
    for k, (x, y, z, w, d) in enumerate(profile):
        row = []
        for a in np.arange(n) * 2 * np.pi / n:
            m = 1 + fold * (
                np.sin(7 * a + y * 0.76)
                + 0.85 * np.sin(11 * a - 0.33 * y)
                + 0.65 * np.cos(4 * a + z)
            )
            row.append(
                [x + w * np.sin(a) * m, y, z + d * np.cos(a) * m]
                if axis == "y"
                else [x + w * np.sin(a) * m, y - d * np.cos(a) * m, z]
            )
        rows.append(row)
    rings(rows, col)


def build(seated, supine=False):
    global out
    out = []
    # Head, neck and eyes
    X, Y, Z = v.T
    hd = f[(Y[f].min(1) > 5.55) & (abs(X[f]).max(1) < 1)]
    head = v.copy()
    head[:, 2] -= np.clip((Y - 5.55) / 0.5, 0, 1) * 0.42
    add(head, hd, skin)
    pt, _, cs = out[-1]
    for i, (x, y, z) in enumerate(pt):
        if 6.37 < y < 6.52 and z > 1.04 and abs(x) < 0.25:
            cs[i] *= [0.8, 0.48, 0.67]
        if (
            z > 0.89
            and 0.12 < abs(x) < 0.51
            and abs(y - 7.47 + 0.52 * (abs(x) - 0.3) ** 2) < 0.045
        ):
            cs[i] *= 0.13
        if y < 6.15:
            cs[i] *= 0.7
    for s in [-1, 1]:
        ball([s * 0.306, 7.277, 0.841], [0.144, 0.135, 0.133], "d9cac1")
        ball([s * 0.306, 7.277, 0.963], [0.061, 0.062, 0.022], "302328")
        ball([s * 0.31, 7.295, 0.984], [0.009, 0.009, 0.004], "eee8dc", 10)
    # Hair cap with small curls, deterministic for reproducible builds
    rng = np.random.default_rng(10)
    cap = []
    for t in np.linspace(0, 1, 24):
        row = []
        for a in np.arange(72) * 2 * np.pi / 72:
            b = t * (
                1.44
                + 0.6 * (1 - np.cos(a))
                - 0.22 * abs(np.sin(a)) ** 6
                + 0.032 * np.sin(5 * a)
            )
            c = np.array(
                [
                    0.813 * np.sin(a) * np.sin(b),
                    7.624 + 1.00 * np.cos(b),
                    0.12 + 1.038 * np.cos(a) * np.sin(b),
                ]
            )
            row.append(c)
            if rng.random() < t * 0.53:
                ball(c, [rng.uniform(0.036, 0.079)] * 3, "241c20", 6)
        cap.append(row)
    rings(cap[::-1], hair)
    # Top
    fabric(
        [
            (0, y, z, w, d)
            for y, z, w, d in [
                (0.0, 0.1, 0.2, 0.1),
                (0.04, 0.14, 1.89, 1.19),
                (0.12, 0.14, 1.91, 1.2),
                (0.62, 0.15, 1.85, 1.2),
                (1.3, 0.18, 1.78, 1.18),
                (1.6, 0.2, 1.79, 1.14),
                (2, 0.2, 1.7, 1.08),
                (2.2, 0.2, 1.75, 1.09),
                (2.86, 0.21, 1.68, 1.06),
                (3.5, 0.19, 1.74, 1.12),
                (4, 0.19, 1.79, 1.16),
                (4.67, 0.18, 1.84, 1.08),
                (5.18, 0.16, 1.92, 0.89),
                (5.48, 0.08, 1.85, 0.74),
                (5.72, 0.04, 1.35, 0.66),
                (5.89, 0.04, 0.66, 0.61),
                (5.91, 0.04, 0.48, 0.46),
            ]
        ],
        scrubs,
        0.019,
    )
    fabric(
        [
            (0, 5.8, 0.04, 0.89, 0.64),
            (0, 5.91, 0.04, 0.72, 0.62),
            (0, 5.93, 0.04, 0.49, 0.48),
        ],
        piping,
    )
    fabric([(0, 0.07, 0.14, 1.915, 1.219), (0, 0.13, 0.14, 1.918, 1.22)], piping, 0.019)
    if seated:
        ball([0, 0.66, 0.02], [1.68, 0.93, 1.46], pants)
    else:
        ball([0, 0.18, 0.18], [1.72, 0.91, 0.88], pants)
    # Small stitched chest pocket
    pocket = []
    for k in range(7):
        y = 3.54 + k * 0.146
        row = []
        for x in np.linspace(0.45, 1.17, 12):
            z = 0.19 + 1.16 * np.sqrt(1 - (x / 1.78) ** 2) + 0.06
            row.append([x, y - 0.1 * (k == 0) * (1 - abs(x - 0.81) / 0.36), z])
        pocket.append(row)
    rings(pocket, scrubs, False)
    for k in range(1, 3):
        row = np.array(pocket[-1]) + np.array([0.0, 0.039 * k, 0.012])
        pocket.append(row.tolist())
    rings(pocket[-2:], piping, False)
    # Sleeves, hands and legs
    for s in (-1, 1):

        def side(profile, col, axis="y"):
            fabric(
                [(s * x, y, z, w, d) for (x, y, z, w, d) in profile], col, 0.018, axis
            )

        side(
            [
                (2.19, 3.48, 0.12, 0.614, 0.655),
                (2.16, 3.9, 0.12, 0.61, 0.66),
                (2.04, 4.53, 0.12, 0.615, 0.68),
                (1.88, 5, 0.12, 0.66, 0.72),
                (1.78, 5.32, 0.12, 0.63, 0.67),
                (1.69, 5.51, 0.12, 0.52, 0.52),
                (1.59, 5.63, 0.12, 0.24, 0.26),
            ],
            scrubs,
        )
        side(
            [
                (2.19, 3.45, 0.12, 0.39, 0.39),
                (2.19, 3.46, 0.12, 0.62, 0.66),
                (2.175, 3.57, 0.12, 0.62, 0.66),
            ],
            piping,
        )
        # Transform the source arm from its rest pose to a relaxed hanging arm
        elbow = np.array([s * 3.129, 3.493, 0.132])
        wrist = np.array([s * 4.312, 2.452, 1.757])
        u = wrist - elbow
        u /= np.linalg.norm(u)
        target = np.array([s * 0.055, -0.994, 0.094])
        a, b, c = np.cross(u, target)
        M = np.array([[0, -c, b], [c, 0, -a], [-b, a, 0]])
        R = np.eye(3) + M + M @ M / (1 + np.dot(target, u))
        fore = (v - elbow) @ R.T + np.array([s * 2.24, 3.01, 0.12])
        mask = (s * X > 2.18) & (Y < 4.01) & (Y > 1.0) & (fore[:, 1] < 3.57)
        # Smooth the transition from the mesh to the elbow.
        blend = np.clip((fore[:, 1] - 2.5) / 0.6, 0, 1)
        for axis, mid in [(0, s * 2.24), (2, 0.12)]:
            fore[:, axis] = mid + (fore[:, axis] - mid) * (1 - blend * 0.28)
        add(fore, f[mask[f].all(1)], skin)
        ball([s * 2.208, 3.32, 0.12], [0.448, 0.58, 0.47], skin)
        if seated:
            ball([s * 0.97, 0.56, 4.1], [0.719, 0.719, 0.723], pants)
            side(
                [
                    (0.96, 0.6, -0.86, 0.44, 0.4),
                    (0.96, 0.6, -0.49, 0.899, 0.882),
                    (0.966, 0.6, 0.4, 0.92, 0.89),
                    (0.97, 0.6, 1.4, 0.89, 0.84),
                    (0.97, 0.6, 2.66, 0.81, 0.75),
                    (0.97, 0.6, 4.16, 0.73, 0.72),
                    (0.97, 0.6, 4.57, 0.51, 0.52),
                    (0.97, 0.6, 4.77, 0.18, 0.2),
                ],
                pants,
                "z",
            )
            fabric(
                [
                    (s * 0.97, y, 4.1, w, d)
                    for y, w, d in [
                        (-3.27, 0.52, 0.53),
                        (-3.15, 0.6, 0.6),
                        (-2.69, 0.585, 0.61),
                        (-2, 0.615, 0.62),
                        (-0.8, 0.68, 0.69),
                        (-0.4, 0.68, 0.68),
                        (0.55, 0.727, 0.72),
                    ]
                ],
                pants,
                0.027,
            )
        else:
            side(
                [
                    (1.09, -7.59, 0.05, 0.54, 0.56),
                    (1.09, -7.44, 0.05, 0.6, 0.58),
                    (1.09, -7.11, 0.05, 0.575, 0.6),
                    (1.1, -6.43, 0.04, 0.57, 0.61),
                    (1.09, -5.16, 0.035, 0.644, 0.72),
                    (1.05, -4.19, 0.1, 0.66, 0.7),
                    (1.04, -3.95, 0.16, 0.7, 0.73),
                    (1.04, -3.6, 0.14, 0.675, 0.72),
                    (0.995, -2.6, 0.12, 0.733, 0.77),
                    (0.95, -1.4, 0.14, 0.81, 0.87),
                    (0.92, -0.3, 0.17, 0.894, 0.92),
                    (0.9, 0.23, 0.12, 0.871, 0.943),
                    (0.86, 1, 0.05, 0.73, 0.71),
                ],
                pants,
            )
        # Non-slip socks
        x, z, ground = (s * 0.97, 4.1, -3.94) if seated else (s * 1.09, 0.05, -8.25)
        fabric(
            [
                (x, ground + y, z + dz, w, d)
                for y, dz, w, d in [
                    (0, 0.55, 0.002, 0.002),
                    (0, 0.55, 0.35, 0.85),
                    (0.06, 0.55, 0.488, 1.088),
                    (0.19, 0.55, 0.51, 1.15),
                    (0.34, 0.52, 0.49, 1.11),
                    (0.5, 0.28, 0.44, 0.79),
                    (0.76, 0.03, 0.38, 0.446),
                    (1, 0, 0.37, 0.39),
                ]
            ],
            "c7d9e1",
            0,
        )
    # Write a compact GLB using one vertex-coloured primitive.
    points = []
    faces = []
    colors = []
    offset = 0
    for p, fcs, clr in out:
        points.append(p)
        faces.append(fcs + offset)
        colors.append(clr)
        offset += len(p)
    points = (np.vstack(points) + np.array([0, 3.94 if seated else 8.25, 0])) * 0.1
    if supine:
        # Adapt the relaxed limbs to the flat surface of the tabletop.
        t = np.clip((0.84 - points[:, 1]) / 0.7, 0, 1)
        points[:, 2] -= 0.057 * t
        points[:, 2] -= (
            0.047
            * np.clip((np.abs(points[:, 0]) - 0.18) / 0.038, 0, 1)
            * np.clip((1.24 - points[:, 1]) / 0.48, 0, 1)
        )
    faces = np.vstack(faces)
    colors = np.vstack(colors)
    normal = np.zeros_like(points)
    a, b, c = points[faces].transpose(1, 0, 2)
    fn = np.cross(b - a, c - a)
    for inds in faces.T:
        np.add.at(normal, inds, fn)
    normal /= np.maximum(1e-9, np.linalg.norm(normal, axis=1, keepdims=True))
    data = b""
    views = []
    accessors = []
    for arr in [points, normal, colors, faces.flatten()]:
        vec = arr.ndim == 2
        raw = arr.astype("<f4" if vec else "<u2").tobytes()
        accessors.append(
            dict(
                bufferView=len(views),
                componentType=5126 if vec else 5123,
                count=len(arr),
                type="VEC3" if vec else "SCALAR",
            )
        )
        views.append(dict(buffer=0, byteOffset=len(data), byteLength=len(raw)))
        data += raw + b"\0" * (-len(raw) % 4)
    assert len(points) < 65536
    accessors[0].update(min=points.min(0).tolist(), max=points.max(0).tolist())
    info = dict(
        asset=dict(
            version="2.0",
            generator="PosiRad 3D",
            copyright="MakeHuman hm08 CC0, modified. See README.",
        ),
        buffers=[dict(byteLength=len(data))],
        bufferViews=views,
        accessors=accessors,
        materials=[
            dict(
                doubleSided=True,
                pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=0.86),
            )
        ],
        meshes=[
            dict(
                primitives=[
                    dict(
                        attributes=dict(POSITION=0, NORMAL=1, COLOR_0=2),
                        indices=3,
                        material=0,
                    )
                ]
            )
        ],
        nodes=[dict(mesh=0)],
        scene=0,
        scenes=[dict(nodes=[0])],
    )
    meta = json.dumps(info).encode()
    meta += b" " * (-len(meta) % 4)
    binary = (
        struct.pack(
            "<4sIII4s", b"glTF", 2, len(meta) + len(data) + 28, len(meta), b"JSON"
        )
        + meta
        + struct.pack("<I4s", len(data), b"BIN\0")
        + data
    )
    (
        Path("src/assets/models")
        / ("seated.glb" if seated else "supine.glb" if supine else "adult.glb")
    ).write_bytes(binary)


build(False)
build(True)
build(False, True)
