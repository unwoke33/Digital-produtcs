// Nichefield v3 (2026-12-05): English only, automatic sources (Google Suggest, Etsy Open API + reviews, Pinterest Trends, Wikipedia pageviews, Google Trends RSS).
// Hotfix 2026-12-05: Workers fetch() rejects redirect:'error' (TypeError). Use 'manual'; every caller already treats a non-2xx (incl. 3xx) as failure.
const specialist = /app|software|saas|plugin|book|ebook|tool|ai/i;
const pod = /png|svg|sublimation|shirt|clipart|bundle|sticker|mug|tumbler|digital|design/i;
function connections(env) {
  return {suggest: env.ENABLE_EXPERIMENTAL_SUGGEST === "1", etsyApi: env.ETSY_APPROVED === "1" && Boolean(env.ETSY_API_KEY), brave: Boolean(env.BRAVE_SEARCH_API_KEY), serpapi: Boolean(env.SERPAPI_KEY), dataforseo: Boolean(env.DATAFORSEO_LOGIN && env.DATAFORSEO_PASSWORD), reviews: env.ETSY_REVIEWS_APPROVED === "1" && env.ETSY_APPROVED === "1" && Boolean(env.ETSY_API_KEY), pinterest: env.PINTEREST_APPROVED === "1" && Boolean(env.PINTEREST_ACCESS_TOKEN || (env.PINTEREST_REFRESH_TOKEN && env.PINTEREST_APP_ID && env.PINTEREST_APP_SECRET)), trendingRss: env.ENABLE_TRENDING_RSS === "1", reddit: env.REDDIT_APPROVED === "1" && Boolean(env.REDDIT_CLIENT_ID && env.REDDIT_CLIENT_SECRET)};
}
// ---- Nichefield v3 opportunity engine (sourced numbers only, English only) ----
const NF_FORMAT = /^(png|svg|pngs|svgs|file|files|design|designs|clipart|image|images|digital|sublimation)$/;
const NF_NOISE = /\b(free|freebie|freebies|meaning|definition|what is|whats|how to|how do|vs|versus|or|converter|convert|download|color code|transparent|logo|wallpaper|ai|near me|amazon|walmart|target|etsy|shein|temu|costco|kohls|old navy|life is good|website|subscription|store|shop|wholesale|bulk|lot|cheap)\b/;
const NF_SUPPLY = /\b(printer|printers|printing|paper|ink|inks|machine|press|blank|blanks|tutorial|settings|software|cricut|epson|sawgrass)\b/;
const NF_STOP = new Set(['a','an','the','for','with','and','of','to','in','on','my','your','day','png','svg','design','designs','sublimation','shirt','shirts']);
const nfNorm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/['’`]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const nfStem = w => w.length > 3 && w.endsWith('s') && !/(ss|as|is|us)$/.test(w) ? w.slice(0,-1) : w;
const nfWords = s => nfNorm(s).split(' ').filter(Boolean).map(nfStem);
function nfCore(topic){ const all = nfWords(topic); const core = all.filter(w => !NF_FORMAT.test(w)); return core.length ? core : all; }
function nfRelevant(phrase, topic){ const p = new Set(nfWords(phrase)); return nfCore(topic).every(w => p.has(w)); }
const NF_TM = /\b(disney|marvel|pixar|nfl|nba|mlb|nhl|ncaa|harry potter|star wars|taylor swift|barbie|pokemon|nike|hello kitty|stanley|grinch|snoopy|peanuts|sanrio|bluey|looney tunes|mickey|minnie|stitch|sesame street|dr seuss|naruto|one piece|demon slayer|jujutsu kaisen|jjk|dragon ball|dbz|my hero academia|attack on titan|chainsaw man|sailor moon|ghibli|totoro|spy x family|bleach|haikyuu|genshin|zelda|mario|nintendo|playstation|xbox|minecraft|fortnite|roblox|squishmallow|labubu|lululemon|starbucks|yeti|owala|casetify|otterbox|louis vuitton|gucci|chanel|dior|prada|coach|kate spade|lego|crayola|goodnotes|notability|lilo|frozen|encanto|moana|wednesday addams|friends tv|the office|swiftie|eras tour|super bowl|olympics|coca cola|pepsi|harley davidson|ford|chevy|jeep)\b/;
// Size, material and color words: a tag made only of these plus the seed adds no niche.
const NF_ATTR = /^(\d+([.,]\d+)?|\d+(mm|cm|in|inch|oz|ml|ft|x\d+|k)|mm|cm|inch|inches|oz|ml|ft|xs|xl|xxl|xxxl|small|medium|large|size|sizes|mini|big|sterling|silver|gold|rose|925|14k|18k|cotton|polyester|acrylic|wool|yarn|leather|wood|wooden|ceramic|glass|metal|resin|vinyl|silicone|tpu|plastic|steel|stainless|linen|canvas|paper|black|white|red|blue|green|pink|purple|yellow|orange|brown|beige|grey|gray|clear|matte|glossy|iphone|samsung|galaxy|pixel|pro|max|plus|ultra|\d+pro)$/;
// Generic words: no Wikipedia topic behind them, so they get no momentum and don't form a niche on their own.
const NF_GENERIC = new Set(['beginner','beginners','easy','simple','cute','funny','best','gift','gifts','idea','ideas','custom','personalized','personalised','modern','aesthetic','unique','cool','small','mini','large','big','new','hourly','daily','weekly','monthly','yearly','undated','dated','editable','minimalist','vintage','retro','women','woman','men','man','kids','kid','girls','girl','boys','boy','adult','adults','teen','teens','baby','cheap','premium','quick','fast','instant','basic','pretty','lovely','perfect','gift','personal','unisex','trendy','popular','beautiful','pattern','patterns','pdf','guide','bundle','set','pack','theme','themed','style','lover','lovers']);
const nfIsGeneric = w => NF_GENERIC.has(w) || NF_GENERIC.has(nfStem(w));
function nfIntent(phrase){ const n = nfNorm(phrase); return NF_TM.test(n) ? 'trademark risk' : NF_NOISE.test(n) ? 'non-buyer' : NF_SUPPLY.test(n) ? 'supply' : 'buyer'; }
const NF_FORMATS = [
  [/\bsvg\b/, 'SVG cut file with a PNG copy'],
  [/\bsticker/, 'Printable sticker sheet (PNG)'],
  [/\btumbler/, 'Tumbler wrap PNG'],
  [/\bmug\b/, 'Mug wrap PNG'],
  [/\b(pillow|cushion)/, 'Pillow cover design PNG'],
  [/\b(cap|hat|trucker)\b/, 'Hat design PNG'],
  [/\b(cup|glass can|libbey)\b/, 'Cup wrap PNG'],
  [/\b(jersey)\b/, 'Jersey design PNG'],
  [/\b(shirt|tee|t shirt|tshirt|sweatshirt|hoodie)/, 'Shirt design PNG'],
  [/\bbundle/, 'PNG bundle'],
  [/\bclipart/, 'Clipart set (PNG)'],
  [/\b(border|frame)/, 'Border or frame PNG'],
  [/\b(planner|template|tracker|checklist|printable|worksheet)/, 'Printable PDF']
];
function nfThemeWords(phrase){
  return nfNorm(phrase).split(' ').filter(w => w.length > 2 && !NF_FORMAT.test(w) && !NF_STOP.has(w) && !NF_STOP.has(nfStem(w)));
}
// ---- Nichefield product formats (shared by the Worker and the Product Studio; v3.4) ----
// Order matters: file-type words win over product words ("teacher shirt svg" is a cut file).
const NF_FMT_RULES = [
  ['svg', 'digital', /\b(svgs?|cricut|silhouette|cut files?|laser cut|dxf)\b/],
  ['pattern', 'digital', /\b(patterns?|cross stitch|pdf tutorial)\b/],
  ['digital-planner', 'digital', /\b(digital planners?|goodnotes|noteful|notability|hyperlinked|ipad planners?|digital journals?|digital stickers?|digital notebooks?)\b/],
  ['notion', 'digital', /\b(notion|second brain)\b/],
  ['canva', 'digital', /\b(canva|editable|invitations?|invites?|flyers?|resumes?|instagram templates?)\b/],
  ['sheet', 'digital', /\b(spreadsheets?|excel|google sheets?|calculators?)\b/],
  ['clipart', 'digital', /\b(clipart|clip art|png bundle|graphics? bundle|design elements|illustrations?)\b/],
  ['sticker', 'either', /\b(stickers?|decals?)\b/],
  ['worksheet', 'digital', /\b(worksheets?|checklists?|activit(y|ies)|flash ?cards?|coloring pages?)\b/],
  ['planner', 'digital', /\b(planners?|trackers?|journals?|budget|schedule|organizers?|log ?books?)\b/],
  ['guide', 'digital', /\b(guides?|e ?books?|courses?|tutorials?|recipes?|workbooks?)\b/],
  ['pod-phone', 'physical', /\b(phone cases?|iphone|samsung|galaxy|pixel \d+|airpods?|cases?|popsockets?|phone grips?)\b/],
  ['pod-apparel', 'physical', /\b(shirts?|tees?|t shirts?|tshirts?|sweatshirts?|hoodies?|crewnecks?|jerseys?|onesies?|hats?|caps?|trucker|socks|apparel)\b/],
  ['pod-drinkware', 'physical', /\b(mugs?|tumblers?|cups?|glass cans?|libbey|water bottles?)\b/],
  ['pod-home', 'physical', /\b(blankets?|throws?|pillows?|cushions?|posters?|wall art|canvas|art prints?|prints?|tapestr(y|ies)|towels?|totes?|tote bags?|ornaments?|doormats?|rugs?|home decor|decor)\b/],
  ['pod-png', 'physical', /\b(sublimation|dtf|pngs?|print on demand)\b/],
  ['handmade', 'physical', /\b(crochet|crocheted|knit|knitted|knitting|handmade|embroidered|amigurumi|plush(ie|y)?|beaded|macrame|stuffed)\b/]
];
const NF_FMT_NAMES = {svg: 'SVG cut file pack', pattern: 'Pattern PDF (crochet, knitting or sewing)', 'digital-planner': 'Digital planner (GoodNotes / Notability PDF)', notion: 'Ready-made Notion workspace', canva: 'Editable Canva layouts', sheet: 'Spreadsheet template', clipart: 'Transparent PNG element set', sticker: 'Sticker design (printable sheet or vinyl print)', worksheet: 'Worksheet or checklist pack (PDF)', planner: 'Printable planner or tracker (PDF)', guide: 'Step-by-step PDF guide', 'pod-phone': 'Phone case design (print on demand)', 'pod-apparel': 'Shirt or hoodie design (print on demand)', 'pod-drinkware': 'Mug or tumbler wrap design (print on demand)', 'pod-home': 'Blanket, pillow or poster design (print on demand)', 'pod-png': 'Print-on-demand PNG design', handmade: 'Handmade item (made to order)', digital: 'Digital file set'};
const NF_FMT_KIND = Object.fromEntries([...NF_FMT_RULES.map(([k, kind]) => [k, kind]), ['digital', 'digital']]);
const nfFmtText = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
function nfFmtMatch(text){ const t = nfFmtText(text); for (const [key, , re] of NF_FMT_RULES) if (re.test(t)) return key; return null; }
// keyword: the idea; topic: the seed; etsy: optional {downloads, sample} from the idea's own Etsy listings (listing_type).
function nfPickFormat(keyword, topic, etsy){
  const k = nfFmtMatch(keyword), t = nfFmtMatch(topic), kw = nfFmtText(keyword);
  const share = etsy && Number.isInteger(etsy.downloads) && etsy.sample > 0 ? etsy.downloads / etsy.sample : null;
  const out = (key, basis) => {
    const r = {key, kind: NF_FMT_KIND[key] || 'digital', en: NF_FMT_NAMES[key], basis};
    if (share != null) r.etsyDownloads = {downloads: etsy.downloads, sample: etsy.sample};
    return r;
  };
  // A seed that names a file product (pattern, cut file, digital planner) sets the format for its ideas ("crochet blanket" under "crochet pattern" is a blanket pattern).
  if (t && ['pattern', 'svg', 'digital-planner'].includes(t) && (!k || NF_FMT_KIND[k] === 'physical' || (t === 'digital-planner' && ['planner', 'sticker', 'worksheet'].includes(k) && !/\bprint(able)?s?\b/.test(kw)))) return out(t, 'seed');
  const craft = NF_FMT_RULES.at(-1)[2].test(kw);
  if (craft && (k === 'handmade' || NF_FMT_KIND[k] === 'physical')) return share != null && share >= 0.6 ? out('pattern', 'etsy') : out('handmade', share != null ? 'etsy' : 'phrase');
  if (k) return out(k, 'phrase');
  if (t) return out(t, 'seed');
  if (share != null) return out(share >= 0.6 ? 'digital' : share <= 0.4 ? 'pod-png' : 'digital', 'etsy');
  return out('digital', 'none');
}
// ---- end shared formats ----

function nfFormat(keyword, topic, etsy){ return nfPickFormat(keyword, topic, etsy); }
const nfTitle = s => s.replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\b(Png|Svg|Pdf|Diy)\b/g, w => w.toUpperCase());
const clamp = v => Math.max(0, Math.min(100, Math.round(v)));
const nfMedian = a => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return (b[Math.floor((b.length - 1) / 2)] + b[Math.floor(b.length / 2)]) / 2; };
function nfTagShops(meta){ const by = new Map(); for (const l of meta || []) for (const t of new Set((l.tags || []).map(x => String(x).toLowerCase().replace(/\s+/g, ' ').trim()))) { if (!by.has(t)) by.set(t, new Set()); by.get(t).add(String(l.shop_id)); } return by; }
// True when the tag adds at least one real word beyond the seed (not a size, material, color, device or format word).
function nfTagAdds(tag, seedW){ return nfNorm(tag).split(' ').some(w => w.length > 2 && !seedW.has(nfStem(w)) && !seedW.has(w) && !NF_FORMAT.test(w) && !NF_STOP.has(w) && !NF_ATTR.test(w) && !/^(pdf|instant|download|downloadable|file|files|listing)$/.test(w)); }
// Supporting phrases for niches: every relevant buyer phrase from Google Suggest and every buyer tag on the top Etsy listings for the seed.
function nfPhrasePool(topic, suggest, seedEtsy, today){
  const pool = [], seen = new Set();
  for (const r of suggest) { const k = nfWords(r.title).join(' '); if (seen.has(k) || !nfRelevant(r.title, topic) || nfIntent(r.title) !== 'buyer') continue; seen.add(k); pool.push({phrase: r.title, source: 'Google Suggest', date: new Date(r.fetchedAt || Date.now()).toISOString().slice(0,10)}); if (pool.length >= 60) break; }
  const meta = seedEtsy?.listingsMeta || [], counts = new Map(), shops = nfTagShops(meta), seedW = new Set(nfWords(topic));
  for (const l of meta) for (const t of new Set((l.tags || []).map(x => String(x).toLowerCase().replace(/\s+/g, ' ').trim()))) if (t && t.length <= 60 && (shops.get(t)?.size || 0) >= 2 && nfTagAdds(t, seedW)) counts.set(t, (counts.get(t) || 0) + 1);
  const date = seedEtsy?.fetchedAt ? new Date(seedEtsy.fetchedAt).toISOString().slice(0,10) : today;
  for (const [t, n] of [...counts].sort((a, b) => b[1] - a[1])) { const k = nfWords(t).join(' '); if (!k || seen.has(k) || nfIntent(t) !== 'buyer') continue; seen.add(k); pool.push({phrase: t, source: 'Etsy tags', date, listings: n, sample: meta.length}); if (pool.length >= 140) break; }
  return pool;
}
async function buildOpportunities(topic, market, result, { env, flags, deep, origin }){
  const today = new Date().toISOString().slice(0,10);
  const suggest = result.items.filter(i => i.kind === 'suggest');
  const seedEtsy = result.items.find(i => i.kind === 'etsyApi');
  const excluded = [], ideas = [];
  const seen = new Set();
  for (const row of suggest) {
    const key = nfWords(row.title).join(' ');
    if (seen.has(key)) continue; seen.add(key);
    if (!nfRelevant(row.title, topic)) continue;
    const intent = nfIntent(row.title);
    if (intent !== 'buyer') { excluded.push({title: row.title, reason: intent}); continue; }
    ideas.push({keyword: row.title, suggest: row});
  }
  const seedKey = nfWords(topic).join(' ');
  let list = ideas.filter(i => nfWords(i.keyword).join(' ') !== seedKey);
  if (list.length < 5) list = ideas;
  list.sort((a,b) => (a.suggest.bestRank - b.suggest.bestRank) || (b.suggest.hits - a.suggest.hits));
  list = list.slice(0, 10);
  // Etsy tag ideas: tags used by the top Etsy listings for the seed (Etsy Open API). Fills the list when Google Suggest is thin or unavailable.
  const tagIdeas = [];
  if (seedEtsy?.listingsMeta?.length) {
    const sample = seedEtsy.listingsMeta.length, core = nfCore(topic).filter(x => x.length > 2), tagCount = new Map();
    for (const l of seedEtsy.listingsMeta) for (const t of new Set((l.tags || []).map(x => String(x).toLowerCase().replace(/\s+/g, ' ').trim()))) if (t && t.length <= 60) tagCount.set(t, (tagCount.get(t) || 0) + 1);
    // v3.5 filter. A tag idea must: contain the seed's theme word (first core word); also contain the head term (last core word)
    // unless 3+ shops use it; add a real word beyond the seed (not size, material, color or device noise); carry no brand or trademark;
    // and be used by at least 2 different shops whenever 5+ candidates meet that bar (one-shop tags are often keyword stuffing).
    const headCore = core.filter(x => !nfIsGeneric(x) && !/^(pdf|printable|template)$/.test(x)), theme = core[0], head = headCore.length ? headCore[headCore.length - 1] : theme, seedW = new Set(nfWords(topic)), shops = nfTagShops(seedEtsy.listingsMeta), cands = [];
    const seedBare = [...seedW].filter(x => !NF_FORMAT.test(x)).sort().join(' ');
    for (const [tag, n] of [...tagCount].sort((a, b) => b[1] - a[1])) {
      const key = nfWords(tag).join(' '), words = new Set(nfWords(tag)), matched = core.filter(x => words.has(x)).length, nShops = shops.get(tag)?.size || 1;
      const bare = [...words].filter(x => !NF_FORMAT.test(x) && !/^(pdf|instant|download|downloadable|file|files)$/.test(x)).sort().join(' ');
      if (!key || key === seedKey || seen.has(key) || words.size < 2 || !matched || bare === seedBare) continue;
      const drop = reason => { excluded.push({title: tag, reason}); seen.add(key); };
      if (theme && !words.has(theme)) { if (matched < 2) continue; }
      if (head && head !== theme && !words.has(head) && nShops < 3) { drop('off-topic (missing “' + head + '”)'); continue; }
      if (!nfTagAdds(tag, seedW)) { drop('size, material or device noise'); continue; }
      const intent = nfIntent(tag); if (intent !== 'buyer') { drop(intent); continue; }
      cands.push({keyword: tag, matched, shops: nShops, etsyTag: {listings: n, shops: nShops, sample, seed: topic, fetchedAt: seedEtsy.fetchedAt}});
      seen.add(key);
    }
    const multi = cands.filter(c => c.shops >= 2).length >= 5;
    const rank = (a, b) => b.matched - a.matched || b.shops - a.shops || b.etsyTag.listings - a.etsyTag.listings;
    for (const row of cands.sort(rank)) {
      if (multi && row.shops < 2) { excluded.push({title: row.keyword, reason: 'used by one shop only'}); continue; }
      tagIdeas.push({keyword: row.keyword, etsyTag: row.etsyTag});
    }
  }
  const suggestUsed = list.length;
  list = [...list, ...tagIdeas.slice(0, Math.max(0, 10 - list.length))];
  ideas.push(...list.filter(i => i.etsyTag));
  const status = {pinterest: flags.pinterest ? 'pending' : 'not enabled', wikipedia: 'not used', reviews: deep ? (flags.reviews ? 'pending' : 'not enabled') : 'Pro feature', trendingNow: flags.trendingRss ? 'pending' : 'not enabled', reddit: flags.reddit ? (deep ? 'pending' : 'Pro feature') : 'not connected'};
  // Etsy competition per idea
  const etsyFor = new Map(), etsyFailures = [];
  const work = [];
  if (flags.etsyApi) work.push((async () => {
    const targets = list.map(i => i.keyword);
    for (let i = 0; i < targets.length; i += 2) {
      const batch = targets.slice(i, i+2);
      const rows = await Promise.all(batch.map(k => etsySummary(k, market, env).catch(e => /timeout/i.test(String(e?.message)) ? etsySummary(k, market, env) : Promise.reject(e)).then(r => r[0]).catch(e => { etsyFailures.push(String(e?.message || e).slice(0, 60)); return null; })));
      batch.forEach((k, n) => { if (rows[n]) etsyFor.set(k, rows[n]); });
    }
  })());
  // Competitor flaws: Etsy 1-3 star reviews (Pro/trial, behind ETSY_REVIEWS_APPROVED)
  let reviews = null;
  if (deep && flags.reviews && seedEtsy?.listingsMeta?.length) work.push(etsyLowReviews(topic, seedEtsy.listingsMeta, env, market).then(r => { reviews = r; status.reviews = r.inspected ? 'ok' : r.failed ? 'unavailable' : 'empty'; }).catch(() => { status.reviews = 'unavailable'; }));
  // Momentum: Pinterest trends (if connected) then Wikipedia topic interest
  let pin = null, wiki = {};
  if (deep && flags.pinterest) work.push(pinterestTrends(topic, market, env, origin).then(r => { pin = r; status.pinterest = r.trends.length ? 'ok' : 'empty'; }).catch(() => { status.pinterest = 'unavailable'; }));
  const themes = deep ? [...new Set(list.map(i => nfThemeOf(i.keyword)).filter(Boolean))] : [];
  const seasons = {};
  if (themes.length) work.push(wikiMomentum(themes, origin, seasons).then(r => { wiki = r; status.wikipedia = Object.keys(r).length ? 'ok' : 'empty'; }).catch(() => { status.wikipedia = 'unavailable'; }));
  // Google Trends: daily "Trending now" RSS, matched against the seed and ideas
  let trending = null;
  if (flags.trendingRss) work.push(cachedTrending(market, origin).then(t => { trending = t; status.trendingNow = 'no match'; }).catch(() => { status.trendingNow = 'unavailable'; }));
  await Promise.all(work);
  // Competitor weakness per idea: 1-3 star share in the reviews of the idea's own top Etsy listings (listing reviews only, up to 3 listings).
  const ideaReviews = new Map();
  if (deep && flags.reviews) {
    const targets = list.map(i => i.keyword).filter(k => etsyFor.get(k)?.listingsMeta?.length);
    for (let i = 0; i < targets.length; i += 1) {
      const batch = targets.slice(i, i + 1);
      const rows = await Promise.all(batch.map(k => etsyLowReviews(k, etsyFor.get(k).listingsMeta, env, market, {prefix: 'ireviews2:', listings: 4, shopsIfThin: 2}).catch(() => null)));
      batch.forEach((k, n) => ideaReviews.set(k, rows[n]));
    }
  }
  // Reddit discussions (Reddit Data API, OAuth). Off until Reddit grants written commercial approval and the app credentials are set.
  let reddit = null;
  if (deep && flags.reddit) {
    const terms = [...new Set(list.map(i => nfThemeOf(i.keyword)).filter(Boolean))].slice(0, 4);
    reddit = await redditDiscussions(topic, terms, env, origin).catch(e => ({error: String(e?.message || e).slice(0, 80)}));
    status.reddit = reddit.error ? 'unavailable' : 'ok';
  }
  const trendHits = [];
  if (trending?.items?.length) {
    const core = new Set(nfCore(topic));
    for (const t of trending.items) { const tw = nfWords(t.topic); if (tw.some(w => core.has(w) && w.length > 3)) trendHits.push({topic: t.topic, traffic: t.traffic}); }
    status.trendingNow = trendHits.length ? 'match' : 'no match';
  }
  const out = list.map(({keyword, suggest: s, etsyTag: t}) => {
    const date = new Date((s || t).fetchedAt || Date.now()).toISOString().slice(0,10);
    const components = {
      demand: s ? {score: clamp(110 - 10*s.bestRank + 10*((s.hits||1)-1)), source: 'Google Suggest', date, value: {position: s.bestRank, query: s.bestQuery, lists: s.hits, of: s.queries}}
        : {score: clamp(400 * t.listings / t.sample), source: 'Etsy tags', date, value: {kind: 'etsyTag', listings: t.listings, sample: t.sample, seed: t.seed}},
      competition: {score: null, source: 'Etsy Open API', date: null, value: null},
      momentum: {score: null, source: null, date: null, value: null, reason: null},
      weakness: {score: null, source: 'Etsy reviews', date: null, value: null, reason: null}
    };
    const etsy = etsyFor.get(keyword);
    if (etsy) components.competition = {score: clamp(100 - 14*Math.log10(etsy.count + 1)), source: 'Etsy Open API', date: new Date(etsy.fetchedAt).toISOString().slice(0,10), value: {listings: etsy.count, sample: etsy.sample}};
    const p = pin && nfPinMatch(keyword, pin.trends);
    const theme = nfThemeOf(keyword), w = theme && wiki[theme];
    if (p && p.mom != null) components.momentum = {score: clamp(50 + Math.max(-100, Math.min(100, p.mom))/2), source: 'Pinterest Trends', date: pin.date, value: {kind: 'pinterest', keyword: p.keyword, mom: p.mom, wow: p.wow, yoy: p.yoy, region: pin.region}};
    else if (w) components.momentum = {score: clamp(50 + Math.max(-100, Math.min(100, w.change))/2), source: 'Wikipedia pageviews', date: w.end, value: {kind: 'wikipedia', article: w.article, change: w.change, recent: w.recent, prior: w.prior, url: w.url}};
    if (components.momentum.score == null) {
      const generic = nfThemeWords(keyword).filter(x => nfIsGeneric(x));
      components.momentum.reason = !deep ? 'Included with Pro and the free trial'
        : !theme ? 'Momentum not available for generic terms' + (generic.length ? ' (“' + generic.slice(0, 2).join('”, “') + '”)' : '')
        : status.wikipedia === 'unavailable' ? 'Wikipedia pageviews did not answer; try again later'
        : 'No Wikipedia pageview data for “' + theme + '” (no matching article, or under 100 views a day)';
    }
    const rv = ideaReviews.get(keyword);
    if (rv && rv.inspected >= 3) components.weakness = {score: clamp(100 * rv.critical / rv.inspected), source: 'Etsy reviews', date: new Date(rv.fetchedAt).toISOString().slice(0,10), value: {critical: rv.critical, inspected: rv.inspected, listings: rv.listingCalls, shops: rv.shops || 0, fromShops: rv.fromShops || 0, clusters: Object.fromEntries(Object.entries(rv.clusters || {}).map(([k, c]) => [k, c.count]))}, reason: null};
    else components.weakness.reason = !deep ? 'Included with Pro and the free trial'
      : !flags.reviews ? 'Etsy reviews are not enabled'
      : !etsy ? 'Etsy listings for this phrase did not load, so their reviews could not be read'
      : !rv ? 'Etsy reviews request failed; try again later'
      : rv.failed && !rv.inspected ? 'Etsy reviews did not answer (' + rv.failed + ' of ' + (rv.listingCalls + rv.shopCalls) + ' calls failed); try again later'
      : rv.skipped && !rv.listingCalls ? 'Etsy rate limit reached; reviews skipped for this search'
      : rv.inspected === 0 ? 'No reviews yet on the top ' + rv.listingCalls + ' Etsy listings for this phrase' + (rv.shops ? ' or their ' + rv.shops + ' shops' : '') + ' (new or untested market)'
      : 'Only ' + rv.inspected + ' review' + (rv.inspected === 1 ? '' : 's') + ' on the top ' + rv.listingCalls + ' Etsy listings' + (rv.shops ? ' and their shops' : '') + ' (minimum 3)';
    const used = Object.values(components).filter(c => c.score != null);
    const usd = etsy?.medians?.find(x => x.currency === 'USD');
    return {
      keyword, score: Math.round(used.reduce((n,c)=>n+c.score,0)/used.length), basis: used.length,
      components, format: nfFormat(keyword, topic, etsy),
      listingTitle: nfTitle(keyword),
      tags: etsy ? {values: etsy.topTags.slice(0,8).map(([t,n])=>({tag:t, count:n})), sample: etsy.sample, source: 'Etsy Open API', date: components.competition.date} : null,
      price: usd ? {currency:'USD', median: usd.value, n: usd.n, source:'Etsy Open API', date: components.competition.date} : null,
      etsySearch: 'https://www.etsy.com/search?' + new URLSearchParams({q: keyword}),
      listings: etsy?.listingsMeta?.length ? {top: etsy.listingsMeta.slice(0, 5).map(l => ({title: l.title, url: 'https://www.etsy.com/listing/' + l.listing_id, price: l.price ?? null, currency: l.currency ?? null, favorites: l.favorites ?? null, shop: String(l.shop_id)})), favoritesMedian: nfMedian(etsy.listingsMeta.map(l => l.favorites).filter(Number.isFinite)), shops: new Set(etsy.listingsMeta.map(l => String(l.shop_id))).size, sample: etsy.listingsMeta.length, source: 'Etsy Open API', date: components.competition.date} : null,
      theme: nfThemeOf(keyword)
    };
  }).sort((a,b) => b.score - a.score || b.basis - a.basis);
  const seedWords = new Set(nfWords(topic));
  const mods = new Map();
  for (const {keyword} of ideas) for (const raw of new Set(nfNorm(keyword).split(' '))) { const w = nfStem(raw); if (!seedWords.has(w) && !NF_STOP.has(raw) && !NF_FORMAT.test(raw) && raw.length > 2) { if (!mods.has(raw)) mods.set(raw, []); mods.get(raw).push(keyword); } }
  const angles = [...mods].map(([word, phrases]) => ({word, phrases: phrases.length, example: phrases[0]})).sort((a,b)=>b.phrases-a.phrases).slice(0,8);
  const pinRising = (pin?.trends || []).filter(t => t.mom != null && t.mom > 0).slice(0, 10);
  const wikiRising = Object.values(wiki).filter(x => x.change > 0).sort((a,b) => b.change - a.change).map(x => ({article: x.article, change: x.change, url: x.url, date: x.end}));
  return {
    generatedAt: new Date().toISOString(), etsyFailures, ideas: out, excluded: excluded.slice(0,20), status, phrasePool: nfPhrasePool(topic, suggest, seedEtsy, today),
    emerging: {pinterest: pin ? {rising: pinRising, region: pin.region, date: pin.date} : null, wikipedia: wikiRising, trendingNow: trendHits.length ? {hits: trendHits, date: trending?.fetchedAt ? new Date(trending.fetchedAt).toISOString().slice(0,10) : today} : null, angles, angleSource: suggestUsed ? (tagIdeas.length && suggestUsed < 10 ? 'Google Suggest and Etsy tags' : 'Google Suggest') : 'Etsy tags', date: today}, sourcesUsed: {suggest: suggestUsed, etsyTags: list.length - suggestUsed},
    flaws: reviews && reviews.inspected ? {seed: topic, clusters: reviews.clusters || {}, critical: reviews.critical, inspected: reviews.inspected, withText: reviews.withText, shops: reviews.shops, quotes: reviews.quotes.slice(0, 6), source: 'Etsy reviews (1–3 stars)', date: new Date(reviews.fetchedAt).toISOString().slice(0,10)} : null,
    reddit: reddit && !reddit.error ? reddit : null,
    seasonality: Object.keys(seasons).length ? seasons : null,
    seedEtsy: seedEtsy ? {listings: seedEtsy.count, medians: seedEtsy.medians, sample: seedEtsy.sample, source: 'Etsy Open API', date: new Date(seedEtsy.fetchedAt).toISOString().slice(0,10)} : null,
    method: {
      demand: 'Demand: Google Suggest position. 100 for position 1, minus 10 per position, plus 10 per extra list containing the phrase (0–100). When an idea comes from Etsy tags instead (Google Suggest unavailable or thin), demand is Etsy tag use: 400 × (top listings for the seed using the tag ÷ listings sampled), bounded 0–100, so a tag on 1 in 4 top listings scores 100. Tag use shows what sellers target, not sales.',
      competition: 'Low competition: Etsy active listings. 100 − 14 × log10(listings + 1), bounded 0–100. Fewer listings = higher score.',
      momentum: 'Momentum: Wikipedia pageviews for the idea’s main topic, last 28 days vs the 28 before. Score = 50 + change%/2, bounded 0–100. Wikipedia measures interest in the topic, not purchases. When Pinterest Trends is approved and connected, its month-over-month growth is used instead (shown in the live report only; it is not saved).',
      weakness: 'Competitor weakness: share of 1–3 star reviews among the Etsy reviews of the top 4 Etsy listings for each idea; when those have fewer than 3 reviews, the shop reviews of the top 2 sellers are added (Etsy Open API, minimum 3 reviews). When there are too few reviews, the reason is shown instead of a score.',
      total: 'Opportunity Score: average of the components that have data. Components without data are excluded, never estimated.'
    }
  };
}
// ---- end v3 engine ----

