# 0009. Keep the email address encoded in the shipped scripts

- Status: Accepted
- Date: 2026-12-09
- Issue: #72
- Supersedes: [0005](0005-email-out-of-html.md)

## Context

[0005](0005-email-out-of-html.md) kept the address out of the HTML by storing it in two parts joined at runtime. The bundler folds a join of two constant strings back into one literal, so the built `contact.*.js` chunk contained the whole address as text, where any scraper that reads scripts finds it.

## Decision

`src/data/contact.ts` stores the parts encoded (each character shifted by one code point) and `email()` decodes them when it's called, so the bundler has no constant expression to fold. The Contact section and the command palette still fill in the link and copy action from a client script. Neither the built HTML nor the shipped JavaScript contains the address as text, and a Playwright test checks every same-origin response on `/` for it (the address, its local part followed by `@`, and the address reversed).

## Consequences

- Scrapers that read the HTML or the scripts as text don't see the address; visitors with JavaScript do.
- Without JavaScript the email isn't shown, so the other contact links (LinkedIn, GitHub) must stay in the HTML.
- A change to how the address is stored must keep the test passing; a plain string or anything the bundler can evaluate at build time fails it.
