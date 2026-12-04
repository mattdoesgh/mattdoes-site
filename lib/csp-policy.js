// Page Content-Security-Policy.
//
// The build writes Content-Security-Policy into dist/_headers from the list
// below. Add a host by appending one line to that directive's sources.
// Leave the marker line in static/_headers alone.
//
// connect-src 'self' already allows same-origin fetches. A browser call to
// a new origin is one new line on connect-src, img-src, media-src,
// script-src, or frame-src. An <a> to another site is a navigation and
// does not need a host here.

/** @type {{ name: string, sources: string[] }[]} */
export const CSP_DIRECTIVES = [
  { name: 'default-src', sources: ["'self'"] },
  { name: 'script-src', sources: [
    "'self'",
    'https://static.cloudflareinsights.com',
    "'inline-speculation-rules'",
  ] },
  { name: 'script-src-attr', sources: ["'none'"] },
  { name: 'worker-src', sources: ["'none'"] },
  { name: 'img-src', sources: [
    "'self'",
    'https://media.mattdoes.online',
    'data:',
  ] },
  { name: 'media-src', sources: [
    "'self'",
    'https://media.mattdoes.online',
  ] },
  { name: 'style-src', sources: ["'self'"] },
  { name: 'style-src-attr', sources: ["'none'"] },
  { name: 'font-src', sources: ["'self'"] },
  { name: 'connect-src', sources: [
    "'self'",
    'https://cloudflareinsights.com',
  ] },
  { name: 'frame-ancestors', sources: ["'none'"] },
  { name: 'frame-src', sources: [
    'https://embed.music.apple.com',
  ] },
  { name: 'object-src', sources: ["'none'"] },
  { name: 'base-uri', sources: ["'self'"] },
  { name: 'form-action', sources: ["'self'"] },
];

/**
 * @param {string} name
 * @returns {string[]}
 */
export function directiveSources(name) {
  const found = CSP_DIRECTIVES.find((directive) => directive.name === name);
  if (!found) throw new Error(`unknown CSP directive ${name}`);
  return found.sources;
}

/**
 * The enforced page policy.
 *
 * @returns {string}
 */
export function contentSecurityPolicy() {
  const names = new Set();
  const parts = CSP_DIRECTIVES.map((directive) => {
    if (names.has(directive.name)) throw new Error(`duplicate CSP directive ${directive.name}`);
    names.add(directive.name);
    if (directive.sources.length === 0) throw new Error(`${directive.name} has no sources`);
    for (const source of directive.sources) {
      if (typeof source !== 'string' || source === '' || /[\s;]/.test(source)) {
        throw new Error(`${directive.name} source must be one token`);
      }
    }
    return `${directive.name} ${directive.sources.join(' ')}`;
  });
  parts.push('upgrade-insecure-requests');
  return parts.join('; ');
}
