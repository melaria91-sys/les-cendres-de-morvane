#!/usr/bin/env python3
"""Génère dist/morvane.html (jeu en un seul fichier, CSS + JS + polices et textures inlinés) et dist/bundle.js (pour `node --check`).
Usage : python3 tools/bundle.py"""
import re,os,base64
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
rd=lambda p:open(p,encoding='utf-8').read()
idx=rd('index.html');srcs=re.findall(r'<script src="(.*?)"></script>',idx)
js='\n'.join(rd(s) for s in srcs)
MIME={'woff2':'font/woff2','svg':'image/svg+xml','png':'image/png'}   # ressources de assets/ appelées par les feuilles de style : intégrées en base64 (fichier unique)
def css(m):
    c=rd(m.group(1));return '<style>'+re.sub(r"url\(['\"]?\.\./(assets/[^)'\"]+)['\"]?\)",lambda u:'url(data:'+MIME[u.group(1).rsplit('.',1)[1]]+';base64,'+base64.b64encode(open(u.group(1),'rb').read()).decode()+')',c)+'</style>'
h=re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">',css,re.sub(r'<script src=.*?</script>\n?','',idx)).replace('</body>','<script>'+js+'</script></body>')
os.makedirs('dist',exist_ok=True)
open('dist/morvane.html','w',encoding='utf-8').write(h);open('dist/bundle.js','w',encoding='utf-8').write(js)
print('OK',len(h),'octets,',len(srcs),'scripts')
