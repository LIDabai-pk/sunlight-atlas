"""Build a release only from the current manifest. Run build-web.cjs first."""
from pathlib import Path
import json, hashlib, zipfile, re
root=Path(__file__).resolve().parents[1]
site=root/'网站版'
stats=json.loads((root/'work/runtime/size.json').read_text(encoding='utf8'))
files={'index.html':stats['index'],**stats['files']}
assert sum(files.values())==stats['total']
assert sum(name.startswith('assets/site-') and name.endswith('.bin') for name in files)==48
dest=root/'07-北京四十八盘网站版.zip'
tmp=dest.with_suffix('.pending')
with zipfile.ZipFile(tmp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for name,n in files.items():
        data=(site/name).read_bytes()
        assert n==len(data),name
        if name!='index.html':
            assert re.fullmatch(r'assets/[a-z0-9-]+-'+hashlib.sha256(data).hexdigest()[:18]+r'\.(bin|webp|png|jpg)',name),name
        z.writestr(name,data)
with zipfile.ZipFile(tmp) as z:
    assert z.namelist()==list(files)
    for name in files:assert z.read(name)==(site/name).read_bytes()
tmp.replace(dest)
print('Verified release:',dest.name,len(files),'files,',dest.stat().st_size,'bytes')
