import React from 'react';

/**
 * Route-level loading placeholders. Each one mirrors the layout of the page it
 * stands in for, so content lands where the skeleton was instead of snapping in
 * over a blank screen. Shimmer + reduced-motion handling live on `.aurora-skel`.
 */

interface BarProps {
    w?: number | string;
    h?: number | string;
    className?: string;
    round?: boolean;
}

/** One shimmering placeholder bar. */
export const SkelBar = ({ w = '100%', h = 14, className = '', round }: BarProps) => (
    <div
        className={`aurora-skel ${className}`}
        // radius inline: .aurora-skel's own border-radius would win over a utility class
        style={{ width: w, height: h, ...(round ? { borderRadius: 999 } : null) }}
    />
);

/** Rows of plain bars, which is all phones get of either index. */
const PhoneRows = () => (
    <div className="aurora-skel-rows">
        {Array.from({ length: 10 }).map((_, i) => (
            <SkelBar key={i} w={`${[82, 64, 74, 56][i % 4]}%`} h={19} />
        ))}
    </div>
);

/** /projects and /writing: the title, then the apps or the newest article with the list under it. */
export const IndexSkeleton = ({ writing }: { writing?: boolean }) => (
    <div className="aurora-main aurora-cv aurora-page-shell" aria-busy="true" aria-label="Loading">
        <div className="aurora-wrap">
            <div className="aurora-page-head">
                <SkelBar w={writing ? 460 : 320} h="clamp(44px,7.4vw,92px)" className="max-w-full" />
            </div>
            <PhoneRows />
            <div className="aurora-skel-tools">
                {writing ? (
                    <>
                        <div className="flex gap-6 pt-6 pb-12">
                            {[28, 84, 40, 52, 60].map((w, i) => (
                                <SkelBar key={i} w={w} h={14} />
                            ))}
                        </div>
                        <div className="aurora-post lead">
                            <div>
                                <div className="aurora-post-media aurora-skel" />
                                <div className="aurora-post-text w-full space-y-4">
                                    <SkelBar w="90%" h={40} />
                                    <SkelBar w="60%" h={40} />
                                    <SkelBar w="40%" h={14} />
                                </div>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="aurora-apps">
                        <SkelBar w={280} h={44} className="mb-8" />
                        <div className="aurora-apps-grid">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i}>
                                    <div className="aurora-apps-stage aurora-skel" />
                                    <SkelBar w="50%" h={26} className="mb-3" />
                                    <SkelBar w="70%" h={14} />
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    </div>
);

/** Journey rows on their own — used as the timeline's Suspense fallback. */
export const TimelineSkeleton = ({ count = 4 }: { count?: number }) => (
    <div className="space-y-9">
        {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="grid grid-cols-[56px_1fr] sm:grid-cols-[90px_1fr] gap-4 sm:gap-8">
                <SkelBar h={13} />
                <div className="space-y-3">
                    <SkelBar w="55%" h={20} />
                    <SkelBar w="90%" h={13} />
                    <SkelBar w="72%" h={13} />
                </div>
            </div>
        ))}
    </div>
);

/** /home — hero, about + journey, then the ask-me-anything card. */
export const HomeSkeleton = () => (
    <div className="aurora-main aurora-cv aurora-home" aria-busy="true" aria-label="Loading">
        <section className="aurora-hero">
            <div className="aurora-hero-inner flex flex-col items-center gap-5">
                <SkelBar w="min(70vw, 560px)" h="clamp(48px,9vw,96px)" />
                <SkelBar w="min(52vw, 420px)" h="clamp(48px,9vw,96px)" />
                <SkelBar w="min(60vw, 460px)" h={18} className="mt-2" />
                <div className="flex gap-3 mt-4">
                    <SkelBar w={168} h={48} round />
                    <SkelBar w={148} h={48} round />
                </div>
            </div>
        </section>

        <section className="aurora-block">
            <div className="aurora-wrap">
                <div className="flex items-baseline justify-between mb-8">
                    <SkelBar w={140} h={28} />
                    <SkelBar w={120} h={11} />
                </div>
                <div className="aurora-about-grid">
                    <div className="space-y-3.5">
                        {[100, 96, 92, 70, 94, 88, 60].map((w, i) => (
                            <SkelBar key={i} w={`${w}%`} h={15} />
                        ))}
                    </div>
                    <div className="aurora-skel" style={{ height: 260, borderRadius: 20 }} />
                </div>
            </div>
        </section>

        <section className="aurora-block">
            <div className="aurora-wrap">
                <div className="flex items-baseline justify-between mb-8">
                    <SkelBar w={160} h={30} />
                    <SkelBar w={110} h={11} />
                </div>
                <TimelineSkeleton />
            </div>
        </section>

        <section className="aurora-block">
            <div className="aurora-wrap">
                <div className="aurora-skel" style={{ height: 340, borderRadius: 28 }} />
            </div>
        </section>
    </div>
);

export { CaseStudySkeleton as EntrySkeleton } from '@/components/CaseStudy/CaseStudySkeleton';
