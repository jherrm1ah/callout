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
fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'dist/index.html'),html);
console.log('dist/index.html',(html.length/1e6).toFixed(2)+' MB');
