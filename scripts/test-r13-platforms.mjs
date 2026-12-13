import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import path from 'node:path';
const source=readFileSync(new URL('../packages/rescript-relay/scripts/release-postinstall.js',import.meta.url),'utf8');
function platform(os,arch){
 const fs={
  existsSync:(p)=>!String(p).includes('rescript-relay-compiler') && !String(p).endsWith('/ppx') && !String(p).endsWith('\\ppx'),
  chmodSync:()=>{},
  unlinkSync:()=>{},
  rmSync:()=>{},
  copyFileSync:()=>{},
  statSync:()=>({}),
 };
 const modules={
  path,
  fs,
  'child_process':{
   execSync:()=>'64\n',
   spawnSync:(bin,args)=>{
    assert.equal(path.basename(bin),'rescript-relay-compiler.exe');
    assert.equal(args[0],'--version');
    return {status:0,signal:null,error:null,stdout:'relay 20.1.1\n',stderr:''};
   },
  },
 };
 return runInNewContext(
  source+'\ngetRelayCompilerPlatformSuffix();',
  {require:name=>modules[name],process:{platform:os,arch,env:{},exit:()=>{throw new Error('exit');}},console,__dirname:'/fixture'}
 );
}
assert.equal(platform('darwin','arm64'),'macos-arm64');
assert.equal(platform('linux','x64'),'linux-musl');
for(const [os,arch] of [['darwin','x64'],['linux','arm64'],['win32','x64'],['linux','ia32']]){
 assert.throws(()=>platform(os,arch),/supports only macOS arm64 and Linux x64/);
}
console.log('PASS supported platform selection, musl Linux payload, startup probe, and fail-closed unsupported targets');
