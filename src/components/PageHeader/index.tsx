import React, { useMemo } from 'react';
import { Suspense } from 'react'
import clsx from 'clsx';
import Link from 'next/link';
import Image from 'next/image';
import Button from '@/components/Button';
import CodeBlock from './codeBlocks';
import { groupCardGrids, cardGridRenderers } from './cardGrid';
import { FACTS, giveStructure } from './structure';
import EntryFacts from '@/components/EntryFacts';
import { ExternalLinkIcon } from 'lucide-react'
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { getExternalUrl } from '@/utils/helpers';
import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { BLOCKS, INLINES, Block, Inline } from "@contentful/rich-text-types";

const estimateReadTime = (content: string | undefined): number => {
  if (!content) return 0;
  const wordsPerMinute = 200;
  const wordCount = content.trim().split(/\s+/).length;
  return Math.ceil(wordCount / wordsPerMinute);
};

interface ContentNode {
  nodeType: string;
  data?: any;
  content?: Array<{
    nodeType: string;
    value?: string;
    marks?: Array<{ type: string }>;
  }>;
}

export interface Props {
    animate?: boolean;
    backUrl?: string;
    children?: React.ReactNode;
    ctaLabel?: string;
    ctaUrl?: string;
    description?: Description | string | null;
    hasBottomPadding?: boolean;
    title?: string;
    category?: string;
    date?: string;
    currentPage?: string;
}

interface Asset {
    sys: { id: string };
    contentType: string;
    url: string;
    height?: number;
    width?: number;
    description?: string;
}

type Description = {
    json: any;
    links: {
        assets?: {
            block: Asset[];
        };
    };
};

