"""Dodaje turu kartica: python3 tools/dodaj.py OD < podaci (pitanje|odgovor, # izmedju kartica)."""
import pathlib, subprocess, sys, datetime

P = pathlib.Path("/storage/emulated/0/Download/CLAUDE_HANDOFF_PACKAGE")
ispis = []

def javi(t):
    print(t)
    ispis.append(t)

def run(*a):
    r = subprocess.run(a, capture_output=True, text=True)
    if (r.stdout + r.stderr).strip():
        javi((r.stdout + r.stderr).strip())
    return r.returncode == 0

def glavno(od):
    blokovi = [b.strip().split("\n") for b in sys.stdin.read().strip().split("\n#\n")]
    do = od + len(blokovi) - 1
    f = pathlib.Path(f"kartice/kartice_{od:03}-{do:03}.md")
    if not 1 <= len(blokovi) <= 20 or any(len(b) != 6 or any(l.count("|") != 1 for l in b) for b in blokovi):
        javi("FAIL: podaci nisu 1-20 kartica po 6 pitanja")
        return
    novo = not f.exists()
    if novo:
        out = [f"# Naš dvoboj: kartice {od}-{do}", ""]
        for n, b in enumerate(blokovi, od):
            q = [l.split("|") for l in b]
            out += [f"## Kartica {n}", ""]
            for ime, dio in (("Djeca", q[:3]), ("Roditelji", q[3:])):
                out += [ime] + [f"{i}. {p} **{o}**" for i, (p, o) in enumerate(dio, 1)] + [""]
        f.write_text("\n".join(out), encoding="utf-8")
    else:
        javi(f"Kartice {od}-{do} vec postoje, preskacem")
    if not run(sys.executable, "tools/provjeri.py"):
        if novo:
            f.unlink()
        javi("FAIL provjera, vraceno")
        return
    run("git", "add", str(f), "tools/dodaj.py")
    if subprocess.run(["git", "diff", "--cached", "--quiet"]).returncode:
        if not run("git", "commit", "-qm", f"Kartice {od}-{do}"):
            run("git", "reset", "-q")
            if novo:
                f.unlink()
            javi("FAIL commit, vraceno")
            return
    javi("PUSH OK" if run("git", "push", "-q") else "PUSH FAIL")
    h = subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
    sad = f"{datetime.datetime.now():%Y-%m-%d %H:%M}"
    sljedece = f"Kartice {do + 1}-{do + 20}" if do < 150 else "50 izazova"
    (P / "DVOBOJ_HANDOFF.md").write_text(f"""# HANDOFF: Naš dvoboj ({sad}, HEAD {h})
## Dogovoreno
- Igra djeca protiv roditelja; 150 kartica (3+3 pitanja) i 50 izazova bez rekvizita.
- Djeca: 5. razred osnovne i 1. srednje medicinske, zabavne teme. Ijekavica, bliže BiH.
- Tabla (3D izgled): https://claude.ai/artifact/RmvhsWTiVUjWVqtyiYC6RD
- Repo: AlfaGongGong/nas-dvoboj (lokalno {pathlib.Path.cwd()}). Handoff uz svaku skriptu.
- Nova tura: tools/dodaj.py OD, podaci na stdin.
## Stanje
- Pitanja: {do}/150 kartica. Korisnik još nije javio pregled. Izazovi: 0/50. Tisak: nije rađeno.
## Sljedeće
- {sljedece}.
""", encoding="utf-8")
    if novo:
        with open(P / "03_LIVE_LOG.md", "a", encoding="utf-8") as log:
            log.write(f"\n## [{sad}] [Claude] — Naš dvoboj: kartice {od}-{do}\n**Status:** DONE\n**Commits:** {h}\n**Sljedeći korak:** {sljedece}\n")
    run("git", "log", "--oneline", "-3")
    run("git", "status", "-sb")

javi(f"=== DIJAGNOZA {datetime.datetime.now():%F %T} ===")
try:
    glavno(int(sys.argv[1]))
except Exception as e:
    javi(f"FAIL: {e!r}")
(P / "DIJAGNOZA.txt").write_text("\n".join(ispis) + "\n", encoding="utf-8")
if pathlib.Path("/root/skriptorij/tools/out.sh").exists():
    subprocess.run(["bash", "/root/skriptorij/tools/out.sh", str(P / "DIJAGNOZA.txt")])
