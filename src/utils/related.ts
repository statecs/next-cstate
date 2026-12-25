/**
 * Related-content matching.
 *
 * Entries are compared on what they are about: the words of their title, tags
 * and text, each weighted by how rare it is across the site. A word most entries
 * use ("AI") says little about any of them, so it hardly counts, while one that
 * only a few share ("transcription") counts a lot. Articles and projects are
 * compared the same way, so a project can lead to the article about building it.
 */

export type RelatedKind = 'project' | 'case-study' | 'writing';

export interface RelatedItem {
    slug: string;
    title: string;
    /** One line about the entry, where it has one. */
    subtitle?: string | null;
    /** The entry's text. Only for matching: some of it may not be meant for show. */
    text?: string | null;
    /** What a suggestion shows when the entry has no subtitle. */
    preview?: string | null;
    tags: string[];
    kind: RelatedKind;
    date?: string | null;
    isPublic?: boolean | null;
    membersOnly?: boolean;
    /** Reachable by its address, but left out of the site's own lists. */
    unlisted?: boolean;
}

export interface RelatedMatch {
    slug: string;
    title: string;
    kind: RelatedKind;
    href: string;
    excerpt?: string;
    date?: string | null;
}

/** Splits a `category` string or passes a `tags` array through, trimmed and de-duped. */
export const normalizeTags = (input?: string | string[] | null): string[] => {
    if (!input) return [];
    const raw = Array.isArray(input) ? input : input.split(',');
    const seen = new Set<string>();

    return raw
        .map(tag => tag?.trim())
        .filter((tag): tag is string => Boolean(tag))
        .filter(tag => {
            const key = tag.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
};

/** The plain text of a Contentful rich text node, one line per block. */
const plainText = (node: any): string => {
    if (!node) return '';
    if (node.nodeType === 'text') return node.value || '';
    const inner = (node.content || []).map(plainText).join('');
    return /^(paragraph|heading)/.test(node.nodeType) ? `${inner}\n` : inner;
};

/** Project texts open with a few lines of facts and a heading, which say nothing about the subject. */
const FACT_LINE = /^\s*((role|tech|when|year|period)\s*:.*|background\s*|link to presentation\s*)$/i;

/** What a rich text document says, as running text. */
const proseOf = (document: any): string =>
    plainText(document)
        .split(/[\n\u2028]+/)
        .filter(line => line.trim() && !FACT_LINE.test(line))
        .join(' ');

/* Contentful entries as the matcher needs them, from the index or from the page itself. */

export const projectItem = (entry: any): RelatedItem => {
    const text = proseOf(entry.description?.json);
    return {
        slug: entry.slug,
        title: entry.title,
        subtitle: entry.subtitle ?? null,
        text,
        // The project's own page leaves its text out too when this is off.
        preview: entry.showDescription ? text : null,
        tags: normalizeTags(entry.category),
        kind: 'project',
        date: entry.date ?? null,
        isPublic: entry.isPublic
    };
};

export const caseStudyItem = (entry: any): RelatedItem => {
    const text = [entry.seoDescription, entry.backgroundHeading, entry.backgroundBody, entry.resultsHeading, entry.resultsSummary]
        .filter(Boolean)
        .join(' ');
    return {
        slug: entry.slug,
        title: entry.title,
        subtitle: entry.subtitle ?? null,
        text,
        preview: text,
        tags: normalizeTags(entry.tags),
        kind: 'case-study',
        date: entry.sys?.firstPublishedAt ?? null,
        isPublic: entry.isPublic
    };
};

export const writingItem = (entry: any): RelatedItem => {
    const text = proseOf(entry.description?.json);
    return {
        slug: entry.slug,
        title: entry.title,
        text,
        preview: entry.showDescription ? text : null,
        tags: normalizeTags(entry.category),
        kind: 'writing',
        date: entry.date ?? null,
        // An article left unmarked asks for a login, unlike a project.
        isPublic: entry.isPublic === true,
        membersOnly: entry.isMembersOnly === true
    };
};

const isWriting = (item: { kind: RelatedKind }) => item.kind === 'writing';

const hrefFor = (item: RelatedItem) => (isWriting(item) ? `/writing/${item.slug}` : `/projects/${item.slug}`);

const EXCERPT = 150;

/** A line or two to show under a title. It quotes the text: not for entries the reader may not open. */
export const excerptOf = (item: RelatedItem): string | undefined => {
    const text = (item.subtitle || item.preview || '').replace(/\s+/g, ' ').trim();
    if (text.length <= EXCERPT) return text || undefined;
    return `${text.slice(0, EXCERPT).replace(/[\s,.;:–-]+\S*$/, '')}…`;
};

/**
 * Words cut to a common stem, crudely: "accessible" and "accessibility" both
 * become "accessib". Good enough to match on, never shown.
 */
const stems = (text: string): string[] =>
    (text.toLowerCase().match(/[a-z0-9åäö]{2,}/g) || []).map(word => word.replace(/([^s])s$/, '$1').slice(0, 8));

type Terms = Record<string, number>;

/** What a word in the title or a tag adds, next to about 1 to 3 for one in the text. */
const HEADLINE_WEIGHT = 3;
/** Only the words that say most about an entry count, or long texts would match everything. */
const KEYWORDS = 100;

/** How much each word matters within one entry, before rarity is considered. */
const termsOf = (item: RelatedItem): Terms => {
    const counts: Terms = {};
    stems(`${item.subtitle || ''} ${item.text || ''}`).forEach(s => {
        counts[s] = (counts[s] || 0) + 1;
    });
    const terms: Terms = {};
    Object.keys(counts).forEach(s => {
        terms[s] = 1 + Math.log(counts[s]);
    });
    [item.title, item.tags.join(' ')].forEach(text =>
        Array.from(new Set(stems(text))).forEach(s => {
            terms[s] = (terms[s] || 0) + HEADLINE_WEIGHT;
        })
    );
    return terms;
};

/** Cosine similarity: 0 for nothing in common, 1 for the same entry. */
const similarity = (a: Terms, b: Terms): number => {
    const size = (t: Terms) => Math.sqrt(Object.keys(t).reduce((sum, k) => sum + t[k] * t[k], 0));
    const dot = Object.keys(a).reduce((sum, k) => sum + a[k] * (b[k] || 0), 0);
    return dot / (size(a) * size(b) || 1);
};

/**
 * How alike an article and a project must be to be suggested across sections.
 * High enough that sharing some vocabulary (an article that explains something
 * with a game, and a game) is not taken for sharing a subject.
 */
const CROSS_MIN = 0.24;

interface FindRelatedOptions {
    /** Max entries from the same section as the current one. */
    limit?: number;
    /** For signed-in readers. When false, items marked `isPublic: false` are dropped. */
    includePrivate?: boolean;
}

/**
 * The entries most like `current`: up to `limit` from its own section, led by
 * one from the other section when that is clearly about the same thing.
 *
 * Members-only entries are never suggested. A suggestion quotes the text, and
 * being signed in does not make a reader a member.
 */
export const findRelated = (
    current: RelatedItem,
    items: RelatedItem[],
    { limit = 3, includePrivate = false }: FindRelatedOptions = {}
): RelatedMatch[] => {
    const isCurrent = (item: RelatedItem) => item.slug === current.slug && isWriting(item) === isWriting(current);
    const maySuggest = (item: RelatedItem) =>
        item.slug && !isCurrent(item) && !item.unlisted && !item.membersOnly &&
        (includePrivate || item.isPublic !== false);
    // The current entry comes from its page: the index may be older, or not reach back to it.
    const pool = [current, ...items.filter(maySuggest)];

    const terms = pool.map(termsOf);
    const usedBy: Terms = {};
    terms.forEach(t => Object.keys(t).forEach(k => {
        usedBy[k] = (usedBy[k] || 0) + 1;
    }));
    const keywords = terms.map(t => {
        const weighted: [string, number][] = Object.keys(t)
            // A word only one entry uses cannot match anything, only dilute the rest.
            .filter(k => usedBy[k] > 1)
            .map(k => [k, t[k] * Math.log(pool.length / usedBy[k])]);
        const top: Terms = {};
        weighted.sort((a, b) => b[1] - a[1]).slice(0, KEYWORDS).forEach(([k, weight]) => {
            top[k] = weight;
        });
        return top;
    });

    const time = (item: RelatedItem) => (item.date ? new Date(item.date).getTime() : 0);
    const ranked = pool
        .map((item, i) => ({ item, score: i === 0 ? 0 : similarity(keywords[0], keywords[i]) }))
        .filter(({ score }) => score > 0)
        // Ties break on recency, then title, so the order is stable between builds.
        .sort((a, b) => b.score - a.score || time(b.item) - time(a.item) || a.item.title.localeCompare(b.item.title));

    const same = ranked.filter(({ item }) => isWriting(item) === isWriting(current)).slice(0, limit);
    const other = ranked.filter(({ item, score }) => isWriting(item) !== isWriting(current) && score >= CROSS_MIN);

    return [...other.slice(0, 1), ...same].map(({ item }) => ({
        slug: item.slug,
        title: item.title,
        kind: item.kind,
        href: hrefFor(item),
        excerpt: excerptOf(item),
        date: item.date
    }));
};
