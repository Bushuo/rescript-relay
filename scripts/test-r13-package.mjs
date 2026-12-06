// Generic public-tooling fixture. No Gongbu source/schema/data is used.
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
const tarball=resolve(process.argv[2]);
const cwd=mkdtempSync(join(tmpdir(),'relay-r13-smoke-'));
console.log('Smoke workspace: '+cwd);
function run(command,args){const result=spawnSync(command,args,{cwd,encoding:'utf8'});process.stdout.write(result.stdout??'');process.stderr.write(result.stderr??'');assert.equal(result.status,0,command+' '+args.join(' '));}
writeFileSync(join(cwd,'package.json'),JSON.stringify({name:'relay-r13-smoke',private:true,type:'module',dependencies:{rescript:'13.0.0-alpha.7','@rescript/runtime':'13.0.0-alpha.7','@rescript/react':'0.15.0',react:'19.3.0','react-dom':'19.3.0','react-relay':'20.1.1','relay-runtime':'20.1.1','relay-test-utils':'20.1.1'}},null,2));
run('npm',['install','--ignore-scripts','--legacy-peer-deps','--no-audit','--no-fund']);
run('npm',['install','--legacy-peer-deps','--no-audit','--no-fund',tarball]);
writeFileSync(join(cwd,'.watchmanconfig'),'{}\n');
writeFileSync(join(cwd,'schema.graphql'),'type Query { viewer(id: ID): User }\ntype User { id: ID!, name: String! }\n');
writeFileSync(join(cwd,'relay.config.cjs'),`module.exports={src:'./src',schema:'./schema.graphql',artifactDirectory:'./src/__generated__',language:'rescript',noSourceControl:true};\n`);
writeFileSync(join(cwd,'rescript.json'),JSON.stringify({name:'relay-r13-smoke',sources:[{dir:'src',subdirs:true}],dependencies:['@rescript/react','rescript-relay'],'ppx-flags':['rescript-relay/ppx'],jsx:{version:4},'package-specs':{module:'esmodule','in-source':true},suffix:'.res.mjs'},null,2));
const {mkdirSync}=await import('node:fs');mkdirSync(join(cwd,'src/__generated__'),{recursive:true});
const source=join(cwd,'src/Compatibility.res');
const original='module Query = %relay(`query CompatibilityQuery($id: ID) { viewer(id: $id) { id name } }`)\nlet use = Query.use\n';
writeFileSync(source,original);
const compiler=join(cwd,'node_modules/rescript-relay/compiler.js');
function compile(label){
 const dir=join(cwd,'src/__generated__');
 const names=readdirSync(dir).filter(name=>name.endsWith('.res'));
 assert(names.includes('CompatibilityQuery_graphql.res'));
 for(const name of names)assert(!readFileSync(join(dir,name),'utf8').includes('%raw(json`'),name);
 run(join(cwd,'node_modules/.bin/rescript-rust'),['build']);
 console.log('PASS '+label+': native generation and ReScript 13 compilation');
}
run(process.execPath,[compiler]);compile('one-shot');
let resolveDone,rejectDone;
const done=new Promise((resolve,reject)=>{resolveDone=resolve;rejectDone=reject;});
const child=spawn(process.execPath,[compiler,'--watch'],{cwd,detached:true,stdio:['ignore','pipe','pipe']});
const timeout=setTimeout(()=>rejectDone(new Error('watch generation timeout')),60000);
let pending='',generation=0;
function onData(data){
 process.stdout.write(data);
 pending+=data.toString().replace(/\x1b\[[0-9;]*m/g,'');
 let newline;
 while((newline=pending.indexOf('\n'))!==-1){
  const line=pending.slice(0,newline);pending=pending.slice(newline+1);
  if(!line.includes('Compilation completed.'))continue;
  try{
   generation++;compile('watch '+generation);
   const generated=readFileSync(join(cwd,'src/__generated__/CompatibilityQuery_graphql.res'),'utf8');
   if(generation===1)writeFileSync(source,original.replace('{ id name }','{ __typename id name }'));
   else if(generation===2){assert(generated.includes('@live __typename:'));writeFileSync(source,original);}
   else if(generation===3){assert(!generated.includes('@live __typename:'));resolveDone();}
  }catch(error){rejectDone(error);}
 }
}
child.stdout.on('data',onData);child.stderr.on('data',onData);
child.on('error',rejectDone);child.on('exit',(code,signal)=>rejectDone(new Error('watch exited '+code+'/'+signal)));
try{await done;console.log('PASS installed package: one-shot and three watch generations');}
finally{clearTimeout(timeout);writeFileSync(source,original);process.kill(-child.pid,'SIGTERM');}
