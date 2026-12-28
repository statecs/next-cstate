import {draftMode} from 'next/headers';
import {notFound, redirect} from 'next/navigation';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import PhotoCarousel from '@/components/PhotoCarousel';
import config from '@/utils/config';
import {fetchAllWritings, fetchWriting} from '@/utils/contentful';
import {getPhotoSeo, withoutText} from '@/utils/helpers';
import {isSignedIn, redirectToLogin} from '@/utils/session';
import { FloatingHeader } from '@/components/ListLayout/FloatingHeader';

// Reads the session, which a prerendered page can't.
export const dynamic = 'force-dynamic';

interface Props {
    params: Promise<{collection: string; photo: string}>;
}

const getCollectionAndPhoto = async (
    collectionSlug: string,
    photoSlug: string,
    {preview = false, hidePrivateText = false} = {}
) => {
    const entry = await fetchWriting(collectionSlug, preview);
    const collection = entry && hidePrivateText && !entry.isPublic ? withoutText(entry) : entry;
    const photo = collection?.photosCollection.items.find(p => p.slug === photoSlug);

    return {collection, photo};
};

const PhotoPage = async (props: Props) => {
  const params = await props.params;
  const {isEnabled: isDraftModeEnabled} = await draftMode();
  const {collection, photo} = await getCollectionAndPhoto(
      params.collection,
      params.photo,
      {preview: isDraftModeEnabled}
  );
  if (!collection) redirect('/');
  if (!collection.isPublic && !(await isSignedIn())) redirectToLogin(`/writing/${params.collection}`);
  if (!photo) notFound();

  return (
      <>
        <FloatingHeader scrollTitle={collection.title} goBackLink={`/writing/${collection.slug}`} />
        <div className="aurora-main min-h-screen aurora-enter-page">
          {/* Kicker header */}
          <div className="px-8 pt-10 pb-6 border-b border-[var(--aurora-line)]">
            <div className="max-w-6xl mx-auto">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--aurora-muted)]">
                <Link href={`/writing/${collection.slug}`}>
                  <span className="text-red-500">§</span>
                  {' — '}{collection.title}
                </Link>
              </div>
            </div>
          </div>
          {/* Carousel */}
          <div className="px-8 py-6">
            <div className="max-w-6xl mx-auto">
              <PhotoCarousel photo={params.photo} collection={collection} />
            </div>
          </div>
          {/* Description / CTA */}
          <div className="px-8 pb-10">
            <div className="max-w-6xl mx-auto">
              {collection.photosCollection.items.map((photo, index) =>
                photo.slug === params.photo && (
                  <div key={index}>
                    <PageHeader
                      animate={false}
                      backUrl={`/${collection.slug}`}
                      ctaLabel={collection.ctaLabel}
                      ctaUrl={collection.ctaUrl}
                      description={photo.description}
                    />
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </>
  );
};

export const generateStaticParams = async () => {
    const allCollections = await fetchAllWritings();
    if (!allCollections) return [];

    return allCollections
        .map(collection => {
            return collection.photosCollection.items.map(photo => ({
                collection: collection.slug,
                photo: photo.slug
            }));
        })
        .flatMap(photo => photo);
};

export const generateMetadata = async (props: Props) => {
  const params = await props.params;
  const {collection, photo} = await getCollectionAndPhoto(params.collection, params.photo, {hidePrivateText: true});
  if (!collection || !photo) return null;

  return {...config.seo, ...getPhotoSeo(collection, photo)};
};

export const revalidate = 86400; // 24 hours

export default PhotoPage;
