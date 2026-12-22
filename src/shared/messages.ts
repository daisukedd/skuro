import type { Seed } from './aura.ts';

/** Content script → background: busca um recurso de outra origem. */
export interface FetchRequest {
  type: 'skuro:fetch';
  url: string;
  responseType: 'text' | 'data-url';
}

export type FetchResponse = { data: string } | { error: string };

/** Página principal → background: extrai a cor do ícone do site. Responde `Seed | null`. */
export interface IconSeedRequest {
  type: 'skuro:find-icon-seed';
  /** Ícone declarado pela página; sem ele, usa o que o Chrome guardou. */
  iconUrl?: string;
}

/** Iframe → background: pede a cor já detectada pela página principal. */
export interface GetSeedRequest {
  type: 'skuro:get-seed';
}

export type Request = FetchRequest | IconSeedRequest | GetSeedRequest | SeedMessage;

/** Página principal → todos os frames da aba, por meio do background. */
export interface SeedMessage {
  type: 'skuro:seed';
  seed: Seed | null;
}

/** Popup ou background → página principal. */
export interface StatusRequest {
  type: 'skuro:status';
}

export interface StatusResponse {
  site: string;
  pageIsDark: boolean;
  seed: Seed | null;
}
