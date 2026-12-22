export interface FetchRequest {
  type: 'skuro:fetch';
  url: string;
  responseType: 'text' | 'data-url';
}

export type FetchResponse = { data: string } | { error: string };

export interface StatusRequest {
  type: 'skuro:status';
}

export interface StatusResponse {
  site: string;
  pageIsDark: boolean;
}
