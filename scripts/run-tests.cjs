#!/usr/bin/env node
/*
 * Ki Fighter test runner: starts a static server on a free port, runs the unit
 * tests and every browser e2e test, prints a pass/fail summary.
 *
 *   node scripts/run-tests.cjs              # everything
 *   node scripts/run-tests.cjs --unit       # unit/static tests only (no browser)
 *   node scripts/run-tests.cjs --e2e        # browser tests only
 *   node scripts/run-tests.cjs --jobs 4     # run e2e tests 4 at a time (default 3)
 *   node scripts/run-tests.cjs namek-relay  # only tests whose file name contains the text
 *
 * Browser tests need Playwright (npm i --no-save playwright) and a Chromium build.
 * Set TEST_URL to reuse an already running server instead of starting one.
 */
'use strict';
const {spawn}=require('node:child_process');
const net=require('node:net');
const fs=require('node:fs');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const testsDir=path.join(root,'tests');
const args=process.argv.slice(2);
const flag=n=>args.includes(n);
const jobsArg=args.indexOf('--jobs');
const jobs=jobsArg>=0?Math.max(1,+args[jobsArg+1]||3):3;
const filters=args.filter((a,i)=>!a.startsWith('--')&&!(jobsArg>=0&&i===jobsArg+1));

const all=fs.readdirSync(testsDir).filter(f=>/\.(cjs|js)$/.test(f)).sort();
const isUnit=f=>/\.test\.(cjs|js)$/.test(f)||f==='smoke.cjs';
let unit=all.filter(isUnit);
let e2e=all.filter(f=>!isUnit(f));
if(flag('--unit'))e2e=[];
if(flag('--e2e'))unit=[];
if(filters.length){const m=f=>filters.some(x=>f.includes(x));unit=unit.filter(m);e2e=e2e.filter(m)}

function freePort(){return new Promise((res,rej)=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>res(p))});s.on('error',rej)})}
function run(file,env){
  return new Promise(resolve=>{
    const t0=Date.now();
    const argv=/\.test\.(cjs|js)$/.test(file)?['--test',path.join('tests',file)]:[path.join('tests',file)];
    const child=spawn(process.execPath,argv,{cwd:root,env:{...process.env,...env}});
    let out='';
    child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>out+=d);
    const timer=setTimeout(()=>{out+='\n[run-tests] timed out after 240s\n';child.kill('SIGKILL')},240000);
    child.on('close',code=>{clearTimeout(timer);resolve({file,ok:code===0,secs:(Date.now()-t0)/1000,out})});
  });
}
function report(r){
  console.log(`${r.ok?'PASS':'FAIL'}  ${r.file}  (${r.secs.toFixed(1)}s)`);
  if(!r.ok)console.log(r.out.split('\n').slice(-25).map(l=>'      '+l).join('\n'));
}
async function pool(files,env,results){
  let i=0;
  await Promise.all(Array.from({length:Math.min(jobs,files.length)},async()=>{
    while(i<files.length){const r=await run(files[i++],env);results.push(r);report(r)}
  }));
}
(async()=>{
  const results=[];
  console.log(`Unit/static tests: ${unit.length}, browser e2e tests: ${e2e.length}`);
  for(const f of unit){const r=await run(f,{});results.push(r);report(r)}
  let server;
  if(e2e.length){
    if(!process.env.TEST_URL){
      const port=await freePort();
      server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});
      process.env.TEST_URL=`http://127.0.0.1:${port}/`;
      await new Promise(r=>setTimeout(r,800));
    }
    console.log(`Serving ${process.env.TEST_URL}`);
    await pool(e2e,{},results);
  }
  if(server)server.kill();
  const failed=results.filter(r=>!r.ok);
  console.log('\n===== SUMMARY =====');
  for(const r of results.sort((a,b)=>a.file.localeCompare(b.file)))console.log(`${r.ok?'PASS':'FAIL'}  ${r.file}`);
  console.log(`${results.length-failed.length}/${results.length} passed`+(failed.length?`, FAILED: ${failed.map(r=>r.file).join(', ')}`:''));
  process.exit(failed.length?1:0);
})();
