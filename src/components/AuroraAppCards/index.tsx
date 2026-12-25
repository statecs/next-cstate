import { PRODUCT_LINKS } from '@/utils/constants';
import AppCard from './AppCard';

const liveCount = PRODUCT_LINKS.filter(a => !a.comingSoon).length;

/**
 * The apps from PRODUCT_LINKS as cards at the top of /projects. The corner arrow
 * opens the live site in a new tab, and its hit area is stretched over the whole
 * card (see .aurora-apps-open::after), so a click anywhere does the same. The
 * project link sits above that layer and goes to the app's project page when it
 * has one. Those project pages are left out of the "Other projects" grid below,
 * so an app is listed once. An app flagged comingSoon is shown but not linked.
 */
const AuroraAppCards: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
    <section
        className={className ? `aurora-apps ${className}` : 'aurora-apps'}
        style={style}
        aria-labelledby="aurora-apps-title"
    >
        <div className="aurora-sec-head">
            <h2 id="aurora-apps-title">Apps I&apos;ve built</h2>
            <span className="aurora-mono">
                {liveCount} live
                {liveCount < PRODUCT_LINKS.length && ` · ${PRODUCT_LINKS.length - liveCount} coming`}
            </span>
        </div>
        <ul className="aurora-apps-grid">
            {PRODUCT_LINKS.map(app => (
                <li key={app.key}>
                    <AppCard app={app} />
                </li>
            ))}
        </ul>
    </section>
);

export default AuroraAppCards;
