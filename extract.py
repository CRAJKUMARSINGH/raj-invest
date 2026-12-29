import re, os, json

SRC = r"E:\Rajkumar\raj-invest\CODE JUNCTION\X-venice.txt"
OUT = r"E:\Rajkumar\raj-invest\vitae"
TRANSCRIPT = os.path.join(OUT, "_transcript")

lines = open(SRC, encoding="utf-8").read().splitlines()
marker = re.compile(r"^###\s*📄\s*`([^`]+)`(.*)$")
fence = re.compile(r"^```(\w*)\s*$")

entries = []
i, n = 0, len(lines)
while i < n:
    m = marker.match(lines[i])
    if not m:
        i += 1
        continue
    path, annot = m.group(1).strip(), m.group(2).strip()
    # find opening fence before next marker
    j = i + 1
    while j < n and not marker.match(lines[j]) and not fence.match(lines[j]):
        j += 1
    if j >= n or marker.match(lines[j]):
        i += 1
        continue
    lang = fence.match(lines[j]).group(1)
    # candidate close fences; pick first close where a '---' or next marker
    # appears before the following fence
    k = j + 1
    close = None
    saw_fence = False
    while k < n:
        if marker.match(lines[k]) or re.match(r"^---\s*$", lines[k]):
            break
        fm = fence.match(lines[k])
        if fm:
            saw_fence = True
            # is this fence a close? look ahead: if next fence/marker/--- ordering
            # We treat every fence line as potential close; decide by lookahead.
            # Look ahead from k+1 until fence/marker/---:
            t = k + 1
            saw_sep = False
            while t < n:
                if marker.match(lines[t]) or re.match(r"^---\s*$", lines[t]):
                    saw_sep = True
                    break
                if fence.match(lines[t]):
                    break
                t += 1
            if saw_sep or t >= n or marker.match(lines[t]) or re.match(r"^---\s*$", lines[t]):
                close = k
                break
        k += 1
    if close is None or not saw_fence:
        i = j + 1
        continue
    content = "\n".join(lines[j + 1:close])
    entries.append((i + 1, path, annot, lang, content))
    i = close + 1

print(f"entries: {len(entries)}")

PARTIAL_HINTS = ["additions", "added", "replaces", "red", "green", "—", "amendment",
                 "appended", "pointer", "section", "handler order", "clamping added",
                 "validation added", "rewritten", "guard moved", "request field",
                 "row stall", "snapshot paths", "job added", "job replaced", "job appended",
                 "merge step", "perf job", "state table", "coverage table", "rules tightened",
                 "sticky", "scripts", "lines", "case", "diff", "stubs"]

def is_partial(annot):
    a = annot.lower()
    return any(h in a for h in PARTIAL_HINTS)

written = {}
for idx, (ln, path, annot, lang, content) in enumerate(entries):
    vers = written.setdefault(path, [])
    vers.append((idx, ln, annot, lang, content))

os.makedirs(TRANSCRIPT, exist_ok=True)
manifest_entries = []
for idx, (ln, path, annot, lang, content) in enumerate(entries):
    manifest_entries.append({"seq": idx, "line": ln, "path": path, "annot": annot, "lang": lang})

chosen = {}
for path, vers in written.items():
    full = [v for v in vers if not v[2].strip()]
    # among unannotated, prefer non-partial; else last overall
    cand = [v for v in full if not is_partial(v[2])] or full or vers
    idx, ln, annot, lang, content = cand[-1]
    rel = path.replace("/", os.sep)
    dest = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(dest) or OUT, exist_ok=True)
    with open(dest, "w", encoding="utf-8", newline="\n") as f:
        f.write(content + "\n")
    chosen[path] = {"line": ln, "versions": len(vers), "chosen_annot": annot}

with open(os.path.join(TRANSCRIPT, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump({"entries": manifest_entries, "chosen": chosen}, f, indent=2)

for idx, (ln, path, annot, lang, content) in enumerate(entries):
    safe = re.sub(r"[^\w.\-]+", "_", path)
    fn = os.path.join(TRANSCRIPT, f"{idx:04d}__{safe}__L{ln}{'__' + re.sub(r'[^\w]+','_',annot)[:40] if annot.strip() else ''}.txt")
    with open(fn, "w", encoding="utf-8", newline="\n") as f:
        f.write(f"### {path} {annot}\n```{lang}\n{content}\n```\n")

print(f"files written: {len(chosen)}")
# sanity: smallest files
small = sorted(((len(v[4].splitlines()), p) for p, v in ((p, vers[-1]) for p, vers in written.items())))
print("smallest:", small[:10])
