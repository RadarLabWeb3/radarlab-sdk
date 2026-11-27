// In failover order, the first being the default (the original order, restored 2026-10-21). PublicNode and Pocket
// take only 10 accounts per getMultipleAccounts (a batched read goes out in serial slices; Pocket also answers 500 now
// and then); Shyft's public key is shared by every user of the site; Moltnode allows 2000 requests a day per IP.
// `txBatch`: getTransaction calls one JSON-RPC batch may carry (measured 2026-10-29). PublicNode takes only one per batch,
// Pocket rejects batches; Moltnode counts every item toward its daily quota. Solana Tracker's public endpoint was
// dropped 2026-11-06: it now answers -32401 "requires an API key".
export const RPC_NODES = [
  // solana-rpc.publicnode.com stalls most reads from some networks; solana.publicnode.com serves the same node reliably.
  { name: 'PublicNode', maxAccounts: 10, txBatch: 1, url: 'https://solana.publicnode.com' },
  { name: 'Shyft', maxAccounts: null, txBatch: 10, url: 'https://rpc.shyft.to?api_key=2Pu6yYJC5uOTi-JS' },
  // Pocket lowered its cap from 50 to 10 (2026-10-21): 11+ answer -32602 "RPC call or parameters are not available".
  { name: 'Pocket', maxAccounts: 10, txBatch: 1, url: 'https://solana.api.pocket.network' },
  { name: 'Moltnode', maxAccounts: null, txBatch: 10, url: 'https://moltnode.ag/solana', omitSolanaClient: true },
];
export const RPC_STORAGE = 'nova.rpc';
const domain = (value: string) => { try { return new URL(value).hostname.split('.').slice(-2).join('.'); } catch { return ''; } };
/**
 * Accounts per getMultipleAccounts the endpoint accepts. A preset's own cap also covers a custom
 * URL on the same provider (PublicNode answers 403 past 10 on any of its hosts), matched by the
 * last two labels of the host name.
 */
function accountLimit(url: string) {
  const own = domain(url);
  return RPC_NODES.find(node => node.maxAccounts && domain(node.url) === own)?.maxAccounts ?? null;
}
/** getTransaction calls per JSON-RPC batch on this endpoint; 1 (no batching) for an endpoint that is not a preset's. */
export function txBatchLimit(url: string) {
  const own = domain(url);
  return RPC_NODES.find(node => domain(node.url) === own)?.txBatch ?? 1;
}
export function validateRpc(value: string) {
  const url = new URL(value.trim());
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.hash) throw Error('请输入有效的 HTTP 或 HTTPS 地址');
  return value.trim();
}
export function loadRpc(): { selected: string; custom: string; customSelected: boolean } {
  try {
    const saved = JSON.parse(localStorage.getItem(RPC_STORAGE) || 'null');
    const custom = saved?.custom ? validateRpc(saved.custom) : '';
    const selected = RPC_NODES.some(node => node.url === saved?.selected) || (custom && saved?.selected === custom) ? saved.selected : RPC_NODES[0].url;
    return { selected, custom, customSelected: !!custom && selected === custom && saved?.customSelected === true };
  } catch { return { selected: RPC_NODES[0].url, custom: '', customSelected: false }; }
}

// One bounded pass through presets; custom endpoints never fail over.
// `timed`: preset URLs get the 5 s deadline. Off for the user's own endpoint, even when its URL is a
// preset's; a pinned transaction connection stays on its node yet keeps the deadline for presets.
export function createRpcTransport(selected: string, onSwitch: (url: string) => void, fetcher: typeof fetch = fetch, custom = false, isCurrent = () => true, timed = !custom) {
  let active = selected;
  const preset = !custom && RPC_NODES.some(node => node.url === selected);
  const fetchRpc: typeof fetch = async (_url, options) => {
    const tried = new Set<string>();
    while (tried.size < (preset ? RPC_NODES.length : 1)) {
      if (!isCurrent()) throw Error('RPC selection changed');
      const url = active;
      tried.add(url);
      const controller = new AbortController();
      const signal = options?.signal;
      const cancel = () => controller.abort(signal?.reason);
      if (signal?.aborted) cancel();
      signal?.addEventListener('abort', cancel, { once: true });
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([
          (async () => {
            const node = RPC_NODES.find(node => node.url === url);
            const headers = new Headers(options?.headers);
            // Moltnode's CORS policy rejects the SDK identifier, including on pinned transaction connections.
            if (node?.omitSolanaClient) headers.delete('solana-client');
            const send = async (body = options?.body) => {
              const response = await fetcher(url, { ...options, headers, body, signal: controller.signal });
              if (!response.ok) throw Error(`RPC HTTP ${response.status}`);
              const result = await response.clone().json();
              if (!result || result.jsonrpc !== '2.0' || !('result' in result || 'error' in result)) throw Error('RPC response invalid');
              // Transaction/parameter errors belong to the caller, not another node.
              if (result.error && [-32603, -32004, -32005, -32007, -32009, -32014, -32016].includes(result.error.code)) throw Error('RPC temporarily unavailable');
              // A node's own batch cap (it changes without notice) is the node's limit, not the caller's mistake.
              if (result.error?.code === -32602 && /maximum of|too many inputs|not available/i.test(result.error.message ?? '')) throw Error('RPC batch limit');
              return response;
            };
            const limit = accountLimit(url);
            const request = limit && typeof options?.body === 'string' ? JSON.parse(options.body) : null;
            const accounts = request?.method === 'getMultipleAccounts' ? request.params?.[0] : null;
            if (!limit || !Array.isArray(accounts) || accounts.length <= limit) return send();
            const chunks = [];
            for (let i = 0; i < accounts.length; i += limit) chunks.push(accounts.slice(i, i + limit));
            // One chunk at a time: nodes that cap accounts per request also rate-limit bursts, and PublicNode
            // stalls every parallel chunk past the timeout below, which drops an activated wallet to the next node.
            const results = [];
            for (const keys of chunks) {
              const response = await send(JSON.stringify({ ...request, params: [keys, ...request.params.slice(1)] }));
              const result = await response.json();
              if (!result.error && (!Array.isArray(result.result?.value) || result.result.value.length !== keys.length || !Number.isSafeInteger(result.result.context?.slot)))
                throw Error('RPC account batch invalid');
              results.push(result);
            }
            const error = results.find(result => result.error);
            if (error) return Response.json(error);
            return Response.json({
              jsonrpc: request.jsonrpc, id: request.id,
              result: {
                // Different requests can land in different slots; report the oldest context.
                context: { ...results[0].result.context, slot: Math.min(...results.map(result => result.result.context.slot)) },
                value: results.flatMap(result => result.result.value),
              },
            });
          })(),
          // Only preset nodes have a deadline; a user's own endpoint may legitimately be slow, even when
          // its URL is a preset's (a custom entry of https://moltnode.ag/solana was cancelled at 5 s).
          new Promise<never>((_, reject) => {
            if (timed && RPC_NODES.some(node => node.url === url)) timer = setTimeout(() => { controller.abort(); reject(Error('RPC timeout (5s)')); }, 5000);
          }),
        ]);
      } catch (error) {
        controller.abort();
        if (!isCurrent() || signal?.aborted || !preset) throw error;
        if (active === url) {
          active = RPC_NODES[(RPC_NODES.findIndex(node => node.url === url) + 1) % RPC_NODES.length].url;
          onSwitch(active);
        }
        if (tried.has(active) || tried.size === RPC_NODES.length) throw error;
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', cancel);
      }
    }
    throw Error('RPC unavailable');
  };
  return fetchRpc;
}
