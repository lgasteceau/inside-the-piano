"""Instantané privé initial ou comparaison en lecture seule."""
import hashlib
import json
import os
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[2]
other = Path(os.environ.get("ACOUSTIQUE", Path.home()/".codex/worktrees/5c26/inside-the-piano-v261"))
out = root/"build/convergence/sources"
save = sys.argv[1:] == ["--initial"]
inventory = {}
for name, base, targets in [
    ("211c", root, ["studies/jouer-studio", "build/jouer-studio"]),
    ("2101", other, ["studies/acoustique", "studies/piano-v2/V2101.md",
                      "studies/piano-v2/README.md", "docs/piano-v2", "build/acoustique-v2101"])
]:
    for target in targets:
        item = base/target
        assert item.exists()
        for p in sorted(item.rglob("*")) if item.is_dir() else [item]:
            assert not p.is_symlink()
            if not p.is_file():
                continue
            key = name+"/"+str(p.relative_to(base))
            dest = out/(key + ".snapshot" if key.endswith(".test.ts") else key)
            data = p.read_bytes()
            if save:
                dest.parent.mkdir(parents=True, exist_ok=True)
                with dest.open("xb") as f:
                    f.write(data)
            if dest.read_bytes() != data:
                raise ValueError(key)
            inventory[key] = hashlib.sha256(data).hexdigest()
manifest = out/"sha256.json"
if save:
    with manifest.open("x") as f:
        json.dump(inventory, f, indent=2)
if inventory != json.loads(manifest.read_text()):
    raise ValueError("Inventaire modifié")
print(len(inventory), hashlib.sha256(manifest.read_bytes()).hexdigest())
