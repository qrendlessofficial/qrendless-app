declare module 'qr-code-styling' {
  interface DotOptions {
    type?: string;
    color?: string;
    gradient?: {
      type: 'linear' | 'radial';
      rotation?: number;
      colorStops: Array<{ offset: number; color: string }>;
    };
  }

  interface CornerSquareOptions {
    type?: string;
    color?: string;
    gradient?: {
      type: 'linear' | 'radial';
      rotation?: number;
      colorStops: Array<{ offset: number; color: string }>;
    };
  }

  interface CornerDotOptions {
    type?: string;
    color?: string;
    gradient?: {
      type: 'linear' | 'radial';
      rotation?: number;
      colorStops: Array<{ offset: number; color: string }>;
    };
  }

  interface BackgroundOptions {
    color?: string;
    gradient?: {
      type: 'linear' | 'radial';
      rotation?: number;
      colorStops: Array<{ offset: number; color: string }>;
    };
  }

  interface ImageOptions {
    crossOrigin?: string;
    margin?: number;
    hideBackgroundDots?: boolean;
    imageSize?: number;
    src?: string;
  }

  interface QROptions {
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  }

  interface Options {
    width?: number;
    height?: number;
    data?: string;
    margin?: number;
    qrOptions?: QROptions;
    dotsOptions?: DotOptions;
    backgroundOptions?: BackgroundOptions;
    cornersSquareOptions?: CornerSquareOptions;
    cornersDotOptions?: CornerDotOptions;
    imageOptions?: ImageOptions;
    image?: string;
  }

  class QRCodeStyling {
    constructor(options?: Options);
    update(options: Options): void;
    append(container: HTMLElement): void;
    getRawData(type?: 'png' | 'svg' | 'jpeg' | 'webp'): Promise<Blob | null>;
    download(downloadOptions?: { name?: string; extension?: 'png' | 'svg' | 'jpeg' | 'webp' }): Promise<void>;
  }

  export default QRCodeStyling;
}
