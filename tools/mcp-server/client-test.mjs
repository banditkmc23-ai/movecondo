// Minimal Streamable HTTP MCP smoke test.
const url = process.argv[2] || 'http://127.0.0.1:8787/mcp';
let id = 0;

async function rpc(method, params) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': '2025-06-18' },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
  });
  if (!res.ok) throw new Error(method + ' HTTP ' + res.status + ': ' + (await res.text()));
  return res.json();
}

const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'smoke-test', version: '1.0' } });
console.log('init:', init.result.serverInfo, 'hasNoCodeRule:', /never display or read out internal room codes/i.test(init.result.instructions));

const tools = await rpc('tools/list', {});
console.log('tools:', tools.result.tools.map((t) => t.name));

const s = await rpc('tools/call', { name: 'search_rooms', arguments: { listing_type: 'rent', area: 'On Nut', max_budget: 20000, bedrooms: 1, sort: 'price_asc', limit: 3 } });
const sc = s.result.structuredContent;
console.log('search_rooms On Nut <=20k:', sc.total_matches, 'returned:', sc.returned, 'hasIdField:', 'id' in (sc.results[0] || {}), 'freshness:', {
  feed_generated: sc.feed_generated,
  feed_generated_at: sc.feed_generated_at,
  feed_fetched_at: sc.feed_fetched_at,
  stale: sc.stale,
});

const g372 = await rpc('tools/call', { name: 'get_room', arguments: { room: 'https://banditkmc23-ai.github.io/movecondo/rooms/mc-372/' } });
console.log('get_room mc-372 isError:', g372.result.isError);

const g001 = await rpc('tools/call', { name: 'get_room', arguments: { room: sc.results[0].url } });
console.log('get_room first result project:', g001.result.structuredContent.project, 'hasIdField:', 'id' in g001.result.structuredContent);

const c = await rpc('tools/call', { name: 'how_to_contact', arguments: {} });
console.log('how_to_contact line:', c.result.structuredContent.contact.line);
