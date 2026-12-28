import { draftMode } from 'next/headers';
import { fetchWriting, fetchRelatedIndex } from '@/utils/contentful';
import { getCollectionSeo, withoutText } from '@/utils/helpers';
import config from '@/utils/config';
import { CollectionPageClient } from './CollectionPageClient';
import { isSignedIn, redirectToLogin } from '@/utils/session';
import { findRelated, writingItem } from '@/utils/related';
import RelatedPosts from '@/components/RelatedPosts';

interface Props {
  params: Promise<{ collection: string }>;
}

export const generateMetadata = async (props: Props) => {
  const params = await props.params;
  const collection = await fetchWriting(params.collection);
  if (!collection) return null;

  const collectionSeo = getCollectionSeo(collection.isPublic ? collection : withoutText(collection));
  return {...config.seo, ...collectionSeo};
};

export const revalidate = 86400; // 24 hours

export default async function CollectionPage(props: Props) {
  const params = await props.params;
  const { isEnabled: isDraftModeEnabled } = await draftMode();
  const collection = await fetchWriting(params.collection, isDraftModeEnabled);

  const authStatus = await isSignedIn();

  if (collection && !collection.isPublic && !authStatus) redirectToLogin(`/writing/${params.collection}`);

  const related = collection
    ? findRelated(writingItem(collection), await fetchRelatedIndex(isDraftModeEnabled), { includePrivate: authStatus })
    : [];

  return (
    <CollectionPageClient
      collection={collection}
      serverAuthStatus={authStatus}
      related={<RelatedPosts items={related} from="writing" />}
    />
  );
}