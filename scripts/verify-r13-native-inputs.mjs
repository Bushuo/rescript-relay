// Reuse immutable successful native jobs, even though their old consumer
// smoke matrix failed for the unrelated distro Watchman prerequisite.
import assert from 'node:assert/strict';
const repository='Bushuo/rescript-relay';
const run=47714209549;
async function api(path){
 const response=await fetch('https://api.github.com/repos/'+repository+path,{headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
 assert(response.ok,'GitHub input verification '+response.status+' '+path);return response.json();
}
const metadata=await api('/actions/runs/'+run);
assert.equal(metadata.head_sha,'a6b9410b1bed51dbe12ea2d52b63d2c08b0379bf');
assert.equal(metadata.path,'.github/workflows/build-release.yml');
const jobs=(await api('/actions/runs/'+run+'/jobs?per_page=100')).jobs.filter(job=>job.name.startsWith('build-compiler / Build and test '));
assert.equal(jobs.length,2);for(const job of jobs)assert.equal(job.conclusion,'success',job.name);
for(const [id,name,digest] of [
 [16015171204,'relay-compiler-linux-x64','sha256:723be8972d3902f7e0f1a9f75ce8291d0710de0f519fc0fef01abe5d3de24377'],
 [16014932379,'relay-compiler-macos-arm64','sha256:f96b36352620a2c804011adb8a95db7a311d5b35f7c5cdd98fdd6987395a0a97'],
]){
 const artifact=await api('/actions/artifacts/'+id);
 assert.equal(artifact.name,name);assert.equal(artifact.digest,digest);assert.equal(artifact.expired,false);assert.equal(artifact.workflow_run.id,run);
 console.log('PASS immutable successful native artifact '+id+' '+name+' '+digest);
}
