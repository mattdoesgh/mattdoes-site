# Agent notes

Checks enforce the rules. Run `npm run test:fast` while iterating and `npm run check` before finishing. A failing check says what to fix. A new rule belongs in a check, not in a new doc.

What the checks cannot judge:

- Confirm user-visible work on the Pages preview, not fixtures alone. The visual suite once passed while the real preview had zero posters.
- Run `npm run test:visual` when markup, CSS, tokens, or visual JS change. Cloud sessions cannot regenerate its baselines; say so rather than updating them.
- Never invent watches, songs, or posters. Missing data is omitted.
- Home is the ether: glyphs on black. No explanation, flavor text, numbering, or unfold or wipe animation on the page. Hover hit areas stay stable and the phone layout stays clean.
- A comment may name a browser quirk, a CSP constraint, a spec rule, or a security invariant. Never a conversation, a person, or a past version.
- One concern per pull request. Do not merge.