const renderOptions = {
    renderText: (text: string) => {
      return text.split('\n').reduce<React.ReactNode[]>((children, textSegment, index) => {
        return [...children, index > 0 && <br key={index} />, textSegment];
      }, []);
    },
  };


  const isVideo = (uri?: string) => !!uri && (uri.includes("youtube.com") || uri.includes("youtu.be"));

  function contentfulRenderOptions(links: Description['links']) {
    const assetMap = new Map();
    links?.assets?.block.forEach(asset => {
        assetMap.set(asset.sys.id, asset);
    });


    return {
      renderNode: {
        ...cardGridRenderers,
        [BLOCKS.EMBEDDED_ASSET]: (node: Block | Inline) => {
          const asset = assetMap.get(node.data.target.sys.id);

          switch (asset.contentType) {
            case "video/mp4":
              return (
                <video width="100%" height="auto" controls>
                  <source src={asset.url} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              );
            case "image/svg+xml":
              // Next's optimizer refuses SVG unless dangerouslyAllowSVG is set
              // — it answers 400 — and there is nothing to gain by rasterising
              // vector art, so serve it straight from Contentful instead.
              // The diagrams are drawn for a light ground; .aurora-article-svg
              // re-tones them on the dark theme.
              return (
                <Suspense fallback={<LoadingSpinner />}>
                  <Image
                    src={asset.url}
                    height={asset.height}
                    width={asset.width}
                    alt={asset.description || 'Image'}
                    className="aurora-article-svg h-auto w-full"
                    unoptimized
                  />
                </Suspense>
              );
            case "image/png":
            case "image/gif":
            case "image/jpeg":
            case "image/jpg":
            case "image/webp":
              return (
                <Suspense fallback={<LoadingSpinner />}>
                  <Image
                    src={asset.url}
                    height={asset.height}
                    width={asset.width}
                    alt={asset.description || 'Image'}
                  />
                 </Suspense>
              );
            default:
              return null;
          }
        },
        [INLINES.HYPERLINK]: (node: Block | Inline) => {
          if (isVideo(node.data.uri)) {
            const match = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/.exec(node.data.uri);
            const videoId = match && match[7].length === 11 ? match[7] : null;
            return (
              videoId && (
                <section className="flex justify-center items-center">
                  <iframe
                    className="w-full aspect-video"
                    title={`https://youtube.com/embed/${videoId}`}
                    src={`https://youtube.com/embed/${videoId}`}
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                    frameBorder="0"
                    allowFullScreen
                  />
                </section>
              )
            );
          } else {
            if (node.content[0].nodeType === 'text') {
              return (
                <>
                  <a href={node.data.uri} className="underline inline-block" target="_blank" rel="noopener noreferrer">
                    {node.content[0].value}
                  </a>
                  <ExternalLinkIcon className="ml-1 h-4 w-4 inline-block" size={14} />
                </>
              );
            }
            return null;
          }
        },

        [BLOCKS.HEADING_1]: (node: Block | Inline, children: React.ReactNode) => {
            if (node.nodeType === 'heading-1') {
              return <h1 suppressHydrationWarning className="text-[var(--aurora-text)] font-serif">{children}</h1>;
            }
            return null;
          },
          [BLOCKS.HEADING_2]: (node: Block | Inline, children: React.ReactNode) => {
            if (node.nodeType === 'heading-2') {
              return <h2 className="text-[var(--aurora-text)] font-serif">{children}</h2>;
            }
            return null;
          },
          [BLOCKS.HEADING_3]: (node: Block | Inline, children: React.ReactNode) => {
            if (node.nodeType === 'heading-3') {
              return <h3 className="text-[var(--aurora-text)] font-serif">{children}</h3>;
            }
            return null;
          },
          [BLOCKS.HEADING_4]: (node: Block | Inline, children: React.ReactNode) => {
            if (node.nodeType === 'heading-4') {
              return <h4 className="text-[var(--aurora-text)] font-serif">{children}</h4>;
            }
            return null;
          },
          [BLOCKS.HEADING_5]: (node: Block | Inline, children: React.ReactNode) => {
            if (node.nodeType === 'heading-5') {
              return <h5 className="text-[var(--aurora-text)] font-serif">{children}</h5>;
            }
            return null;
          },
          [BLOCKS.HEADING_6]: (node: Block | Inline, children: React.ReactNode) => {
            if (node.nodeType === 'heading-6') {
              return <h6 className="text-[var(--aurora-text)] font-serif">{children}</h6>;
            }
            return null;
          },
          [BLOCKS.UL_LIST]: (node: Block | Inline, children: React.ReactNode) => {
            return <ul className="list-disc pl-5 space-y-2 my-4">{children}</ul>;
          },
          [BLOCKS.OL_LIST]: (node: Block | Inline, children: React.ReactNode) => {
            return <ol className="list-decimal pl-5 space-y-2 my-4">{children}</ol>;
          },
          [BLOCKS.LIST_ITEM]: (node: Block | Inline, children: React.ReactNode) => {
            return <li className="ml-2 [&>p]:mb-0 [&>p]:mt-0">{children}</li>;
          },
          [BLOCKS.PARAGRAPH]: (node: ContentNode, children: React.ReactNode) => {
            if (node.content?.length === 1 &&
                node.content[0].marks?.some(mark => mark.type === 'code')) {
              return <CodeBlock text={node.content[0].value || ''} />;
            }

            if (node.content?.some(content =>
                content.marks?.some(mark => mark.type === 'code'))) {
              // Spaced like a paragraph, but not one: a <p> cannot hold a code block,
              // and React redraws the whole article when the browser moves it out.
              return <div className="mb-4 text-[var(--aurora-text)] lg:mb-5 lg:leading-relaxed [li>&]:mb-0">
                {node.content.map((content, i) => {
                  if (content.marks?.some(mark => mark.type === 'code')) {
                    return <CodeBlock key={i} text={content.value || ''} />;
                  }
                  return <span key={i}>{content.value}</span>;
                })}
              </div>;
            }

            // Nor can a <p> hold the player a video link turns into.
            if (node.content?.some(content => isVideo((content as unknown as Inline).data?.uri))) {
              return <div className="mb-4">{children}</div>;
            }

            return <p className="mb-4">{children}</p>;
          }

      },
      renderText: renderOptions.renderText,
    };
  }


  const formatDate = (date: string | number | Date) => {
    if (!date) return '';
    const dateObject = new Date(date);
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: '2-digit',
    };
    return dateObject.toLocaleDateString('en-US', options);
};

interface ArticleTextProps {
    description?: Description | string | null;
}

/** The text of an article, a project or a case study. */
export const ArticleText: React.FC<ArticleTextProps> = ({ description }) => {
    if (!description) return null;
    if (typeof description === 'string') return <div className="aurora-prose"><p>{description}</p></div>;
    if (!description.json) return null;

    const options = contentfulRenderOptions(description.links);
    return (
        <div className="aurora-prose">
            {documentToReactComponents(giveStructure(groupCardGrids(description.json)), {
                ...options,
                renderNode: {
                    ...options.renderNode,
                    [FACTS]: (node: any) => <EntryFacts facts={node.data.facts} />,
                    [BLOCKS.UL_LIST]: (_node: any, children: React.ReactNode) => <ul>{children}</ul>,
                    [BLOCKS.OL_LIST]: (node: any, children: React.ReactNode) => <ol start={node.data?.start}>{children}</ol>,
                    [BLOCKS.LIST_ITEM]: (_node: any, children: React.ReactNode) => <li>{children}</li>,
                },
            })}
        </div>
    );
};

