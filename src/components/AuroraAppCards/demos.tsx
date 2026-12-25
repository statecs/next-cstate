import type { CSSProperties } from 'react';
import { type ProductKey } from '@/utils/constants';

/**
 * Small moving pictures of what each app does, for the top of its card. They are
 * decoration: the markup is the finished picture, and the stylesheet animates the
 * way there while the card is hovered.
 */

const vars = (v: Record<string, string | number>) => v as CSSProperties;

const WAVE = [14, 26, 42, 30, 56, 38, 66, 48, 28, 60, 44, 70, 52, 34, 58, 40, 24, 46, 30, 16];

const Notely = () => (
    <>
        <div className="demo-wave">
            {WAVE.map((h, i) => <i key={i} style={vars({ '--h': `${h}px`, '--i': i })} />)}
        </div>
        <ul className="demo-notes">
            {['Monday meeting', 'Beta goes out Friday', 'Anna tests with users', 'Next check-in at 10'].map((t, i) => (
                <li key={t} style={vars({ '--t': `${0.3 + i * 0.35}s` })}>{t}</li>
            ))}
        </ul>
    </>
);

const AltVision = () => (
    <>
        <div className="demo-picture">
            <svg viewBox="0 0 176 104" width="176" height="104">
                <rect width="176" height="104" fill="#a9cdea" />
                <circle cx="124" cy="34" r="15" fill="#f6d77a" />
                <path d="M0 78c26-30 58-32 92-4s60 14 84 4v26H0z" fill="#2f9a80" />
                <path d="M54 104c30-34 74-40 122-14v14z" fill="#1f7763" />
            </svg>
            <i className="demo-scan" />
        </div>
        <code className="demo-alt-text">alt=&quot;Sun over two green hills&quot;</code>
    </>
);

const Check = () => (
    <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m2.5 6.3 2.3 2.3 4.7-5" />
    </svg>
);

/** The same list on two phones: whatever one ticks, the other shows a beat later. */
const Tillsa = () => (
    <>
        {[
            { who: 'You', milk: '0.5s', coffee: '1.8s' },
            { who: 'Sam', milk: '0.85s', coffee: '1.45s' }
        ].map(({ who, milk, coffee }) => (
            <div key={who} className="demo-list">
                <b>{who}</b>
                <span className="done" style={vars({ '--t': milk })}><i><Check /></i><em>Milk</em></span>
                <span><i /><em>Bread</em></span>
                <span className="done" style={vars({ '--t': coffee })}><i><Check /></i><em>Coffee</em></span>
            </div>
        ))}
    </>
);

/** A 125 kr purchase with 25% VAT, booked on the BAS accounts it belongs to. */
const Verifa = () => (
    <>
        <div className="demo-receipt">
            <span>Paper, pens</span>
            <span>VAT 25%</span>
            <b>125.00</b>
        </div>
        <div className="demo-voucher">
            {[
                ['6110', 'Office supplies', '100.00'],
                ['2641', 'Input VAT', '25.00'],
                ['1930', 'Bank', '−125.00']
            ].map(([account, name, amount], i) => (
                <div key={account} style={vars({ '--t': `${0.4 + i * 0.35}s` })}>
                    <code>{account}</code><span>{name}</span><span>{amount}</span>
                </div>
            ))}
            <p><i><Check /></i>Balanced</p>
        </div>
    </>
);

export const APP_DEMOS: Record<ProductKey, React.FC> = {
    notely: Notely,
    altvision: AltVision,
    tillsa: Tillsa,
    verifa: Verifa
};
