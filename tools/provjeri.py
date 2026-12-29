import json, pathlib, re, sys

greske, vidjena, ukupno = [], {}, 0
karte = []
for f in sorted(pathlib.Path("kartice").glob("*.md")):
    for blok in f.read_text(encoding="utf-8").split("## Kartica ")[1:]:
        broj = blok.split()[0]
        p = re.findall(r"^\d\. (.+?) \*\*(.+?)\*\*$", blok, re.M)
        ukupno += 1
        karte.append([p[:3], p[3:]])
        if len(p) != 6:
            greske.append(f"kartica {broj}: {len(p)} pitanja umjesto 6")
        for pitanje, _ in p:
            kljuc = pitanje.lower()
            if kljuc in vidjena:
                greske.append(f"kartica {broj}: ponovljeno s karticom {vidjena[kljuc]}: {pitanje}")
            vidjena[kljuc] = broj
print(f"Kartica: {ukupno}/150, pitanja: {len(vidjena)}")
print("\n".join(greske) or "Bez gresaka")
if not greske:
    pathlib.Path("server").mkdir(exist_ok=True)
    pathlib.Path("server/kartice.json").write_text(json.dumps(karte, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
sys.exit(1 if greske else 0)
