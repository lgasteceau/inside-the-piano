"""Private local packaging of isolated v8 attacks only. Run explicitly."""
from pathlib import Path
import base64, hashlib, json, subprocess, tempfile, urllib.parse

here = Path(__file__).resolve().parent
build = here.parents[1]/"build"
out = build/"clavier88/notes"
out.mkdir(parents=True, exist_ok=True, mode=0o700)
base = build/"convergence/sources/2101"
old = json.loads((base/"studies/acoustique/prises.json").read_text())
rev = old["revision"]
repo = "sfzinstruments/SalamanderGrandPiano"
def read(url):
    return subprocess.check_output(["curl","--fail","--silent","--show-error","--max-time","30","--retry","2",url])
tree = {x["path"]:x for x in json.loads(read(f"https://api.github.com/repos/{repo}/git/trees/{rev}?recursive=1"))["tree"]}
items = []
for n in range(21,109,3):
    note = ["C","D#","F#","A"][n%12//3]+str(n//12-1)
    name = f"Samples/{note}v8.flac"
    entry = tree[name]
    existing = next((x for x in old["notes"] if x["midi"]==n),None)
    def packet(kind):
        return out/f"{n}-{kind}.js"
    def unpack(kind):
        return base64.b64decode(packet(kind).read_text().split('"')[1],validate=True)
    if existing:
        f,a = [(base/"build/acoustique-v2101/prives"/existing[k]["file"]).read_bytes() for k in ("flac","m4a")]
    else:
        f = unpack("flac") if packet("flac").exists() else read(f"https://raw.githubusercontent.com/{repo}/{rev}/"+urllib.parse.quote(name))
    if len(f)!=entry["size"] or hashlib.sha1(f"blob {len(f)}\0".encode()+f).hexdigest()!=entry["sha"]:
        raise ValueError(name)
    if not existing:
        if packet("m4a").exists():
            a = unpack("m4a")
        else:
            with tempfile.TemporaryDirectory() as tmp:
                src,dst=Path(tmp)/"source.flac",Path(tmp)/"copy.m4a"
                src.write_bytes(f)
                subprocess.run(["afconvert","-f","m4af","-d","aac@48000","-b","112000","-q","127","-s","0",src,dst],check=True)
                a=dst.read_bytes()
    item=dict(midi=n,path=name,blob=entry["sha"])
    for kind,data in [("flac",f),("m4a",a)]:
        digest=hashlib.sha256(data).hexdigest()
        if existing and existing[kind]["sha256"]!=digest:
            raise ValueError(name)
        if not packet(kind).exists():
            with packet(kind).open("x") as stream:
                stream.write('document.currentScript.packet="'+base64.b64encode(data).decode()+'";')
        if unpack(kind)!=data:
            raise ValueError(name)
        item[kind]=dict(bytes=len(data),sha256=digest)
    items.append(item)
    print(n,note,len(f),len(a),flush=True)
manifest=json.dumps(dict(revision=rev,conversion=old["conversion"],roots=items),indent=2,ensure_ascii=False)+"\n"
dest=here/"prises.json"
if dest.exists():
    if json.loads(dest.read_text())!=json.loads(manifest):raise ValueError("Manifeste différent")
else:
    with dest.open("x") as stream:stream.write(manifest)
