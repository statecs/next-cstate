import React, { ReactNode } from 'react';
import { Suspense } from 'react'
import config from '@/utils/config';
import { fetchEditorialPage } from '@/utils/contentful';
import { CaseStudySkeleton } from '@/components/CaseStudy/CaseStudySkeleton';
import { getEditorialSeo } from '@/utils/helpers';
import ClientLayout from '../ClientLayout';

interface LayoutProps {
  children: ReactNode;
}

const CollectionLayout: React.FC<LayoutProps> = ({ children }) => (
  <ClientLayout>
    <Suspense fallback={<CaseStudySkeleton />}>
      {children}
    </Suspense>
  </ClientLayout>
);

export const generateMetadata = async () => {
  const page = await fetchEditorialPage('home') || {};
  return {...config.seo, ...getEditorialSeo(page)};
};

export const revalidate = 86400; // 24 hours

export default CollectionLayout;