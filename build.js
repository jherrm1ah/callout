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
html=html.replace('<!--@CALLOUT@-->',()=>['shared/rivals.js','game/src/callout.js','game/src/fx.js','game/src/entry.js','game/src/cars.js','game/src/looks.js','game/src/gear.js','game/src/circuit.js','game/src/real.js','game/src/engine.js','game/src/commentary.js','game/src/match.js','game/src/railyard.js','game/src/stadium.js','game/src/controls.js'].map(js).join('\n'));
fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'dist/index.html'),html);
console.log('dist/index.html',(html.length/1e6).toFixed(2)+' MB');
