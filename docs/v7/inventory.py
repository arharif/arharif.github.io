"""Run at repository root with a clean V6 archive path as the argument."""
from pathlib import Path
from collections import Counter
import sys,subprocess,json,hashlib,re
base=Path(sys.argv[1])
def digest(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def available(p):
 return not p.startswith(('dist/','node_modules/','.git/','docs/v7/','tests/release-','test-results/','playwright-report/')) and p!='tests/e2e/v7-acceptance.spec.ts'
old={str(f.relative_to(base)):digest(f) for f in base.rglob('*') if f.is_file() and available(str(f.relative_to(base)))}
current={p:digest(Path(p)) for p in subprocess.check_output(['git','ls-files'],text=True).splitlines() if available(p)}
paths=sorted(set(old)|set(current))
def changes(p):
 if p not in old:return 'added'
 if p not in current:return 'removed'
 return 'changed' if old[p]!=current[p] else 'unchanged'
summary=Counter(changes(p) for p in paths)
for filename in ['package.json','package-lock.json','.github/workflows/deploy.yml']:
 assert changes(filename)=='unchanged'
assert all(changes(p)=='unchanged' for p in paths if p.startswith('supabase/'))
result={'baseline':'2c566bf8ba9f9687985920c4f0e20b1849da979c','revision':'7773ead2fdf12a4240f9a8766b9511259497dcde','files':[len(old),len(current)],'summary':summary}
for c in ['added','removed','changed']:
 result[c]=[p for p in paths if changes(p)==c]
result['canonicalPages']=sorted(set(re.findall(r'<loc>(.*?)</loc>',Path('dist/sitemap.xml').read_text())))
result['localPersistenceModules']=[p for p in current if p.startswith("src/") and p.endswith(('.ts','.tsx')) and re.search(r'localStorage|sessionStorage|safeStorage|indexedDB',Path(p).read_text())]
print(result['files'],summary,len(result['canonicalPages']),len(result['localPersistenceModules']))
Path('docs/v7/tests/inventory.json').write_text(json.dumps(result,indent=2)+'\n')
