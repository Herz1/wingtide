import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import media from '../src/media.json' with {type:'json'};
import {Sound} from '../src/sound.mjs';

const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
assert.doesNotMatch(html,/data:audio/i);
assert.ok(Buffer.byteLength(html)<1_600_000);
const tags=['splash','wash','menu','music0','music1','music2','music3'];
assert.deepEqual(Object.keys(media).sort(),tags.slice().sort());
for(const [tag,{file,bytes,sha256}] of Object.entries(media)){
 const data=readFileSync(new URL('../docs/media/'+file,import.meta.url));
 assert.equal(data.length,bytes,tag);
 assert.equal(createHash('sha256').update(data).digest('hex'),sha256,tag);
 assert.equal(file,tag+'-'+sha256.slice(0,8)+'.bin');
 assert.ok(html.includes(file),file);
}

const url=tag=>'./media/'+media[tag].file;
const requests=[],played=[];
const response={ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};
class FakeAudioContext {
 sampleRate=8;
 decodes=0;
 createDynamicsCompressor(){
  return {connect(){},threshold:{},knee:{},ratio:{},attack:{},release:{}};
 }
 createGain(){return {connect(){},gain:{setTargetAtTime(){}}}}
 createBuffer(){return {getChannelData:()=>new Float32Array(16)}}
 createBufferSource(){
  return {connect(){},start(){played.push(this.buffer)},stop(){}};
 }
 async decodeAudioData(data){
  this.decodes++;
  if(!data.byteLength)throw Error('Invalid audio');
  return {data};
 }
}
globalThis.window=globalThis;
globalThis.AudioContext=FakeAudioContext;
let respond=()=>response;
globalThis.fetch=async path=>{
 requests.push(path);
 return respond(path);
};

const sound=new Sound({music:100,effects:100});
assert.equal(await sound.sample('splash'),null);
assert.equal(requests.length,0);
sound.start();
assert.deepEqual(requests,['splash','wash','menu'].map(url));
const [first,second]=await Promise.all([sound.sample('splash'),sound.sample('splash')]);
assert.equal(first.data.byteLength,8);
assert.equal(first,second);
assert.equal(await sound.sample('splash'),first);
assert.equal(requests.length,3);
assert.equal(sound.ctx.decodes,3);

for(const failure of [
 ()=>{throw Error('Offline')},
 ()=>({ok:false,status:404}),
 ()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)})
]){
 const retry=new Sound({});
 retry.ctx=new FakeAudioContext();
 const before=requests.length;
 respond=failure;
 assert.equal(await retry.sample('wash'),null);
 respond=()=>response;
 const [a,b]=await Promise.all([retry.sample('wash'),retry.sample('wash')]);
 assert.ok(a);
 assert.equal(a,b);
 assert.deepEqual(requests.slice(before),[url('wash'),url('wash')]);
}

// Preloading shares the request with playback, and late songs cannot take over.
const slow=Promise.withResolvers();
respond=path=>path===url('music0')?slow.promise:response;
const warm=sound.preloadSong('music0');
assert.equal(sound.track,'menu');
const old=sound.song('music0');
await sound.song('music1');
assert.equal(played.at(-1),await sound.sample('music1'));
const count=played.length;
slow.resolve(response);
await Promise.all([warm,old]);
assert.equal(played.length,count);
assert.equal(requests.filter(path=>path===url('music0')).length,1);
assert.deepEqual([...sound.cache.keys()].sort(),['menu','music1','splash','wash']);

respond=()=>({ok:false,status:503});
await sound.song('music2');
assert.equal(sound.musicNode,null);
respond=()=>response;
await sound.song('music2');
assert.equal(played.length,count+1);
assert.equal(played.at(-1),await sound.sample('music2'));
assert.deepEqual([...sound.cache.keys()].sort(),['menu','music2','splash','wash']);
console.log('Media OK:',tags.length,'hashes,',Buffer.byteLength(html),'HTML bytes, loading, retry and song races');
