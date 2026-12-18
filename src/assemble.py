import json,re
head=open('src/head.html').read();body=open('src/body.js').read()
geo=open('tools/geo/geo.json').read()
src=lambda n:open('src/'+n).read()
w1=src('w1_data.js').replace('__GEO__',geo)
world=''.join(src(n)+'\n' for n in ['w2_tex.js','w3_ground.js','w4_lots.js','w5_trees.js','w6_built.js','w7_masjid.js','w8_cars.js','w9_fauna.js','w10_map.js','w11_extras.js'])
assert body.count('/*@W1@*/')==1 and body.count('/*@WORLD@*/')==1
body=body.replace('/*@W1@*/',w1).replace('/*@WORLD@*/',world)
html=head+'<script>\n'+body+'\n</script>\n</body>\n</html>\n'
open('index.html','w').write(html)
pass
print(len(html))
