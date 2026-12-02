import React, { useEffect, useRef, useState } from 'react';
import {
  buildOptimizedImageAttributes,
  LAZY_MEDIA_ROOT_MARGIN,
} from '../utils/mediaOptimizationLogic';

interface OptimizedImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'loading' | 'decoding'> {
  eager?: boolean;
  wrapperClassName?: string;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt = '',
  className = '',
  wrapperClassName = '',
  eager = false,
  onLoad,
  onError,
  ...rest
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState<boolean>(
    eager || typeof IntersectionObserver === 'undefined'
  );
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
  }, [src]);

  useEffect(() => {
    if (inView || eager) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: LAZY_MEDIA_ROOT_MARGIN }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [inView, eager]);

  const attrs = buildOptimizedImageAttributes({ eager });

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${wrapperClassName || 'w-full h-full'}`}
    >
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-slate-200/75 dark:bg-slate-800/75 animate-pulse"
        />
      )}
      {inView && src && (
        <img
          src={src}
          alt={alt}
          loading={attrs.loading}
          decoding={attrs.decoding}
          onLoad={(e) => {
            setLoaded(true);
            onLoad?.(e);
          }}
          onError={(e) => {
            setLoaded(true);
            onError?.(e);
          }}
          className={`${className} transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          {...rest}
        />
      )}
    </div>
  );
};

interface OptimizedVideoProps extends React.VideoHTMLAttributes<HTMLVideoElement> {
  eager?: boolean;
}

export const OptimizedVideo: React.FC<OptimizedVideoProps> = ({
  src,
  eager = false,
  preload,
  className = '',
  ...rest
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [inView, setInView] = useState<boolean>(
    eager || typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (inView || eager) return;
    const node = videoRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: LAZY_MEDIA_ROOT_MARGIN }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [inView, eager]);

  return (
    <video
      ref={videoRef}
      src={inView ? src : undefined}
      preload={inView ? preload ?? 'metadata' : 'none'}
      className={className}
      {...rest}
    />
  );
};
