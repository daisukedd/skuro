import type { Seed } from './aura.ts';

/** Content script → background: fetches a cross-origin resource. */
export interface FetchRequest {
  type: 'skuro:fetch';
  url: string;
  responseType: 'text' | 'data-url';
}

export type FetchResponse = { data: string } | { error: string };

/** Main page → background: extracts the color of the site's icon. Answers `Seed | null`. */
export interface IconSeedRequest {
  type: 'skuro:find-icon-seed';
  /** Icon declared by the page; without it, uses the one Chrome stored. */
  iconUrl?: string;
}

/** Iframe → background: asks for the color already detected by the main page. */
export interface GetSeedRequest {
  type: 'skuro:get-seed';
}

export type Request = FetchRequest | IconSeedRequest | GetSeedRequest | SeedMessage;

/** Main page → every frame in the tab, through the background. */
export interface SeedMessage {
  type: 'skuro:seed';
  seed: Seed | null;
}

/** Popup or background → main page. */
export interface StatusRequest {
  type: 'skuro:status';
}

export interface StatusResponse {
  site: string;
  pageIsDark: boolean;
  seed: Seed | null;
}
