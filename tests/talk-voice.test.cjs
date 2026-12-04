const test=require('node:test');const assert=require('node:assert/strict');
require('../ki-audio.js');
const {talkVoice}=globalThis.KiAudio;
test('known speakers map to distinct voices',()=>{
 const names=['Gohan','Bulma','Goku','Piccolo','Vegeta','Nappa','Raditz','Frieza','Krillin','Master Roshi'];
 const keys=names.map(n=>{const v=talkVoice(n);assert.ok(v.id&&v.id!=='hash',n);return v.f+v.type});
 assert.equal(new Set(keys).size,names.length);
 assert.ok(talkVoice('Gohan').f>talkVoice('Goku').f&&talkVoice('Goku').f>talkVoice('Piccolo').f);
 assert.ok(talkVoice('Piccolo').n>0.3);
 assert.ok(talkVoice('Master Roshi').f<talkVoice('Krillin').f);
});
test('unknown speakers hash to a stable pitch',()=>{
 assert.deepEqual(talkVoice('Old Villager'),talkVoice('Old Villager'));
 assert.notEqual(talkVoice('Old Villager').f,talkVoice('Farmer Bo').f);
 assert.equal(talkVoice('Zed').id,'hash');
 assert.equal(talkVoice(1.5).f,360);
});
