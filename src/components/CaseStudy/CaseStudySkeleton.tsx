import React from 'react';

/**
 * Placeholder for an article, project or case study while it is fetched.
 * Mirrors CaseStudyHeader so the real content lands in the same place.
 */
export const CaseStudySkeleton = () => (
    <div className="aurora-main min-h-screen" aria-busy="true" aria-label="Loading">
        <div className="h-[50px] lg:hidden" />
        <div className="aurora-entry-head">
            <div className="aurora-skel h-4 w-28 mb-10 hidden lg:block" />
            <div className="aurora-skel h-[clamp(38px,5vw,66px)] w-[92%] mb-3" />
            <div className="aurora-skel h-[clamp(38px,5vw,66px)] w-[58%] mb-7" />
            <div className="aurora-skel h-4 w-56" />
        </div>
        <div className="aurora-entry-cover aurora-skel" />
        <div className="aurora-entry-text space-y-4">
            {[100, 94, 97, 62].map((w, i) => (
                <div key={i} className="aurora-skel h-4" style={{ width: `${w}%` }} />
            ))}
        </div>
    </div>
);

export default CaseStudySkeleton;
