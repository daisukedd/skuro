import type { Request } from '../shared/messages.ts';

// Captured before the engine loads, because it replaces `chrome.runtime.sendMessage` with a
// version that drops the response. That is why `fetch-bridge` is the script's first import.
const nativeSendMessage = chrome.runtime.sendMessage.bind(chrome.runtime);

export async function sendMessage<Response>(message: Request): Promise<Response> {
  return (await nativeSendMessage(message)) as Response;
}
