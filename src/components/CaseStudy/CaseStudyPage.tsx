'use client';

import Link from 'next/link';
import { FloatingHeader } from '@/components/ListLayout/FloatingHeader';
import { ScrollArea } from '@/components/SideMenu/ScrollArea';
import { BackgroundSection } from './BackgroundSection';
import { CaseStudyHeader } from './CaseStudyHeader';
import { ChartsSection } from './ChartsSection';
import { MethodologyCards } from './MethodologyCards';
import { QuoteWall } from './QuoteWall';
import { ResultsList } from './ResultsList';
import { entryDate } from '@/utils/projectIndex';

interface CaseStudyPageProps {
    caseStudy: CaseStudy;
    /** Rendered above the colophon. Server-fetched, so it arrives as a node. */
    related?: React.ReactNode;
    /** The year its card on /projects shows. */
    year?: string;
}

const TOC_ITEMS = [
    { label: 'Background', section: 1 },
    { label: 'Approach', section: 2 },
    { label: 'Data', section: 3 },
    { label: 'Voices', section: 4 },
    { label: 'Impact', section: 5 },
];

export const CaseStudyPage = ({ caseStudy, related, year }: CaseStudyPageProps) => {
    const filed = entryDate({ date: caseStudy.sys?.firstPublishedAt });
    const revised = entryDate({ date: caseStudy.sys?.publishedAt });

    return (
        <ScrollArea useScrollAreaId>
            {/* Outside the entrance animation: its transform would become the
                containing block for the header's fixed pill. */}
            <FloatingHeader scrollTitle="Projects" goBackLink="/projects" />

            <div className="aurora-main min-h-screen pb-24 aurora-enter-page">
                <CaseStudyHeader
                    title={caseStudy.title}
                    titleHighlight={caseStudy.titleHighlight}
                    subtitle={caseStudy.subtitle}
                    details={['Case study', year, ...(caseStudy.tags ?? []).filter(tag => tag !== 'Case Study').slice(0, 3)]}
                    metaRole={caseStudy.metaRole}
                    metaTools={caseStudy.metaTools}
                    metaDuration={caseStudy.metaDuration}
                    metaResponses={caseStudy.metaResponses}
                    coverImage={caseStudy.coverImage?.url}
                    coverImageDescription={caseStudy.coverImage?.description}
                    backHref="/projects"
                    backLabel="All projects"
                    wide
                />

                <div className="max-w-6xl mx-auto">

                {/* Sticky TOC */}
                <nav aria-label="Sections" className="aurora-entry-sections">
                    {TOC_ITEMS.map((item) => (
                        <a
                            key={item.section}
                            href={`#section-${item.section}`}
                        >
                            {item.label}
                        </a>
                    ))}
                </nav>

                <BackgroundSection
                    backgroundLabel={caseStudy.backgroundLabel}
                    backgroundHeading={caseStudy.backgroundHeading}
                    backgroundBody={caseStudy.backgroundBody}
                    stats={caseStudy.stats}
                />

                {caseStudy.methodologyCards?.length ? (
                    <MethodologyCards methodologyCards={caseStudy.methodologyCards} />
                ) : null}

                {(caseStudy.ratingDistributionData ||
                    caseStudy.avgRatingPerModuleData ||
                    caseStudy.responseVolumeData) && (
                    <ChartsSection
                        ratingDistributionData={caseStudy.ratingDistributionData}
                        avgRatingPerModuleData={caseStudy.avgRatingPerModuleData}
                        responseVolumeData={caseStudy.responseVolumeData}
                        metaResponses={caseStudy.metaResponses}
                    />
                )}

                {caseStudy.quotes?.length ? <QuoteWall quotes={caseStudy.quotes} /> : null}

                {(caseStudy.resultsHeading ||
                    caseStudy.resultsSummary ||
                    caseStudy.resultsBullets?.length) ? (
                    <ResultsList
                        resultsHeading={caseStudy.resultsHeading}
                        resultsSummary={caseStudy.resultsSummary}
                        resultsBullets={caseStudy.resultsBullets}
                    />
                ) : null}

                {related}

                {/* Colophon */}
                <div className="border-b border-[var(--aurora-line2)] p-8 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-10 items-end">
                    <div>
                        <div
                            className="font-serif leading-[0.95] tracking-[-0.03em] text-[var(--aurora-text)] mb-6"
                            style={{ fontSize: 'clamp(40px, 5.5vw, 72px)' }}
                        >
                            End of file —<br />
                            <em className="text-[var(--aurora-peri)] not-italic">everything passes,</em>{' '}
                            eventually.
                        </div>
                        <Link
                            href="/projects"
                            className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--aurora-muted)] hover:text-[var(--aurora-text)] transition-colors border-b border-[var(--aurora-line2)] pb-0.5"
                        >
                            ← Back to all projects
                        </Link>
                    </div>
                    <aside className="font-mono text-[11px] tracking-[0.04em] text-[var(--aurora-faint)] flex gap-8 sm:flex-col sm:gap-3 sm:text-right">
                        {filed && (
                            <div>
                                <div className="uppercase tracking-[0.1em] text-[10px] mb-0.5">Filed</div>
                                <div className="text-[var(--aurora-muted)]">{filed}</div>
                            </div>
                        )}
                        {revised && (
                            <div>
                                <div className="uppercase tracking-[0.1em] text-[10px] mb-0.5">Revised</div>
                                <div className="text-[var(--aurora-muted)]">{revised}</div>
                            </div>
                        )}
                        {caseStudy.slug && (
                            <div>
                                <div className="uppercase tracking-[0.1em] text-[10px] mb-0.5">Ref</div>
                                <div className="text-[var(--aurora-text)]">{caseStudy.slug}</div>
                            </div>
                        )}
                    </aside>
                </div>
                </div>
            </div>
        </ScrollArea>
    );
};
