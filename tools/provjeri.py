import pathlib, re, sys

greske, vidjena, ukupno = [], {}, 0
for f in sorted(pathlib.Path("kartice").glob("*.md")):
    for blok in f.read_text(encoding="utf-8").split("## Kartica ")[1:]:
        broj = blok.split()[0]
        p = re.findall(r"^\d\. (.+?) \*\*(.+?)\*\*$", blok, re.M)
        ukupno += 1
        if len(p) != 6:
            greske.append(f"kartica {broj}: {len(p)} pitanja umjesto 6")
        for pitanje, _ in p:
            kljuc = pitanje.lower()
            if kljuc in vidjena:
                greske.append(f"kartica {broj}: ponovljeno s karticom {vidjena[kljuc]}: {pitanje}")
            vidjena[kljuc] = broj
print(f"Kartica: {ukupno}/150, pitanja: {len(vidjena)}")
print("\n".join(greske) or "Bez gresaka")
sys.exit(1 if greske else 0)
