'use client';

import React, { useState, useMemo } from 'react';
import AuroraProjectCard from '@/components/AuroraProjectCard';
import AuroraAppCards from '@/components/AuroraAppCards';
import TagFilter, { hasTag, tagsOf, topTags } from '@/components/TagFilter';
import { useIsMobile } from '@/hooks/useIsMobile';
import { morph } from '@/utils/morph';
import { byNewest, entrySlug, entryYear } from '@/utils/projectIndex';

interface ProjectsTabsProps {
    projects: Post[];
}

const SORTS = ['Newest', 'Oldest', 'A–Z'] as const;

const ProjectsTabs: React.FC<ProjectsTabsProps> = ({ projects }) => {
    const [tag, setTag] = useState<string | null>(null);
    const [sort, setSort] = useState<(typeof SORTS)[number]>('Newest');
    // The staged entrance only plays on first paint. Once the reader touches a
    // filter, cards glide to their new places instead.
    const [interacted, setInteracted] = useState(false);
    const enterClass = interacted ? '' : 'aurora-enter';
    const enterStyle = (delay: number): React.CSSProperties | undefined =>
        interacted ? undefined : ({ '--enter-delay': `${delay}ms` } as React.CSSProperties);

    const tags = useMemo(() => topTags(projects), [projects]);

    // Phones hide the filter and sort controls, so neither applies there: one set
    // before turning the phone upright would be stuck on.
    const phone = useIsMobile(641);

    const shown = useMemo(() => {
        const picked = phone || !tag ? [...projects] : projects.filter(entry => hasTag(entry, tag));
        if (phone || sort === 'Newest') return picked.sort(byNewest);
        if (sort === 'Oldest') return picked.sort((a, b) => byNewest(b, a));
        return picked.sort((a, b) => a.title.localeCompare(b.title));
    }, [projects, tag, sort, phone]);

    const change = (update: () => void) =>
        morph(() => {
            setInteracted(true);
            update();
        });

    return (
        <div className="aurora-main aurora-cv aurora-page-shell">
            <div className="aurora-wrap">
                <div className="aurora-page-head">
                    <h1 className={enterClass} style={enterStyle(80)}>
                        <em>Projects.</em>
                    </h1>
                </div>

                <AuroraAppCards className={enterClass} style={enterStyle(240)} />

                <div className={`aurora-sec-head aurora-work-head ${enterClass}`} style={enterStyle(380)}>
                    <h2>Other projects</h2>
                    <TagFilter
                        tags={tags}
                        active={tag}
                        onPick={next => change(() => setTag(now => (now === next ? null : next)))}
                        count={shown.length}
                    >
                        <button
                            type="button"
                            className="sort"
                            aria-label={`Sorted by ${sort}. Change order`}
                            onClick={() => change(() => setSort(now => SORTS[(SORTS.indexOf(now) + 1) % SORTS.length]))}
                        >
                            {sort} ↕
                        </button>
                    </TagFilter>
                </div>

                <div className="aurora-grid">
                    {shown.map((entry, i) => (
                        <AuroraProjectCard
                            key={entrySlug(entry)}
                            href={entry.url}
                            title={entry.title}
                            year={entryYear(entry)}
                            details={[
                                ...(entry.kind === 'case-study' ? ['Case study'] : []),
                                ...tagsOf(entry).filter(t => t !== 'Case Study').slice(0, 3),
                            ]}
                            image={entry.image || undefined}
                            // One across the top leaves the rest in pairs, if they are an even number.
                            wide={i === 0 && shown.length % 2 === 1}
                            reveal={!interacted}
                            style={{ viewTransitionName: `entry-${entrySlug(entry)}` } as React.CSSProperties}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ProjectsTabs;
