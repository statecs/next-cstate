import React, { ReactNode } from 'react';
import { Suspense } from 'react'
import config from '@/utils/config';
import {fetchEditorialPage, fetchWritingNavigation} from '@/utils/contentful';
import { IndexSkeleton } from '@/components/Skeletons';
import {getEditorialSeo} from '@/utils/helpers';
import {byNewest} from '@/utils/projectIndex';

import AuroraIndex from '@/components/AuroraIndex';
import AuroraRail from '@/components/AuroraRail';

interface LayoutProps {
  children: ReactNode;
}

/** The list beside every article. It is a shortcut, so without it the page still stands. */
const fetchPosts = async (): Promise<Post[]> => {
  try {
    const links = await fetchWritingNavigation();
    return (links || []).map((link) => ({
      url: link.url,
      title: link.title,
      slug: link.url,
      image: link.image,
      description: link.description,
      date: link.date,
      isPublic: link.isPublic,
      isMembersOnly: link.isMembersOnly,
      category: link.category,
      published: link.published || 'Not specified',
    })).sort(byNewest);
  } catch (error) {
    console.error('Error fetching writing navigation:', error);
    return [];
  }
};

const Layout: React.FC<LayoutProps> = async ({ children }) => {
  const posts = await fetchPosts();

  return (
    <>
      <AuroraRail section="writing" posts={posts} />
      <AuroraIndex section="writing" posts={posts} />
      <Suspense fallback={<IndexSkeleton writing />}>
        {children}
      </Suspense>
    </>
  );
};

export const generateMetadata = async () => {
    const page = await fetchEditorialPage('writing') || {};
    return {...config.seo, ...getEditorialSeo(page)};
};

export const revalidate = 86400; // 24 hours

export default Layout;
