import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, copyFile, writeFile, rm, readFile, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
async function fixture(fn, dependencies = {}) {
 const root = await mkdtemp(path.join(tmpdir(), '校园 Skill with spaces '));
 try {
  await mkdir(path.join(root, 'scripts'));
  await mkdir(path.join(root, 'runtime/cli/src'), { recursive: true });
  await mkdir(path.join(root, 'runtime/mcp/src'), { recursive: true });
  await copyFile(path.join(repo,'campus-world-build/scripts/awc.mjs'), path.join(root,'scripts/awc.mjs'));
  await writeFile(path.join(root,'runtime/cli/package.json'),JSON.stringify({version:'test',dependencies}));
  await writeFile(path.join(root,'runtime/mcp/package.json'),JSON.stringify({dependencies:{}}));
  await writeFile(path.join(root,'runtime/mcp/src/index.mjs'),"throw Error('MCP service must never be started');");
  await writeFile(path.join(root,'runtime/cli/src/cli.mjs'),"console.log(JSON.stringify({ok:true,args:process.argv.slice(2),port:process.env.AWC_CDP_PORT,cwd:process.cwd()})); process.exitCode=process.argv.includes('--fail')?2:0;");
  const run = (args, env = {}) => spawnSync(process.execPath,[path.join(root,'scripts/awc.mjs'),...args],{cwd:root,encoding:'utf8',env:{...process.env,...env}});
  await fn(run,root);
 } finally { await rm(root,{recursive:true,force:true}); }
}
test('direct CLI works from a relocated Unicode/space path without the MCP service',()=>fixture(async run=>{
 const r=run(['editor scene','--project','a path with spaces']);assert.equal(r.status,0,r.stderr);assert.deepEqual(JSON.parse(r.stdout).args,['editor scene','--project','a path with spaces']);
}));
test('arguments remain literal instead of executing shell substitutions',()=>fixture(async (run,root)=>{
 const value='$(touch unwanted) `touch unwanted2` & echo no';const r=run(['help','--literal',value]);assert.equal(r.status,0);assert.equal(JSON.parse(r.stdout).args[2],value);for(const name of ['unwanted','unwanted2'])await assert.rejects(readFile(path.join(root,name)),{code:'ENOENT'});
}));
test('CLI failure exit code is preserved',()=>fixture(async run=>assert.equal(run(['help','--fail']).status,2)));
test('missing dependencies fail before dispatch and do not auto-install',()=>fixture(async run=>{
 const r=run(['editor save','--project','not-a-project']);assert.equal(r.status,1);const j=JSON.parse(r.stdout);assert.equal(j.dispatched,false);assert.ok(j.missing.some(x=>x.dependency==='campus-deliberately-missing-dependency'));
},{'campus-deliberately-missing-dependency':'1.0.0'}));
test('check does not start an editor, Agent or service',()=>fixture(async run=>{
 const r=run(['check']);assert.equal(r.status,0);const j=JSON.parse(r.stdout);assert.equal(j.ok,true);assert.equal(j.mcpServerRequired,false);assert.equal(j.cloudGenerationCliAvailable,false);
}));
test('setup on installed dependencies validates CLI startup only',()=>fixture(async run=>{
 const r=run(['setup']);assert.equal(r.status,0,r.stderr);const j=JSON.parse(r.stdout);assert.equal(j.cliHelpVerified,true);
}));
test('explicit port is preserved and default is unified',()=>fixture(async run=>{
 assert.equal(JSON.parse(run(['help'],{AWC_CDP_PORT:'54321'}).stdout).port,'54321');assert.equal(JSON.parse(run(['help'],{AWC_CDP_PORT:''}).stdout).port,'49221');
}));
test('launcher preserves the caller working directory',()=>fixture(async (run,root)=>assert.equal(JSON.parse(run(['help']).stdout).cwd,await realpath(root))));
test('synchronizing a changed lockfile requires setup before dispatch',()=>fixture(async (run,root)=>{
 const pkg=path.join(root,'runtime/cli'),lock=path.join(pkg,'package-lock.json');
 await mkdir(path.join(pkg,'node_modules'));await writeFile(lock,'original lock');
 await writeFile(path.join(pkg,'node_modules/.campus-cli-lock.sha256'),createHash('sha256').update('original lock').digest('hex'));
 assert.equal(run(['check']).status,0);await writeFile(lock,'updated lock');
 const r=run(['editor save']);assert.equal(r.status,1);const j=JSON.parse(r.stdout);assert.equal(j.dispatched,false);assert.ok(j.missing.some(x=>x.reason==='lockfile_changed'));
}));