const PageHeader: React.FC<Props> = ({
    animate = true,
    backUrl,
    children,
    ctaLabel,
    ctaUrl,
    category,
    description,
    hasBottomPadding = true,
    title,
    date,
    currentPage
}: Props) => {
    const formattedDate = date ? formatDate(date) : '';
    const isWriting = currentPage === 'writing';
    const basePath = isWriting ? '/writing' : '/projects';

    const descriptionClass = currentPage === 'contact'
    ? "prose-sm max-w-2xl leading-relaxed tracking-wide lg:prose-base prose-p:text-[var(--aurora-text)] lg:max-w-5xl lg:prose-p:leading-relaxed lg:prose-p:tracking-wide prose-h2:text-3xl prose-h2:mb-4 prose-h2:mt-6"
    : "prose-sm max-w-2xl leading-relaxed tracking-wide lg:prose-base prose-p:text-[var(--aurora-text)] lg:max-w-5xl lg:prose-p:leading-relaxed lg:prose-p:tracking-wide";

    const readTimeMinutes = useMemo(() => {
      const content = typeof description === 'string' ? description : JSON.stringify(description?.json);
      return estimateReadTime(content);
  }, [description]);


    return (
        <div
            className={clsx('pt-2', { 'pb-4 sm:pb-8': hasBottomPadding, 'animate-fadeIn': animate })}
            id="hero"
        >
            <div className="flex flex-col sm:flex-row justify-between items-start">
                <div>
                    {title && (
                        <>
                            {backUrl ? (
                                <Link
                                    href={`${basePath}/${backUrl}`}
                                    className="group space-x-2 focus:outline-dotted focus:outline-2 focus:outline-offset-2 focus:outline-[var(--aurora-text)] sm:inline-flex sm:items-baseline"
                                >
                                    <h1 suppressHydrationWarning className="max-w-5xl space-x-2 text-balance break-normal font-serif text-xl text-[var(--aurora-text)] underline-offset-4 group-hover:underline sm:text-2xl md:max-w-5xl md:text-3xl">
                                        <span>{title}</span>
                                    </h1>
                                </Link>
                            ) : (
                                <h1 suppressHydrationWarning className="max-w-5xl space-x-2 text-balance break-normal font-serif text-xl text-[var(--aurora-text)] underline-offset-4 group-hover:underline sm:text-2xl md:max-w-5xl md:text-3xl">
                                    <span>{title}</span>
                                </h1>
                            )}
                        </>
                    )}
                    <div className="text-[var(--aurora-text)] pt-2 text-sm">
                        <span>{formattedDate}</span>
                        {date && isWriting && readTimeMinutes > 0 && (
                            <span className="ml-4">Total read: {readTimeMinutes} minute{readTimeMinutes !== 1 ? 's' : ''}</span>
                        )}
                    </div>
                    {category && (
                      <div className="flex flex-wrap gap-1 pt-2">
                      {category?.split(',').map((cat) => (
                        <div
                          key={cat.trim()}
                          className="px-2 py-0.5 border border-[var(--aurora-line2)] text-[10px] font-mono uppercase tracking-[0.06em] text-[var(--aurora-muted)]"
                        >
                          {cat.trim()}
                        </div>
                      ))}
                    </div>
                    )}
                </div>

                {ctaLabel && ctaUrl && (
                    <Button
                        className="mt-2 sm:mt-0 px-0 py-0 sm:text-sm sm:px-4 sm:py-3"
                        href={getExternalUrl(ctaUrl)}
                        rel="noopener noreferrer"
                        target="_blank"
                    >
                        {ctaLabel}
                    </Button>
                )}
                </div>

            {(children || description) && (
                <div className="mt-4 md:mt-6">
                    {description && typeof description !== 'string' && description.json && (
                           <div className={`text-[var(--aurora-text)] ${descriptionClass}`}>
                            {documentToReactComponents(groupCardGrids(description.json), contentfulRenderOptions(description.links))}
                        </div>
                    )}

                    {description && typeof description == 'string' && (
                         <div className={`text-[var(--aurora-text)] ${descriptionClass}`}>
                            {description}
                        </div>

                    )}

                    {children}
                </div>
            )}
        </div>
    );
};

export default PageHeader;
