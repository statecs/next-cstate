import {ImageResponse} from '@vercel/og';

/**
 * The renderer can't read WebP. Dropping `fm=webp` isn't enough, as Contentful then
 * sends the original file, which may itself be WebP, so ask for a JPEG outright.
 */
const toOgPhotoUrl = (photo: string) => {
    const url = new URL(photo);
    url.searchParams.set('fm', 'jpg');
    url.searchParams.set('w', '800');
    return url.toString();
};

export const getOgImage = async (photos: string[]) => {
    return new ImageResponse(
        (
            <div tw="relative flex w-full flex-col items-center justify-center bg-white">
                <div tw="flex w-full bg-white h-full flex-wrap">
                    {photos.map((photo, index) => {
                        const className =
                            photos.length > 1
                                ? `flex w-full bg-gray-100 w-1/2 h-1/2 ${
                                      index % 2 === 0 ? 'border-r-4 border-white' : ''
                                  } ${index < 2 ? 'border-b-4 border-white' : ''}`
                                : 'w-full h-full absolute';

                        return (
                            <div
                                key={photo}
                                tw={className}
                                style={photos.length > 1 ? {
                                    backgroundImage: `url(${toOgPhotoUrl(photo)})`,
                                    backgroundSize: '100% 130%',
                                    backgroundPosition: '0 -15%'
                                } : {
                                    backgroundImage: `url(${toOgPhotoUrl(photo)})`,
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center',
                                    backgroundRepeat: 'no-repeat', 
                                    transform: 'scale(1.5)', 
                                    transformOrigin: 'left top',
                                }}
                            />
                        );
                    })}
                </div>
                <div
                    style={{
                        backgroundImage: `url(${process.env.NEXT_PUBLIC_URL}/images/og-logo.png)`,
                        backgroundSize: '100% 100%'
                    }}
                    tw="absolute bottom-2 right-2 h-10 w-10"
                />
            </div>
        ),
        {width: 1200, height: 630}
    );
};
