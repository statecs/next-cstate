import { useAtom } from 'jotai';
import { useAuthStatus } from '@/contexts/AuthContext';
import { rolesAtom } from '@/utils/store';

/** Whether this reader has to log in, or become a member, to open an entry. */
export const useEntryLock = () => {
    const { isAuthenticated, loading } = useAuthStatus();
    const [roles] = useAtom(rolesAtom);
    const isNewUser = roles.some(role => role.key === 'new-users');

    return (post: Post, isWriting: boolean): boolean => {
        if (loading) return false;
        if (!isWriting) return post.isPublic === false && !isAuthenticated;
        return isAuthenticated ? isNewUser && !!post.isMembersOnly : !post.isPublic;
    };
};
