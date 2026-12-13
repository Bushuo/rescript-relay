// Assemble an artifact-only fork: preserve the integrity-pinned upstream PPX,
// replace native generators from this workflow, and apply reviewed source fixes.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, copyFileSync, chmodSync} from 'node:fs';
import {join, resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const expected='2b00c83edd91203fa226e5a61ec841d0c769aaa6';
const integrity='bp1bd3J+KgPW+ZzuLLpcbkGPhtnn9plaVK4epjqHkk2OHsb/eILcJizibbTo1sxpRqDw6KBXjRfx9Chu6dZd/A==';
const out=join(root,'r13-dist');
mkdirSync(out,{recursive:true});
const response=await fetch('https://registry.npmjs.org/rescript-relay/-/rescript-relay-4.6.0.tgz');
assert(response.ok,'upstream package fetch failed');
const bytes=Buffer.from(await response.arrayBuffer());
assert.equal(createHash('sha512').update(bytes).digest('base64'),integrity);
const archive=join(out,'upstream.tgz');writeFileSync(archive,bytes);
const stage=join(out,'stage');rmSync(stage,{recursive:true,force:true});mkdirSync(stage);
execFileSync('tar',['-xzf',archive,'-C',stage]);
const pkg=join(stage,'package');
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const ppxFiles=readdirSync(pkg).filter(name=>name.startsWith('ppx-'));
assert(ppxFiles.includes('ppx-linux') && ppxFiles.includes('ppx-macos-arm64'));
const originalPpx=Object.fromEntries(ppxFiles.map(name=>[name,digest(join(pkg,name))]));
for(const name of readdirSync(pkg)) {
 if(name.startsWith('relay-compiler-') || ['rescript-relay-compiler.exe','ppx','ppx.exe'].includes(name)) {
  rmSync(join(pkg,name),{recursive:true,force:true});
 }
}
const provenance={
 generatorSource:expected,
 upstreamPackageBase:'4.6.0',
 upstreamOrderingFix:'7a57ac7a7994c0b7746c2a135fb68081d84cdb0d',
 upstreamInstaller:'407874929aadf8e4b41e27a2fc70feae949f5190',
 upstreamVersion:'4.6.1-rescript13.0',
 upstreamIntegrity:'sha512-'+integrity,
 linuxCompiler:'static-musl',
 ppx:originalPpx,
 compilers:{}
};
for(const platform of ['linux-musl','macos-arm64']) {
 const artifact=join(root,'binaries','relay-compiler-'+platform);
 assert.equal(readFileSync(join(artifact,'SOURCE_COMMIT'),'utf8').trim(),expected);
 for(const line of readFileSync(join(artifact,'SHA256SUMS'),'utf8').trim().split('\n')) {
  const match=line.match(/^([0-9a-f]{64})\s+([A-Za-z0-9_.-]+)$/);assert(match,'invalid checksum manifest');
  assert.equal(digest(join(artifact,match[2])),match[1],platform+'/'+match[2]);
 }
 const target=join(pkg,'relay-compiler-'+platform);mkdirSync(target);
 copyFileSync(join(artifact,'relay'),join(target,'relay'));chmodSync(join(target,'relay'),0o755);
 provenance.compilers[platform]=digest(join(target,'relay'));
}
copyFileSync(join(root,'packages/rescript-relay/src/RescriptRelay_Internal.res'),join(pkg,'src/RescriptRelay_Internal.res'));
assert(!readFileSync(join(pkg,'src/RescriptRelay_Internal.res'),'utf8').includes('%raw(json`'));
copyFileSync(join(root,'packages/rescript-relay/scripts/release-postinstall.js'),join(pkg,'postinstall.js'));
copyFileSync(join(root,'packages/rescript-relay/package.json'),join(pkg,'package.json'));
assert(!JSON.parse(readFileSync(join(pkg,'package.json'),'utf8')).dependencies?.['detect-libc']);
for(const [name,sha] of Object.entries(originalPpx))assert.equal(digest(join(pkg,name)),sha,'PPX changed');
writeFileSync(join(pkg,'R13-PROVENANCE.json'),JSON.stringify(provenance,null,2)+'\n');
execFileSync('npm',['pack','--ignore-scripts','--pack-destination',out],{cwd:pkg,stdio:'inherit'});
const tarball=join(out,'rescript-relay-4.6.1-rescript13.0.tgz');
writeFileSync(join(out,'SHA256SUMS'),digest(tarball)+'  '+tarball.split('/').at(-1)+'\n');
copyFileSync(join(pkg,'R13-PROVENANCE.json'),join(out,'R13-PROVENANCE.json'));
console.log('Verified untouched PPX and immutable static-musl generator provenance; packed '+tarball);
