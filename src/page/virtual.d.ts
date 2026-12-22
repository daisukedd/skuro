declare module 'virtual:darkreader-proxy' {
  export function injectProxy(
    enableStyleSheetsProxy: boolean,
    enableCustomElementRegistryProxy: boolean,
  ): void;
}