// ---- Nichefield v3 automatic sources (free, documented routes only) ----
const NF_UA = 'Nichefield/3.0 (https://nichefield.aisellerdigital.com; product research tool)';
const NF_PRODUCT = new Set(['cap','hat','mug','cup','tumbler','sticker','stickers','shirt','tee','tshirt','sweatshirt','hoodie','pillow','cushion','jersey','bundle','border','frame','planner','template','tracker','checklist','printable','worksheet','wrap','sheet','set','pack','kit','file','cut','gift','gifts','idea','ideas','women','men','kid','kids','baby','girl','boy','funny','cute','vintage','retro','custom','personalized','coaster','coasters','keychain','tote','bag','blanket','puzzle','mousepad','phone','case','socks','apron','towel','banner','sign','card','cards','invitation','label','labels','wall','art','decor','wraps','ornament','ornaments','earrings','necklace','print','prints','poster','3d']);
async function nfCacheGet(key){ const c = globalThis.caches?.default; const hit = await c?.match(key); return hit ? hit.json() : null; }
async function nfCachePut(key, value, seconds){ const c = globalThis.caches?.default; await c?.put(key, Response.json(value, {headers:{'Cache-Control':'public,max-age=' + seconds}})); }
async function etsyPaused(env){ return ((await env.USAGE.prepare("SELECT until_ms FROM provider_pause WHERE provider='etsy'").first())?.until_ms || 0) > Date.now(); }
async function etsyPause(env, r){
  if (r.status !== 429 && r.headers.get('x-remaining-today') !== '0') return;
  const raw = r.headers.get('retry-after');
  const until = r.headers.get('x-remaining-today') === '0' ? Date.now() + 86400000 : /^\d+$/.test(raw || '') ? Date.now() + Number(raw) * 1000 : Date.parse(raw) || Date.now() + 15000;
  await env.USAGE.prepare("INSERT INTO provider_pause VALUES('etsy',?) ON CONFLICT(provider) DO UPDATE SET until_ms=max(until_ms,excluded.until_ms)").bind(until).run();
}
// Etsy Open API v3: getReviewsByListing + getReviewsByShop. Keeps only 1-3 star reviews with text.
// Stores no buyer id or image; quotes are capped at 160 chars. Cached 6 h (Etsy API Terms: other content <= 24 h).
async function etsyLowReviews(topic, listings, env, market, opts = {}){
  const keyword = (opts.prefix || 'reviews:') + nfNorm(topic);
  const db = env.USAGE, now = Date.now();
  const cached = await db.prepare('SELECT payload,fetched_at FROM etsy_cache WHERE keyword=? AND market=?').bind(keyword, market).first();
  if (cached && now - cached.fetched_at < 21600000) return JSON.parse(cached.payload);
  const core = nfCore(topic);
  const matching = (listings || []).filter(l => { const w = new Set(nfWords(l.title + ' ' + (l.tags || []).join(' '))); return core.every(x => w.has(x)); });
  const pool = matching.length ? matching : (listings || []);
  const byId = new Map(pool.map(l => [String(l.listing_id), l]));
  const summary = {listings: [], clusters: {}, critical: 0, inspected: 0, withText: 0, shops: 0, listingCalls: 0, shopCalls: 0, failed: 0, skipped: 0, quotes: [], fetchedAt: now};
  const seen = new Set();
  const take = (rows, origin) => {
    for (const row of rows || []) {
      if (!Number.isInteger(row.rating) || row.rating < 1 || row.rating > 5) continue;
      const key = row.transaction_id || (row.listing_id + ':' + row.create_timestamp);
      if (seen.has(key)) continue; seen.add(key);
      summary.inspected++; if (origin === 'shop') summary.fromShops = (summary.fromShops || 0) + 1;
      const lid = String(row.listing_id || '');
      let rec = summary.listings.find(l => l.id === lid);
      if (!rec) { const meta = byId.get(lid); rec = {id: lid, terms: meta ? nfWords(meta.title + ' ' + (meta.tags || []).join(' ')) : [], critical: 0, inspected: 0, inSample: Boolean(meta)}; summary.listings.push(rec); }
      rec.inspected++;
      if (row.rating > 3) continue;
      summary.critical++; rec.critical++;
      const text = String(row.review || '').replace(/&#39;|&#039;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
      if (!text) continue;
      if (row.language && !/^en/i.test(row.language)) { summary.otherLanguage = (summary.otherLanguage || 0) + 1; continue; } // English product: quote and cluster English reviews only
      summary.withText++;
      const quote = text.slice(0, 160);
      if (summary.quotes.length < 12) summary.quotes.push({rating: row.rating, text: quote, listingId: lid, origin, date: row.create_timestamp ? new Date(row.create_timestamp * 1000).toISOString().slice(0, 10) : null});
      for (const [label, re] of Object.entries(issues)) if (re.test(text)) { const c = (summary.clusters[label] ||= {count: 0, quotes: []}); c.count++; if (c.quotes.length < 2) c.quotes.push(quote.slice(0, 120)); }
    }
  };
  const get = async (path, origin) => {
    if (await etsyPaused(env)) { summary.skipped++; return null; }
    summary[origin === 'shop' ? 'shopCalls' : 'listingCalls']++;
    try {
      let r = await fetch('https://api.etsy.com/v3/application/' + path, {headers: {'x-api-key': env.ETSY_API_KEY}, signal: AbortSignal.timeout(6000), redirect: 'manual'});
      if (r.status === 429 || r.status >= 500) { await new Promise(ok => setTimeout(ok, 700)); r = await fetch('https://api.etsy.com/v3/application/' + path, {headers: {'x-api-key': env.ETSY_API_KEY}, signal: AbortSignal.timeout(6000), redirect: 'manual'}); }
      await etsyPause(env, r);
      if (!r.ok) throw Error('HTTP ' + r.status);
      const body = await r.json();
      if (!Array.isArray(body.results)) throw Error('shape');
      return body.results;
    } catch { summary.failed++; return null; }
  };
  const listingIds = [...byId.keys()].filter(id => /^\d+$/.test(id)).slice(0, opts.listings ?? 3);
  for (const id of listingIds) take(await get('listings/' + id + '/reviews?limit=100', 'listing'), 'listing');
  const shopIds = [...new Set(pool.map(l => String(l.shop_id)).filter(id => /^\d+$/.test(id)))].slice(0, opts.shopsIfThin != null ? (summary.inspected < 3 ? opts.shopsIfThin : 0) : (opts.shops ?? 4));
  for (const id of shopIds) { const rows = await get('shops/' + id + '/reviews?limit=100', 'shop'); if (rows) { summary.shops++; take(rows, 'shop'); } }
  if (summary.listingCalls + summary.shopCalls > summary.failed) {
    await db.prepare('INSERT OR REPLACE INTO etsy_cache VALUES(?,?,?,?,?)').bind(keyword, market, summary.inspected, now, JSON.stringify(summary)).run();
  }
  return summary;
}
// Pinterest API v5 trending keywords. Needs an approved Pinterest app + OAuth token (PINTEREST_ACCESS_TOKEN),
// and Pinterest's written OK for a research feature (Developer Guidelines: "platform insights ... competitor research" need explicit written authorization).
const PIN_REGION = {US: 'US', CA: 'CA', GB: 'GB+IE', AU: 'AU+NZ'};
async function pinterestToken(env){
  if (env.PINTEREST_REFRESH_TOKEN && env.PINTEREST_APP_ID && env.PINTEREST_APP_SECRET && env.USAGE) {
    const row = await env.USAGE.prepare("SELECT value FROM app_keys WHERE name='pinterest_access'").first('value').catch(() => null);
    const saved = row ? JSON.parse(row) : null;
    if (saved?.token && saved.until > Date.now() + 3600000) return saved.token;
    const r = await fetch('https://api.pinterest.com/v5/oauth/token', {method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(6000), headers: {Authorization: 'Basic ' + btoa(env.PINTEREST_APP_ID + ':' + env.PINTEREST_APP_SECRET), 'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({grant_type: 'refresh_token', refresh_token: env.PINTEREST_REFRESH_TOKEN})});
    if (r.ok) { const t = await r.json(); if (t.access_token) { await env.USAGE.prepare("INSERT OR REPLACE INTO app_keys (name, value) VALUES ('pinterest_access', ?)").bind(JSON.stringify({token: t.access_token, until: Date.now() + 1000 * (t.expires_in || 2592000)})).run().catch(() => {}); return t.access_token; } }
  }
  return env.PINTEREST_ACCESS_TOKEN || '';
}
async function pinterestTrends(topic, market, env, origin){
  const region = PIN_REGION[market]; if (!region) return {trends: [], region: null};
  const words = nfCore(topic).filter(w => w.length > 2).slice(0, 5);
  // Pinterest Developer Guidelines: do not store information accessed through the API; call it each time (no cache).
  const token = await pinterestToken(env); if (!token) throw Error('Pinterest not connected');
  const u = new URL('https://api.pinterest.com/v5/trends/keywords/' + encodeURIComponent(region) + '/top/growing');
  u.searchParams.set('limit', '50'); for (const w of words) u.searchParams.append('include_keywords', w);
  const r = await fetch(u, {headers: {Authorization: 'Bearer ' + token, Accept: 'application/json'}, redirect: 'manual', signal: AbortSignal.timeout(6000)});
  if (!r.ok) throw Error('Pinterest HTTP ' + r.status);
  const body = await r.json();
  const trends = (body.trends || []).filter(t => typeof t.keyword === 'string').slice(0, 50).map(t => ({keyword: t.keyword.slice(0, 80), wow: Number.isFinite(t.pct_growth_wow) ? t.pct_growth_wow : null, mom: Number.isFinite(t.pct_growth_mom) ? t.pct_growth_mom : null, yoy: Number.isFinite(t.pct_growth_yoy) ? t.pct_growth_yoy : null}));
  return {trends, region, date: new Date().toISOString().slice(0, 10)};
}
// Paid AI hooks (off). Text: ENABLE_AI_TEXT=1 + OPENAI_API_KEY. Images: ENABLE_AI_IMAGES=1 + OPENAI_API_KEY.
// Model names via AI_TEXT_MODEL / AI_IMAGE_MODEL. Nothing is called unless the flags are set; the UI stays on the free template path.
const nfAi = env => ({text: env.ENABLE_AI_TEXT === '1' && Boolean(env.OPENAI_API_KEY), images: env.ENABLE_AI_IMAGES === '1' && Boolean(env.OPENAI_API_KEY)});
async function aiText(prompt, env){
  if (!nfAi(env).text) throw Error('AI text is not enabled');
  const r = await fetch('https://api.openai.com/v1/responses', {method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(30000), headers: {Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json'}, body: JSON.stringify({model: env.AI_TEXT_MODEL || 'gpt-6.2-sol', input: String(prompt).slice(0, 8000), max_output_tokens: 1200})});
  if (!r.ok) throw Error('AI text HTTP ' + r.status);
  const b = await r.json(); return String(b.output_text || (b.output || []).flatMap(o => o.content || []).map(c => c.text || '').join('')).slice(0, 12000);
}
async function aiImage(prompt, env){
  if (!nfAi(env).images) throw Error('AI images are not enabled');
  const r = await fetch('https://api.openai.com/v1/images/generations', {method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(60000), headers: {Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json'}, body: JSON.stringify({model: env.AI_IMAGE_MODEL || 'gpt-image-2.6-sunburst', prompt: String(prompt).slice(0, 4000), size: '1024x1024', n: 1})});
  if (!r.ok) throw Error('AI image HTTP ' + r.status);
  const b = await r.json(); return b.data?.[0]?.b64_json || null;
}
// Reddit Data API (OAuth client_credentials). Reddit's Data API Terms require written approval for commercial use, so this stays off
// unless REDDIT_APPROVED=1 plus REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET are set. Results are cached 1 hour only; nothing is kept longer.
const NF_REDDIT_UA = 'web:nichefield:v3.5.0 (by /u/' + 'nichefield)';
async function redditToken(env, origin){
  const key = new URL('/__research/reddit-token', origin).href;
  const hit = await nfCacheGet(key); if (hit?.token && hit.until > Date.now() + 60000) return hit.token;
  const r = await fetch('https://www.reddit.com/api/v1/access_token', {method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(6000), headers: {Authorization: 'Basic ' + btoa(env.REDDIT_CLIENT_ID + ':' + env.REDDIT_CLIENT_SECRET), 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': env.REDDIT_USER_AGENT || NF_REDDIT_UA}, body: 'grant_type=client_credentials'});
  if (!r.ok) throw Error('Reddit token HTTP ' + r.status);
  const t = await r.json(); if (!t.access_token) throw Error('Reddit token missing');
  await nfCachePut(key, {token: t.access_token, until: Date.now() + 1000 * Math.min(t.expires_in || 3600, 3600)}, 3000);
  return t.access_token;
}
async function redditDiscussions(topic, terms, env, origin){
  const token = await redditToken(env, origin), date = new Date().toISOString().slice(0, 10);
  const queries = [{term: null, q: topic}, ...terms.filter(t => !nfCore(topic).includes(t)).map(t => ({term: t, q: nfCore(topic)[0] + ' ' + t}))].slice(0, 5);
  const out = {source: 'Reddit Data API', date, window: 'past month', byTerm: {}};
  for (const {term, q} of queries) {
    const key = new URL('/__research/reddit2/' + encodeURIComponent(q) + '/' + date, origin).href;
    let row = await nfCacheGet(key);
    if (!row) {
      const u = new URL('https://oauth.reddit.com/search'); u.search = new URLSearchParams({q, sort: 'relevance', t: 'month', limit: '25', type: 'link', raw_json: '1'});
      const r = await fetch(u, {headers: {Authorization: 'Bearer ' + token, 'User-Agent': env.REDDIT_USER_AGENT || NF_REDDIT_UA}, redirect: 'manual', signal: AbortSignal.timeout(5000)});
      if (!r.ok) throw Error('Reddit HTTP ' + r.status);
      const posts = ((await r.json()).data?.children || []).map(c => c.data).filter(x => x && /^[a-z0-9]+$/i.test(x.id) && typeof x.title === 'string' && /^[A-Za-z0-9_]+$/.test(x.subreddit || '') && !x.over_18);
      row = {query: q, threads: posts.length, capped: posts.length >= 25, comments: posts.reduce((n, x) => n + (x.num_comments || 0), 0),
        top: posts.sort((a, b) => (b.num_comments || 0) - (a.num_comments || 0)).slice(0, 3).map(x => ({title: x.title.slice(0, 160), subreddit: 'r/' + x.subreddit, comments: x.num_comments || 0, date: x.created_utc ? new Date(x.created_utc * 1000).toISOString().slice(0, 10) : null, url: 'https://www.reddit.com/r/' + x.subreddit + '/comments/' + x.id + '/'}))};
      await nfCachePut(key, row, 3600);
    }
    out.byTerm[term || '*'] = row;
  }
  return out;
}
// Wikimedia REST pageviews (documented, free; User-Agent with contact required). Topic-interest proxy, labelled as such.
async function wikiMomentum(themes, origin, seasons = null){
  const titles = [...new Set(themes)].slice(0, 8); if (!titles.length) return {};
  const q = new URL('https://en.wikipedia.org/w/api.php');
  q.search = new URLSearchParams({action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'pageprops', ppprop: 'disambiguation', titles: titles.map(t => t[0].toUpperCase() + t.slice(1)).join('|')});
  const r = await fetch(q, {headers: {'User-Agent': NF_UA, 'Api-User-Agent': NF_UA}, redirect: 'manual', signal: AbortSignal.timeout(5000)});
  if (!r.ok) throw Error('Wikipedia HTTP ' + r.status);
  const body = await r.json();
  const norm = new Map((body.query?.normalized || []).map(n => [n.from, n.to]));
  const redir = new Map((body.query?.redirects || []).map(n => [n.from, n.to]));
  const pages = new Map((body.query?.pages || []).filter(p => !p.missing && !p.invalid && !(p.pageprops && 'disambiguation' in p.pageprops)).map(p => [p.title, p]));
  const out = {};
  const end = new Date(Date.now() - 2 * 86400000), start = new Date(end.getTime() - 55 * 86400000); // daily pageviews are published with a lag; D-2 is complete
  const ymd = d => d.toISOString().slice(0, 10).replaceAll('-', '');
  let calls = 0;
  for (const theme of titles) {
    const asked = theme[0].toUpperCase() + theme.slice(1);
    let title = norm.get(asked) || asked; title = redir.get(title) || title;
    if (!pages.has(title) || calls >= 6) continue;
    if (seasons) { try { const s = await wikiSeason(title, origin); if (s) seasons[theme] = s; } catch {} }
    const key = new URL('/__research/wiki/' + encodeURIComponent(title) + '/' + ymd(end), origin).href;
    let series = await nfCacheGet(key);
    if (!series) {
      calls++;
      const pv = await fetch('https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/' + encodeURIComponent(title.replaceAll(' ', '_')) + '/daily/' + ymd(start) + '/' + ymd(end), {headers: {'User-Agent': NF_UA, 'Api-User-Agent': NF_UA}, redirect: 'manual', signal: AbortSignal.timeout(5000)});
      if (!pv.ok) continue;
      series = ((await pv.json()).items || []).map(i => i.views).filter(Number.isFinite);
      await nfCachePut(key, series, 86400);
    }
    if (series.length < 56) continue;
    const sum = a => a.reduce((n, v) => n + v, 0);
    const prior = sum(series.slice(0, 28)), recent = sum(series.slice(28, 56));
    if (prior < 2800) continue; // under ~100 views/day the ratio is noise
    const change = Math.round((recent / prior - 1) * 100);
    out[theme] = {article: title, change, recent, prior, end: end.toISOString().slice(0, 10), url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replaceAll(' ', '_'))};
  }
  return out;
}
// Seasonality from monthly Wikipedia pageviews (36 full months). Topic interest, not search volume or sales.
const NF_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function nfSeasonStats(points){
  // points: [{m: 'YYYY-MM', v: views}] oldest first, full months only
  if (points.length < 24) return null;
  const v = points.map(p => p.v), sum = a => a.reduce((n, x) => n + x, 0);
  const last12 = sum(v.slice(-12)), prev12 = sum(v.slice(-24, -12));
  if (prev12 < 3000) return null; // under ~250 views a month the pattern is noise
  const byMonth = Array.from({length: 12}, () => []);
  for (const p of points) byMonth[Number(p.m.slice(5, 7)) - 1].push(p.v);
  const avg = byMonth.map(a => a.length ? sum(a) / a.length : 0), mean = sum(avg) / 12;
  const peak = avg.indexOf(Math.max(...avg)), low = avg.indexOf(Math.min(...avg));
  const recent = v.slice(-24), sorted = [...recent].sort((a, b) => a - b), med = (sorted[11] + sorted[12]) / 2;
  const persistence = Math.round(100 * recent.filter(x => x >= 0.6 * med).length / recent.length);
  const lastMonth = Number(points[points.length - 1].m.slice(5, 7)) - 1, lastYear = Number(points[points.length - 1].m.slice(0, 4));
  const level = Math.max(0.5, Math.min(1.5, sum(v.slice(-3)) / Math.max(1, sum(v.slice(-15, -12)))));
  const forecast = [1, 2, 3].map(k => { const mi = (lastMonth + k) % 12, y = lastYear + Math.floor((lastMonth + k) / 12); const sameLastYear = v[v.length - 12 + k - 1]; return {m: y + '-' + String(mi + 1).padStart(2, '0'), v: Math.round(sameLastYear * level)}; });
  const fNow = sum(v.slice(-3)) / 3, fNext = sum(forecast.map(f => f.v)) / 3;
  return {yoy: Math.round((last12 / prev12 - 1) * 100), peak: NF_MONTHS[peak], low: NF_MONTHS[low], swing: mean ? Math.round(100 * (avg[peak] - avg[low]) / mean) : 0, persistence,
    forecast, outlook: fNext > fNow * 1.1 ? 'rising' : fNext < fNow * 0.9 ? 'falling' : 'steady', outlookChange: Math.round((fNext / Math.max(1, fNow) - 1) * 100), series: points.slice(-24)};
}
async function wikiSeason(title, origin){
  const now = new Date(), endM = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0)), startM = new Date(Date.UTC(endM.getUTCFullYear() - 3, endM.getUTCMonth() + 1, 1));
  const ym = d => d.toISOString().slice(0, 7).replace('-', '');
  const key = new URL('/__research/wikiseason/' + encodeURIComponent(title) + '/' + ym(endM), origin).href;
  let pts = await nfCacheGet(key);
  if (!pts) {
    const r = await fetch('https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/' + encodeURIComponent(title.replaceAll(' ', '_')) + '/monthly/' + ym(startM) + '0100/' + ym(endM) + String(endM.getUTCDate()).padStart(2, '0') + '00', {headers: {'User-Agent': NF_UA, 'Api-User-Agent': NF_UA}, redirect: 'manual', signal: AbortSignal.timeout(5000)});
    if (!r.ok) return null;
    pts = ((await r.json()).items || []).filter(i => Number.isFinite(i.views) && /^\d{10}$/.test(i.timestamp)).map(i => ({m: i.timestamp.slice(0, 4) + '-' + i.timestamp.slice(4, 6), v: i.views}));
    await nfCachePut(key, pts, 7 * 86400);
  }
  const st = nfSeasonStats(pts);
  return st ? {...st, article: title, url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replaceAll(' ', '_')), source: 'Wikipedia pageviews (monthly)', through: pts[pts.length - 1]?.m} : null;
}
function nfThemeOf(keyword){
  const words = nfThemeWords(keyword).filter(w => !NF_PRODUCT.has(w) && !NF_PRODUCT.has(nfStem(w)) && !/^\d+$/.test(w) && !nfIsGeneric(w) && !NF_ATTR.test(w));
  return words.length ? words[0] : null;
}
function nfPinMatch(keyword, trends){
  const k = new Set(nfWords(keyword).filter(w => !NF_FORMAT.test(w)));
  let best = null;
  for (const t of trends || []) {
    const tw = nfWords(t.keyword).filter(w => !NF_FORMAT.test(w));
    if (!tw.length) continue;
    const inter = tw.filter(w => k.has(w)).length;
    if (inter === tw.length || inter === k.size) if (!best || inter > best.inter) best = {...t, inter};
  }
  return best;
}
// ---- end v3 sources ----

// v3.6.1: Google blocks Cloudflare's IPs, so the visitor's browser asks Suggest (JSONP) and sends the lists here. They are validated, never cached (a client could poison a shared cache), and scored like before.
function nfClientSuggest(input, topic) {
  if (!Array.isArray(input) || input.length > 16) return null;
  const found = new Map(); let completed = 0;
  for (const entry of input) {
    const q = typeof entry?.q === 'string' ? entry.q.trim().slice(0, 140) : '';
    const list = Array.isArray(entry?.p) ? entry.p.slice(0, 15) : null;
    if (!q || !list) continue;
    completed++;
    list.forEach((term, index) => {
      if (typeof term !== 'string' || !term.trim() || term.length > 120) return;
      const title = term.trim().toLowerCase();
      const row = found.get(title) || {hits:0, bestRank:99, bestQuery:q};
      row.hits++;
      if (index+1 < row.bestRank) { row.bestRank = index+1; row.bestQuery = q; }
      found.set(title, row);
    });
  }
  return {found, completed};
}
async function suggestions(topic, market, origin, env, client) {
  if (client !== undefined) {
    const c = nfClientSuggest(client, topic);
    if (!c || !c.completed) { const e = Error('Suggest unavailable'); e.reason = 'Google Suggest did not answer from your browser.'; throw e; }
    const fetchedAt = Date.now();
    return [...c.found].slice(0,150).map(([title,s])=>({id:'sg-'+title,kind:'suggest',title,scope:'Google Suggest',hits:s.hits,bestRank:s.bestRank,bestQuery:s.bestQuery,queries:c.completed,fetchedAt}));
  }
  const key = new URL('/__research/suggest-v2', origin);
  key.search = new URLSearchParams({topic, market});
  const cache = globalThis.caches?.default;
  const hit = await cache?.match(key.href);
  if (hit) return hit.json();
  const db = env?.USAGE;
  const paused = db ? await db.prepare("SELECT until_ms FROM provider_pause WHERE provider='google_suggest'").first('until_ms').catch(() => null) : null;
  if (paused > Date.now()) { const e = Error('Suggest paused'); e.reason = 'Google Suggest is limiting automated requests right now.'; throw e; }
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const offset = [...topic].reduce((n,c)=>n+c.charCodeAt(0),0)%26;
  const letters = (base, n) => [...Array(n).keys()].map(i => base+' '+alphabet[(offset+i*7)%26]);
  const core = nfNorm(topic).split(' ').filter(w => !NF_FORMAT.test(w)).join(' ');
  const pass1 = [topic, ...['funny','cute','vintage'].map(m => m+' '+topic), topic+' bundle', ...letters(topic, 2)];
  const pass2 = core && core !== nfNorm(topic) ? [core+' png', core+' svg', core+' sublimation', core+' shirt png', core+' design png', ...letters(core+' png', 1)] : (nfNorm(topic).split(' ').length > 1 ? [nfNorm(topic).split(' ').slice(0,-1).join(' ')] : []);
  const found = new Map();
  let completed = 0, asked = 0, limited = false, lastStatus = 0;
  const run = async (queries) => {
    for (const q of queries) {
      if (asked) await new Promise(resolve=>setTimeout(resolve,200));
      asked++;
      const url = new URL('https://suggestqueries.google.com/complete/search');
      url.search = new URLSearchParams({client:'firefox',hl:'en',gl:market,q});
      try {
        const r = await fetch(url,{headers:{'User-Agent':'Mozilla/5.0 (compatible; Nichefield research)','Accept':'application/json'},signal:AbortSignal.timeout(4000),redirect:'manual'});
        lastStatus = r.status;
        if (r.status === 429 || (r.status >= 300 && r.status < 400) || r.status === 403) { limited = true; await r.body?.cancel(); break; }
        if (!r.ok) { await r.body?.cancel(); continue; }
        const [,phrases] = JSON.parse(await r.text());
        if (!Array.isArray(phrases)) continue;
        completed++;
        phrases.forEach((term, index) => {
          if (typeof term !== 'string' || !term.trim() || term.length > 120) return;
          const title = term.trim().toLowerCase();
          const row = found.get(title) || {hits:0, bestRank:99, bestQuery:q};
          row.hits++;
          if (index+1 < row.bestRank) { row.bestRank = index+1; row.bestQuery = q; }
          found.set(title, row);
        });
      } catch {}
    }
  };
  await run(pass1);
  const relevantBuyer = () => [...found.keys()].filter(t => nfRelevant(t, topic) && nfIntent(t) === 'buyer').length;
  if (!limited && relevantBuyer() < 6 && pass2.length) await run(pass2);
  if (limited && db) await db.prepare("INSERT INTO provider_pause VALUES('google_suggest',?) ON CONFLICT(provider) DO UPDATE SET until_ms=max(until_ms,excluded.until_ms)").bind(Date.now() + 600000).run().catch(() => {});
  if (!completed) { const e = Error('Suggest unavailable'); e.reason = limited ? 'Google Suggest is limiting automated requests right now (HTTP ' + lastStatus + ').' : 'Google Suggest did not answer' + (lastStatus ? ' (HTTP ' + lastStatus + ')' : '') + '.'; throw e; }
  const fetchedAt = Date.now();
  const rows = [...found].slice(0,150).map(([title,s])=>({id:'sg-'+title,kind:'suggest',title,scope:'Google Suggest',hits:s.hits,bestRank:s.bestRank,bestQuery:s.bestQuery,queries:completed,fetchedAt}));
  await cache?.put(key.href,Response.json(rows,{headers:{'Cache-Control':'public,max-age=' + (completed===asked ? 21600 : 1800)}}));
  return rows;
}

async function etsySummary(topic, market, env, withReviews = true) {
  const db = env.USAGE;
  const keyword = topic.toLowerCase();
  const now = Date.now();
  const cached = await db.prepare('SELECT payload,fetched_at FROM etsy_cache WHERE keyword=? AND market=?').bind(keyword,market).first();
  if (cached && now-cached.fetched_at < 3600000) { const rows = JSON.parse(cached.payload); if ((Number.isInteger(rows?.[0]?.downloads) && rows?.[0]?.metaV === 2) || !withReviews) return rows; }
  const pause = await db.prepare("SELECT until_ms FROM provider_pause WHERE provider='etsy'").first();
  if (pause?.until_ms>now) { const e = Error('Etsy quota pause'); e.reason = 'The Etsy Open API quota is paused until ' + new Date(pause.until_ms).toISOString().slice(11,16) + ' UTC.'; throw e; }
  const url = new URL('https://api.etsy.com/v3/application/listings/active');
  url.search = new URLSearchParams({keywords:topic,limit:'25'});
  let r = await fetch(url,{headers:{'x-api-key':env.ETSY_API_KEY},redirect:'manual',signal:AbortSignal.timeout(8000)});
  // A per-second burst limit (429 without the daily quota at 0) usually clears in about a second: retry once before pausing.
  if (r.status===429 && r.headers.get('x-remaining-today')!=='0') { await r.body?.cancel(); await new Promise(ok=>setTimeout(ok,1200)); r = await fetch(url,{headers:{'x-api-key':env.ETSY_API_KEY},redirect:'manual',signal:AbortSignal.timeout(8000)}); }
  if (r.status===429 || r.headers.get('x-remaining-today')==='0') {
    const raw = r.headers.get('Retry-After');
    const retry = raw && /^\d+$/.test(raw) ? now+1000*Number(raw) : Date.parse(raw);
    const until = Math.max(now+1000,Number.isFinite(retry)?retry:now+15000,r.headers.get('x-remaining-today')==='0'?now+86400000:0);
    await db.prepare("INSERT INTO provider_pause VALUES('etsy',?) ON CONFLICT(provider) DO UPDATE SET until_ms=max(until_ms,excluded.until_ms)").bind(until).run();
  }
  if (!r.ok) { await r.body?.cancel(); const e = Error('Etsy unavailable'); e.reason = r.status === 429 ? (r.headers.get('x-remaining-today')==='0' ? 'The Etsy Open API daily quota is reached. Try again later.' : 'The Etsy Open API asked us to slow down. Try again in a minute.') : 'The Etsy Open API did not answer (HTTP ' + r.status + ').'; throw e; }
  const {count,results} = await r.json();
  if (!Number.isSafeInteger(count)||count<0||!Array.isArray(results)) throw Error('Invalid Etsy response');
  const prices = new Map(), tags = new Map();
  for (const row of results.slice(0,25)) {
    const p=row.price;
    if (p?.divisor>0 && Number.isFinite(p.amount) && /^[A-Z]{3}$/.test(p.currency_code)) {
      if (!prices.has(p.currency_code)) prices.set(p.currency_code,[]);
      prices.get(p.currency_code).push(p.amount/p.divisor);
    }
    for (const tag of new Set(row.tags||[])) if(typeof tag==='string') tags.set(tag,(tags.get(tag)||0)+1);
  }
  const medians=[...prices].map(([currency,values])=>{values.sort((a,b)=>a-b);return {currency,n:values.length,value:(values[Math.floor((values.length-1)/2)]+values[Math.floor(values.length/2)])/2};});
  const downloads=results.slice(0,25).filter(r=>r.listing_type==='download'||r.listing_type==='both').length;
  const rows=[{id:'etsy-api-'+keyword,kind:'etsyApi',scope:'Etsy Open API',title:topic,count,medians,topTags:[...tags].sort((a,b)=>b[1]-a[1]).slice(0,10),sample:Math.min(25,results.length),downloads,fetchedAt:now}];
  rows[0].metaV=2; rows[0].listingsMeta=results.slice(0,25).filter(r=>/^\d+$/.test(String(r.listing_id))).map(r=>({listing_id:r.listing_id,shop_id:r.shop_id,title:String(r.title||'').slice(0,140),tags:(r.tags||[]).slice(0,13),price:Number.isFinite(r.price?.amount)&&r.price?.divisor>0?Math.round(100*r.price.amount/r.price.divisor)/100:null,currency:typeof r.price?.currency_code==='string'?r.price.currency_code.slice(0,3):null,favorites:Number.isSafeInteger(r.num_favorers)?r.num_favorers:null,type:typeof r.listing_type==='string'?r.listing_type:null}));
  await db.prepare('DELETE FROM etsy_cache WHERE fetched_at < ?').bind(now-86400000).run();
  await db.prepare('INSERT OR REPLACE INTO etsy_cache VALUES(?,?,?,?,?)').bind(keyword,market,count,now,JSON.stringify(rows)).run();
  return rows;
}
// ---- Seller trending (v3.4): Google Trends items about products, gifts, holidays, seasons, crafts, home or fashion, plus a holiday calendar ----
const NF_SELLER = /\b(gifts?|christmas|xmas|holidays?|hanukkah|chanukah|kwanzaa|new years?|valentines?|easter|halloween|thanksgiving|mothers day|fathers day|graduation|wedding|bridal|baby shower|birthday|party|decor|decorations?|ornaments?|crafts?|diy|knit|knitting|crochet|sewing|quilt|candles?|cookies?|baking|fashion|dress|dresses|outfits?|shoes|sneakers|boots|jackets?|coats?|sweaters?|hoodies?|jewelry|necklace|earrings?|handbags?|purse|makeup|skincare|nails?|hairstyles?|home|kitchen|garden|furniture|bedding|toys?|lego|plush|books?|planners?|calendars?|sale|deals?|black friday|cyber monday|small business saturday|shopping|stocking|advent|winter|summer|spring|autumn|fall|snow|christmas tree|cards?|costumes?|recipes?|amazon|etsy|ikea|target|walmart|costco)\b/;
const NF_NOT_SELLER = /\b(vs|score|scores|game|games|match|nfl|nba|mlb|nhl|ncaa|fc|utd|league|playoffs?|bowl|tournament|election|elections|senate|president|congress|court|trial|police|shooting|killed|dies|died|death|arrest|arrested|news|weather|storm|earthquake|stock|stocks|shares|earnings|price prediction|crypto|bitcoin|obituary|net worth|wife|husband|girlfriend|boyfriend|lottery|powerball|mega millions)\b/;
const nfSellerTopic = t => { const n = nfNorm(t); return NF_SELLER.test(n) && !NF_NOT_SELLER.test(n); };
const nfIso = d => d.toISOString().slice(0, 10);
const nfNth = (y, m, wd, n) => { const d = new Date(Date.UTC(y, m, 1)); d.setUTCDate(1 + (wd - d.getUTCDay() + 7) % 7 + 7 * (n - 1)); return d; };
const nfLast = (y, m, wd) => { const d = new Date(Date.UTC(y, m + 1, 0)); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() - wd + 7) % 7); return d; };
function nfEaster(y){ const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = (h + l - 7 * m + 114) % 31 + 1; return new Date(Date.UTC(y, mo - 1, da)); }
// Published dates for moving festivals (first day / first night).
const NF_HANUKKAH = {2026: '2026-12-04', 2027: '2027-12-24', 2028: '2028-12-12', 2029: '2029-12-01', 2030: '2030-12-20'};
const NF_LUNAR = {2026: '2026-02-17', 2027: '2027-02-06', 2028: '2028-01-26', 2029: '2029-02-13', 2030: '2030-02-03'};
const NF_DIWALI = {2026: '2026-11-08', 2027: '2027-10-29', 2028: '2028-10-17', 2029: '2029-11-05', 2030: '2030-10-26'};
function nfCalendar(market, now = new Date(), days = 60){
  const all = ['US', 'CA', 'GB', 'AU'], north = ['US', 'CA', 'GB'];
  const out = [], y0 = now.getUTCFullYear();
  for (const y of [y0, y0 + 1]) {
    const D = (m, d) => new Date(Date.UTC(y, m, d)), thanks = nfNth(y, 10, 4, 4), easter = nfEaster(y);
    const ev = [
      ['New Year\'s Day', D(0, 1), all, 'new year gift'], ['Australia Day', D(0, 26), ['AU'], 'australia day'], ['Martin Luther King Jr. Day', nfNth(y, 0, 1, 3), ['US'], 'mlk day'],
      ['Groundhog Day', D(1, 2), ['US', 'CA'], 'groundhog day'], ['Valentine\'s Day', D(1, 14), all, 'valentines day gift'], ['Presidents\' Day', nfNth(y, 1, 1, 3), ['US'], 'presidents day'],
      ['St. Patrick\'s Day', D(2, 17), all, 'st patricks day'], ['Mothering Sunday', new Date(easter.getTime() - 21 * 864e5), ['GB'], 'mothers day gift'], ['Easter', easter, all, 'easter basket'],
      ['Earth Day', D(3, 22), all, 'earth day'], ['Anzac Day', D(3, 25), ['AU'], 'anzac day'], ['Cinco de Mayo', D(4, 5), ['US'], 'cinco de mayo'],
      ['Mother\'s Day', nfNth(y, 4, 0, 2), ['US', 'CA', 'AU'], 'mothers day gift'], ['Memorial Day', nfLast(y, 4, 1), ['US'], 'memorial day'], ['Father\'s Day', nfNth(y, 5, 0, 3), ['US', 'CA', 'GB'], 'fathers day gift'],
      ['Juneteenth', D(5, 19), ['US'], 'juneteenth'], ['Canada Day', D(6, 1), ['CA'], 'canada day'], ['Independence Day', D(6, 4), ['US'], '4th of july'],
      ['Back to school (US start of school year)', D(7, 1), ['US'], 'back to school'], ['Labor Day', nfNth(y, 8, 1, 1), ['US', 'CA'], 'labor day'], ['Father\'s Day', nfNth(y, 8, 0, 1), ['AU'], 'fathers day gift'],
      ['Thanksgiving (Canada)', nfNth(y, 9, 1, 2), ['CA'], 'thanksgiving decor'], ['Halloween', D(9, 31), all, 'halloween costume'], ['Bonfire Night', D(10, 5), ['GB'], 'bonfire night'],
      ['Veterans Day', D(10, 11), ['US'], 'veterans day'], ['Thanksgiving', thanks, ['US'], 'thanksgiving decor'], ['Black Friday', new Date(thanks.getTime() + 864e5), all, 'black friday'],
      ['Cyber Monday', new Date(thanks.getTime() + 4 * 864e5), all, 'cyber monday'], ['Christmas', D(11, 25), all, 'christmas gift'], ['Boxing Day', D(11, 26), ['CA', 'GB', 'AU'], 'boxing day'],
      ['Kwanzaa', D(11, 26), ['US'], 'kwanzaa'], ['New Year\'s Eve', D(11, 31), all, 'new years eve party'],
      ['Winter begins (December solstice)', D(11, 21), north, 'winter decor'], ['Summer begins (December solstice)', D(11, 21), ['AU'], 'summer'],
      ['Spring begins (March equinox)', D(2, 20), north, 'spring decor'], ['Summer begins (June solstice)', D(5, 21), north, 'summer'], ['Fall begins (September equinox)', D(8, 22), north, 'fall decor']
    ];
    if (NF_HANUKKAH[y]) ev.push(['Hanukkah (first night)', new Date(NF_HANUKKAH[y] + 'T00:00:00Z'), all, 'hanukkah gift']);
    if (NF_LUNAR[y]) ev.push(['Lunar New Year', new Date(NF_LUNAR[y] + 'T00:00:00Z'), all, 'lunar new year']);
    if (NF_DIWALI[y]) ev.push(['Diwali', new Date(NF_DIWALI[y] + 'T00:00:00Z'), all, 'diwali decor']);
    for (const [name, date, markets, term] of ev) {
      const days_ = Math.round((date.getTime() - Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) / 864e5);
      if (markets.includes(market) && days_ >= -3 && days_ <= days) out.push({kind: 'calendar', topic: name, date: nfIso(date), daysAway: days_, term, source: 'Holiday calendar (fixed and computed dates)'});
    }
  }
  return out.sort((a, b) => a.daysAway - b.daysAway);
}
async function sellerTrending(market, origin, env){
  const key = new URL('/__research/trending/v3/' + market, origin).href, cache = globalThis.caches?.default;
  const hit = await cache?.match(key); if (hit) return hit.json();
  let google = null, googleError = null;
  try { google = await cachedTrending(market, origin); } catch (error) { googleError = providerFailure(error); }
  const gDate = google?.fetchedAt ? nfIso(new Date(google.fetchedAt)) : null;
  const all = google?.items || [];
  const items = all.filter(i => nfSellerTopic(i.topic)).map(i => ({kind: 'trend', topic: i.topic, traffic: i.traffic, source: 'Google Trends · Trending now', date: gDate}));
  const calendar = nfCalendar(market);
  const flags = connections(env);
  if (flags.etsyApi && env.USAGE) {
    const terms = [...new Set(calendar.map(c => c.term))].slice(0, 6), etsy = new Map();
    for (let i = 0; i < terms.length; i += 2) await Promise.all(terms.slice(i, i + 2).map(t => etsySummary(t, market, env, false).then(r => etsy.set(t, r[0])).catch(() => {})));
    const shopTags = r => { const by = new Map(); for (const l of r.listingsMeta || []) for (const tag of new Set((l.tags || []).map(x => String(x).toLowerCase().trim()))) { if (!by.has(tag)) by.set(tag, new Set()); by.get(tag).add(String(l.shop_id)); } return {shops: new Set((r.listingsMeta || []).map(l => String(l.shop_id))).size, tags: [...by].map(([tag, s]) => ({tag, n: s.size})).filter(x => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 6)}; };
    for (const c of calendar) { const r = etsy.get(c.term); if (r) { const st = shopTags(r); c.etsy = {term: c.term, listings: r.count, tags: st.tags, shops: st.shops, sample: r.sample, source: 'Etsy Open API', date: nfIso(new Date(r.fetchedAt))}; } }
  }
  const body = {items, calendar, google: {checked: all.length, kept: items.length, dropped: all.length - items.length, date: gDate, error: googleError, note: 'The public Google Trends feed has no category filter; topics are kept only when they mention products, gifts, holidays, seasons, crafts, home or fashion.'}, source: 'Google Trends · Trending now', fetchedAt: google?.fetchedAt || Date.now(), stale: Boolean(google?.stale), checkedAt: new Date().toISOString(), missing: ['Reddit (needs Reddit’s written approval for commercial use)', 'Pinterest Trends (needs an approved API key)']};
  await cache?.put(key, Response.json(body, {headers: {'Cache-Control': 'public,max-age=1800'}}));
  return body;
}
function filterTrending(body) {
  if (!body || !Array.isArray(body.items)) return body;
  return { ...body, items: body.items.filter(item => englishTrendingTopic(item.topic)) };
}
async function cachedTrending(market,origin) {
  const key=new URL('/__research/trending/v2/'+market,origin).href, cache=globalThis.caches?.default;
  const hit=await cache?.match(key), old=hit && await hit.json();
  if(old && Date.now()-old.fetchedAt<3600000) return filterTrending(old);
  for(let attempt=0;;attempt++) {
    try {const body=filterTrending({items:await trends(market),source:'Google Trends · Trending Now',fetchedAt:Date.now(),stale:false}); await cache?.put(key,Response.json(body,{headers:{'Cache-Control':'public,max-age=86400'}}));return body;}
    catch(error){if(!/HTTP (502|429)/.test(error.message)) throw error;if(attempt){if(old)return filterTrending({...old,stale:true});throw error;}}
  }
}

const issues={
  quality:/poor quality|bad quality|faded|misprint/i,
  files:/blurry|pixelated|low.resolution|corrupt|won.t open|missing file/i,
  sizing:/too small|too large|wrong size|sizing/i,
  licensing:/licen[cs]|commercial rights/i,
  instructions:/instructions|directions|tutorial/i,
  delivery:/late delivery|never arrived|download link|never received/i
};
async function approvedReddit(topic,market,origin,env) {
  const key=new URL('/__research/reddit',origin);key.search=new URLSearchParams({topic,market});
  const cache=globalThis.caches?.default, hit=await cache?.match(key.href);
  if(hit)return hit.json();
  const u=new URL('https://oauth.reddit.com/search');u.search=new URLSearchParams({q:topic,sort:'relevance',t:'year',limit:'10',type:'link'});
  const r=await fetch(u,{headers:{Authorization:'Bearer '+env.REDDIT_ACCESS_TOKEN,'User-Agent':env.REDDIT_USER_AGENT},signal:AbortSignal.timeout(3000),redirect:'manual'});
  if(!r.ok)throw Error('Reddit unavailable');
  const data=await r.json();
  const rows=(data.data?.children||[]).flatMap(({data:x})=>/^[a-z0-9]+$/i.test(x?.id)&&typeof x.title==='string'?[{kind:'reddit',id:'reddit-'+x.id,title:x.title.slice(0,180),scope:'Reddit API',url:'https://www.reddit.com/comments/'+x.id+'/'}]:[]);
  await cache?.put(key.href,Response.json(rows,{headers:{'Cache-Control':'public,max-age=21600'}}));return rows;
}


// ../research-sources.mjs
var sourceNames = {suggest:"Google Suggest",etsyApi:"Etsy Open API",
	apps: "App Store",
	books: "Open Library",
	discussions: "Hacker News",
	etsy: "Etsy",
	reddit: "Reddit",
	web: "Google Search"
};
var articleDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : "";
var textValue = (value, length = 150) => typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, length) : "";
var count = (value) => Number.isSafeInteger(value) && value >= 0 ? value : null;
async function getJson$1(url, headers = {}) {
	const response = await fetch(url, {
		redirect: "manual",
		headers: {
			"User-Agent": "Nichefield local market research",
			Accept: "application/json",
			...headers
		},
		signal: AbortSignal.timeout(8500)
	});
	if (!response.ok) {
		await response.body?.cancel();
		throw new Error(`HTTP ${response.status}`);
	}
	return response.json();
}
async function searchApps(topic, market, request) {
	const url = new URL("https://itunes.apple.com/search");
	url.search = new URLSearchParams({
		term: topic,
		country: market,
		media: "software",
		entity: "software",
		limit: "16"
	});
	return ((await request(url)).results || []).flatMap((app) => {
		const title = textValue(app.trackName);
		const id = count(app.trackId);
		if (!id || !title) return [];
		return [{
			id: `apple-${id}`,
			title,
			kind: "apps",
			scope: market,
			url: `https://apps.apple.com/${market.toLowerCase()}/app/id${id}`,
			publisher: textValue(app.artistName, 80),
			category: textValue(app.primaryGenreName, 45),
			price: textValue(app.formattedPrice, 30),
			ratingCount: count(app.userRatingCount),
			rating: typeof app.averageUserRating === "number" && app.averageUserRating >= 0 && app.averageUserRating <= 5 ? app.averageUserRating : null,
			date: articleDate(app.currentVersionReleaseDate),
			context: textValue(app.description, 440)
		}];
	});
}
async function searchBooks(topic, market, request) {
	const url = new URL("https://openlibrary.org/search.json");
	url.search = new URLSearchParams({
		q: topic,
		lang: "en",
		limit: "14",
		fields: "key,title,first_publish_year,author_name,subtitle"
	});
	return ((await request(url)).docs || []).flatMap((book) => {
		const title = textValue(book.title);
		if (!title || !/^\/works\/OL\d+W$/.test(book.key)) return [];
		const year = count(book.first_publish_year);
		return [{
			id: `book-${book.key.split("/").at(-1)}`,
			title,
			kind: "books",
			scope: "Global catalog",
			url: `https://openlibrary.org${book.key}`,
			publisher: textValue(book.author_name?.[0], 80),
			date: year >= 1e3 && year <= 2100 ? String(year) : "",
			context: textValue(book.subtitle, 170)
		}];
	});
}
async function searchDiscussions(topic, market, request) {
	const url = new URL("https://hn.algolia.com/api/v1/search");
	url.search = new URLSearchParams({
		query: topic,
		tags: "story",
		hitsPerPage: "16"
	});
	return ((await request(url)).hits || []).flatMap((hit) => {
		const title = textValue(hit.title);
		const id = String(hit.objectID || "");
		if (!title || !/^\d{1,20}$/.test(id)) return [];
		return [{
			id: `hn-${id}`,
			title,
			kind: "discussions",
			scope: "English tech community",
			url: `https://news.ycombinator.com/item?id=${id}`,
			date: articleDate(hit.created_at),
			comments: count(hit.num_comments)
		}];
	});
}
async function searchIndexedSite(topic, market, request, kind, key) {
	const site = kind === "etsy" ? "etsy.com" : "reddit.com";
	const url = new URL("https://api.search.brave.com/res/v1/web/search");
	const terms = topic.replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").trim();
	url.search = new URLSearchParams({
		q: `${terms} site:${site}`,
		country: market,
		search_lang: "en",
		count: "20",
		safesearch: "moderate",
		text_decorations: "false",
		result_filter: "web"
	});
	const result = await request(url, { "X-Subscription-Token": key });
	if (!result || result.error) throw new Error("Search unavailable");
	return (result.web?.results || []).flatMap((hit) => {
		let page;
		try {
			page = new URL(hit.url);
		} catch {
			return [];
		}
		if (page.protocol !== "https:") return [];
		const listing = /^(?:www\.)?etsy\.com$/.test(page.hostname) && page.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?listing\/(\d{1,20})(?:\/|$)/i);
		const thread = /^(?:[a-z]{2}\.|www\.|old\.|new\.)?reddit\.com$/.test(page.hostname) && page.pathname.match(/^\/r\/([a-z0-9_]+)\/comments\/([a-z0-9]+)(?:\/[^/]+)?\/?$/i);
		const title = textValue(hit.title, 190);
		const context = textValue(typeof hit.description === "string" ? hit.description.replace(/<[^>]*>/g, " ") : "", 390);
		if (kind === "etsy" && listing && title) return [{
			id: `etsy-${listing[1]}`,
			title,
			kind,
			url: `https://www.etsy.com/listing/${listing[1]}`,
			scope: "Web index",
			context
		}];
		if (kind === "reddit" && thread && title) return [{
			id: `reddit-${thread[2]}`,
			title,
			kind,
			url: `https://www.reddit.com/r/${thread[1]}/comments/${thread[2]}/`,
			scope: "Web index",
			publisher: `r/${thread[1]}`,
			context
		}];
		return [];
	});
}
function distinctItems(items) {
	const ids = /* @__PURE__ */ new Set();
	return items.filter((item) => {
		if (ids.has(item.id)) return false;
		ids.add(item.id);
		return true;
	});
}
async function searchGoogle(topic, market, request, key) {
	const endpoint = new URL("https://serpapi.com/search.json");
	endpoint.search = new URLSearchParams({
		engine: "google",
		q: topic,
		gl: market.toLowerCase(),
		hl: "en",
		safe: "active",
		api_key: key
	});
	const result = await request(endpoint);
	if (!result || result.error || result.search_metadata?.status === "Error") throw new Error("Google Search unavailable");
	return {
		items: distinctItems((result.organic_results || []).slice(0, 10).flatMap((hit) => {
			const title = textValue(hit.title, 180);
			let url;
			try {
				url = new URL(hit.link);
			} catch {
				return [];
			}
			if (!title || url.protocol !== "https:" || url.username || url.password || url.port) return [];
			const etsy = /^(?:www\.)?etsy\.com$/.test(url.hostname) && url.pathname.match(/\/(?:listing)\/(\d+)(?:\/|$)/);
			const reddit = /^(?:www\.|old\.)?reddit\.com$/.test(url.hostname) && url.pathname.match(/^\/r\/([a-z0-9_]+)\/comments\/([a-z0-9]+)(?:\/|$)/i);
			const commerce = /^(?:[a-z0-9-]+\.)?gumroad\.com$/.test(url.hostname) && url.pathname.startsWith("/l/");
			const indexed = {
				title,
				context: textValue(hit.snippet, 260),
				scope: "Google Search",
				origin: "google",
				publisher: url.hostname.replace(/^www\./, "")
			};
			if (etsy) return [{
				...indexed,
				id: `etsy-${etsy[1]}`,
				kind: "etsy",
				listing: true,
				url: `https://www.etsy.com/listing/${etsy[1]}`
			}];
			if (reddit) return [{
				...indexed,
				id: `reddit-${reddit[2]}`,
				kind: "reddit",
				url: `https://www.reddit.com/r/${reddit[1]}/comments/${reddit[2]}/`,
				publisher: `r/${reddit[1]}`
			}];
			url.hash = "";
			for (const name of [...url.searchParams.keys()]) if (/^utm_|^(gclid|fbclid)$/i.test(name)) url.searchParams.delete(name);
			return [{
				...indexed,
				id: `web-${url.href}`.slice(0, 650),
				kind: "web",
				listing: commerce,
				url: url.href
			}];
		})),
		related: (result.related_searches || []).slice(0, 8).map((row) => textValue(row.query, 80)).filter(Boolean)
	};
}
async function collectResearch(topic, market, onSource = () => {}, request = getJson$1, options = {}) {
	const indexed = (kind) => options.braveKey ? (term, country, read) => searchIndexedSite(term, country, read, kind, options.braveKey) : null;
	let related = [];
	const google = options.googleKey ? async (term, country, read) => {
		const result = await searchGoogle(term, country, read, options.googleKey);
		related = result.related;
		return result.items;
	} : null;
	const readers = {
		suggest: options.flags.suggest ? () => suggestions(topic, market, options.origin, options.env, options.clientSuggest) : null,
		etsyApi: options.flags.etsyApi ? () => etsySummary(topic, market, options.env) : null
	};
	const groups = await Promise.all(Object.entries(readers).map(async ([kind, read]) => {
		const group = (state, items = [], reason = "") => {
			const status = {
				kind,
				label: kind==="etsy" ? "Brave · Etsy" : kind==="reddit" && !options.env.REDDIT_APPROVED ? "Brave · Reddit" : sourceNames[kind],
				state,
				count: items.length,
				...(reason ? { reason } : {})
			};
			onSource(status);
			return {
				status,
				items
			};
		};
		if (!read) return group("disconnected");
		try {
			const distinct = distinctItems(await read(topic, market, request));
			return group(distinct.length ? "available" : "empty", distinct);
		} catch (error) {
			return group("unavailable", [], typeof error?.reason === "string" ? error.reason.slice(0, 200) : "");
		}
	}));
	const items = distinctItems(groups.flatMap((group) => group.items).sort((a, b) => Number(b.origin === "google") - Number(a.origin === "google")));
	return {
		checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
		sources: groups.map((group) => group.status),
		items,
		related: [...new Set([...related,...items.filter(i=>i.kind==="suggest").map(i=>i.title)])]
	};
}
async function scanResearchKeywords(keywords, market, { googleKey, request = getJson$1 } = {}, onResult = () => {}) {
	const results = [];
	for (let offset = 0; offset < keywords.length; offset += 3) {
		const batch = keywords.slice(offset, offset + 3);
		const scans = await Promise.all(batch.map(async (keyword) => {
			const sources = specialist.test(keyword) && !pod.test(keyword) ? [searchApps(keyword, market, request), searchBooks(keyword, market, request)] : [[],[]];
			if (googleKey) sources.push(searchGoogle(keyword, market, request, googleKey).then((result) => result.items));
			const [apps, books, google] = await Promise.allSettled(sources);
			const organic = google?.status === "fulfilled" ? google.value : [];
			const items = distinctItems([
				...organic,
				...(apps.value || []).slice(0, 6),
				...(books.value || []).slice(0, 5)
			]);
			const scan = {
				keyword,
				state: [
					apps,
					books,
					google
				].some((source) => source?.status === "fulfilled") ? items.length ? "available" : "empty" : "unavailable",
				google: !google ? "disconnected" : google.status === "rejected" ? "unavailable" : organic.length ? "available" : "empty",
				organicCount: organic.length,
				listingCount: organic.filter((item) => item.listing).length,
				checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
				items
			};
			onResult({
				keyword,
				state: scan.state,
				count: items.length
			});
			return scan;
		}));
		results.push(...scans);
	}
	return results;
}
// script-policy.mjs
var script_policy_default = "'sha256-QI6phnZYDaeAOcS+SzR61hYt7J+y0uhWjUZjrcR0eTA=' https://suggestqueries.google.com";
// whop-public-keys.mjs
var whop_public_keys_default = [{
	"kty": "EC",
	"use": "sig",
	"crv": "P-256",
	"kid": "default-key-id-es256-prod",
	"x": "GWHa5Fkf6fQAKGSd5EPPwLCP3BHV2Thg2EwiFFOzI1o",
	"y": "8OTNnMdgdnMYkdqKnJnUdsOpbatUTpwFljIKn-Xy-6k",
	"alg": "ES256"
}, {
	"kty": "EC",
	"use": "sig",
	"crv": "P-256",
	"kid": "dkYFV4xT-f4TBcG4fhxrP1-YiDRrvv0MJ7XDTewIQNo",
	"x": "rz8a8vxvexHC0TLT91g7llOdDOsNuYiGEfic4Qhni-E",
	"y": "zH0QblKYToexd5PEIMGXPVJS9AB5smKrW4S_TbiXrOs",
	"alg": "ES256"
}];
// billing.mjs
var authOrigin = "https://api.whop.com";
var sessionLife = 43200;
var encoder = new TextEncoder();
var decoder = new TextDecoder();
var escape = (text) => String(text).replace(/[&<>"']/g, (char) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
})[char]);
var encode = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var decode = (value) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));
var random = () => encode(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(32)));
var configured = (env) => Boolean(env.WHOP_APP_ID && (env.USAGE || env.SESSION_SECRET?.length >= 32));
var safeCheckout = (value) => /^https:\/\/whop\.com\/[^\s"'<>]+$/.test(value || "") ? value : "";
function providerCapabilities(env, tier) { const pro = tier === "pro"; return { web: (pro || tier === "basic") && Boolean(env.BRAVE_SEARCH_API_KEY), trends: pro && Boolean(env.SERPAPI_KEY), keywords: pro && Boolean(env.DATAFORSEO_LOGIN && env.DATAFORSEO_PASSWORD) }; } var proReady = (env) => Object.values(providerCapabilities(env, "pro")).some(Boolean);
var trialDuration = 2592e5;
var trialSearches = 5;
var cookie = (key, value, maxAge) => `__Host-nf-${key}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
var readCookie = (request, key) => (request.headers.get("Cookie") || "").split(/;\s*/).find((part) => part.startsWith(`__Host-nf-${key}=`))?.split("=")[1] || "";
function hmac(secret) {
	return crypto.subtle.importKey("raw", encoder.encode(secret), {
		name: "HMAC",
		hash: "SHA-256"
	}, false, ["sign", "verify"]);
}
async function seal(value, secret) {
	const body = encode(encoder.encode(JSON.stringify(value)));
	const digest = await crypto.subtle.sign("HMAC", await hmac(secret), encoder.encode(body));
	return body + "." + encode(digest);
}
async function unseal(value, secret) {
	try {
		if (value.length > 1500) return null;
		const [body, digest, extra] = value.split(".");
		if (extra || !body || !digest || !await crypto.subtle.verify("HMAC", await hmac(secret), decode(digest), encoder.encode(body))) return null;
		const result = JSON.parse(decoder.decode(decode(body)));
		return result.until > Date.now() ? result : null;
	} catch {
		return null;
	}
}
function redirect(location, ...cookies) {
	const headers = new Headers({
		Location: location,
		"Cache-Control": "no-store",
		"Referrer-Policy": "no-referrer"
	});
	for (const value of cookies) headers.append("Set-Cookie", value);
	return new Response(null, {
		status: 303,
		headers
	});
}
async function getWhopJson(path, parameters = {}) {
	const response = await fetch(authOrigin + path, {
		...parameters,
		redirect: "manual",
		signal: AbortSignal.timeout(6e3)
	});
	if (!response.ok) throw new Error("HTTP " + response.status);
	return response.json();
}
async function verifyWhopIdentity(token, clientId, nonce, keys = whop_public_keys_default) {
	if (typeof token !== "string" || token.length > 8192 || !nonce) throw new Error("Invalid identity token");
	const parts = token.split(".");
	if (parts.length !== 3 || parts.some((part) => !/^[\w-]+$/.test(part))) throw new Error("Invalid identity token");
	const [header, payload, signature] = parts;
	const { alg, kid } = JSON.parse(decoder.decode(decode(header)));
	const key = keys.find((item) => item.kid === kid && item.kty === "EC" && item.crv === "P-256");
	if (alg !== "ES256" || !key) throw new Error("Unknown signing key");
	const publicKey = await crypto.subtle.importKey("jwk", key, {
		name: "ECDSA",
		namedCurve: "P-256"
	}, false, ["verify"]);
	if (!await crypto.subtle.verify({
		name: "ECDSA",
		hash: "SHA-256"
	}, publicKey, decode(signature), encoder.encode(header + "." + payload))) throw new Error("Invalid signature");
	const claims = JSON.parse(decoder.decode(decode(payload)));
	const now = Math.floor(Date.now() / 1e3);
	const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
	if (claims.iss !== authOrigin || !audience.includes(clientId) || (audience.length > 1 || claims.azp != null) && claims.azp !== clientId || claims.nonce !== nonce || !Number.isInteger(claims.exp) || claims.exp <= now || !Number.isInteger(claims.iat) || claims.iat > now + 60 || claims.iat < now - 720 || claims.nbf != null && (!Number.isInteger(claims.nbf) || claims.nbf > now + 60) || typeof claims.sub !== "string" || !/^user_[a-z0-9]+$/i.test(claims.sub)) throw new Error("Invalid identity claims");
	return claims.sub;
}
async function browserExchange({ code, state, verifier, callback, clientId }) {
	const script = `const fail = stage => location.replace('/plans?auth=retry&stage=' + stage);
    history.replaceState(null, '', '/auth/whop/callback');
    (async () => {
      const token = await fetch('https://api.whop.com/oauth/token', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(${JSON.stringify({
		grant_type: "authorization_code",
		code,
		client_id: clientId,
		code_verifier: verifier,
		redirect_uri: callback
	}).replaceAll("<", "\\u003c")})});
      if (!token.ok) return fail('browser-token-' + token.status);
      const response = await fetch('/auth/whop/complete', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:(await token.json()).id_token,state:${JSON.stringify(state)}})});
      if (!response.ok) return fail('identity');
      location.replace('/plans');
    })().catch(() => fail('browser-network'));`;
	const digest = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(script)))));
	return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Signing in · Nichefield</title><p>Checking your Whop sign-in…</p><noscript>Turn on JavaScript, then sign in again.</noscript><script>${script}<\/script></html>`, { headers: {
		"Content-Type": "text/html; charset=utf-8",
		"Cache-Control": "no-store, no-transform",
		"Referrer-Policy": "no-referrer",
		"X-Content-Type-Options": "nosniff",
		"Content-Security-Policy": "default-src 'none'; script-src 'sha256-" + digest + "'; connect-src 'self' https://api.whop.com; frame-ancestors 'none'; base-uri 'none'"
	} });
}
async function authEnvironment(request, env) {
	if (env.SESSION_SECRET || !env.USAGE || !request.headers.get("Cookie")?.includes("__Host-nf-") && !new URL(request.url).pathname.startsWith("/auth/")) return env;
	const secret = await env.USAGE.prepare("SELECT value FROM app_keys WHERE name = 'session'").first("value");
	return {
		...env,
		SESSION_SECRET: secret
	};
}
async function getAccess(request, env) {
	const available = configured(env);
	const preview = {
		available,
		signedIn: false,
		tier: "preview",
		pro: false,
		enriched: false
	};
	if (!available || !env.SESSION_SECRET) return preview;
	const session = await unseal(readCookie(request, "session"), env.SESSION_SECRET);
	if (!session?.user || !/^user_[a-z0-9]+$/i.test(session.user)) return preview;
	const user = session.user;
	const account = {
		...preview,
		signedIn: true,
		user
	};
	if (user === env.WHOP_ADMIN_ID) return {
		...account,
		tier: "pro",
		pro: true,
		admin: true,
		enriched: proReady(env)
	};
	const check = async (product) => {
		if (!env.WHOP_API_KEY || !product) return false;
		try {
			const result = await getWhopJson("/api/v1/users/" + user + "/access/" + encodeURIComponent(product), { headers: { Authorization: "Bearer " + env.WHOP_API_KEY } });
			return result.has_access === true && result.access_level === "customer";
		} catch {
			return false;
		}
	};
	const [pro, basic] = await Promise.all([check(env.WHOP_PRODUCT_ID), check(env.WHOP_BASIC_PRODUCT_ID)]);
	if (pro) return {
		...account,
		tier: "pro",
		pro: true,
		enriched: proReady(env)
	};
	if (basic) return {
		...account,
		tier: "basic",
		enriched: Boolean(env.BRAVE_SEARCH_API_KEY)
	};
	const trial = await env.USAGE?.prepare("SELECT started_at, searches FROM trials WHERE user_id = ?").bind(user).first();
	const expires = trial ? trial.started_at + trialDuration : null;
	return {
		...account,
		tier: expires > Date.now() ? "trial" : "preview",
		trialExpires: expires,
		remaining: expires > Date.now() ? Math.max(0, trialSearches - trial.searches) : 0
	};
}
async function claimTrial(env, user) {
	return await env.USAGE.prepare("UPDATE trials SET searches = searches + 1 WHERE user_id = ? AND started_at > ? AND searches < ? RETURNING searches").bind(user, Date.now() - trialDuration, trialSearches).first("searches") != null;
}
async function billingAction(request, env) {
	if (!configured(env) || !env.SESSION_SECRET) return redirect("/plans");
	const url = new URL(request.url);
	const callback = url.origin + "/auth/whop/callback";
	const clearState = cookie("oauth", "", 0);
	if (url.pathname === "/auth/whop/complete" && request.method === "POST") {
		if (request.headers.get("Origin") !== url.origin || request.headers.get("Content-Type") !== "application/json") return new Response(null, { status: 403 });
		try {
			const intent = await unseal(readCookie(request, "oauth"), env.SESSION_SECRET);
			const { token, state } = await request.json();
			if (!intent || state !== intent.state) return new Response(null, { status: 401 });
			const session = await seal({
				type: "session",
				user: await verifyWhopIdentity(token, env.WHOP_APP_ID, intent.nonce),
				until: Date.now() + sessionLife * 1e3
			}, env.SESSION_SECRET);
			const headers = new Headers({ "Cache-Control": "no-store" });
			headers.append("Set-Cookie", clearState);
			headers.append("Set-Cookie", cookie("session", session, sessionLife));
			return new Response(null, {
				status: 204,
				headers
			});
		} catch {
			return new Response(null, { status: 401 });
		}
	}
	if (url.pathname === "/auth/logout" && request.method === "POST") return redirect("/plans", cookie("session", "", 0));
	if (url.pathname === "/auth/trial" && request.method === "POST") {
		const account = await getAccess(request, env);
		if (!account.signedIn) return redirect("/auth/whop");
		await env.USAGE.prepare("INSERT OR IGNORE INTO trials (user_id, started_at) VALUES (?, ?)").bind(account.user, Date.now()).run();
		return redirect("/plans");
	}
	if (url.pathname === "/auth/whop" && request.method === "GET") {
		const verifier = random();
		const state = random();
		const nonce = random();
		const body = await seal({
			verifier,
			state,
			nonce,
			until: Date.now() + 6e5
		}, env.SESSION_SECRET);
		const challenge = encode(await crypto.subtle.digest("SHA-256", encoder.encode(verifier)));
		const query = new URLSearchParams({
			response_type: "code",
			client_id: env.WHOP_APP_ID,
			redirect_uri: callback,
			scope: "openid",
			state,
			nonce,
			code_challenge: challenge,
			code_challenge_method: "S256"
		});
		return redirect(authOrigin + "/oauth/authorize?" + query, cookie("oauth", body, 600), ...(url.searchParams.get("next") === "start" ? [cookie("next", "start", 900)] : []));
	}
	if (url.pathname !== "/auth/whop/callback" || request.method !== "GET") return new Response(null, { status: 405 });
	const intent = await unseal(readCookie(request, "oauth"), env.SESSION_SECRET);
	const code = url.searchParams.get("code");
	if (url.searchParams.has("error")) return redirect("/plans?auth=retry&stage=consent", clearState);
	if (!intent || !code || intent.state !== url.searchParams.get("state")) return redirect("/plans?auth=retry&stage=state", clearState);
	let stage = "token";
	try {
		const token = await getWhopJson("/oauth/token", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				grant_type: "authorization_code",
				client_id: env.WHOP_APP_ID,
				redirect_uri: callback,
				code,
				code_verifier: intent.verifier,
				...env.WHOP_CLIENT_SECRET ? { client_secret: env.WHOP_CLIENT_SECRET } : {}
			})
		});
		if (typeof token.access_token !== "string" || !token.access_token) throw new Error("Missing access token");
		stage = "profile";
		const profile = await getWhopJson("/oauth/userinfo", { headers: { Authorization: "Bearer " + token.access_token } });
		if (typeof profile.sub !== "string" || !/^user_[a-z0-9]+$/i.test(profile.sub)) throw new Error("Missing identity");
		return redirect(readCookie(request, "next") === "start" ? "/start" : "/plans", clearState, cookie("session", await seal({
			type: "session",
			user: profile.sub,
			until: Date.now() + sessionLife * 1e3
		}, env.SESSION_SECRET), sessionLife));
	} catch (error) {
		const status = /^HTTP (\d{3})$/.exec(error?.message)?.[1];
		if (stage === "token" && status === "429" && intent.nonce && !env.WHOP_CLIENT_SECRET && code.length <= 1024) return browserExchange({
			code,
			state: intent.state,
			verifier: intent.verifier,
			callback,
			clientId: env.WHOP_APP_ID
		});
		return redirect("/plans?auth=retry&stage=" + stage + (status ? "&provider=" + status : ""), clearState);
	}
}
var origin = "https://nichefield.aisellerdigital.com";
// ---- Nichefield v3 pages (US English only) ----
// PROPOSED prices: must match the Whop plans before deploying (see OFFER.md). Nothing here creates or changes a Whop plan.
var PLAN_PRICES = { basic: { month: 9, year: 90 }, pro: { month: 19, year: 190 } };
// NF_EXAMPLE is filled by build_v3.py from tests/integration output (real calls).
var NF_EXAMPLE = {"seed": "christmas mug wrap", "date": "2026-12-05", "keyword": "christmas mug wrap designs", "format": "Mug wrap PNG", "score": 67, "rows": [["Demand", 100, "Google Suggest · 2026-12-05"], ["Low competition", 51, "Etsy Open API · 2026-12-05"], ["Momentum", 100, "Wikipedia pageviews · 2026-12-03"], ["Competitor weakness", 18, "Etsy reviews · 2026-12-05"]]};
var DAILY_CAP = { basic: 15, pro: 40 };
var NF_ETSY_NOTICE = "The term “Etsy” is a trademark of Etsy, Inc. This Application uses Etsy’s API, but is not endorsed or certified by Etsy.";
var NF_CSS = `:root{--bg:#0f1017;--panel:#171925;--panel2:#1d2030;--line:rgba(255,255,255,.09);--text:#eceef6;--muted:#9aa0b7;--accent:#c8f169;--accent2:#7ee0c3;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}a{color:var(--accent2)}
.wrap{max-width:1120px;margin:0 auto;padding:0 24px}.top{display:flex;align-items:center;gap:18px;padding:16px 0}.brand{font-weight:800;font-size:19px;color:var(--text);text-decoration:none;letter-spacing:-.02em}.brand b{color:var(--accent)}
.top nav{display:flex;gap:18px;flex:1;justify-content:flex-end;align-items:center;flex-wrap:wrap}.top nav a{color:var(--muted);text-decoration:none}
.btn{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:10px;padding:11px 18px;background:var(--accent);color:#11140a!important;font-weight:700;text-decoration:none;cursor:pointer;font:inherit;font-weight:700}.btn.ghost{background:transparent;color:var(--text)!important;border:1px solid var(--line)}
.hero{padding:64px 0 40px;display:grid;grid-template-columns:1.15fr .85fr;gap:40px;align-items:center}.eyebrow{font-size:12px;letter-spacing:.16em;color:var(--accent2);font-weight:700;margin:0}
h1{font-size:clamp(34px,5.4vw,62px);line-height:1.02;letter-spacing:-.035em;margin:12px 0 18px}h1 em{font-style:normal;color:var(--accent)}.lead{color:var(--muted);font-size:18px;max-width:600px}
.cta{display:flex;gap:12px;flex-wrap:wrap;margin:24px 0 8px}.small{font-size:13.5px;color:var(--muted)}
.mock{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:18px}.mock .row{display:grid;grid-template-columns:130px 1fr 44px;gap:10px;align-items:center;font-size:13.5px;margin:9px 0}.bar{height:8px;border-radius:9px;background:var(--panel2);overflow:hidden}.bar i{display:block;height:100%;background:linear-gradient(90deg,var(--accent2),var(--accent))}
section{padding:44px 0}h2{font-size:clamp(24px,3vw,34px);letter-spacing:-.02em;margin:0 0 12px}.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.card{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:20px}.card h3{margin:0 0 6px}.card p{color:var(--muted);margin:0}
table{width:100%;border-collapse:collapse;font-size:14.5px}th,td{text-align:left;padding:10px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--muted);font-weight:600}
.plans{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.plan{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:22px;display:flex;flex-direction:column;gap:10px}.plan.best{border-color:rgba(200,241,105,.55)}.plan h3{margin:0}.price{font-size:34px;font-weight:800;letter-spacing:-.02em}.price small{font-size:14px;color:var(--muted);font-weight:500}.plan ul{padding-left:18px;margin:0;color:var(--muted)}.plan .btn{justify-content:center;margin-top:auto}
.tag{display:inline-block;font-size:12px;padding:2px 9px;border-radius:999px;background:rgba(200,241,105,.14);color:var(--accent)}
details{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin:10px 0}summary{cursor:pointer;font-weight:600}
.note{color:var(--muted);font-size:14px}.status{background:rgba(245,184,92,.1);border:1px solid rgba(245,184,92,.35);border-radius:10px;padding:10px 14px}
.current{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:18px;margin:18px 0}
footer{border-top:1px solid var(--line);margin-top:30px;padding:24px 0;color:var(--muted);font-size:13.5px}footer .wrap{display:flex;flex-wrap:wrap;gap:16px}footer a{color:var(--muted)}
.doc{max-width:820px}.doc h2{margin-top:30px;font-size:22px}.draft{background:rgba(245,184,92,.1);border:1px solid rgba(245,184,92,.35);border-radius:10px;padding:12px 16px}.ph{background:rgba(245,184,92,.18);padding:0 4px;border-radius:4px}
@media (max-width:860px){.hero{grid-template-columns:1fr;padding-top:36px}.cards,.plans{grid-template-columns:1fr}.top nav a.hide-sm{display:none}}`;
const nfHead = (title, description, path) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#0f1017"><link rel="icon" href="data:,"><title>${escape(title)}</title><meta name="description" content="${escape(description)}"><link rel="canonical" href="${origin}${path}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${origin}${path}"><meta property="og:image" content="${origin}/nichefield-beta.png"><meta name="twitter:card" content="summary_large_image"><style>${NF_CSS}</style></head><body>`;
const nfTop = (status) => `<div class="wrap top"><a class="brand" href="/welcome">Niche<b>field</b></a><nav><a class="hide-sm" href="/welcome#how">How it works</a><a class="hide-sm" href="/welcome#pricing">Pricing</a>${status?.signedIn ? `<a href="/app#research">Open app</a>` : `<a href="/auth/whop">Sign in</a><a class="btn" href="/start">Start free trial</a>`}</nav></div>`;
const nfFoot = () => `<footer><div class="wrap"><span>© Nichefield</span><a href="/plans">Plans</a><a href="/legal">Legal notice</a><a href="/terms">Terms of service</a><a href="/privacy">Privacy policy</a><span>${NF_ETSY_NOTICE}</span><span>Google, Pinterest and Wikipedia are trademarks of their respective owners. Nichefield is not affiliated with them.</span></div></footer></body></html>`;
const money = (v) => "$" + (Number.isInteger(v) ? v : v.toFixed(2));
function planCards(links, status, compact) {
	const b = PLAN_PRICES.basic, p = PLAN_PRICES.pro;
	const buy = (url, label) => url ? `<a class="btn" href="${escape(url)}">${label}</a>` : `<span class="note">Checkout opens soon.</span>`;
	const current = (tier) => status && !status.admin && status.tier === tier ? `<span class="tag">Your plan</span>` : "";
	const trialBtn = !status?.signedIn ? `<a class="btn" href="/start">Start free trial</a>` : status.tier === "trial" ? `<a class="btn" href="/app#research">Open app</a>` : status.trialExpires ? `<span class="note">Your trial has ended.</span>` : ["basic", "pro"].includes(status.tier) || status.admin ? `<span class="note">Included in your plan.</span>` : `<form method="post" action="/auth/trial"><button class="btn" type="submit">Start my 3-day trial</button></form>`;
	return `<div class="plans" id="compare-plans">
<div class="plan" id="trial"><h3>Free trial ${current("trial")}</h3><div class="price">$0 <small>for 3 days</small></div><ul><li>5 full searches</li><li>Every source and every Pro feature</li><li>No card needed to start</li></ul>${trialBtn}</div>
<div class="plan" id="basic"><h3>Basic ${current("basic")}</h3><div class="price">${money(b.month)} <small>/ month</small></div><div class="note">or ${money(b.year)} / year (2 months free)</div><ul><li>Up to ${DAILY_CAP.basic} searches a day</li><li>Opportunity Score: demand + competition</li><li>Listing kit: title draft, Etsy tags, competitor price</li><li>Trending now (Google Trends)</li><li>Shortlist and CSV export</li></ul>${status?.tier === "basic" ? `<a class="btn ghost" href="https://whop.com/hub/">Manage billing in Whop</a>` : buy(links.basic, "Choose Basic monthly") + (links.basicYear ? buy(links.basicYear, "Choose Basic yearly") : "")}</div>
<div class="plan best" id="pro"><h3>Pro <span class="tag">Most complete</span> ${current("pro")}</h3><div class="price">${money(p.month)} <small>/ month</small></div><div class="note">or ${money(p.year)} / year (2 months free)</div><ul><li>Up to ${DAILY_CAP.pro} searches a day</li><li>Everything in Basic</li><li>Momentum: Wikipedia topic interest and Google Trends (Trending now)</li><li>Pinterest Trends (coming soon, pending Pinterest approval)</li><li>Competitor flaws from 1–3 star Etsy reviews</li><li>Emerging niches panel</li></ul>${status?.tier === "pro" && !status.admin ? `<a class="btn ghost" href="https://whop.com/hub/">Manage billing in Whop</a>` : buy(links.pro, "Choose Pro monthly") + (links.proYear ? buy(links.proYear, "Choose Pro yearly") : "")}</div>
</div>${compact ? "" : `<p class="note">Prices in US dollars. Billing, renewals and cancellations are handled by Whop. Cancel anytime from your Whop account; access lasts until the end of the paid period.</p>`}`;
}
function checkoutLinks(env) {
	const ok = (v) => env.WHOP_API_KEY ? safeCheckout(v) : "";
	return { basic: ok(env.WHOP_BASIC_CHECKOUT_URL), basicYear: ok(env.WHOP_BASIC_ANNUAL_CHECKOUT_URL), pro: ok(env.WHOP_CHECKOUT_URL), proYear: ok(env.WHOP_PRO_ANNUAL_CHECKOUT_URL) };
}
function landingPage(request, env, status) {
	const title = "Nichefield | Spot what sells next. Be first to market.";
	const description = "Find new trends, niches and digital products to sell. Nichefield scores ideas from live Google search suggestions, Etsy listings and reviews, and trend data, with every number sourced.";
	const row = (label, score, note) => `<div class="row"><span>${label}</span><span class="bar"><i style="width:${score}%"></i></span><span>${score}</span></div>${note ? `<div class="small">${note}</div>` : ""}`;
	return nfHead(title, description, "/welcome") + nfTop(status) + `<main>
<div class="wrap hero"><div><p class="eyebrow">TREND, NICHE &amp; PRODUCT FINDER</p><h1>Spot what sells next.<br><em>Be first to market.</em></h1><p class="lead">Nichefield turns live search and marketplace signals into product ideas you can launch first: what buyers type, how crowded Etsy already is, what is gaining interest and what competitors’ customers complain about.</p><div class="cta"><a class="btn" href="/start">Start your free trial</a><a class="btn ghost" href="#how">See how it works</a></div><p class="small">3 days · 5 full searches · no card needed to start</p></div>
<div class="mock" aria-label="Real example idea card"><p class="small">Real example · seed “${escape(NF_EXAMPLE.seed)}” · ${NF_EXAMPLE.date}</p><h3 style="margin:4px 0 2px">${escape(NF_EXAMPLE.keyword)}</h3><p class="small">Product to create · ${escape(NF_EXAMPLE.format)} · Opportunity Score ${NF_EXAMPLE.score}/100</p>${NF_EXAMPLE.rows.map(([l, sc, n]) => row(l, sc, n)).join("")}<p class="small">Each bar shows its source and date. Missing data reads “no data”, never a guess.</p></div></div>
<section id="how"><div class="wrap"><h2>How it works</h2><div class="cards"><div class="card"><h3>1. Type a seed</h3><p>“sublimation png”, “teacher shirt svg”, “wedding planner printable”… or start from today’s trending searches.</p></div><div class="card"><h3>2. Get scored ideas</h3><p>Nichefield collects buyer phrases, counts Etsy competition, checks momentum and reads low-rated competitor reviews, automatically.</p></div><div class="card"><h3>3. Launch first</h3><p>Save the best ideas, grab the listing kit (title draft, tags, price benchmark) and export your shortlist to CSV.</p></div></div></div></section>
<section><div class="wrap"><h2>What you get</h2><div class="cards"><div class="card"><h3>Opportunity Score</h3><p>Up to four components (demand, competition, momentum, competitor weakness), each with its source and date. Components without data are left out, never estimated.</p></div><div class="card"><h3>Competitor flaws</h3><p>1–3 star Etsy reviews of competing shops, grouped by issue: file quality, sizing, licensing, instructions, delivery. Build the version buyers wish existed.</p></div><div class="card"><h3>Emerging niches</h3><p>Today’s trending searches, topics gaining interest and the angles people type next to your seed. Pinterest Trends is coming soon, pending Pinterest approval.</p></div></div></div></section>
<section id="sources"><div class="wrap"><h2>Where the numbers come from</h2><table><thead><tr><th>Signal</th><th>Source</th><th>What it measures</th></tr></thead><tbody>
<tr><td>Demand</td><td>Google search suggestions</td><td>How high a buyer phrase ranks in Google’s autocomplete lists</td></tr>
<tr><td>Competition, price, tags</td><td>Etsy Open API</td><td>Active listings, median price and the most used tags in a sample of listings</td></tr>
<tr><td>Competitor weakness</td><td>Etsy Open API reviews</td><td>Share of 1–3 star reviews and what they complain about</td></tr>
<tr><td>Momentum</td><td>Wikipedia pageviews</td><td>Interest in the idea’s main topic (last 28 days vs the 28 before). This is not a measure of purchases. Pinterest Trends is coming soon, pending Pinterest approval.</td></tr>
<tr><td>Trending now</td><td>Google Trends daily feed</td><td>Today’s fastest-rising searches</td></tr></tbody></table><p class="note">Nichefield shows research signals, not sales forecasts. No tool can guarantee that a product will sell.</p></div></section>
<section id="pricing"><div class="wrap"><h2>Simple pricing</h2>${planCards(checkoutLinks(env), status, false)}</div></section>
<section id="faq"><div class="wrap"><h2>Questions</h2>
<details><summary>How do I sign up?</summary><p>Click “Start free trial” and sign in with Whop (or create a free Whop account). Your trial starts right away.</p></details>
<details><summary>What happens after the trial?</summary><p>Nothing is charged automatically. Choose Basic or Pro when you are ready; checkout is handled by Whop.</p></details>
<details><summary>Can I cancel?</summary><p>Yes, anytime from your Whop account. You keep access until the end of the period you paid for.</p></details>
<details><summary>Is Nichefield made by Etsy?</summary><p>No. ${NF_ETSY_NOTICE}</p></details>
<details><summary>Where are my searches stored?</summary><p>Your shortlist stays in your browser. Search topics are sent to the data sources listed above to fetch results. See the <a href="/privacy">privacy policy</a>.</p></details>
</div></section>
<section><div class="wrap" style="text-align:center"><h2>Find your next product before everyone else does.</h2><div class="cta" style="justify-content:center"><a class="btn" href="/start">Start your free trial</a></div></div></section>
</main>` + nfFoot();
}
async function billingPage(request, env) {
	const url = new URL(request.url);
	const status = await getAccess(request, env);
	const name = status.admin ? "Pro · Admin" : ({ trial: "Free trial", basic: "Basic", pro: "Pro" })[status.tier] || (status.signedIn ? "No active plan" : "Not signed in");
	const expires = status.tier === "trial" ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(status.trialExpires) : "";
	const detail = status.admin ? "Administrator · Pro access without payment." : status.tier === "trial" ? `${status.remaining} searches left · trial ends ${expires} UTC` : ["basic", "pro"].includes(status.tier) ? `Active subscription · up to ${DAILY_CAP[status.tier]} searches a day` : status.trialExpires ? "Your trial has ended. Choose a plan to keep searching." : status.signedIn ? "Start your free trial or choose a plan." : "Sign in with Whop to start your free trial.";
	const warning = url.searchParams.get("auth") === "retry" ? `<p class="status" role="status">Sign-in did not complete. Please try again.</p>` : "";
	return nfHead("Plans · Nichefield", "Nichefield plans: free trial, Basic and Pro.", "/plans") + nfTop(status) + `<main class="wrap"><h1 style="font-size:40px">Plans and billing</h1>${warning}<div class="current" id="current-plan"><p class="note">Current plan</p><h2>${escape(name)}</h2><p>${escape(detail)}</p>${status.signedIn ? `<p><a class="btn" href="/app#research">Open app</a> ${["basic", "pro"].includes(status.tier) && !status.admin ? `<a class="btn ghost" href="https://whop.com/hub/">Manage billing in Whop</a>` : ""} <form method="post" action="/auth/logout" style="display:inline"><button class="btn ghost" type="submit">Sign out</button></form></p>` : `<p><a class="btn" href="/start">Sign up with Whop</a></p>`}</div>${planCards(checkoutLinks(env), status, false)}<p class="note">Your shortlist is saved in this browser. Live searches send the topic and market to the data sources used.</p></main>` + nfFoot();
}
const P = (text) => `<span class="ph">[${text}]</span>`;
const LEGAL = {
	legal: ["Legal notice", `<h2>Publisher</h2><p>This website is published by ${P("COMPANY OR TRADE NAME")}, ${P("LEGAL FORM")}, registered under number ${P("REGISTRATION NUMBER")}, with its registered office at ${P("POSTAL ADDRESS")}.</p><p>VAT number: ${P("VAT NUMBER, IF ANY")}<br>Publication director: Jean Prate<br>Contact: plrgigs@gmail.com</p>
<h2>Hosting</h2><p>The website and application run on Cloudflare Workers, operated by Cloudflare, Inc. (www.cloudflare.com). ${P("CLOUDFLARE, INC. REGISTERED OFFICE AND COMPANY NUMBER, IF REQUIRED IN YOUR COUNTRY")}</p>
<h2>Payments and accounts</h2><p>Sign-in, subscriptions and payments are handled by Whop (whop.com). Nichefield never receives your card details.</p>
<h2>Trademarks</h2><p>${NF_ETSY_NOTICE} Google, Pinterest and Wikipedia are trademarks of their respective owners; Nichefield is not affiliated with or endorsed by them.</p>`],
	terms: ["Terms of service", `<p>Last updated: 5 December 2026</p>
<h2>1. Who we are</h2><p>Nichefield (the “Service”) is operated by ${P("COMPANY OR TRADE NAME")} (“we”, “us”). Contact: plrgigs@gmail.com.</p>
<h2>2. The Service</h2><p>Nichefield is a research tool. It collects public search suggestions, marketplace data and trend data from third-party sources and presents scores and suggestions. The Service provides information only. It does not guarantee sales, revenue, rankings or any business result, and it is not legal, financial or trademark advice.</p>
<h2>3. Accounts</h2><p>You sign in with a Whop account. You are responsible for activity under your account. ${P("ACCOUNT RULES (FOR EXAMPLE ONE ACCOUNT PER PERSON) — HAVE A LAWYER REVIEW")}.</p>
<h2>4. Free trial, subscriptions and billing</h2><p>The free trial lasts 3 days and includes 5 searches. Paid plans are billed in advance, monthly or yearly, through Whop, under Whop’s terms. Subscriptions renew automatically until cancelled from your Whop account. Cancellation takes effect at the end of the current paid period. Refunds: ${P("REFUND POLICY, E.G. NO REFUNDS FOR PARTIAL PERIODS EXCEPT WHERE REQUIRED BY LAW")}.</p>
<h2>5. Fair use</h2><p>Plans include daily search limits shown on the Plans page. Automated access, scraping the Service, or attempts to bypass limits are not allowed.</p>
<h2>6. Third-party data</h2><p>Some data comes from third parties (Google, Etsy, Pinterest, Wikimedia). It may be incomplete, delayed or unavailable, and it remains subject to those providers’ terms. ${NF_ETSY_NOTICE}</p>
<h2>7. Your responsibilities</h2><p>You are responsible for the products you create and sell, including checking trademarks, copyrights and marketplace rules. Ideas flagged or not flagged as a “trademark risk” are not a legal opinion.</p>
<h2>8. Liability</h2><p>To the extent permitted by law, the Service is provided “as is”, and our total liability is ${P("LIABILITY CAP, FOR EXAMPLE THE AMOUNT PAID IN THE 12 MONTHS BEFORE THE CLAIM — HAVE A LAWYER REVIEW")}. ${P("ADAPT TO THE APPLICABLE CONSUMER LAW")}</p>
<h2>9. Changes and termination</h2><p>We may change these terms or the Service with notice on this page. We may suspend accounts that break these terms.</p>
<h2>10. Governing law</h2><p>${P("GOVERNING LAW AND COMPETENT COURTS")}</p>`],
	privacy: ["Privacy policy", `<p>Last updated: 5 December 2026</p>
<h2>Controller</h2><p>${P("COMPANY OR TRADE NAME")}, ${P("POSTAL ADDRESS")}. Contact for privacy requests: plrgigs@gmail.com.</p>
<h2>What we collect</h2><ul><li><b>Account identifier:</b> your Whop user ID, received when you sign in. We do not receive your password or card details.</li><li><b>Plan and usage:</b> trial start date, number of searches used, daily search counters.</li><li><b>Session cookie:</b> a signed, HTTP-only cookie that keeps you signed in (${P("SESSION COOKIE DURATION — HAVE A LAWYER REVIEW")}).</li><li><b>Search topics:</b> the seed and market you search are sent to the data sources below to fetch results. Results are cached for up to 24 hours to limit calls.</li><li><b>Your browser’s storage:</b> your shortlist is stored in your own browser (localStorage), not on our servers.</li></ul>
<h2>Why</h2><p>To provide the Service, enforce plan limits and prevent abuse (legal basis: performance of the contract and legitimate interest). ${P("CONFIRM LEGAL BASES WITH COUNSEL")}</p>
<h2>Service providers</h2><ul><li>Cloudflare (hosting, database, security)</li><li>Whop (sign-in, subscriptions, payments)</li><li>Data sources contacted with your search topic: Google (search suggestions, Trends feed), Etsy (Open API), Pinterest (Trends API, when enabled), Wikimedia (pageviews)</li></ul>
<h2>Retention</h2><p>Usage counters: ${P("RETENTION PERIOD")}. Cached source data: up to 24 hours. Account identifier: as long as your account is active, then ${P("RETENTION PERIOD")}.</p>
<h2>Your rights</h2><p>You can request access, correction or deletion of your data, or object to processing, by writing to plrgigs@gmail.com. You may also complain to your data protection authority. ${P("NAME THE COMPETENT AUTHORITY IF REQUIRED")}</p>
<h2>Cookies</h2><p>We use only the cookies needed to sign you in and protect the sign-in flow. No advertising or analytics cookies.</p>`]
};
function legalPage(kind) {
	const [title, body] = LEGAL[kind];
	return nfHead(title + " · Nichefield", "Nichefield " + title.toLowerCase() + ".", "/" + kind) + nfTop(null) + `<main class="wrap doc"><h1 style="font-size:40px">${title}</h1><p class="draft"><b>Draft template.</b> Items in brackets must be completed by the operator before this page is relied on.</p>${body}</main>` + nfFoot();
}
// ---- end v3 pages ----

