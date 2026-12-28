import 'server-only';
import {getKindeServerSession} from '@kinde-oss/kinde-auth-nextjs/server';
import {isRedirectError} from 'next/dist/client/components/redirect-error';
import {redirect} from 'next/navigation';

/**
 * True when the visitor has a valid Kinde session.
 *
 * Use this instead of Kinde's own `isAuthenticated()`, which redirects to the
 * login page when the session has expired. Its cookies outlive the session by
 * weeks, so returning readers were sent to log in even on public pages. Here an
 * expired session counts as signed out, and the caller decides what needs a login.
 */
export const isSignedIn = async (): Promise<boolean> => {
    try {
        return (await getKindeServerSession().isAuthenticated()) === true;
    } catch (error) {
        if (isRedirectError(error)) return false;
        throw error;
    }
};

/**
 * Sends the visitor to log in, and back to `returnPath` afterwards. Call it on
 * the server, before anything private is passed on: whatever a client component
 * is given is in the page data, even if it never shows it.
 */
export const redirectToLogin = (returnPath: string): never => {
    const baseUrl = process.env.NEXT_PUBLIC_URL;
    if (!baseUrl) throw new Error('NEXT_PUBLIC_URL is not set in the environment');

    redirect(`${baseUrl}/api/auth/login?post_login_redirect_url=${baseUrl}${returnPath}`);
};
