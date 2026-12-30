from pathlib import Path
import re,subprocess as sp,json
pat={
 'private signing material':rb'-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----',
 'GitHub access token':rb'(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[a-zA-Z0-9_]{64,})',
 'AWS access key':rb'(?:AKIA|ASIA)[A-Z0-9]{16}',
 'Supabase secret':rb'sb_secret_[a-zA-Z0-9_-]{15,}',
 'API key':rb'(?:sk_live_|sk-proj-|AIzaSy)[A-Za-z0-9_-]{24,}',
 'credentials in URL':rb'(?:https?|postgresql)://[^/@\s:]{2,}:[^/@\s:]{5,}@',
 'JWT':rb'eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}'
}
hits=[]
paths=[Path(i) for i in sp.check_output(['git','ls-files'],text=True).splitlines() if not i.startswith("docs/v7/") and i!="tests/e2e/v7-acceptance.spec.ts"]+[f for f in Path('dist').rglob('*') if f.is_file()]
for f in paths:
 b=f.read_bytes()
 for k,r in pat.items():
  if re.search(r,b):hits.append((k,str(f)))
print(json.dumps(dict(scanned=len(paths),patterns=list(pat),review=hits)))
for f in Path('dist').rglob('*.html'):
 t=f.read_text()
 assert 'http-equiv="Content-Security-Policy"' in t and "object-src 'none'" in t and "base-uri 'none'" in t and "script-src 'self'" in t,f
print('CSP present in',len(list(Path('dist').rglob('*.html'))),'HTML documents')
remote=[]
for f in Path('dist').rglob('*.html'):
 html=f.read_text()
 if re.search(r'<(?:script|link)\b[^>]*(?:src|href)=["\x27]https?://[^"\x27]+\.(?:js|css)(?:\?[^"\x27]+)?["\x27]',html,re.I):remote.append(str(f))
print("HTML documents with remote JS or CSS links",len(remote))
assert not remote
