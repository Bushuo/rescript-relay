import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import path from 'node:path';
const source=readFileSync(new URL('../packages/rescript-relay/scripts/release-postinstall.js',import.meta.url),'utf8');
function platform(os,arch,musl=false){
 const fs={existsSync:()=>true,chmodSync:()=>{},unlinkSync:()=>{},rmSync:()=>{},copyFileSync:()=>{}};
 const modules={path,fs,'child_process':{execSync:()=> '64\n'},'detect-libc':{isNonGlibcLinuxSync:()=>musl}};
 return runInNewContext(source+'\ngetRelayCompilerPlatformSuffix();',{require:name=>modules[name],process:{platform:os,arch,env:{},exit:()=>{throw new Error('exit');}},console,__dirname:'/fixture'});
}
assert.equal(platform('darwin','arm64'),'macos-arm64');
assert.equal(platform('linux','x64'),'linux-x64');
for(const [os,arch,musl] of [['darwin','x64',false],['linux','x64',true],['linux','arm64',false],['win32','x64',false]]){
 assert.throws(()=>platform(os,arch,musl),/supports only macOS arm64 and Linux x64 glibc/);
}
console.log('PASS supported platform selection and fail-closed unsupported targets');
