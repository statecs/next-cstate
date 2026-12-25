'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRightIcon } from 'lucide-react';
import { type ProductLink } from '@/utils/constants';
import { APP_DEMOS } from './demos';

// How long a demo runs, and how long the pointer rests on a card before it starts.
const DEMO_MS = 2800;
const HOVER_MS = 120;

/**
 * One app, drawn like the projects below it: a picture, a name and one quiet
 * line. The picture is still until the card is hovered, then it plays through once.
 */
const AppCard: React.FC<{ app: ProductLink }> = ({ app }) => {
    const [run, setRun] = useState(0);
    const timer = useRef(0);
    const last = useRef(-DEMO_MS);
    const Demo = APP_DEMOS[app.key];

    // The short wait keeps cards still when they only scroll past the pointer.
    const enter = () => {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
            if (performance.now() - last.current < DEMO_MS) return;
            last.current = performance.now();
            setRun(r => r + 1);
        }, HOVER_MS);
    };
    const leave = () => window.clearTimeout(timer.current);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    return (
        <article
            className={app.comingSoon ? 'aurora-apps-card soon' : 'aurora-apps-card'}
            aria-labelledby={`aurora-app-${app.key}`}
            onPointerEnter={enter}
            onPointerLeave={leave}
        >
            {/* A new key plays it from the start. */}
            <div key={run} className={`aurora-apps-stage demo-${app.key}${run ? ' play' : ''}`} aria-hidden="true">
                <Demo />
            </div>
            <h3 className="aurora-apps-name" id={`aurora-app-${app.key}`}>{app.label}</h3>
            <p className="aurora-apps-blurb">{app.blurb}</p>
            {app.comingSoon ? (
                <span className="aurora-apps-soon">Coming soon</span>
            ) : (
                <a
                    href={app.url}
                    className="aurora-apps-open"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${app.host} in a new tab`}
                    title={`Open ${app.host}`}
                >
                    <ArrowUpRightIcon size={20} strokeWidth={1.6} aria-hidden="true" />
                </a>
            )}
            {!app.comingSoon && app.projectSlug && (
                <Link
                    href={`/projects/${app.projectSlug}`}
                    className="aurora-apps-link"
                    aria-label={`Read about the ${app.label} project`}
                >
                    The project <span aria-hidden="true">→</span>
                </Link>
            )}
        </article>
    );
};

export default AppCard;
