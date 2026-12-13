// dev.to client: request retries and the clean-up of article HTML. These run in Node (no browser); fetch is stubbed,
// so they never hit dev.to. The build calls this client for every page, so a transient dev.to hiccup must not fail it,
// but a real failure must.
import { expect, test } from '@playwright/test';
import { fetchJson, prepareArticleHtml } from '../src/lib/devto';

const URL = 'https://dev.to/api/articles/1';
const BASE_DELAY_MS = 1;
const realFetch = globalThis.fetch;

/** Replaces fetch with one that plays `steps` in order (a status code, or an Error to reject with) and counts calls. */
function stubFetch(...steps: (number | Error)[]) {
  const calls = { count: 0 };
  globalThis.fetch = async () => {
    const step = steps[Math.min(calls.count, steps.length - 1)];
    calls.count += 1;
    if (step instanceof Error) throw step;
    return new Response(JSON.stringify({ id: 1 }), { status: step });
  };
  return calls;
}

test.afterEach(() => {
  globalThis.fetch = realFetch;
});

test('retries a server error and returns the next good response', async () => {
  const calls = stubFetch(503, 502, 200);
  expect(await fetchJson(URL, BASE_DELAY_MS)).toEqual({ id: 1 });
  expect(calls.count).toBe(3);
});

test('retries when the request itself fails', async () => {
  const calls = stubFetch(new TypeError('fetch failed'), 200);
  expect(await fetchJson(URL, BASE_DELAY_MS)).toEqual({ id: 1 });
  expect(calls.count).toBe(2);
});

test('retries a rate limit', async () => {
  const calls = stubFetch(429, 200);
  expect(await fetchJson(URL, BASE_DELAY_MS)).toEqual({ id: 1 });
  expect(calls.count).toBe(2);
});

test('fails after five attempts when the server keeps erroring', async () => {
  const calls = stubFetch(500);
  await expect(fetchJson(URL, BASE_DELAY_MS)).rejects.toThrow(/dev\.to API request failed \(500\b.*articles\/1$/);
  expect(calls.count).toBe(5);
});

test('fails after five attempts when the network stays down', async () => {
  const calls = stubFetch(new TypeError('fetch failed'));
  await expect(fetchJson(URL, BASE_DELAY_MS)).rejects.toThrow(/dev\.to API request failed \(fetch failed\).*articles\/1$/);
  expect(calls.count).toBe(5);
});

test('fails at once on a client error', async () => {
  const calls = stubFetch(404);
  await expect(fetchJson(URL, BASE_DELAY_MS)).rejects.toThrow(/dev\.to API request failed \(404\b.*articles\/1$/);
  expect(calls.count).toBe(1);
});

// Trimmed from the real `body_html` of dev.to article 4807506: the post repeats its title as an <h1>, every heading
// starts with an empty named anchor, and code blocks come wrapped in dev.to's highlight markup.
const OUTBOX = `<h1>
  <a name="transactional-outbox-pattern" href="#transactional-outbox-pattern">
  </a>
  Transactional Outbox Pattern: Solving the Dual-Write Problem with Atomicity
</h1>

<p>Publish an <code>OrderCreated</code> event to Kafka so other services can react.</p>

<div class="highlight js-code-highlight">
<pre class="highlight javascript"><code><span class="k">async</span> <span class="kd">function</span> <span class="nf">createOrder</span><span class="p">(</span><span class="nx">orderData</span><span class="p">)</span> <span class="p">{</span>
  <span class="k">return</span> <span class="nx">order</span><span class="p">;</span>
<span class="p">}</span>
</code></pre>
<div class="highlight__panel js-actions-panel">
<div class="highlight__panel-action js-fullscreen-code-action">
    <svg xmlns="http://www.w3.org/2000/svg" width="20px" height="20px" viewbox="0 0 24 24" class="highlight-action crayons-icon highlight-action--fullscreen-on"><title>Enter fullscreen mode</title>
    <path d="M16 3h6v6h-2V5h-4V3zM2 3h6v2H4v4H2V3zm18 16v-4h2v6h-6v-2h4zM4 19h4v2H2v-6h2v4z"></path>
</svg>
</div>
</div>
</div>

<h2>
  <a name="understanding-the-dualwrite-problem" href="#understanding-the-dualwrite-problem">
  </a>
  Understanding the Dual-Write Problem
</h2>

<div class="highlight js-code-highlight">
<pre class="highlight plaintext"><code>Create order in PostgreSQL  ✅
Publish event to Kafka     ❌
</code></pre>
</div>
`;

// Trimmed from dev.to article 4807449, which has no <h1>.
const CONCEPTS = `<h2>
  <a name="1-the-foundation" href="#1-the-foundation">
  </a>
  1. The Foundation
</h2>

<h3>
  <a name="llm-large-language-model" href="#llm-large-language-model">
  </a>
  LLM (Large Language Model)
</h3>

<h4>
  <a name="subagent" href="#subagent">
  </a>
  Subagent
</h4>
`;

/** The headings of `html` in order: level, id and text with whitespace collapsed. */
const headings = (html: string) =>
  [...html.matchAll(/<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/gi)].map(([, level, attributes, content]) => ({
    level: Number(level),
    id: /\bid="([^"]*)"/.exec(attributes)?.[1],
    content: content.replace(/\s+/g, ' ').trim(),
  }));
