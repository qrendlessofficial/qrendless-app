declare module 'qr-code-styling' {
  interface DotOptions {
    type?: string;
    color?: string;
    gradient?: {
      type: 'linear' | 'radial';
      rotation?: number;
      colorStops: Array<{ offset: number; color: string }>;
    };
    roundSize?: boolean;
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
    round?: number;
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
    saveAsBlob?: boolean;
  }

  interface QROptions {
    typeNumber?: number;
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  }

  interface Options {
    type?: 'canvas' | 'svg';
    shape?: 'square' | 'circle';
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

  type Extension = 'png' | 'svg' | 'jpeg' | 'webp';

  class QRCodeStyling {
    constructor(options?: Options);
    update(options: Options): void;
    append(container: HTMLElement): void;
    getRawData(type?: Extension): Promise<Blob | null>;
    download(downloadOptions?: { name?: string; extension?: Extension }): Promise<void>;
  }

  export default QRCodeStyling;
}
