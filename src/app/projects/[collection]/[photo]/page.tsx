import {draftMode} from 'next/headers';
import {notFound, redirect} from 'next/navigation';
import PageHeader from '@/components/PageHeader';
import PhotoCarousel from '@/components/PhotoCarousel';
import config from '@/utils/config';
import {fetchAllCollections, fetchCollection} from '@/utils/contentful';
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
    const entry = await fetchCollection(collectionSlug, preview);
    const collection = entry && hidePrivateText && entry.isPublic === false ? withoutText(entry) : entry;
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
    if (collection.isPublic === false && !(await isSignedIn())) redirectToLogin('/projects');
    if (!photo) notFound();

    return (
        <>
        <FloatingHeader scrollTitle={collection.title} goBackLink={`/projects/${collection.slug}`}></FloatingHeader>
            <div className="flex flex-grow flex-col h-screen border-spacing-4 py-4 px-8 md:justify-center aurora-enter-page">
                <PageHeader
                    animate={false}
                    backUrl={`${collection.slug}`}
                    title={collection.title}
                />
                <PhotoCarousel photo={params.photo} collection={collection} />
                <div>
                    {collection.photosCollection.items.map((photo, index) => (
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
                    ))}
                </div>
            </div>
            </>
    );
};

export const generateStaticParams = async () => {
    const allCollections = await fetchAllCollections();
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
