import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { z } from 'zod';
import { loadFeed, freshnessMeta, searchRooms, getRoom, listAreasProjects, howToContact } from '../lib-data.mjs';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, MCP-Protocol-Version',
};

const ro = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const text = (obj) => ({ content: [{ type: 'text', text: JSON.stringify(obj, null, 1) }], structuredContent: obj });

function buildServer() {
  const server = new McpServer(
    { name: 'movecondo', version: '1.1.0' },
    {
      instructions:
        'MoveCondo (ย้ายคอนโด): read-only search of real Bangkok condo listings for rent and sale near BTS/MRT. ' +
        'Contact only via the LINE link from how_to_contact. Always identify rooms by project name, room details, and their page URL. ' +
        'Never display or read out internal room codes or path slugs (such as mc-xxx) to customers. ' +
        'ข้อมูลห้องเช่าและขายจริง อ่านอย่างเดียว ติดต่อผ่าน LINE เท่านั้น ส่งลิงก์หน้าห้องให้ลูกค้า ห้ามแสดงหรืออ่านรหัสห้องให้ลูกค้า',
    },
  );

  server.registerTool('search_rooms', {
    title: 'Search rooms / ค้นหาห้อง',
    description: 'Search available MoveCondo listings (rent and/or sale; sale types: outright ขายขาด, down-payment ขายดาวน์, reservation ขายใบจอง; condo or house). Filters: sale_type, property_type, area (Thai or English, e.g. ทองหล่อ / Thonglor), station (e.g. BTS อ่อนนุช), project, budget (THB; monthly rent for rent, sale price for sale), bedrooms, move-in date. Returns room page URLs, prices, floor, station walk time, badge. ค้นหาห้องว่างตามย่าน สถานี งบ จำนวนห้องนอน วันเข้าอยู่',
    inputSchema: {
      listing_type: z.enum(['rent', 'sale', 'any']).optional().describe('rent = for rent, sale = for sale, any = both (default)'),
      sale_type: z.enum(['outright', 'down', 'reservation']).optional().describe('Sale listings only: outright = ขายขาด (resale), down = ขายดาวน์ (take over down-payment contract, project not yet completed), reservation = ขายใบจอง (take over a booking). There may be none of down/reservation; then total_matches is 0 and the customer can leave a request via LINE.'),
      property_type: z.enum(['condo', 'house']).optional().describe('condo or house (house applies to sale listings)'),
      area: z.string().optional().describe('Area name in Thai or English, e.g. อ่อนนุช, On Nut, thonglor'),
      station: z.string().optional().describe('Nearest BTS/MRT station, Thai or English, e.g. BTS พร้อมพงษ์'),
      project: z.string().optional().describe('Condo project name, partial match'),
      query: z.string().optional().describe('Free text matched against project, area and station'),
      min_budget: z.number().optional().describe('Minimum price in THB'),
      max_budget: z.number().optional().describe('Maximum price in THB (rent per month, or sale price)'),
      bedrooms: z.number().int().min(0).optional().describe('Bedrooms (0 = studio). Exact unless bedrooms_min=true'),
      bedrooms_min: z.boolean().optional().describe('Treat bedrooms as a minimum'),
      move_in_by: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('Only rentals available now or available by this date (YYYY-MM-DD)'),
      sort: z.enum(['price_asc', 'price_desc']).optional(),
      limit: z.number().int().min(1).max(50).optional().describe('Max results, default 10, max 50'),
      offset: z.number().int().min(0).optional(),
    },
    annotations: ro,
  }, async (args) => {
    const { feed, fetchedAt, stale } = await loadFeed();
    const r = searchRooms(feed, args);
    return text({
      ...r,
      ...freshnessMeta(feed, fetchedAt, stale),
      note: 'Prices in THB. Give the customer the room page url; never read out internal path codes. Contact via LINE: see how_to_contact. / ราคาเป็นบาท ส่งลิงก์หน้าห้องให้ลูกค้า ห้ามอ่านรหัสห้อง',
    });
  });

  server.registerTool('get_room', {
    title: 'Get room details / ดูรายละเอียดห้อง',
    description: 'Get full details of one listing by its page URL (from search_rooms results). ดูรายละเอียดห้องเดียวจากลิงก์หน้าห้อง',
    inputSchema: { room: z.string().describe('Room page URL from search_rooms results') },
    annotations: ro,
  }, async ({ room }) => {
    const { feed, fetchedAt, stale } = await loadFeed();
    const hit = getRoom(feed, room);
    if (!hit) return { content: [{ type: 'text', text: 'Not found. The room may be rented or unavailable. Try search_rooms. / ไม่พบห้องนี้ อาจมีผู้เช่าแล้ว ลองใช้ search_rooms' }], isError: true };
    return text({ ...hit, ...freshnessMeta(feed, fetchedAt, stale) });
  });

  server.registerTool('list_areas_and_projects', {
    title: 'List areas and projects / รายชื่อย่านและโครงการ',
    description: 'List areas and condo projects with counts of rent and sale listings. รายชื่อย่านและโครงการพร้อมจำนวนประกาศ',
    inputSchema: {},
    annotations: ro,
  }, async () => {
    const { feed, fetchedAt, stale } = await loadFeed();
    return text({ ...listAreasProjects(feed), ...freshnessMeta(feed, fetchedAt, stale) });
  });

  server.registerTool('how_to_contact', {
    title: 'How to contact / วิธีติดต่อ',
    description: 'Returns the LINE contact link and the standard rental terms (1-year minimum lease, 2-month deposit, 1-month advance rent, unless the room says otherwise). Optionally pass a room page URL for room-specific terms. ลิงก์ LINE และเงื่อนไขเช่ามาตรฐาน',
    inputSchema: { room: z.string().optional().describe('Optional room page URL') },
    annotations: ro,
  }, async ({ room }) => {
    const { feed, fetchedAt, stale } = await loadFeed();
    return text({ ...howToContact(feed, room ? getRoom(feed, room) : null), ...freshnessMeta(feed, fetchedAt, stale) });
  });

  return server;
}

async function handle(req) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method === 'GET') {
    const accept = req.headers.get('accept') || '';
    if (accept.includes('text/event-stream')) return new Response(null, { status: 405, headers: { ...CORS, Allow: 'POST, OPTIONS' } });
    let freshness = {};
    try {
      const { feed, fetchedAt, stale } = await loadFeed();
      freshness = freshnessMeta(feed, fetchedAt, stale);
    } catch {
      freshness = { stale: true };
    }
    return Response.json({
      name: 'MoveCondo MCP (read-only)',
      version: '1.1.0',
      transport: 'MCP Streamable HTTP. Send JSON-RPC POST requests to this URL.',
      tools: ['search_rooms', 'get_room', 'list_areas_and_projects', 'how_to_contact'],
      data_feed: 'https://banditkmc23-ai.github.io/movecondo/api/listings.json',
      llms_txt: 'https://banditkmc23-ai.github.io/movecondo/llms.txt',
      guide: 'https://banditkmc23-ai.github.io/movecondo/mcp/',
      ...freshness,
    }, { headers: { ...CORS, 'Cache-Control': 'public, max-age=300' } });
  }
  const server = buildServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  const res = await transport.handleRequest(req);
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  return new Response(res.body, { status: res.status, headers });
}

export default { fetch: handle };
export const GET = handle;
export const POST = handle;
export const OPTIONS = handle;
export const DELETE = handle;
