# Adapte la page « jumeau numérique » exportée pour le site weatherstation.cielnewton.fr.
# Robuste aux re-minifications (pas de dépendance aux noms de variables).
# Usage : python3 dashboard/scripts/adapt-station-3d.py ~/Downloads/Station_meteo_ws-clichy.html dashboard/public/station-3d.html
import re,sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def sub(pat,new,flags=0,optional=False):
    global s
    n=len(re.findall(pat,s,flags))
    if n==0 and optional: print('  (absent)',pat[:60]); return
    assert n==1,(pat[:80],n)
    s=re.sub(pat,lambda m:new(m) if callable(new) else new,s,flags=flags); print('  ok',pat[:60])
# 1. Pipeline de présentation + légende (absents des versions récentes)
sub(r'<ol class="pipe" data-pipe></ol>','<ol class="pipe" data-pipe style="display:none"></ol>',optional=True)
sub(r'  <div class="legend">.*?</div>\n','',optional=True)
# 2. Modale « mail quotidien » + PDF embarqué → coquille vide (le JS y attache des écouteurs)
sub(r'  <div class="modal" data-modal.*?<script type="application/json" id="ws-report-pdf">[^\n]*',
    '  <div class="modal" data-modal hidden><button type="button" data-close hidden></button></div>',re.S)
# 3. Données : API du site en relatif (clé injectée par nginx), plus de sonde vers 127.0.0.1:8787
sub(r'(?<=[,\s])(\w+)="https://weatherstation\.cielnewton\.fr"(?=,)',lambda m:m.group(1)+'=""')
sub(r'\[\{name:"mcp",base:[^\]]*?\},\{name:"api",base:\w+,key:!0\}\]','[{name:"api",base:"",key:!1}]')
# 4. Bouton clé masqué, lien retour vers le dashboard
sub(r'<button class="btn" data-key-btn disabled>','<button class="btn" data-key-btn disabled style="display:none">')
sub(r'<div class="spacer"></div>','<div class="spacer"></div>\n    <a class="btn" href="/" style="text-decoration:none">← Dashboard</a>')
open(dst,'w',encoding='utf-8').write(s); print(len(s.encode()),'octets')
