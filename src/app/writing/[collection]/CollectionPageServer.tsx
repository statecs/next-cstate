import { notFound, redirect } from 'next/navigation';
import { ArticleText } from '@/components/PageHeader';
import { CaseStudyHeader } from '@/components/CaseStudy/CaseStudyHeader';
import BannerPhotoCollection from '@/components/BannerPhotoCollection';
import { ScrollArea } from '@/components/SideMenu/ScrollArea';
import { FloatingHeader } from '@/components/ListLayout/FloatingHeader';
import { entryDate } from '@/utils/projectIndex';
import { normalizeTags } from '@/utils/related';

const estimateReadTime = (description: any): number => {
  if (!description) return 0;
  const content = typeof description === 'string' ? description : JSON.stringify(description?.json);
  if (!content) return 0;
  return Math.ceil(content.trim().split(/\s+/).length / 200);
};

interface Props {
  params: { collection: string };
  collection: any;
  isAuthenticated: boolean;
  roles: any[];
  /** Rendered after the article body. Server-fetched, so it arrives as a node. */
  related?: React.ReactNode;
}

export const CollectionPageServer: React.FC<Props> = ({
  params,
  collection,
  isAuthenticated,
  roles,
  related
}) => {
  if (!collection) return notFound();

  if (!collection.isPublic && !isAuthenticated) {
    const baseUrl = process.env.NEXT_PUBLIC_URL;

    if (!baseUrl) {
      throw new Error('NEXT_PUBLIC_URL is not set in the environment');
    }

    redirect(`${baseUrl}/api/auth/login?post_login_redirect_url=${baseUrl}/writing/${params.collection}`);
  }

  if (isAuthenticated) {
    const isNewUser = roles.some(role => role.key === 'new-users');

    if (isNewUser && collection.isMembersOnly) {
      redirect('https://www.buymeacoffee.com/cstate');
    }
  }

  const minutes = estimateReadTime(collection.description);

  return (
    <ScrollArea useScrollAreaId>
      <FloatingHeader scrollTitle="Writing" goBackLink="/writing" />
      <div className="aurora-main aurora-enter-page">
        <CaseStudyHeader
          title={collection.title}
          details={[
            entryDate(collection),
            minutes > 0 ? `${minutes} min read` : undefined,
            ...normalizeTags(collection.category).slice(0, 3),
          ]}
          ctaLabel={collection.ctaLabel}
          ctaUrl={collection.ctaUrl}
          backHref="/writing"
          backLabel="All writing"
        />
        <div className="aurora-entry-photos">
          <BannerPhotoCollection {...collection} key={collection.slug} />
        </div>
        <div className="aurora-entry-text">
          <ArticleText description={collection.showDescription ? collection.description : null} />
        </div>
        {related}
      </div>
    </ScrollArea>
  );
};
