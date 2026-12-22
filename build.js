// Builds dist/index.html: inlines game/assets/* as base64 into game/src/index.html.
const fs=require('fs'),path=require('path');
const A=path.join(__dirname,'game/assets');
const man=JSON.parse(fs.readFileSync(path.join(A,'manifest.json'),'utf8'));
let html=fs.readFileSync(path.join(__dirname,'game/src/index.html'),'utf8');
for(const [key,file] of Object.entries(man)){
  const b64=fs.readFileSync(path.join(A,file)).toString('base64');
  if(!html.includes(key))throw new Error('placeholder missing: '+key);
  html=html.split(key).join(b64);
}
// Inlined after the main game script: rival calls (shared logic + client), post-processing, Race Entry.
const js=f=>{const c=fs.readFileSync(path.join(__dirname,f),'utf8');if(/<\/script/i.test(c))throw new Error(f+' contains </script');return '<script>\n'+c+'\n</script>'};
if(!html.includes('<!--@CALLOUT@-->'))throw new Error('placeholder missing: <!--@CALLOUT@-->');
const data='<script type="application/octet-stream" id="drv-data">'+fs.readFileSync(path.join(A,'drivers.bin')).toString('base64')+'</script>\n<script type="application/json" id="drv-index">'+fs.readFileSync(path.join(A,'drivers.json'),'utf8')+'</script>\n<script type="application/json" id="drv-faces">'+fs.readFileSync(path.join(A,'driver-faces.json'),'utf8')+'</script>\n';
html=html.replace('<!--@CALLOUT@-->',()=>data+['shared/rivals.js','game/src/callout.js','game/src/fx.js','game/src/entry.js','game/src/cars.js','game/src/looks.js','game/src/gear.js','game/src/drivers.js','game/src/circuit.js','game/src/real.js','game/src/engine.js','game/src/commentary.js','game/src/match.js','game/src/railyard.js','game/src/stadium.js','game/src/controls.js','game/src/cockpit.js','game/src/garage.js','game/src/locker.js','game/src/garagecall.js'].map(js).join('\n'));
fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'dist/index.html'),html);
console.log('dist/index.html',(html.length/1e6).toFixed(2)+' MB');
