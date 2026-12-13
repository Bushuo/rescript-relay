// Verify immutable successful native jobs from Bushuo/relay before assembly.
import assert from 'node:assert/strict';
const repository = 'Bushuo/relay';
const run = 49114651695;
const expectedSha = '2b00c83edd91203fa226e5a61ec841d0c769aaa6';
const artifacts = [
  {id: 16676447084, name: 'relay-compiler-linux-musl', digest: 'sha256:444b66c7de36a0219042e06872e08dd4e37b40cfea36ada59fb38c043e6bf56a'},
  {id: 16677150071, name: 'relay-compiler-macos-arm64', digest: 'sha256:640e97bb1eb296483f541cf94ffaee654124502a212697e4b509deb52e3db5e9'},
];

async function api(path) {
  const response = await fetch('https://api.github.com/repos/' + repository + path, {
    headers: {
      Authorization: 'Bearer ' + process.env.GITHUB_TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  assert(response.ok, 'GitHub input verification ' + response.status + ' ' + path);
  return response.json();
}

const metadata = await api('/actions/runs/' + run);
assert.equal(metadata.head_sha, expectedSha);
assert.equal(metadata.path, '.github/workflows/ci.yml');
assert.equal(metadata.conclusion, 'success');
const jobs = (await api('/actions/runs/' + run + '/jobs?per_page=100')).jobs.filter((job) =>
  job.name.startsWith('Build and test '),
);
assert.equal(jobs.length, 2);
for (const job of jobs) assert.equal(job.conclusion, 'success', job.name);
for (const {id, name, digest} of artifacts) {
  const artifact = await api('/actions/artifacts/' + id);
  assert.equal(artifact.name, name);
  assert.equal(artifact.digest, digest);
  assert.equal(artifact.expired, false);
  assert.equal(artifact.workflow_run.id, run);
  console.log('PASS immutable successful native artifact ' + id + ' ' + name + ' ' + digest);
}
