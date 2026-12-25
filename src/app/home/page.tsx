import Link from 'next/link';
import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import config from '@/utils/config';
import { SOCIAL_LINKS } from '@/utils/constants';
import { fetchAllJourneys, fetchEditorialPage } from '@/utils/contentful';
import { getEditorialSeo, withDescription } from '@/utils/helpers';
import { JOURNEY_PAGE_SIZE, orderJourneys } from '@/utils/journey';
import JourneyTimeline from '@/components/JourneyTimeline';
import LazyComboBox from '@/components/LazyComboBox';
import AuroraAskCta from '@/components/AuroraAskCta';
import AuroraVoiceCta from '@/components/AuroraVoiceCta';
import AuroraTitle from '@/components/AuroraTitle';
import AuroraHeroHud from '@/components/AuroraHeroHud';
import AuroraSocialIcons from '@/components/AuroraSocialIcons';
import AuroraScrollCue from '@/components/AuroraScrollCue';
import AuroraSkillPile from '@/components/AuroraSkillPile';

const SKILLS = ['UX Research', 'Accessibility', 'Prompt Engineering', 'Design Systems', 'Front-end', 'Prototyping'];

/**
 * Only the first page of the journey is sent with the document; JourneyTimeline
 * pulls the remaining pages from /api/journey as the reader scrolls.
 */
const fetchJourneyPage = async () => {
    const collections = await fetchAllJourneys();
    const all = Array.isArray(collections) ? orderJourneys(collections) : [];
    return { items: all.slice(0, JOURNEY_PAGE_SIZE), total: all.length };
};

const HomePage = async () => {
    const [journey, aboutPage] = await Promise.all([fetchJourneyPage(), fetchEditorialPage('about')]);

    const description: any = (aboutPage || {}).content;
    const bio =
        description && typeof description !== 'string' && description.json
            ? documentToReactComponents(description.json)
            : description && typeof description === 'string'
                ? <p>{description}</p>
                : null;

    return (
        <div className="aurora-main aurora-cv aurora-home aurora-enter-page">
            {/* HERO */}
            <section className="aurora-hero" aria-label="Home">
                <div className="aurora-hero-inner">
                    <AuroraTitle greeting="Hi, I'm" name="Christopher." />
                    <p className="aurora-lede">
                        Building accessible products from concept to code.
                    </p>
                    <div className="aurora-cta-row">
                        <Link href="/projects" className="aurora-btn primary" data-magnetic>
                            View my work <span className="arr" aria-hidden="true">→</span>
                        </Link>
                        <div className="aurora-btn-group" data-magnetic>
                            <AuroraAskCta segment />
                            <AuroraVoiceCta />
                        </div>
                    </div>
                </div>
                <AuroraHeroHud />
                <AuroraScrollCue />
            </section>

            {/* ABOUT */}
            <section className="aurora-block" id="about" aria-label="About">
                <div className="aurora-wrap">
                    <div className="aurora-sec-head">
                        <h2>About</h2>
                        <span className="aurora-mono">Design × code</span>
                    </div>

                    <div className="aurora-about-grid">
                        <div className="aurora-bio aurora-reveal" suppressHydrationWarning>
                            <p className="aurora-bio-lead">
                                A Design Engineer at the seam of <em>design &amp; code.</em>
                            </p>
                            {bio || (
                                <>
                                    <p>
                                        Hi, I&apos;m Christopher State, a Design Engineer based in Stockholm.
                                        I work at the intersection of design and code, focusing on accessibility
                                        and user experience.
                                    </p>
                                    <p>
                                        Previously, I led accessibility initiatives at SJ, shaped digital products
                                        at ICA, and supported Vattenfall&apos;s ERP transformation through UX-focused
                                        training programmes. Currently, I&apos;m exploring how AI can support
                                        accessible design.
                                    </p>
                                </>
                            )}
                            {/* Phones only, where the page reads as a CV: who first, then the facts. */}
                            <dl className="aurora-cv-facts">
                                <div>
                                    <dt>Role</dt>
                                    <dd>Design Engineer &amp; UX Designer</dd>
                                </div>
                                <div>
                                    <dt>Based</dt>
                                    <dd>Stockholm, Sweden</dd>
                                </div>
                                <div>
                                    <dt>Email</dt>
                                    <dd><a href="mailto:hej@cstate.se">hej@cstate.se</a></dd>
                                </div>
                                <div>
                                    <dt>Links</dt>
                                    <dd>
                                        {SOCIAL_LINKS.map(s => (
                                            <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>
                                        ))}
                                    </dd>
                                </div>
                            </dl>
                            {/* Tablets only: wider screens show these under the skills card, phones in the CV facts. */}
                            <AuroraSocialIcons className="aurora-bio-social" />
                        </div>

                        <div className="aurora-side aurora-reveal" suppressHydrationWarning>
                            <aside className="aurora-side-card">
                                <AuroraSkillPile title="Top skills" items={SKILLS} />
                                <div className="aurora-loc">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                                        <path d="M12 21s-7-5.2-7-11a7 7 0 0 1 14 0c0 5.8-7 11-7 11Z" />
                                        <circle cx="12" cy="10" r="2.4" />
                                    </svg>
                                    <span>Stockholm, Sweden</span>
                                </div>
                            </aside>
                            <Link href="/projects" className="aurora-side-apps">
                                See the apps I&apos;ve built <span className="arr" aria-hidden="true">→</span>
                            </Link>
                            {/* Small screens show these in the bio instead. */}
                            <AuroraSocialIcons className="aurora-side-social" />
                        </div>
                    </div>
                </div>
            </section>

            {/* JOURNEY */}
            <section className="aurora-block" id="journey" aria-label="Journey">
                <div className="aurora-wrap">
                    <div className="aurora-sec-head">
                        <h2>Journey</h2>
                        <span className="aurora-mono">Newest first</span>
                    </div>
                    <JourneyTimeline
                        initialItems={journey.items}
                        total={journey.total}
                        pageSize={JOURNEY_PAGE_SIZE}
                    />
                </div>
            </section>

            {/* AMA */}
            <section className="aurora-block" id="ama" aria-label="Ask me anything">
                <div className="aurora-wrap">
                    <div className="aurora-ama aurora-reveal" suppressHydrationWarning>
                        <span className="aurora-pill">
                            <span className="dot" aria-hidden="true" />
                            <span>AI Assistant</span>
                        </span>
                        <h2>Ask Me Anything</h2>
                        <p>Have questions? Chat with my AI assistant, trained on my work and experience.</p>
                        <LazyComboBox />
                    </div>
                </div>
            </section>
        </div>
    );
};

export const generateMetadata = async () => {
    const page = await fetchEditorialPage('home') || {};
    return {
        ...config.seo,
        ...getEditorialSeo(page),
        // Written for the search result rather than cut out of the bio: the
        // truncated prose read as a fragment and Google scraped the page
        // instead of using it.
        ...withDescription(
            'Christopher State is a design engineer in Stockholm building accessible products from concept to code — UX research, design systems and front-end.'
        )
    };
};

export const revalidate = 86400; // 24 hours

export default HomePage;
