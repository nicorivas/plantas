"""Lee un zip remoto por rangos HTTP (zipfile sobre HTTP Range): listar (`list`) o sacar archivos (`get`). Lo escribió la búsqueda de datos del 11-oct; `rget.py` es más rápido para sacar."""
import sys, io, zipfile, urllib.request
class HTTPRangeFile(io.RawIOBase):
    def __init__(self, url):
        self.url=url; self.pos=0; self.fetched=0
        req=urllib.request.Request(url, headers={'Range':'bytes=0-0'})
        with urllib.request.urlopen(req) as r:
            cr=r.headers.get('Content-Range'); self.size=int(cr.split('/')[-1])
    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.pos
    def seek(self, off, whence=0):
        if whence==0: self.pos=off
        elif whence==1: self.pos+=off
        else: self.pos=self.size+off
        return self.pos
    def read(self, n=-1):
        if n is None or n<0: n=self.size-self.pos
        if n==0 or self.pos>=self.size: return b''
        end=min(self.pos+n,self.size)-1
        req=urllib.request.Request(self.url, headers={'Range':f'bytes={self.pos}-{end}'})
        with urllib.request.urlopen(req) as r: data=r.read()
        self.pos+=len(data); self.fetched+=len(data)
        return data
    def readinto(self,b):
        d=self.read(len(b)); b[:len(d)]=d; return len(d)
if __name__=='__main__':
    url=sys.argv[1]; mode=sys.argv[2]
    f=io.BufferedReader(HTTPRangeFile(url), buffer_size=1<<16)
    raw=f.raw
    z=zipfile.ZipFile(f)
    if mode=='list':
        infos=z.infolist()
        print('n',len(infos),'fetched',raw.fetched, file=sys.stderr)
        for i in infos: print(i.filename, i.file_size, i.compress_size)
    elif mode=='get':
        outdir=sys.argv[3]
        for name in sys.argv[4:]:
            z.extract(name, outdir)
        print('fetched',raw.fetched, file=sys.stderr)