const preContents = (html: string) => [...html.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi)].map((match) => match[1]);

test('a body with an <h1> has every heading demoted one level, keeping their order', () => {
  expect(headings(prepareArticleHtml(OUTBOX)).map(({ level }) => level)).toEqual([2, 3]);
  expect(headings(prepareArticleHtml(`<h1>A</h1><h2>B</h2><h5>C</h5><H6>D</H6>`)).map(({ level }) => level)).toEqual([2, 3, 6, 6]);
});

test('a body without an <h1> keeps its heading levels', () => {
  expect(headings(prepareArticleHtml(CONCEPTS)).map(({ level }) => level)).toEqual([2, 3, 4]);
});

test('the empty anchor in each heading is removed and its name becomes the heading id', () => {
  expect(headings(prepareArticleHtml(OUTBOX))).toEqual([
    { level: 2, id: 'transactional-outbox-pattern', content: 'Transactional Outbox Pattern: Solving the Dual-Write Problem with Atomicity' },
    { level: 3, id: 'understanding-the-dualwrite-problem', content: 'Understanding the Dual-Write Problem' },
  ]);
  expect(headings(prepareArticleHtml(CONCEPTS)).map(({ id, content }) => [id, content])).toEqual([
    ['1-the-foundation', '1. The Foundation'],
    ['llm-large-language-model', 'LLM (Large Language Model)'],
    ['subagent', 'Subagent'],
  ]);
});

test('anchors are recognised in any case and attribute order; links with content stay', () => {
  expect(headings(prepareArticleHtml(`<H2 class='x'><A HREF='#why' NAME=why> </A>Why</H2>`))).toEqual([
    { level: 2, id: 'why', content: 'Why' },
  ]);
  const linked = `<h2><a href="#why">Why</a></h2><h3><a name="x" href="https://example.com/"></a>X</h3>`;
  expect(prepareArticleHtml(linked)).toBe(linked);
});

test('an existing heading id is kept, and no id is used twice', () => {
  const html = `<h2 id="custom"><a name="intro" href="#intro"></a>Intro</h2>`
    + `<h2><a name="setup" href="#setup"></a>Setup</h2>`
    + `<h2><a name="setup" href="#setup"></a>Setup again</h2>`
    + `<h2><a name="taken" href="#taken"></a>Taken</h2><p id="taken">Already has the id</p>`;
  const prepared = prepareArticleHtml(html);
  expect(headings(prepared).map(({ id, content }) => [id, content])).toEqual([
    // The heading already had another id, so its anchor stays: the #intro deep link keeps working.
    ['custom', '<a name="intro" href="#intro"></a>Intro'],
    ['setup', 'Setup'],
    [undefined, 'Setup again'],
    [undefined, 'Taken'],
  ]);
  const ids = [...prepared.matchAll(/\bid="([^"]*)"/g)].map((match) => match[1]);
  expect(new Set(ids).size).toBe(ids.length);
});

test('every code block becomes keyboard-focusable once, and running it twice changes nothing', () => {
  const prepared = prepareArticleHtml(OUTBOX);
  expect([...prepared.matchAll(/<pre\b[^>]*>/g)].map((match) => match[0])).toEqual([
    '<pre tabindex="0" class="highlight javascript">',
    '<pre tabindex="0" class="highlight plaintext">',
  ]);
  expect(prepareArticleHtml(prepared)).toBe(prepared);
  expect(prepareArticleHtml(`<pre tabindex="-1">x</pre>`)).toBe(`<pre tabindex="-1">x</pre>`);
});

test('nothing inside a code block is rewritten, and markup in code does not count as a heading', () => {
  expect(preContents(prepareArticleHtml(OUTBOX))).toEqual(preContents(OUTBOX));
  const code = `<pre><code>&lt;h1&gt;Title&lt;/h1&gt;\n<h1><a name="x" href="#x"></a>raw</h1></code></pre>`;
  const html = `<p>Use <code>&lt;h1&gt;</code> once.</p>${code}<h2><a name="next" href="#next"></a>Next</h2>`;
  expect(prepareArticleHtml(html)).toBe(
    `<p>Use <code>&lt;h1&gt;</code> once.</p>${code.replace('<pre>', '<pre tabindex="0">')}<h2 id="next">Next</h2>`,
  );
});
