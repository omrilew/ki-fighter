// Every asset path referenced by the game code must exist on disk (catches 404s
// after an asset is renamed or retired, e.g. PNG -> WebP).
const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const root=path.join(__dirname,'..');
const files=['index.html',...fs.readdirSync(root).filter(f=>f.endsWith('.js'))];
test('referenced asset files exist',()=>{
 const missing=[];
 for(const f of files){
  const src=fs.readFileSync(path.join(root,f),'utf8');
  for(const m of src.matchAll(/['"(]((?:assets|campaign)\/[A-Za-z0-9_\-./]+\.(?:png|webp|svg|jpg|json|js|mp3|ogg))/g)){
   if(!fs.existsSync(path.join(root,m[1])))missing.push(f+': '+m[1]);
  }
 }
 assert.deepEqual([...new Set(missing)],[]);
});
