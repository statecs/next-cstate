import React from 'react';
import config from '@/utils/config';
import {fetchEditorialPage} from '@/utils/contentful';
import WritingGrid from '@/components/WritingGrid';
import {getEditorialSeo, withDescription} from '@/utils/helpers';
import {fetchRelatedIndex, fetchWritingNavigation} from '@/utils/contentful';
import {excerptOf} from '@/utils/related';
import {byNewest, entrySlug} from '@/utils/projectIndex';

const WritingPage = async () => {
  const [links, index] = await Promise.all([fetchWritingNavigation(), fetchRelatedIndex()]);

  const posts: Post[] = links.map((link) => ({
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

  // Opening words only where anyone may read the article. The list and the index
  // are cached apart, so one may be out of date: both have to say it is public.
  const [lead] = posts;
  const newest = lead?.isPublic === true && !lead.isMembersOnly
    ? index.find(item =>
        item.kind === 'writing' && item.slug === entrySlug(lead) && item.isPublic === true && !item.membersOnly
      )
    : undefined;

  return (
    <div className="aurora-main aurora-cv aurora-page-shell aurora-enter-page">
      <div className="aurora-wrap">
        <div className="aurora-page-head">
          <h1>
            Writing &amp; <em>ideas.</em>
          </h1>
        </div>

        <WritingGrid posts={posts} intro={newest && excerptOf(newest)} />
      </div>
    </div>
  );
};

export const generateMetadata = async () => {
    const page = await fetchEditorialPage('writing') || {};
    return {
        ...config.seo,
        ...getEditorialSeo(page),
        title: 'Writing | Christopher State',
        ...withDescription(
            'Notes on design engineering, accessibility and AI by Christopher State.'
        )
    };
};

export const revalidate = 86400; // 24 hours

export default WritingPage;
