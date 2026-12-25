import Link from 'next/link';
import type { RelatedMatch } from '@/utils/related';

interface Props {
    items: RelatedMatch[];
    /** The section the reader is in. An entry from the other one says what it is. */
    from: 'writing' | 'projects';
}

/** Suggestions only need the year; the full date belongs on the index. */
const yearOf = (date?: string | null) => {
    const year = date ? new Date(date).getFullYear() : NaN;
    return Number.isNaN(year) ? null : year;
};

/** What to read after an article or project: the entries most like it, as plain rows. */
const RelatedPosts: React.FC<Props> = ({ items, from }) => {
    if (!items.length) return null;

    return (
        <section aria-labelledby="aurora-related-title" className="aurora-related">
            <h2 id="aurora-related-title">More like this</h2>
            <ul>
                {items.map(item => {
                    const elsewhere = (item.kind === 'writing') !== (from === 'writing');
                    return (
                        <li key={item.href}>
                            <Link href={item.href}>
                                <span className="yr">{yearOf(item.date)}</span>
                                <h3>{item.title}</h3>
                                <p>
                                    {elsewhere && <b>{item.kind === 'writing' ? 'Article' : 'Project'}</b>}
                                    {item.excerpt}
                                </p>
                                <span className="arr" aria-hidden="true">→</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
};

export default RelatedPosts;
