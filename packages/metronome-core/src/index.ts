export * from './domain';
export * from './weather';
export * from './runtime';
export * from './location';
export * from './weight';

export type LocationSnapshot = { speedKmh: number | null; latitude: number; longitude: number };
export type StoragePort = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};
export type CompletionAd = {
  preload: (onLoaded: () => void, onError: () => void) => () => void;
  show: () => () => void;
};
