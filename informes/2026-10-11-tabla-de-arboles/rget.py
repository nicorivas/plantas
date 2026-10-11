"""Saca archivos de un zip remoto con una solicitud por rango por archivo (no de a 64 KB)."""
import io, sys, struct, zlib, zipfile, urllib.request
sys.path.insert(0, sys.path[0])
from rzip import HTTPRangeFile

def rango(url, a, b):
    req = urllib.request.Request(url, headers={"Range": f"bytes={a}-{b}"})
    with urllib.request.urlopen(req, timeout=600) as r:
        return r.read()

url, outdir, names = sys.argv[1], sys.argv[2], sys.argv[3:]
f = io.BufferedReader(HTTPRangeFile(url), buffer_size=1 << 20)
z = zipfile.ZipFile(f)
import os
for n in names:
    i = z.getinfo(n)
    dest = os.path.join(outdir, n)
    if os.path.exists(dest) and os.path.getsize(dest) == i.file_size:
        continue
    raw = rango(url, i.header_offset, i.header_offset + 30 + len(n.encode()) + 1024 + i.compress_size)
    nl, el = struct.unpack("<HH", raw[26:30])
    data = raw[30 + nl + el: 30 + nl + el + i.compress_size]
    out = zlib.decompressobj(-15).decompress(data) if i.compress_type == zipfile.ZIP_DEFLATED else data
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    open(dest, "wb").write(out)
    print(n, len(out), flush=True)
