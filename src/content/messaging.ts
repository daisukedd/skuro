import type { Request } from '../shared/messages.ts';

// Capturada antes de o motor ser carregado, pois ele substitui `chrome.runtime.sendMessage` por
// uma versão que descarta a resposta. Por isso `fetch-bridge` é o primeiro import do script.
const nativeSendMessage = chrome.runtime.sendMessage.bind(chrome.runtime);

export async function sendMessage<Response>(message: Request): Promise<Response> {
  return (await nativeSendMessage(message)) as Response;
}
