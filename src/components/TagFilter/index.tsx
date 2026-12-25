'use client';

import React from 'react';

/** Categories arrive as one comma-separated string per entry, some with stray spaces. */
export const tagsOf = (entry: Post): string[] =>
    entry.category?.split(',').map(t => t.trim()).filter(Boolean) ?? [];

/** Tags are matched without regard to case: entries say both "OpenAI" and "Openai". */
export const hasTag = (entry: Post, tag: string) =>
    tagsOf(entry).some(t => t.toLowerCase() === tag.toLowerCase());

/** The tags most entries share, the most used first. One that only a single entry has filters nothing. */
export const topTags = (entries: Post[], limit = 6): string[] => {
    const uses = new Map<string, { tag: string; count: number }>();
    entries.forEach(entry =>
        tagsOf(entry).forEach(tag => {
            const known = uses.get(tag.toLowerCase());
            if (known) known.count += 1;
            else uses.set(tag.toLowerCase(), { tag, count: 1 });
        })
    );
    return Array.from(uses.values())
        .filter(({ count }) => count > 1)
        .sort((a, b) => b.count - a.count)
        .slice(0, limit)
        .map(({ tag }) => tag);
};

interface TagFilterProps {
    tags: string[];
    active: string | null;
    /** The tag clicked, or null for all. Clicking the active one again should clear it. */
    onPick: (tag: string | null) => void;
    /** How many entries are left, announced to screen readers after a pick. */
    count: number;
    children?: React.ReactNode;
}

/** One quiet line of words above a list of entries. */
const TagFilter: React.FC<TagFilterProps> = ({ tags, active, onPick, count, children }) => (
    <div className="aurora-filters">
        <div role="group" aria-label="Filter by tag" className="aurora-filters-group">
            {[null, ...tags].map(tag => (
                <button
                    key={tag ?? ''}
                    type="button"
                    aria-pressed={active === tag}
                    onClick={() => onPick(tag)}
                >
                    {tag ?? 'All'}
                </button>
            ))}
        </div>
        {children}
        <span role="status" className="sr-only">
            {active ? `${count} about ${active}` : ''}
        </span>
    </div>
);

export default TagFilter;
