// Generic public-tooling fixture. Hosted CI validates one-shot builds only.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
const tarball=resolve(process.argv[2]);
const cwd=mkdtempSync(join(tmpdir(),'relay-r13-smoke-'));
console.log('Smoke workspace: '+cwd);
function run(command,args,env=process.env){const result=spawnSync(command,args,{cwd,env,encoding:'utf8'});process.stdout.write(result.stdout??'');process.stderr.write(result.stderr??'');assert.equal(result.status,0,command+' '+args.join(' '));}
writeFileSync(join(cwd,'package.json'),JSON.stringify({name:'relay-r13-smoke',private:true,type:'module',dependencies:{rescript:'13.0.0-alpha.7','@rescript/runtime':'13.0.0-alpha.7','@rescript/react':'0.15.0',react:'19.3.0','react-dom':'19.3.0','react-relay':'20.1.1','relay-runtime':'20.1.1','relay-test-utils':'20.1.1'}},null,2));
run('npm',['install','--ignore-scripts','--legacy-peer-deps','--no-audit','--no-fund']);
run('npm',['install','--legacy-peer-deps','--no-audit','--no-fund',tarball]);
writeFileSync(join(cwd,'schema.graphql'),'type Query { viewer(id: ID): User }\ntype User { id: ID!, name: String! }\n');
writeFileSync(join(cwd,'relay.config.cjs'),`module.exports={src:'./src',schema:'./schema.graphql',artifactDirectory:'./src/__generated__',language:'rescript',noSourceControl:true};\n`);
writeFileSync(join(cwd,'rescript.json'),JSON.stringify({name:'relay-r13-smoke',sources:[{dir:'src',subdirs:true}],dependencies:['@rescript/react','rescript-relay'],'ppx-flags':['rescript-relay/ppx'],jsx:{version:4},'package-specs':{module:'esmodule','in-source':true},suffix:'.res.mjs'},null,2));
mkdirSync(join(cwd,'src/__generated__'),{recursive:true});
writeFileSync(join(cwd,'src/Compatibility.res'),'module Query = %relay(`query CompatibilityQuery($id: ID) { viewer(id: $id) { id name } }`)\nlet use = Query.use\n');
// Upstream relay-bin's should_use_watchman selects FileSourceKind::WalkDir
// when FORCE_NO_WATCHMAN is present. This is a real one-shot generation path,
// not a mocked generator or an error fallback; no Watchman install is needed.
run(process.execPath,[join(cwd,'node_modules/rescript-relay/compiler.js')],{...process.env,FORCE_NO_WATCHMAN:'1'});
const dir=join(cwd,'src/__generated__');
const names=readdirSync(dir).filter(name=>name.endsWith('.res'));
assert(names.includes('CompatibilityQuery_graphql.res'));
for(const name of names)assert(!readFileSync(join(dir,name),'utf8').includes('%raw(json`'),name);
run(join(cwd,'node_modules/.bin/rescript-rust'),['build']);
console.log('PASS installed package: one-shot WalkDir generation and ReScript 13 compilation without Watchman');
