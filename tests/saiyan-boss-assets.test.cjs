const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {join}=require('node:path');

const root=join(__dirname,'..');
const dir=join(root,'assets','saiyan-bosses');
const art=require('../assets/saiyan-bosses/manifest.json');
const dimensions=buffer=>[buffer.readUInt32BE(16),buffer.readUInt32BE(20)];

test('Saiyan boss cels preserve their uploaded sources and complete crop bounds',()=>{
  assert.deepEqual(art.cell,[128,192]);
  assert.deepEqual(art.anchor,[64,180]);
  assert.equal(art.sourceScale,1);
  assert.deepEqual(Object.keys(art.actors).sort(),['nappa','vegeta']);
  let count=0;
  for(const {source,sha256,clips} of Object.values(art.actors)){
    const original=readFileSync(join(root,source));
    assert.equal(createHash('sha256').update(original).digest('hex'),sha256);
    const [sourceWidth,sourceHeight]=dimensions(original);
    for(const {file,frames,rows,poses} of Object.values(clips)){
      assert.deepEqual(dimensions(readFileSync(join(dir,file))),[128*frames,192*rows.length]);
      assert.equal(poses.length,frames*rows.length);
      poses.forEach(({rect,anchor,sourceRect,sourceWindow,durationMs},index)=>{
        assert.deepEqual(rect,[(index%frames)*128,Math.floor(index/frames)*192,128,192]);
        assert.deepEqual(anchor,[64,180]);
        assert.ok(durationMs>0);
        const [x,y,w,h]=sourceRect;
        const [sx,sy,sw,sh]=sourceWindow;
        assert.ok(sx>=0&&sy>=0&&sx+sw<=sourceWidth&&sy+sh<=sourceHeight);
        assert.ok(x>sx&&y>sy&&x+w<sx+sw&&y+h<sy+sh,`${file}, cel ${index+1}`);
        assert.ok(w>0&&w<128&&h>0&&h<180);
        count++;
      });
    }
  }
  assert.equal(count,116);
});
