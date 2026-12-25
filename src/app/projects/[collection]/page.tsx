import {draftMode} from 'next/headers';
import {notFound, redirect} from 'next/navigation';
import { ArticleText } from '@/components/PageHeader';
import BannerPhotoCollection from '@/components/BannerPhotoCollection';
import config from '@/utils/config';
import {fetchAllCollections, fetchAllCaseStudies, fetchCaseStudy, fetchCollection, fetchCollectionNavigation, fetchRelatedIndex} from '@/utils/contentful';
import {buildProjectIndex, entryYear} from '@/utils/projectIndex';
import {getCollectionSeo} from '@/utils/helpers';
import {caseStudyItem, findRelated, normalizeTags, projectItem} from '@/utils/related';
import RelatedPosts from '@/components/RelatedPosts';
import { ScrollArea } from '@/components/SideMenu/ScrollArea';
import { FloatingHeader } from '@/components/ListLayout/FloatingHeader';
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { CaseStudyPage } from '@/components/CaseStudy/CaseStudyPage';
import { CaseStudyHeader } from '@/components/CaseStudy/CaseStudyHeader';

export const dynamic = 'force-dynamic';

interface Props {
    params: Promise<{collection: string}>;
}

/** Which file in Contentful an image is, whatever size or crop was asked for. */
const assetOf = (url: string) => url.split('/')[4];

const CollectionPage = async (props: Props) => {
    const params = await props.params;
    const {isEnabled: isDraftModeEnabled} = await draftMode();
    const { isAuthenticated } = getKindeServerSession();
    const authStatus = (await isAuthenticated()) === true;

    const collection = await fetchCollection(params.collection, isDraftModeEnabled);

    // Both fetches are already warm — the sidebar layout asks for the same two.
    const index = buildProjectIndex(
        await fetchCollectionNavigation(),
        await fetchAllCaseStudies()
    );
    // The entry as the index knows it, so it says the same year as its card does.
    const indexEntry = index.find(entry => entry.slug === params.collection);
    const year = entryYear(indexEntry ?? {date: collection?.date});

    if (!collection) {
        const caseStudy = await fetchCaseStudy(params.collection, isDraftModeEnabled);
        if (!caseStudy) return notFound();

        if (caseStudy.isPublic === false && !authStatus) {
            const baseUrl = process.env.NEXT_PUBLIC_URL;
            redirect(`${baseUrl}/api/auth/login?post_login_redirect_url=${baseUrl}/projects`);
        }

        const related = findRelated(
            caseStudyItem(caseStudy),
            await fetchRelatedIndex(isDraftModeEnabled),
            {includePrivate: authStatus}
        );

        // No `aurora-enter-page` wrapper here — CaseStudyPage applies it below
        // its own FloatingHeader. Wrapping the whole component makes the
        // animated (transformed) div the containing block for the header's
        // fixed pill, which then hangs off the top of the hero instead of the
        // viewport.
        return (
            <CaseStudyPage
                caseStudy={caseStudy}
                related={<RelatedPosts items={related} from="projects" />}
                year={year}
            />
        );
    }

    if (collection?.isPublic == false && !authStatus) {
        const baseUrl = process.env.NEXT_PUBLIC_URL;
        redirect(`${baseUrl}/api/auth/login?post_login_redirect_url=${baseUrl}/projects`);
    }

    const relatedProjects = (
        <RelatedPosts
            items={findRelated(
                projectItem(collection),
                await fetchRelatedIndex(isDraftModeEnabled),
                {includePrivate: authStatus}
            )}
            from="projects"
        />
    );

    const cover = collection.coverImage?.url;
    // The cover may be among the photos too. Once is enough.
    const photos = (collection.photosCollection?.items ?? []).filter(
        photo => !cover || assetOf(photo.fullSize.url) !== assetOf(cover)
    );
    const gallery = photos.length > 0 && (
        <div className="aurora-entry-photos">
            <BannerPhotoCollection
                {...collection}
                photosCollection={{...collection.photosCollection, items: photos}}
                key={collection.slug}
            />
        </div>
    );

    return (
        <ScrollArea useScrollAreaId>
            {/* Outside the entrance animation: its transform would become the
                containing block for the header's fixed pill. */}
            <FloatingHeader scrollTitle="Projects" goBackLink="/projects" />
            <div className="aurora-main aurora-enter-page">
                <CaseStudyHeader
                    title={collection.title}
                    titleHighlight={collection.titleHighlight}
                    subtitle={collection.subtitle}
                    details={[year, ...normalizeTags(collection.category).slice(0, 4)]}
                    metaRole={collection.metaRole}
                    metaTools={collection.metaTools}
                    metaDuration={collection.metaDuration}
                    metaEvent={collection.metaEvent}
                    coverImage={cover}
                    coverImageDescription={collection.coverImage?.description}
                    ctaLabel={collection.ctaLabel}
                    ctaUrl={collection.ctaUrl}
                    secondaryCtaLabel={collection.secondaryCtaLabel}
                    secondaryCtaUrl={collection.secondaryCtaUrl}
                    backHref="/projects"
                    backLabel="All projects"
                />
                {!cover && gallery}
                <div className="aurora-entry-text">
                    <ArticleText description={collection.showDescription ? collection.description : null} />
                </div>
                {cover && gallery}
                {relatedProjects}
            </div>
        </ScrollArea>
    );
};

export const generateStaticParams = async () => {
    const [allCollections, allCaseStudies] = await Promise.all([
        fetchAllCollections(),
        fetchAllCaseStudies(),
    ]);

    const collectionParams = (allCollections || []).map(c => ({ collection: c.slug }));
    const caseStudyParams = (allCaseStudies || []).map(c => ({ collection: c.slug }));

    return [...collectionParams, ...caseStudyParams];
};

export const generateMetadata = async (props: Props) => {
    const params = await props.params;
    const collection = await fetchCollection(params.collection);

    if (!collection) {
        const caseStudy = await fetchCaseStudy(params.collection);
        if (!caseStudy) return null;

        const baseUrl = process.env.NEXT_PUBLIC_URL;
        return {
            ...config.seo,
            title: caseStudy.title,
            description: caseStudy.seoDescription || caseStudy.subtitle || '',
            openGraph: {
                description: caseStudy.seoDescription || caseStudy.subtitle || '',
                images: caseStudy.coverImage
                    ? [{ url: caseStudy.coverImage.url, width: caseStudy.coverImage.width, height: caseStudy.coverImage.height }]
                    : undefined,
            },
            twitter: {
                card: 'summary_large_image',
                description: caseStudy.seoDescription || caseStudy.subtitle || '',
                title: caseStudy.title,
            },
            alternates: {
                canonical: `${baseUrl}/projects/${caseStudy.slug}`,
            },
        };
    }

    const collectionSeo = getCollectionSeo(collection);
    return {...config.seo, ...collectionSeo};
};

export const revalidate = 86400; // 24 hours

export default CollectionPage;
