'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import ShimmerImage from '@/components/ShimmerImage';
import BackLink from '@/components/BackLink';
import EntryFacts from '@/components/EntryFacts';
import type { Fact } from '@/components/PageHeader/structure';
import { cn } from '@/utils/helpers';

/** Keeps hyphenated words like "party-game" on one line, so a large title
 *  never breaks after the hyphen. */
const keepHyphenated = (text: string) =>
    text.split(/(\S+-\S+)/).map((part, i) =>
        i % 2 ? <span key={i} className="whitespace-nowrap">{part}</span> : part
    );

interface CaseStudyHeaderProps {
    title: string;
    titleHighlight?: string;
    subtitle?: string;
    /** The quiet line under the title: the date, the tags and so on. */
    details?: (string | undefined)[];
    metaRole?: string;
    metaTools?: string;
    metaDuration?: string;
    metaResponses?: string;
    metaEvent?: string;
    coverImage?: string;
    coverImageDescription?: string;
    ctaLabel?: string;
    ctaUrl?: string;
    /** Quieter text link beside the CTA, e.g. the source code. */
    secondaryCtaLabel?: string;
    secondaryCtaUrl?: string;
    /** The index this entry belongs to. */
    backHref: string;
    backLabel: string;
    /** As wide as the cover, for a case study whose sections are. Otherwise it lines up with the text. */
    wide?: boolean;
}

/** The top of every article, project and case study. */
export const CaseStudyHeader = ({
    title,
    titleHighlight,
    subtitle,
    details = [],
    metaRole,
    metaTools,
    metaDuration,
    metaResponses,
    metaEvent,
    coverImage,
    coverImageDescription,
    ctaLabel,
    ctaUrl,
    secondaryCtaLabel,
    secondaryCtaUrl,
    backHref,
    backLabel,
    wide,
}: CaseStudyHeaderProps) => {
    const parts = (titleHighlight ? title.split(titleHighlight) : [title]).map(keepHyphenated);

    const facts = [
        ['Role', metaRole],
        ['Tools', metaTools],
        ['Duration', metaDuration],
        ['Responses', metaResponses],
        ['Event', metaEvent],
    ].filter((fact): fact is Fact => !!fact[1]);

    const links = [
        { label: ctaLabel, url: ctaUrl, className: 'primary' },
        { label: secondaryCtaLabel, url: secondaryCtaUrl, className: '' },
    ].filter(link => link.label && link.url);

    return (
        <>
            <header className={cn('aurora-entry-head', wide ? 'wide' : '')}>
                {/* Below lg the FloatingHeader pill covers this. */}
                <BackLink href={backHref} label={backLabel} />
                <h1 suppressHydrationWarning>
                    {parts[0]}
                    {titleHighlight && <em>{titleHighlight}</em>}
                    {parts[1]}
                </h1>
                {subtitle && <p className="sub">{subtitle}</p>}
                <p className="details">{details.filter(Boolean).join(' · ')}</p>
                {links.length > 0 && (
                    <div className="links">
                        {links.map(({ label, url, className }) => (
                            <Link key={url} href={url!} target="_blank" rel="noopener noreferrer" className={className}>
                                {label}
                                <ArrowUpRight size={16} aria-hidden="true" />
                            </Link>
                        ))}
                    </div>
                )}
            </header>

            {coverImage && (
                <div className="aurora-entry-cover">
                    <ShimmerImage
                        src={coverImage}
                        alt={coverImageDescription ?? title}
                        fill
                        priority
                        sizes="(max-width: 1160px) 94vw, 1088px"
                    />
                </div>
            )}

            {facts.length > 0 && (
                <div className={cn('aurora-entry-meta', wide ? 'wide' : '')}>
                    <EntryFacts facts={facts} />
                </div>
            )}
        </>
    );
};
