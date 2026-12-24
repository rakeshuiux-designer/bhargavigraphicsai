import Image from "next/image";

type Props = {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  sizes?: string;
  priority?: boolean;
  loading?: "lazy" | "eager";
};

/**
 * Raster images are served through next/image (responsive WebP/AVIF),
 * while lightweight SVG gallery placeholders stay as plain <img> tags.
 */
export default function SiteImage({ src, alt, width, height, className, sizes, priority, loading }: Props) {
  if (/\.svg(\?|$)/i.test(src)) {
    return (
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={className}
        loading={priority ? "eager" : (loading ?? "lazy")}
      />
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
      sizes={sizes}
      priority={priority}
      loading={priority ? undefined : loading}
    />
  );
}
