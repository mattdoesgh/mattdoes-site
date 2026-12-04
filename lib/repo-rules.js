// Repo rules that used to be prose in AGENTS.md. Each one is a pure check
// over files, so test/repo-rules.test.js can run it on the repo and on a
// broken example.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The only runtime dependencies the static build may ship with. */
export const RUNTIME_DEPENDENCIES = ['sharp'];

/** Bundlers. The build is build.js and lightningcss/terser, nothing more. */
export const BUNDLERS = [
  'webpack', 'webpack-cli', 'vite', 'rollup', 'rolldown', 'esbuild', 'parcel',
  'browserify', 'snowpack', 'tsup', 'turbopack', 'rspack', '@rspack/core',
  '@rspack/cli', 'microbundle', 'bun',
];

export const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.oga', '.m4a', '.aac', '.flac', '.opus', '.aiff', '.aif', '.weba', '.mid', '.midi'];

/**
 * Agent-facing text the repo keeps. Anything else that reads as agent
 * instructions fails, so a new rule lands as a check instead of a guide.
 */
export const ALLOWED_MARKDOWN = ['AGENTS.md', 'README.md', 'STYLE.md', 'concepts/README.md'];
/** Vendored skills, pinned in skills-lock.json. */
export const ALLOWED_AGENT_DIRS = ['.agents/skills/modern-web-guidance/', '.grok/skills/'];

/** Files other agent harnesses load as instructions. */
export const AGENT_INSTRUCTION_PATHS = [
  'CLAUDE.md', 'GEMINI.md', '.cursorrules', '.windsurfrules', '.clinerules',
  '.github/copilot-instructions.md',
];
export const AGENT_INSTRUCTION_DIRS = ['.cursor', '.claude', '.agents', '.grok', '.windsurf', '.clinerules'];

/** @param {string} [root] @returns {string[]} tracked files, repo-relative */
export function trackedFiles(root = REPO_ROOT) {
  try {
    return execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
      .split('\0').filter(Boolean);
  } catch {
    const out = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
        if (['node_modules', '.git', 'dist', '.cache'].includes(entry.name)) continue;
        const rel = dir ? `${dir}/${entry.name}` : entry.name;
        if (entry.isDirectory()) walk(rel);
        else out.push(rel);
      }
    };
    walk('');
    return out;
  }
}

/**
 * @param {{dependencies?: Record<string,string>, devDependencies?: Record<string,string>}} pkg
 * @returns {string[]}
 */
export function dependencyViolations(pkg) {
  const out = [];
  for (const name of Object.keys(pkg.dependencies || {})) {
    if (!RUNTIME_DEPENDENCIES.includes(name)) out.push(`runtime dependency "${name}" is not allowed; the site ships ${RUNTIME_DEPENDENCIES.join(', ')} only`);
  }
  for (const field of ['dependencies', 'devDependencies']) {
    for (const name of Object.keys(pkg[field] || {})) {
      if (BUNDLERS.includes(name) || name.startsWith('@parcel/')) out.push(`bundler "${name}" in ${field}; build.js is the build`);
    }
  }
  return out;
}

/** @param {string[]} files @returns {string[]} */
export function audioViolations(files) {
  return files
    .filter(f => AUDIO_EXTENSIONS.includes(path.extname(f).toLowerCase()))
    .map(f => `${f} is stored audio; birds1 plays live Web Audio only`);
}

/** @param {string[]} files @returns {string[]} */
export function agentTextViolations(files) {
  const out = [];
  for (const f of files) {
    if (ALLOWED_AGENT_DIRS.some(d => f.startsWith(d) || `${f}/` === d)) continue;
    if (f.endsWith('.md') && !ALLOWED_MARKDOWN.includes(f) && !f.startsWith('test/fixtures/')) {
      out.push(`${f}: a new guide or doc; put an enforceable rule in a test, and a judgment call in AGENTS.md`);
    }
    if (AGENT_INSTRUCTION_PATHS.includes(f) || AGENT_INSTRUCTION_DIRS.some(d => f.startsWith(`${d}/`))) {
      if (!f.endsWith('.md') || !ALLOWED_MARKDOWN.includes(f)) out.push(`${f}: agent instructions live in AGENTS.md only`);
    }
  }
  return [...new Set(out)];
}

/**
 * Pseudo-elements must not grow a hit area. A positioned ::before or ::after
 * with a negative offset is the pattern; padding and a negative margin on the
 * element itself are the hit area.
 * @param {string} css @param {string} file @returns {string[]}
 */
export function pseudoHitAreaViolations(css, file) {
  const out = [];
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of stripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1].trim();
    const body = m[2];
    if (!/::?(before|after)\b/.test(selector)) continue;
    if (!/position\s*:\s*(absolute|fixed)/.test(body)) continue;
    if (/pointer-events\s*:\s*none/.test(body)) continue;
    const negative = body.split(';').some((decl) => {
      const [prop, ...rest] = decl.split(':');
      if (!/^\s*(inset(-[a-z-]+)?|top|right|bottom|left)\s*$/.test(prop || '')) return false;
      const value = rest.join(':');
      return /(^|[\s(,])-(\d|\.\d|var\()/.test(value) || /calc\([^;]*\s-\s/.test(value);
    });
    if (negative) out.push(`${file}: "${selector.replace(/\s+/g, ' ')}" grows a hit area with a positioned pseudo-element; use padding and a negative margin`);
  }
  return out;
}

/** @param {string} [root] @returns {string[]} */
export function cssFiles(root = REPO_ROOT) {
  return trackedFiles(root).filter(f => f.endsWith('.css'));
}

/**
 * test:fast must stay build-free.
 * @param {string} script the test:fast command line @param {string} [root]
 * @returns {string[]}
 */
export function fastTierViolations(script, root = REPO_ROOT) {
  const out = [];
  const tokens = [...script.matchAll(/"([^"]+)"|(\S+\.test\.js)/g)].map(m => m[1] || m[2]);
  const all = fs.readdirSync(path.join(root, 'test')).filter(f => f.endsWith('.test.js'));
  const files = new Set();
  for (const token of tokens) {
    const base = token.replace(/^test\//, '');
    if (base.includes('*')) {
      const re = new RegExp(`^${base.replace(/\./g, '\\.').replace(/\*/g, '.*')}$`);
      all.filter(f => re.test(f)).forEach(f => files.add(f));
    } else files.add(base);
  }
  for (const f of files) {
    const full = path.join(root, 'test', f);
    if (!fs.existsSync(full)) { out.push(`test:fast names test/${f}, which does not exist`); continue; }
    const src = fs.readFileSync(full, 'utf8');
    if (/helpers\/run-build\.js|build\.js['"]/.test(src)) out.push(`test/${f} builds the site; it belongs in test:all, not test:fast`);
  }
  return out;
}

/** @param {string[]} files @param {string} [root] @returns {string[]} */
export function wranglerViolations(files, root = REPO_ROOT) {
  const out = [];
  for (const f of files) {
    if (!/^(package\.json|scripts\/|\.github\/|workers\/package\.json)/.test(f)) continue;
    if (f === 'scripts/wrangler-bin.js') continue;
    const src = fs.readFileSync(path.join(root, f), 'utf8');
    if (/npx\s+(--yes\s+|-y\s+)?wrangler\b/.test(src)) out.push(`${f} runs npx wrangler; use the lockfile binary through npm run deploy:workers`);
  }
  return out;
}
