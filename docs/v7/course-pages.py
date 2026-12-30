from pathlib import Path
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
import json,subprocess,re
origin='https://arharif.github.io'
def fetch(url):
 return subprocess.check_output(['curl','-fsS','--compressed','--retry','2','--max-time','45',url],text=True)
def check(url):
 class Parser(HTMLParser):
  def handle_starttag(self,tag,attrs):
   a=dict(attrs)
   if tag=='meta': props[a.get('name') or a.get('property')]=a.get('content')
   if tag=='link' and a.get('rel')=='canonical': props['canonical']=a.get('href')
 props={}
 html=fetch(url)
 Parser().feed(html)
 title=re.search('<title>(.*?)</title>',html,re.S).group(1)
 assert props['canonical']==url and props['robots'].startswith('index') and 'application/ld+json' in html and re.search(r'<h1[ >]',html),url
 return dict(url=url,title=title,description=props['description'],social=props['og:title'],canonical=props['canonical'],robots=props['robots'])
sha=json.loads(Path('docs/v7/tests/merge.json').read_text())['merged']
def verify():
 assert json.loads(fetch(origin+'/deployment.json?revision='+sha))['commit']==sha
verify()
pages=[u for u in re.findall('<loc>(.*?)</loc>',fetch(origin+'/sitemap.xml')) if u.startswith(origin+'/x1-academic/course/')]
assert len(pages)==11
with ThreadPoolExecutor(3) as pool:
 rows=list(pool.map(check,pages))
assert len(set(r['title'] for r in rows))==len(set(r['description'] for r in rows))==11
verify()
print(json.dumps(dict(sha=sha,pages=rows),indent=2,ensure_ascii=False))
