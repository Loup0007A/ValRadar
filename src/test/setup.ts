import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

window.scrollTo = vi.fn();
Element.prototype.scrollTo = vi.fn();
// Sans moteur de dessin dans jsdom, la carte se passe d'images.
HTMLCanvasElement.prototype.getContext = () => null;
window.ResizeObserver = class {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

window.matchMedia = (media: string) =>
  ({ matches: true, media, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never;
window.ImageData = class {
  readonly data: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }
} as never;
