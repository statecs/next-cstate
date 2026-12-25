import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRightIcon, PlusIcon } from 'lucide-react';
import LikeableImage from '@/components/LikeableImage';

export interface JourneyEntry {
    title?: string;
    description?: string;
    url?: string;
    year: string;
    imageCollection?: { items?: Image[] };
}

/** Stable id so the year headings and deep links survive pagination. */
export const journeySlug = (item: JourneyEntry, index: number) =>
    item.title?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `${item.year}-${index}`;

/**
 * One timeline row. Shared by the server-rendered first page and the pages the
 * client appends on scroll, so both halves of the list are byte-identical.
 *
 * On phones a row is just the year and title, like a line in a CV, and the
 * button opens the text and photo. Wider screens always show both and hide it.
 */
const JourneyItem = ({ item, index }: { item: JourneyEntry; index: number }) => {
    const [open, setOpen] = useState(false);
    const slug = journeySlug(item, index);
    const images = item.imageCollection?.items?.slice(0, 1) ?? [];

    // A link straight to this entry shows it opened.
    useEffect(() => {
        const openIfLinked = () => {
            if (window.location.hash === `#${slug}`) setOpen(true);
        };
        openIfLinked();
        window.addEventListener('hashchange', openIfLinked);
        return () => window.removeEventListener('hashchange', openIfLinked);
    }, [slug]);

    return (
        <article id={slug} className="aurora-tl-item aurora-reveal" suppressHydrationWarning>
            <div className="aurora-tl-year">{item.year}</div>
            <div>
                <h3>
                    {item.url ? (
                        <Link href={item.url}>
                            {item.title}
                            <ArrowUpRightIcon size={20} aria-hidden="true" />
                        </Link>
                    ) : (
                        item.title
                    )}
                </h3>
                {(item.description || images.length > 0) && (
                    <>
                        <button
                            type="button"
                            className="aurora-tl-toggle"
                            aria-expanded={open}
                            aria-controls={`${slug}-more`}
                            aria-label={`More about ${item.title || item.year}`}
                            onClick={() => setOpen(o => !o)}
                        >
                            <PlusIcon size={18} strokeWidth={1.6} aria-hidden="true" />
                        </button>
                        <div id={`${slug}-more`} className={open ? 'aurora-tl-more open' : 'aurora-tl-more'}>
                            {item.description && <div className="aurora-tl-body">{item.description}</div>}
                            {images.map((image: Image, imgIndex: number) => (
                                <div key={imgIndex} className="aurora-tl-img">
                                    <LikeableImage
                                        imageId={image.sys?.id || image.url}
                                        src={image.url}
                                        alt={image.description || ''}
                                        width={image.width}
                                        height={image.height}
                                        priority={false}
                                    />
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </article>
    );
};

export default JourneyItem;
