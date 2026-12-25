import React, { ReactNode } from 'react';
import { Suspense } from 'react'
import config from '@/utils/config';
import { fetchEditorialPage, fetchCollectionNavigation, fetchAllCaseStudies } from '@/utils/contentful';
import { IndexSkeleton } from '@/components/Skeletons';
import { getEditorialSeo } from '@/utils/helpers';
import { buildProjectIndex } from '@/utils/projectIndex';
import AuroraIndex from '@/components/AuroraIndex';
import AuroraRail from '@/components/AuroraRail';

interface LayoutProps {
  children: ReactNode;
}

/** The list beside every entry. It is a shortcut, so without it the page still stands. */
const fetchIndexes = async () => {
  try {
    const [links, caseStudies] = await Promise.all([
      fetchCollectionNavigation(),
      fetchAllCaseStudies(),
    ]);
    // Same list, same order as the grid on /projects, which has the apps apart.
    // The full-screen list has no such grid next to it, so it takes them in.
    return {
      posts: buildProjectIndex(links, caseStudies),
      allPosts: buildProjectIndex(links, caseStudies, { withApps: true }),
    };
  } catch (error) {
    console.error('Error fetching collection navigation:', error);
    return { posts: [], allPosts: [] };
  }
};

const Layout: React.FC<LayoutProps> = async ({ children }) => {
  const { posts, allPosts } = await fetchIndexes();

  return (
    <>
      <AuroraRail section="projects" posts={posts} />
      <AuroraIndex section="projects" posts={allPosts} />
      <Suspense fallback={<IndexSkeleton />}>
        {children}
      </Suspense>
    </>
  );
};

export const generateMetadata = async () => {
  const page = await fetchEditorialPage('home') || {};
  return {...config.seo, ...getEditorialSeo(page)};
};

export const revalidate = 86400; // 24 hours

export default Layout;