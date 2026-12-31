import type { ImageAsset } from "../domain/types";

type Props = {
  image: ImageAsset;
  alt: string;
  /** How wide the image appears, so the browser can pick the smallest suitable file. */
  sizes: string;
  className?: string;
  /** For the main image at the top of a page: load it first instead of when scrolled to. */
  priority?: boolean;
};

export function Picture({ image, alt, sizes, className, priority }: Props) {
  const url = (width: number) => `/images/${image.id}-${width}.webp`;
  return (
    <img
      src={url(image.widths.find((width) => width >= 960) ?? image.width)}
      srcSet={image.widths.map((width) => `${url(width)} ${width}w`).join(", ")}
      sizes={sizes}
      width={image.width}
      height={image.height}
      alt={alt}
      className={className}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}
