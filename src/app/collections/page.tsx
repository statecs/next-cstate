import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import PageHeader from '@/components/PageHeader';
import config from '@/utils/config';
import { fetchAllData } from '@/utils/contentful';
import { getEditorialSeo } from '@/utils/helpers';
import FilterableCollections from './FilterableCollections';
import { Item } from '@/types/items.d'; 

/** Only what a card shows. The list goes to the browser, private entries included. */
const cardOf = (entry: PhotoCollection) => ({
    slug: entry.slug,
    title: entry.title,
    photosCollection: {
        items: entry.photosCollection.items.slice(0, 1).map(({fullSize, base64}) => ({fullSize, base64}))
    },
    sys: entry.sys ? {published: entry.sys.published} : undefined
});

const CollectionsPage = async () => {
    const { isEnabled: isDraftModeEnabled } = await draftMode();
    const { collections, writings, caseStudies } = await fetchAllData(isDraftModeEnabled);
    if (!collections && !writings && !caseStudies) redirect('/');

    const allItems: Item[] = [
        ...(collections || []).map(item => ({...cardOf(item), type: 'collection' as const})),
        ...(writings || []).map(item => ({...cardOf(item), type: 'writing' as const})),
        ...(caseStudies || []).map(item => ({
            slug: item.slug,
            title: item.title,
            type: 'caseStudy' as const,
            photosCollection: {
                items: item.coverImage
                    ? [{ fullSize: { url: item.coverImage.url, width: item.coverImage.width, height: item.coverImage.height, description: item.coverImage.description }, base64: undefined }]
                    : []
            },
            sys: item.sys ? { published: item.sys.firstPublishedAt } : undefined,
        })),
    ];

    const sortedItems = allItems
        .filter(item => item && item.slug && item.slug !== 'home')
        .sort((a, b) => {
            const dateA = a.sys?.published ? new Date(a.sys.published) : new Date(0);
            const dateB = b.sys?.published ? new Date(b.sys.published) : new Date(0);
            return dateB.getTime() - dateA.getTime();
        });

    return (
        <main className="flex flex-grow h-[calc(100vh-110px)] overflow-hidden">
        <div className="w-full overflow-y-auto">
          <div className="flex justify-center pr-4">
            <div className="w-full max-w-[700px] px-8 py-4">
              <div className="flex flex-col space-y-2">
                <PageHeader
                  description="All projects and writings"
                  title="All collections"
                />
                <FilterableCollections items={sortedItems} />
              </div>
            </div>
          </div>
        </div>
      </main>
    );
};

export const generateMetadata = async () => {
    return {
        ...config.seo,
        ...getEditorialSeo({slug: 'collections', title: 'All collections'})
    };
};

export const revalidate = 86400; // 24 hours

export default CollectionsPage;