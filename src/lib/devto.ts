import { setTimeout as sleep } from 'node:timers/promises';

export interface Article {
  id: number;
  title: string;
  description: string;
  slug: string;
  url: string;
  published_at: string;
  reading_time_minutes: number;
  tag_list: string[];
  cover_image: string | null;
  social_image: string;
}

export interface ArticleDetail extends Article {
  body_html: string;
}

const API = 'https://dev.to/api';
const PAGE_SIZE = 100;

let articlesPromise: Promise<Article[]> | undefined;

const MAX_ATTEMPTS = 5;

/**
 * GETs `url` as JSON. Rate limits (429), server errors (5xx) and network failures are retried with exponential backoff
 * up to MAX_ATTEMPTS times; any other error, or one that outlasts the retries, throws so the build fails loudly.
 * `baseDelayMs` is only overridden by tests, to retry without waiting.
 */
export async function fetchJson<T>(url: string, baseDelayMs = 500): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    const backoffMs = baseDelayMs * 2 ** attempt;
    let response: Response;
    try {
      response = await fetch(url);
    } catch (error) {
      if (attempt < MAX_ATTEMPTS) {
        await sleep(backoffMs);
        continue;
      }
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`dev.to API request failed (${reason}): ${url}`, { cause: error });
    }
    if ((response.status === 429 || response.status >= 500) && attempt < MAX_ATTEMPTS) {
      // dev.to rate-limits unauthenticated bursts and has the odd outage; honour Retry-After, else back off.
      const retryAfter = Number(response.headers.get('retry-after'));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : backoffMs);
      continue;
    }
    if (!response.ok) {
      throw new Error(`dev.to API request failed (${response.status} ${response.statusText}): ${url}`);
    }
    return response.json() as Promise<T>;
  }
}

export function getArticles(): Promise<Article[]> {
  articlesPromise ??= (async () => {
    const articles: Article[] = [];
    for (let page = 1; ; page += 1) {
      const batch = await fetchJson<Article[]>(
        `${API}/articles?username=devmatsu&page=${page}&per_page=${PAGE_SIZE}`,
      );
      articles.push(...batch);
      if (batch.length < PAGE_SIZE) break;
    }
    return articles.sort(
      (a, b) => Date.parse(b.published_at) - Date.parse(a.published_at),
    );
  })();
  return articlesPromise;
}

// The single-article endpoint returns `tag_list` as a comma-separated string and the array as `tags`.
type RawArticleDetail = Omit<ArticleDetail, 'tag_list'> & { tags: string[] };

export async function getArticle(id: number): Promise<ArticleDetail> {
  const { tags, ...article } = await fetchJson<RawArticleDetail>(`${API}/articles/${id}`);
  return { ...article, body_html: prepareArticleHtml(article.body_html), tag_list: tags };
}

// Code blocks and comments: nothing inside them is rewritten. An unclosed one runs to the end of the HTML.
const VERBATIM = /<pre(?=[\s>/])[^>]*>[\s\S]*?(?:<\/pre\s*>|$)|<!--[\s\S]*?(?:-->|$)/gi;
const ATTRIBUTE = /([^\s"'=<>`/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const TAG = /<[a-z][a-z0-9-]*(\s[^>]*)?>/gi;
const HEADING = /<(h[1-6])(\s[^>]*)?>([\s\S]*?)<\/\1\s*>/gi;
const EMPTY_ANCHOR = /<a(\s[^>]*)?>\s*<\/a\s*>/gi;
const HEADING_TAG = /<(\/?)(h)([1-6])(?=[\s>/])/gi;

/** Attribute names (lower-cased) to their raw values, `''` for a bare attribute. */
function parseAttributes(source = ''): Map<string, string> {
  const attributes = new Map<string, string>();
  for (const [, name, double, single, bare] of source.matchAll(ATTRIBUTE)) {
    attributes.set(name.toLowerCase(), double ?? single ?? bare ?? '');
  }
  return attributes;
}

/**
 * Fits dev.to's article HTML under the post page's own `<h1>`:
 * - if the body has an `<h1>`, every body heading moves down one level (h6 stays h6), so the page keeps a single h1;
 * - the empty `<a name="x" href="#x"></a>` dev.to puts in each heading is removed and the heading gets `id="x"`, so
 *   `#x` links still land there (an existing id is kept, and an id already in use isn't given out again);
 * - every `<pre>` gets `tabindex="0"` so keyboard users can scroll wide code.
 * Markup it doesn't recognise, and anything inside `<pre>` or a comment, is left as it is. Running it twice changes
 * nothing more.
 */
export function prepareArticleHtml(html: string): string {
  const segments: { text: string; verbatim: boolean }[] = [];
  let end = 0;
  for (const match of html.matchAll(VERBATIM)) {
    segments.push({ text: html.slice(end, match.index), verbatim: false }, { text: match[0], verbatim: true });
    end = match.index + match[0].length;
  }
  segments.push({ text: html.slice(end), verbatim: false });

  const ids = new Set<string>();
  for (const [, attributes] of html.matchAll(TAG)) {
    const id = parseAttributes(attributes).get('id');
    if (id !== undefined) ids.add(id);
  }
  const demote = segments.some(({ text, verbatim }) => !verbatim && /<h1(?=[\s>/])/i.test(text));

  const linkHeading = (heading: string, tag: string, attributes = '', content: string) => {
    let id = parseAttributes(attributes).get('id');
    const hadId = id !== undefined;
    const linked = content.replace(EMPTY_ANCHOR, (anchor, anchorAttributes?: string) => {
      const parsed = parseAttributes(anchorAttributes);
      const name = parsed.get('name');
      const href = parsed.get('href');
      if (!name || [...parsed.keys()].some((key) => key !== 'name' && key !== 'href') || (href !== undefined && href !== `#${name}`)) return anchor;
      if (id === undefined && !ids.has(name)) {
        id = name;
        ids.add(name);
        return '';
      }
      // `#name` already lands on an element with that id, which wins over a named anchor; otherwise keep the anchor.
      return ids.has(name) ? '' : anchor;
    });
    if (linked === content) return heading;
    const idAttribute = !hadId && id !== undefined ? ` id="${id.replaceAll('"', '&quot;')}"` : '';
    return `<${tag}${idAttribute}${attributes}>${linked}${heading.slice(heading.lastIndexOf('</'))}`;
  };

  return segments.map(({ text, verbatim }) => {
    if (verbatim) {
      const opening = /^<pre([^>]*)>/i.exec(text);
      return opening && !parseAttributes(opening[1]).has('tabindex') ? `${text.slice(0, 4)} tabindex="0"${text.slice(4)}` : text;
    }
    const linked = text.replace(HEADING, linkHeading);
    return demote
      ? linked.replace(HEADING_TAG, (_, slash: string, h: string, level: string) => `<${slash}${h}${Math.min(Number(level) + 1, 6)}`)
      : linked;
  }).join('');
}
