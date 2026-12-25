import { GoogleAnalytics } from '@next/third-parties/google'
import { Analytics } from '@/components/Analytics'
import { GA_TRACKING_ID } from '@/lib/gtag'
import Script from 'next/script'
import localFont from 'next/font/local';
import { Instrument_Serif, Hanken_Grotesk, JetBrains_Mono, Inter, Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import AuroraNav from '@/components/AuroraNav';
import AuroraBackground from '@/components/AuroraBackground';
import AuroraFooter from '@/components/AuroraFooter';
import AuroraEasterEggs from '@/components/AuroraEasterEggs';
import AuroraReveal from '@/components/AuroraReveal';
import AuroraMagnetic from '@/components/AuroraMagnetic';
import AuroraScrollProgress from '@/components/AuroraScrollProgress';
import SkipLink from '@/components/SkipLink';
import { MainWrapper } from '@/components/MainWrapper';
import config from '@/utils/config';
import './globals.css';
import { AuthWrapper } from '@/contexts//AuthWrapper';

const titleFont = localFont({
    display: 'swap',
    src: '../../public/fonts/PPEiko-Medium.woff2',
    weight: '500',
    variable: '--font-title'
});
const bodyFont = localFont({
    display: 'swap',
    src: '../../public/fonts/NeueMontreal-Regular.woff2',
    weight: '300',
    variable: '--font-body'
});

const serif = Instrument_Serif({
    subsets: ['latin'],
    weight: '400',
    style: ['normal', 'italic'],
    display: 'swap',
    variable: '--font-serif',
});

const sans = Hanken_Grotesk({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    display: 'swap',
    variable: '--font-sans',
});

const mono = JetBrains_Mono({
    subsets: ['latin'],
    weight: ['400', '500'],
    display: 'swap',
    variable: '--font-mono',
});

const inter = Inter({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    display: 'swap',
    variable: '--font-inter',
});

const fraunces = Fraunces({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    style: ['normal', 'italic'],
    display: 'swap',
    variable: '--font-fraunces',
});

const plusJakarta = Plus_Jakarta_Sans({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    display: 'swap',
    variable: '--font-jakarta',
});

const RootLayout = async ({ children }: { children: React.ReactNode }) => {
    return (
        <html
            lang="en"
            suppressHydrationWarning
            className={`aurora flex flex-grow flex-col antialiased md:min-h-full ${titleFont.variable} ${bodyFont.variable} ${serif.variable} ${sans.variable} ${mono.variable} ${inter.variable} ${fraunces.variable} ${plusJakarta.variable}`}
        >
            <head>
                {/* Both preferences, plus the calmer backdrop the home page and
                    reading routes get, land on <html> before the browser has
                    anything to paint. In <body> this ran late enough that a light-theme
                    reload flashed the dark default, and motion-off got a frame
                    of animation before it took hold. `reading` is here for the
                    same reason: AuroraCanvas sets it on navigation, but on a
                    hard load its effect runs a few frames into the animation,
                    which is exactly the sweep the calm mode exists to avoid.

                    <html> specifically, not <body>: it carries
                    suppressHydrationWarning, so React accepts a class the
                    server did not send. On <body> the same class reads as a
                    hydration mismatch, and React answers that by rebuilding the
                    DOM — which restarts every entrance animation mid-flight. */}
                <script
                    dangerouslySetInnerHTML={{
                        __html: `(function(){try{var d=document.documentElement;if(localStorage.getItem('cs-theme')==='light')d.classList.add('light');if(localStorage.getItem('cs-motion-off')==='1')d.classList.add('noanim');if(localStorage.getItem('listMenuManualState')==='expanded')d.classList.add('rail-open');if(/^\\/(home|writing|projects)?(\\/|$)/.test(location.pathname))d.classList.add('reading')}catch(e){}})()`
                    }}
                />
                {/* JavaScript brings these into view. Without it they would stay invisible. */}
                <noscript>
                    <style>{'html .aurora-reveal{opacity:1;transform:none}'}</style>
                </noscript>
            </head>
            {/* Browser extensions such as Grammarly add their own attributes here
                before React starts. This covers <body> itself, not its children. */}
            <body suppressHydrationWarning className="aurora sm:min-h-full md:flex md:flex-grow md:flex-col">
                <AuthWrapper>
                    <SkipLink />
                    <AuroraBackground />
                    <AuroraNav />
                    <MainWrapper>
                        <div className="flex flex-col flex-1 overflow-hidden">
                            <div id="main" className="flex flex-col flex-1 overflow-auto">
                                <div className="flex-1">
                                    {children}
                                </div>
                                <AuroraFooter />
                            </div>
                        </div>
                    </MainWrapper>
                    <AuroraReveal />
                    <AuroraMagnetic />
                    <AuroraScrollProgress />
                    <AuroraEasterEggs />
                    {process.env.NODE_ENV !== 'development' && (
                        <>
                            <Script
                                strategy="afterInteractive"
                                src={`https://www.googletagmanager.com/gtag/js?id=${GA_TRACKING_ID}`}
                            />
                            <Script
                                id="gtag-init"
                                strategy="afterInteractive"
                                dangerouslySetInnerHTML={{
                                    __html: `
                    window.dataLayer = window.dataLayer || [];
                    function gtag(){dataLayer.push(arguments);}
                    gtag('js', new Date());
                    gtag('config', '${GA_TRACKING_ID}', {
                      page_path: window.location.pathname,
                    });
                  `,
                                }}
                            />
                            <GoogleAnalytics gaId={GA_TRACKING_ID} />
                            <Analytics />
                        </>
                    )}
                </AuthWrapper>
            </body>
        </html>
    );
};

export const metadata = {
    metadataBase: new URL(process.env.NEXT_PUBLIC_URL || ''),
    ...config.seo
};

export default RootLayout;
