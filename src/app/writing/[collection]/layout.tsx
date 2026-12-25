import React, { ReactNode } from 'react';
import { Suspense } from 'react'
import config from '@/utils/config';
import { fetchEditorialPage } from '@/utils/contentful';
import { EntrySkeleton } from '@/components/Skeletons';
import { getEditorialSeo } from '@/utils/helpers';
import ClientLayout from '../ClientLayout';

interface LayoutProps {
  children: ReactNode;
}

const WritingCollectionLayout: React.FC<LayoutProps> = ({ children }) => (
  <ClientLayout>
    <Suspense fallback={<EntrySkeleton />}>
      {children}
    </Suspense>
  </ClientLayout>
);

export const generateMetadata = async () => {
  const page = await fetchEditorialPage('writing') || {};
  return {...config.seo, ...getEditorialSeo(page)};
};

export const revalidate = 86400; // 24 hours

export default WritingCollectionLayout;