async function claimDaily(env, user, cap) {
	try {
		const day = new Date().toISOString().slice(0, 10);
		return await env.USAGE.prepare("INSERT INTO daily_use (user_id, day, n) VALUES (?, ?, 1) ON CONFLICT(user_id, day) DO UPDATE SET n = n + 1 WHERE n < ? RETURNING n").bind(user, day, cap).first("n") != null;
	} catch {
		return true; // table missing (migration not applied): fail open, rate limiter still applies
	}
}
var GOOGLE_MARKETS = {
	US: [2840, "en"],
	GB: [2826, "en"],
	CA: [2124, "en"],
	AU: [2036, "en"]
};
var whole = (value) => Number.isSafeInteger(value) && value >= 0 ? value : null;
var monthKey = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 7);
var MAX_PER_ACCOUNT = 30;
var MAX_TOTAL = 240;
async function userKey(user, secret) {
	const encoder = new TextEncoder();
	const key = await crypto.subtle.importKey("raw", encoder.encode(secret), {
		name: "HMAC",
		hash: "SHA-256"
	}, false, ["sign"]);
	const signature = await crypto.subtle.sign("HMAC", key, encoder.encode("quota:" + user));
	return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
async function beginReport(env, user, market, limit = MAX_PER_ACCOUNT) {
	const month = monthKey();
	const key = await userKey(user, env.SESSION_SECRET);
	const id = crypto.randomUUID();
	return env.USAGE.prepare(`INSERT INTO research_use (id, user_key, month, market, started_at)
    SELECT ?, ?, ?, ?, ? WHERE
    (SELECT COUNT(*) FROM research_use WHERE month = ? AND user_key = ?) < ? AND
    (SELECT COUNT(*) FROM research_use WHERE month = ?) < ? RETURNING id`).bind(id, key, month, market, Date.now(), month, key, limit, month, MAX_TOTAL).first("id");
}
async function claimMetrics(env, user, market, id) {
	if (typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id)) return false;
	const key = await userKey(user, env.SESSION_SECRET);
	const claimed = await env.USAGE.prepare(`UPDATE research_use SET metrics_used = 1
    WHERE id = ? AND user_key = ? AND market = ? AND started_at >= ? AND metrics_used = 0 RETURNING id`).bind(id, key, market, Date.now() - 6e5).first("id");
	return Boolean(claimed);
}
async function getJson(url, options = {}) {
	const response = await fetch(url, {
		...options,
		redirect: "manual",
		signal: AbortSignal.timeout(14e3)
	});
	if (!response.ok) throw new Error("Data provider failed");
	return response.json();
}
function normalizeKeywords(payload) {
	const task = payload?.tasks?.[0];
	if (payload?.status_code !== 2e4 || task?.status_code !== 2e4) throw new Error("Keyword provider rejected the request");
	return (task.result?.[0]?.items ?? []).flatMap((item) => {
		if (typeof item?.keyword !== "string" || item.keyword.length > 120) return [];
		const info = item.keyword_info;
		const difficulty = whole(item.keyword_properties?.keyword_difficulty);
		const values = new Map((info?.monthly_searches ?? []).flatMap((row) => {
			if (!Number.isInteger(row?.year) || row.year < 2e3 || row.year > 2100 || !Number.isInteger(row.month) || row.month < 1 || row.month > 12 || whole(row.search_volume) == null) return [];
			return [[row.year * 12 + row.month - 1, row.search_volume]];
		}));
		const latest = Math.max(...values.keys());
		const history = [];
		for (let month = latest; values.has(month) && history.length < 36; month--) history.unshift(values.get(month));
		const date = history.length ? new Date(Date.UTC(Math.floor(latest / 12), latest % 12 + 1, 0)).toISOString().slice(0, 10) : "";
		const measured = info?.last_updated_time?.match?.(/^\d{4}-\d{2}-\d{2}/)?.[0] || "";
		return [{
			topic: item.keyword,
			demand: whole(info?.search_volume),
			difficulty: difficulty <= 100 ? difficulty : null,
			history,
			date,
			measured,
			intent: item.search_intent_info?.main_intent ?? ""
		}];
	});
}
async function getKeywordMetrics(terms, market, env) {
	const [location_code, language_code] = GOOGLE_MARKETS[market];
	const credential = new TextEncoder().encode(env.DATAFORSEO_LOGIN + ":" + env.DATAFORSEO_PASSWORD);
	return normalizeKeywords(await getJson("https://api.dataforseo.com/v3/dataforseo_labs/google/keyword_overview/live", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: "Basic " + btoa(String.fromCharCode(...credential))
		},
		body: JSON.stringify([{
			keywords: terms,
			location_code,
			language_code
		}])
	}));
}
async function getTrendMetrics(terms, market, env) {
	const endpoint = new URL("https://serpapi.com/search.json");
	endpoint.search = new URLSearchParams({
		engine: "google_trends",
		data_type: "TIMESERIES",
		date: "today 12-m",
		geo: market,
		q: terms.map((term) => term.replaceAll(",", " ")).join(","),
		api_key: env.SERPAPI_KEY
	});
	const payload = await getJson(endpoint);
	if (payload.error && !/no data|not enough data/i.test(payload.error)) throw new Error("Trend provider rejected the request");
	return terms.map((topic, index) => {
		const points = /* @__PURE__ */ new Map();
		for (const row of payload.interest_over_time?.timeline_data ?? []) {
			const timestamp = Number(row.timestamp);
			if (!Number.isInteger(timestamp) || timestamp < 946684800 || timestamp >= 0xf6678a80) continue;
			const values = row.values ?? [];
			const entry = values.some((value) => Number.isInteger(value.query_index)) ? values.find((value) => value.query_index === index) : values[index];
			const under = entry?.value === "<1";
			const value = under ? .5 : whole(entry?.extracted_value);
			if (value == null || value > 100) continue;
			points.set((/* @__PURE__ */ new Date(timestamp * 1e3)).toISOString().slice(0, 10), {
				value,
				...under ? { under } : {}
			});
		}
		return {
			topic,
			points: [...points].sort(([a], [b]) => a.localeCompare(b)).slice(-60).map(([date, value]) => ({
				date,
				...value
			}))
		};
	});
}
async function enrichMetrics(terms, market, env) { const capabilities = providerCapabilities(env, "pro"); const requests = []; if (capabilities.keywords) requests.push(["metrics", getKeywordMetrics(terms, market, env)]); if (capabilities.trends) requests.push(["trends", getTrendMetrics(terms.slice(0, 5), market, env)]); const results = await Promise.allSettled(requests.map(([, promise]) => promise)); return Object.fromEntries(results.map((result, index) => [requests[index][0], result.status === "fulfilled" ? { data: result.value } : { error: true }])); }
// worker.mjs
var markets = /* @__PURE__ */ new Set([
	"US",
	"GB",
	"CA",
	"AU"
]);
var planHeaders = {
	"X-Content-Type-Options": "nosniff",
	"Referrer-Policy": "no-referrer",
	"X-Frame-Options": "DENY",
	"Permissions-Policy": "camera=(), microphone=(), geolocation=()",
	"Strict-Transport-Security": "max-age=31536000; includeSubDomains",
	"Content-Security-Policy": "default-src 'none'; script-src " + script_policy_default + "; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
};
var json = (object, status = 200) => Response.json(object, {
	status,
	headers: {
		...planHeaders,
		"Cache-Control": "no-store"
	}
});
var display = (body, status = 200) => new Response(body, {
	status,
	headers: {
		...planHeaders,
		"Cache-Control": "no-store, no-transform",
		"Content-Type": "text/html; charset=utf-8"
	}
});
function localizedPage(request, body) {
	return display(body);
}
var topicValue = (value) => typeof value === "string" ? value.normalize("NFC").trim().replace(/\s+/gu, " ") : "";
var validTerm = (term, length) => term.length <= length && /[\p{L}\p{N}]/u.test(term) && !/[\x00-\x1F\x7F]/u.test(term);
function providerFailure(error) {
	const message = String(error?.message);
	return /^HTTP \d{3}(?: redirect to [a-z0-9.-]{1,253})?$/i.test(message) ? message : /signal|TimeoutError|timed out/i.test(message + error?.name) ? "timeout or signal" : /redirect/i.test(message) ? "redirect" : /cross-request|request handler/i.test(message) ? "request context" : /not a function/i.test(message) ? "unsupported function" : /syntax|json/i.test(message + error?.name) ? "invalid response" : "upstream unavailable";
}
async function readJson(request,limit=4096) {
	const reader = request.body?.getReader();
	if (!reader) throw new Error("Empty request");
	const decoder = new TextDecoder();
	let text = "";
	let size = 0;
	try {
		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			size += value.byteLength;
			if (size > limit) {
				await reader.cancel();
				throw new Error("Request too large");
			}
			text += decoder.decode(value, { stream: true });
		}
		return JSON.parse(text + decoder.decode());
	} finally {
		reader.releaseLock();
	}
}
async function fetchSource(input, options = {}) {
	let url = new URL(input);
	const allowed = /* @__PURE__ */ new Set([url.hostname]);
	if (url.hostname === "trends.google.com") allowed.add("www.google.com");
	if (url.hostname === "openlibrary.org") allowed.add("www.openlibrary.org");
	if (url.hostname === "itunes.apple.com") allowed.add("search.itunes.apple.com");
	const signal = AbortSignal.timeout(8500);
	for (let hop = 0; hop < 3; hop++) {
		const response = await fetch(url.href, {
			...options,
			signal,
			redirect: "manual"
		});
		if (![
			301,
			302,
			303,
			307,
			308
		].includes(response.status)) return response;
		await response.body?.cancel();
		const location = response.headers.get("Location");
		if (!location) throw new Error("HTTP " + response.status);
		const next = new URL(location, url);
		if (hop === 2 || next.protocol !== "https:" || next.username || next.password || next.port || !allowed.has(next.hostname)) throw new Error("HTTP " + response.status + " redirect to " + next.hostname);
		url = next;
	}
}
async function readSource(url, headers) {
	const response = await fetchSource(url, { headers: {
		Accept: "application/json",
		"User-Agent": "Nichefield research (https://nichefield.plrgigs.workers.dev)",
		...headers
	} });
	if (!response.ok) throw new Error("HTTP " + response.status);
	return response.json();
}
function researchStream(topic, market, { braveKey, googleKey, env, origin, researchToken, enrichmentNotice, deep, refund, clientSuggest }) {
	const encoder = new TextEncoder();
	const failures = {};
	let cancelled = false;
	return new ReadableStream({
		async start(controller) {
			const emit = (event) => {
				if (!cancelled) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
			};
			emit({ type: "start" });
			try {
				const request = async (url, headers) => {
					try {
						return await readSource(url, headers);
					} catch (error) {
						failures[url.hostname] = providerFailure(error);
						throw error;
					}
				};
				const result = await collectResearch(topic, market, (source) => emit({
					type: "source",
					source
				}), request, { braveKey, googleKey, env, origin, clientSuggest, flags:connections(env) });
				try { if (result.items.some((item) => item.kind === "suggest" || item.kind === "etsyApi" && item.listingsMeta?.length)) result.opportunities = await buildOpportunities(topic, market, result, { env, flags: connections(env), deep, origin }); } catch { result.opportunitiesError = true; }
				if (!result.opportunities?.ideas?.length) {
					const by = Object.fromEntries(result.sources.map((s) => [s.kind, s]));
					const seedEtsy = result.items.find((item) => item.kind === "etsyApi");
					const parts = [];
					if (by.suggest?.state === "unavailable") parts.push(by.suggest.reason || "Google Suggest is temporarily unavailable.");
					else if (by.suggest?.state === "empty") parts.push("Google Suggest returned no phrases for this keyword.");
					else if (by.suggest?.state === "available") parts.push("Google Suggest returned no buyer phrases containing this keyword.");
					if (by.etsyApi?.state === "unavailable") parts.push(by.etsyApi.reason || "The Etsy Open API is temporarily unavailable.");
					else if (!seedEtsy || seedEtsy.count === 0) parts.push("Etsy returned no listings for this keyword.");
					else parts.push("The top Etsy listings for this keyword share no related tags.");
					result.emptyReason = (result.opportunitiesError ? "Ideas could not be scored this time. " : "") + parts.join(" ").replace(/ Ideas below come from Etsy instead\./g, "") + " Try a shorter or broader keyword, or try again in a few minutes.";
				}
				if (!result.opportunities?.ideas?.length && refund && result.sources.some((s) => s.state === "unavailable")) { try { result.notCounted = await refund(); } catch {} }
				for (const item of result.items) delete item.listingsMeta;
				if (Object.keys(failures).length) result.failures = failures;
				if (researchToken) result.researchToken = researchToken;
				if (enrichmentNotice) result.enrichmentNotice = enrichmentNotice;
				emit({
					type: "result",
					result
				});
			} catch {
				emit({
					type: "error",
					message: "Public sources could not be reached. Please try again."
				});
			} finally {
				if (!cancelled) controller.close();
			}
		},
		cancel() {
			cancelled = true;
		}
	});
}
function englishTrendingTopic(topic) {
	if (typeof topic !== "string" || !topic.trim()) return false;
	if (/[^\x00-\x7F]/.test(topic)) return false;
	return !/\b(estados unidos|noticias|elecciones|gobierno|porque|despues|tambien|futbol|seleccion|hoy en|clima|segun)\b/i.test(topic);
}
async function trends(market) {
	const upstream = await fetchSource("https://trends.google.com/trending/rss?geo=" + market, { cf: {
		cacheEverything: true,
		cacheTtl: 600
	} });
	if (!upstream.ok) throw new Error("HTTP " + upstream.status);
	const xml = await upstream.text();
	if (!/<rss[\s>]/i.test(xml)) throw new Error("Invalid Google Trends response");
	const decode = (value) => value.replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/u, "$1").replace(/&(amp|quot|apos|lt|gt|#39);/g, (_, key) => ({
		amp: "&",
		quot: "\"",
		apos: "'",
		lt: "<",
		gt: ">",
		"#39": "'"
	})[key]).trim();
	return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 20).flatMap(([, item]) => {
		const topic = decode(item.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "");
		const traffic = decode(item.match(/<ht:approx_traffic>([\s\S]*?)<\/ht:approx_traffic>/i)?.[1] || "");
		return topic && topic.length <= 85 && englishTrendingTopic(topic) ? [{
			topic,
			traffic: traffic.slice(0, 25)
		}] : [];
	});
}
// \0virtual:cloudflare/worker-entry
var worker_entry_default = { async fetch(request, env) {
	const url = new URL(request.url);
	const { pathname } = url;
	if (["/plans", "/start", "/welcome", "/"].includes(pathname) || pathname.startsWith("/auth/") || pathname.startsWith("/api/")) env = await authEnvironment(request, env);
	if (["GET", "HEAD"].includes(request.method) && ["/nichefield-beta.png", "/nichefield-field.webp", "/robots.txt"].includes(pathname)) return env.ASSETS.fetch(request);
	if (["GET", "HEAD"].includes(request.method) && ["/legal", "/terms", "/privacy"].includes(pathname)) return display(request.method === "HEAD" ? null : legalPage(pathname.slice(1)));
	if (request.method === "GET" && pathname === "/start") {
		const account = await getAccess(request, env);
		if (!account.signedIn) return redirect("/auth/whop?next=start");
		const clearNext = cookie("next", "", 0);
		if (account.admin || ["trial", "basic", "pro"].includes(account.tier)) return redirect("/app#research", clearNext);
		if (!account.trialExpires && readCookie(request, "next") === "start") {
			await env.USAGE.prepare("INSERT OR IGNORE INTO trials (user_id, started_at) VALUES (?, ?)").bind(account.user, Date.now()).run();
			return redirect("/app#research", clearNext);
		}
		return redirect("/plans#compare-plans", clearNext);
	}
	if (["GET", "HEAD"].includes(request.method) && (pathname === "/welcome" || pathname === "/" && !readCookie(request, "session"))) return display(request.method === "HEAD" ? null : landingPage(request, env, readCookie(request, "session") ? await getAccess(request, env) : null));
	if (request.method === "GET" && (pathname === "/" || pathname === "/app")) {
		const assetRequestHeaders = new Headers(request.headers);
        assetRequestHeaders.delete('If-None-Match');
        assetRequestHeaders.delete('If-Modified-Since');
        const asset = await env.ASSETS.fetch(new Request(new URL("/", request.url), {headers: assetRequestHeaders}));
        const headers = new Headers(asset.headers);
for (const [name, value] of Object.entries(planHeaders)) headers.set(name, value);
		headers.set("Cache-Control", (headers.get("Cache-Control") || "public, max-age=0, must-revalidate") + ", no-transform");
		return new Response(asset.body, {
			status: asset.status,
			headers
		});
	}
	if (request.method === "GET" && pathname === "/plans") return localizedPage(request, await billingPage(request, env));
	if (request.method === "GET" && pathname === "/api/health") return json({
		app: "Nichefield",
		status: "ok",
		stage: "public-beta",
		version: "v3.6.1"
	});
	if (request.method === "GET" && pathname === "/api/status") {
		const access = await getAccess(request, env);
		return json({
			enabled: false,
			historyEnabled: false,
			webSearchEnabled: false,
			freeFeed: true,
			providers: false,
			research: true,
			tier: access.tier,
            ...(access.signedIn && access.pro ? {sources:connections(env)} : {}),
            capabilities: providerCapabilities(env, access.tier), enriched: access.enriched, ai: nfAi(env),
			signedIn: access.signedIn,
			admin: access.admin === true,
			remaining: access.remaining
		});
	}
	if (![
		"/api/research",
		"/api/research-metrics",
		"/api/trending",
		"/api/ai",
		"/api/account",
		"/auth/whop",
		"/auth/whop/callback",
		"/auth/whop/complete",
		"/auth/logout",
		"/auth/trial"
	].includes(pathname)) return json({ error: "Page unavailable." }, 404);
	if (request.method === "POST" && request.headers.get("Origin") !== url.origin) return json({ error: "Use the Nichefield app to send requests." }, 403);
	if (!(await env.RESEARCH_LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") || "local" })).success) return json({ error: "Too many requests. Try again in a minute." }, 429);
    if (pathname.startsWith("/auth/")) return billingAction(request, env);
	if (pathname === "/api/account" && request.method === "GET") return json(await getAccess(request, env));
	if (request.method === "POST" && pathname === "/api/ai") {
		// Paid AI hook: answers 501 until ENABLE_AI_TEXT / ENABLE_AI_IMAGES and OPENAI_API_KEY are set. Paid plans only.
		const access = await getAccess(request, env), ai = nfAi(env);
		if (!(access.admin || ["basic", "pro"].includes(access.tier))) return json({ error: "AI writing is part of Basic and Pro." }, 401);
		let input; try { input = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
		const kind = input?.kind === "image" ? "image" : "text";
		if (!ai[kind === "image" ? "images" : "text"]) return json({ error: "AI " + (kind === "image" ? "images are" : "writing is") + " not enabled. Use the free templates." }, 501);
		try { return json(kind === "image" ? { image: await aiImage(input.prompt, env) } : { text: await aiText(input.prompt, env) }); } catch { return json({ error: "The AI provider did not answer. Nothing was charged." }, 502); }
	}
	if (request.method === "GET" && pathname === "/api/trending") {
		if (env.ENABLE_TRENDING_RSS !== "1") return json({ error: "The Google Trends feed is turned off." }, 404);
		const market = url.searchParams.get("market");
		if (!markets.has(market)) return json({ error: "Choose a supported market." }, 400);
		try {
			return json(await sellerTrending(market, url.origin, env));
		} catch (error) {
			return json({
				error: "Google Trends is temporarily unavailable.",
				reason: providerFailure(error)
			}, 502);
		}
	}
	if (request.method !== "POST" || !["/api/research", "/api/research-metrics"].includes(pathname)) return json({ error: "Method not allowed." }, 405);
	if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return json({ error: "A JSON request is required." }, 415);
	let input;
	try {
		input = await readJson(request, 16384);
	} catch {
		return json({ error: "Invalid request." }, 400);
	}
	if (!markets.has(input?.market)) return json({ error: "Choose a supported market." }, 400);
	const access = await getAccess(request, env);
	if (access.tier === "preview") return json({ error: "Start your free trial or choose a plan to run searches." }, 401);
	if (pathname === "/api/research") {
		const topic = topicValue(input.topic);
		if (!validTerm(topic, 80) || topic.split(" ").length > 10) return json({ error: "Enter a topic of up to 80 characters and 10 words." }, 400);
		const refund = access.admin ? null : access.tier === "trial" ? async () => (await env.USAGE.prepare("UPDATE trials SET searches = searches - 1 WHERE user_id = ? AND searches > 0").bind(access.user).run()).meta?.changes > 0 : ["basic", "pro"].includes(access.tier) ? async () => (await env.USAGE.prepare("UPDATE daily_use SET n = n - 1 WHERE user_id = ? AND day = ? AND n > 0").bind(access.user, new Date().toISOString().slice(0, 10)).run()).meta?.changes > 0 : null;
		if (access.tier === "trial" && !await claimTrial(env, access.user)) return json({ error: "Your free trial searches are used up or your trial has ended. Choose a plan to keep searching." }, 429);
		if (!access.admin && ["basic", "pro"].includes(access.tier) && !await claimDaily(env, access.user, DAILY_CAP[access.tier])) return json({ error: "You reached today’s search limit for your plan. It resets at 00:00 UTC." }, 429);
		let researchToken;
		let enrichmentNotice;
		if (input.enrich === true) {
			if (access.enriched) {
				try {
					researchToken = await beginReport(env, access.user, input.market, access.pro ? 60 : 25);
				} catch {}
				if (!researchToken) enrichmentNotice = "Enrichment is temporarily unavailable or its quota is reached. Showing the standard report.";
			} else enrichmentNotice = "Check your Pro access. Showing the standard report.";
		}
		return new Response(researchStream(topic, input.market, {
			env, origin:url.origin, clientSuggest: Array.isArray(input.suggest) ? input.suggest : undefined, deep: access.admin === true || ["pro", "trial"].includes(access.tier), googleKey: researchToken ? env.SERPAPI_KEY : "",
            braveKey: researchToken ? env.BRAVE_SEARCH_API_KEY : "",
			researchToken,
			enrichmentNotice,
			refund
		}), { headers: {
			...planHeaders,
			"Content-Type": "application/x-ndjson; charset=utf-8",
			"Cache-Control": "no-store"
		} });
	}
	const terms = Array.isArray(input.keywords) ? [...new Set(input.keywords.map(topicValue))] : [];
	if (!terms.length || terms.length > 6 || terms.some((term) => !validTerm(term, 120))) return json({ error: "Provide up to six supported niche keywords." }, 400);
	let googleKey;
    let metricPromise = Promise.resolve({});
	if (input.researchToken) try {
		const capabilities = providerCapabilities(env, access.tier); if (access.pro && (capabilities.keywords || capabilities.trends) && await claimMetrics(env, access.user, input.market, input.researchToken)) {
			googleKey = env.SERPAPI_KEY;
            const seed = topicValue(input.seed);
			metricPromise = enrichMetrics([...new Set(validTerm(seed, 80) ? [seed, ...terms] : terms)].filter((term) => term.length <= 80 && term.split(" ").length <= 10), input.market, env);
		}
	} catch {
		metricPromise = Promise.resolve({
			metrics: { error: true },
			trends: { error: true }
		});
	}
	const scan = input.scan === true ? scanResearchKeywords(terms, input.market, { googleKey, request: readSource }).then((data) => ({ scan: { data } })).catch(() => ({ scan: { error: true } })) : Promise.resolve({});
	const [found, enriched] = await Promise.all([scan, metricPromise]);
	return json({
		...found,
		...enriched
	});
} };
export { worker_entry_default as default };
