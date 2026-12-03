#!/usr/bin/env node
// Portable direct CLI launcher. No MCP client/server or Agent subprocess is used here.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const runtime = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../runtime');
const entry = path.join(runtime, 'cli/src/cli.mjs');
const argv = process.argv.slice(2);
const json = value => process.stdout.write(JSON.stringify(value, null, 2) + '\n');
const lockHash = folder => {
  const file = path.join(runtime, folder, 'package-lock.json');
  return fs.existsSync(file) ? createHash('sha256').update(fs.readFileSync(file)).digest('hex') : null;
};
const marker = folder => path.join(runtime, folder, 'node_modules/.campus-cli-lock.sha256');

function inspect() {
  const missing = [];
  let version;
  for (const folder of ['cli', 'mcp']) {
    const pkgFile = path.join(runtime, folder, 'package.json');
    if (!fs.existsSync(pkgFile)) { missing.push({ package: folder, reason: 'source_missing' }); continue; }
    const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
    if (folder === 'cli') version = pkg.version;
    const require = createRequire(pkgFile);
    for (const dependency of Object.keys(pkg.dependencies || {})) {
      try { require.resolve(dependency); }
      catch { missing.push({ package: folder, dependency, reason: 'dependency_missing' }); }
    }
    const expected = lockHash(folder);
    if (expected && (!fs.existsSync(marker(folder)) || fs.readFileSync(marker(folder), 'utf8').trim() !== expected)) {
      missing.push({ package: folder, reason: 'lockfile_changed' });
    }
  }
  if (!fs.existsSync(entry)) missing.push({ reason: 'cli_entry_missing' });
  const nodeSupported = Number(process.versions.node.split('.')[0]) >= 22;
  return { ok: nodeSupported && missing.length === 0, node: process.versions.node, nodeSupported,
    cliVersion: version, missing, mcpServerRequired: false,
    cloudGenerationCliAvailable: false, namedTestProjectsOnly: true,
    help: 'node <skill>/scripts/awc.mjs help',
    next: !nodeSupported ? 'Install Node.js 22 or newer.' : missing.length ? 'Run node <skill>/scripts/awc.mjs setup once to install dependencies.' : 'Read CLI help and verify the target project before editing.' };
}

function npmScript() {
  const candidates = [process.env.npm_execpath,
    path.resolve(path.dirname(process.execPath), '../lib/node_modules/npm/bin/npm-cli.js'),
    path.resolve(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js')];
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    try {
      const real = fs.realpathSync(path.join(dir, process.platform === 'win32' ? 'npm.cmd' : 'npm'));
      candidates.push(real.endsWith('.js') ? real : path.join(path.dirname(real), 'node_modules/npm/bin/npm-cli.js'));
    } catch {}
  }
  const found = candidates.find(p => p && path.basename(p) === 'npm-cli.js' && fs.existsSync(p));
  if (!found) throw Error('npm was not found alongside Node.js. Install a Node.js distribution that includes npm.');
  return found;
}

function child(args, cwd, stdio = 'inherit') {
  const result = spawnSync(process.execPath, args, { cwd, stdio, shell: false,
    env: { ...process.env, AWC_CDP_PORT: process.env.AWC_CDP_PORT || '49221' } });
  if (result.error) throw result.error;
  return result;
}

// Standalone installations use the host CLI when no runtime snapshot is present.
if (!fs.existsSync(runtime)) {
  const probeOnly = ['check', 'setup'].includes(argv[0]);
  const executable = process.env.CAMPUS_WORLD_CLI || 'douyin-world';
  const help = executable.endsWith('douyin-world') ? '--help' : 'help';
  const args = probeOnly || (argv.length === 1 && argv[0] === 'help') ? [help] : argv;
  const result = spawnSync(executable, args, {
    shell: false, stdio: probeOnly ? 'pipe' : 'inherit', encoding: 'utf8'
  });
  if (probeOnly || result.error) {
    json({ ok: result.status === 0, cliHelpVerified: probeOnly && result.status === 0,
      source: executable, error: result.error?.message,
      next: result.status === 0 ? undefined : 'Set CAMPUS_WORLD_CLI to your installed CLI executable.' });
  }
  process.exit(result.status ?? 1);
}

try {
  const state = inspect();
  if (argv[0] === 'check') {
    if (argv.length !== 1) throw Error('check takes no arguments.');
    json(state); process.exitCode = state.ok ? 0 : 1;
  } else if (argv[0] === 'setup') {
    if (argv.length !== 1) throw Error('setup takes no arguments.');
    if (!state.nodeSupported || state.missing.some(x => !['dependency_missing', 'lockfile_changed'].includes(x.reason))) {
      json(state); process.exitCode = 1;
    } else {
      let failed = false;
      if (state.missing.length) {
        const npm = npmScript();
        for (const folder of ['cli', 'mcp']) {
          const result = child([npm, 'ci', '--ignore-scripts', '--omit=dev'], path.join(runtime, folder));
          if (result.status !== 0) { failed = true; break; }
          const hash = lockHash(folder);
          if (hash) fs.writeFileSync(marker(folder), hash + '\n');
        }
      }
      const after = inspect();
      const probe = after.ok && !failed ? child([entry, 'help'], process.cwd(), 'pipe') : null;
      let help;
      try { help = probe ? JSON.parse(probe.stdout.toString('utf8')) : null; } catch {}
      const verified = probe?.status === 0 && help?.ok === true;
      json({ ...after, ok: after.ok && !failed && verified, cliHelpVerified: verified,
        scope: 'Dependency install and CLI startup only; editor, generation, billing and placement are not verified.' });
      process.exitCode = after.ok && !failed && verified ? 0 : 1;
    }
  } else if (!state.ok) {
    json({ ...state, dispatched: false }); process.exitCode = 1;
  } else {
    const result = child([entry, ...argv], process.cwd());
    process.exitCode = result.status ?? 1;
  }
} catch (error) {
  json({ ok: false, error: { code: 'launcher_failed', message: error.message } });
  process.exitCode = 1;
}
