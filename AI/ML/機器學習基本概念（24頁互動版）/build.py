"""在本機執行 python3 build.py，將這份 Marp 教材打包成可離線播放的 HTML。請只使用信任的 Markdown 及腳本。"""
from pathlib import Path
import base64, os, re, shutil, subprocess, tempfile
p=Path(__file__).resolve().parent
md=p/'機器學習基本概念.md'
cli=os.getenv('MARP_BIN') or shutil.which('marp')
if not cli:
    cli=next((str(x) for x in (Path.home()/'.npm/_npx').glob('*/node_modules/.bin/marp') if x.exists()),None)
if not cli: raise SystemExit('請先安裝 @marp-team/marp-cli，或指定 MARP_BIN 路徑。')
with tempfile.TemporaryDirectory() as d:
    dest=Path(d)/'offline.html'
    subprocess.run([cli,'--no-config','--html','--template','bespoke','--bespoke.progress','--bespoke.transition',str(md),'-o',str(dest)],cwd=p,check=True)
    html=dest.read_text()
def embed(m):
    f=p/m[1]
    mime={'.svg':'image/svg+xml','.png':'image/png'}[f.suffix]
    return 'data-figure="'+f.stem+'" src="data:'+mime+';base64,'+base64.b64encode(f.read_bytes()).decode()+'"'
html,n=re.subn(r'src="(assets/[^"]+\.(?:svg|png))"',embed,html)
html,count=re.subn(r'<script src="assets/lesson.js"[^>]*></script>','',html)
assert count==1 and n>0 and '</body>' in html
js=(p/'assets/lesson.js').read_text().replace('</script>',r'<\/script>')
html=html.replace('</body>','<script>\n'+js+'\n</script>\n</body>')
md.with_suffix('.html').write_text(html)
print(f'完成 {html.count("<section ")} 頁，嵌入 {n} 張圖。')
