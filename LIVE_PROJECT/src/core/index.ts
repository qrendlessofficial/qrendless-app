/**
 * QREndless — QR Logo Remover Public API
 * ────────────────────────────────────────
 * Main entry point for the modular QR Logo Remover engine.
 */

// Main orchestrator
export { QRLogoRemover } from './qr-logo-remover';

// Core modules (for advanced usage)
export { ImageLoader } from './image-loader';
export { QRDecoder } from './qr-decoder';
export { DeepScanner } from './deep-scanner';
export { PatternLearner } from './pattern-learner';
export { LogoRemover } from './logo-remover';
export { PatternRebuilder } from './pattern-rebuilder';
export { SelfVerifier } from './self-verifier';

// Utilities
export { ModuleGridBuilder } from '../utils/module-grid';

// Types
export type {
  ProcessingResult,
  ProcessingStep,
  LogoRegion,
  Pixel,
  BoundingBox,
  LogoPosition,
  QRDecodedData,
  ModuleInfo,
  PatternTemplate,
  ProgressCallback,
  VerificationResult,
} from './types';
