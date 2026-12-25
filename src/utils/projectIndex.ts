import { PRODUCT_LINKS } from '@/utils/constants';

/**
 * One ordering for the projects index, shared by the index page and the lists
 * beside and over the detail pages, so they agree.
 */

/**
 * The date an entry is shown by: its own date field, or failing that the
 * Contentful publish timestamp. The sidebar list has always read them in that
 * order, and the cards and the grid order follow it so the two panels agree.
 */
const dateOf = (entry: {published?: string; date?: string}): string | undefined => {
    const raw = entry.date || entry.published;
    return raw && raw !== 'Not specified' ? raw : undefined;
};

/** Sort key for `dateOf`. Undated entries fall to the end of a newest-first list. */
const timeOf = (entry: {published?: string; date?: string}): number => {
    const raw = dateOf(entry);
    if (!raw) return -Infinity;
    const parsed = new Date(raw).getTime();
    return Number.isNaN(parsed) ? -Infinity : parsed;
};

/** Newest first, by the date the entry is shown by. */
export const byNewest = (a: Post, b: Post) => timeOf(b) - timeOf(a);

/**
 * Projects that are one of the apps in PRODUCT_LINKS. /projects shows those as
 * app cards at the top, so the index — the grid, the sidebar and the card
 * numbers — leaves them out rather than listing them twice.
 */
const APP_PROJECT_SLUGS = new Set(
    PRODUCT_LINKS.map(app => app.projectSlug).filter((slug): slug is string => !!slug)
);

/**
 * Contentful gives collections and case studies separately; this is the merge.
 * `withApps` keeps the app projects in, for a list that stands on its own.
 */
export const buildProjectIndex = (
    links: Link[],
    caseStudies: CaseStudy[] | null,
    { withApps = false } = {}
): Post[] => {
    const navProjects: Post[] = (links || []).map(link => ({
        url: link.url,
        title: link.title,
        slug: link.url.replace(/^\//, ''),
        image: link.image,
        description: link.description,
        date: link.date,
        isPublic: link.isPublic,
        category: link.category,
        published: link.published || 'Not specified',
        kind: 'project' as const,
    }));

    const caseStudyPosts: Post[] = (caseStudies || []).map(cs => ({
        url: `/projects/${cs.slug}`,
        title: cs.title,
        slug: cs.slug,
        image: cs.coverImage?.url || '',
        date: undefined,
        isPublic: cs.isPublic,
        category: cs.tags?.join(', ') || '',
        published: cs.sys?.firstPublishedAt || 'Not specified',
        kind: 'case-study' as const,
    }));

    // A case study curated into the navigation is already in navProjects; the
    // nav copy wins, since that is the one carrying the curated url.
    const seen = new Set(navProjects.map(p => p.slug));
    return [...navProjects, ...caseStudyPosts.filter(p => !seen.has(p.slug))]
        .filter(p => withApps || !APP_PROJECT_SLUGS.has(p.slug))
        .sort(byNewest);
};

/**
 * The year an entry is shown by, read off the date as written: turning it into a
 * Date first could move it across New Year between the server and the reader.
 */
export const entryYear = (entry: {published?: string; date?: string}): string | undefined =>
    dateOf(entry)?.match(/^\d{4}/)?.[0];

const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

/** "July 18, 2026", read off the date as written for the same reason. */
export const entryDate = (entry: {published?: string; date?: string}): string | undefined => {
    const [, year, month, day] = dateOf(entry)?.match(/^(\d{4})-(\d{2})-(\d{2})/) ?? [];
    return year && `${MONTHS[Number(month) - 1]} ${Number(day)}, ${year}`;
};

/** The last part of an entry's address. Some lists carry it with a slash in front. */
export const entrySlug = (entry: {slug: string}): string => entry.slug.replace(/^\//, '');
