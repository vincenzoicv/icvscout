import { chooseConference, conferenceCollection, conferenceArchive, conferenceSetting, instagramThumbnail } from '../lib/conferences.js';
import { DEFAULT_HIGHLIGHTS, highlightsSetting, publicHighlights, highlightsThumbnail } from '../lib/highlights.js';
import { belongsToMatch, namesMatch, matchDay, communityMatchKey } from '../lib/match-content.js';
import { adminMatchGallery, readMatchGallery, publicMatchGallery, publicMatchAlbums, matchPhotoResponse } from '../lib/match-gallery.js';
import { standingsResponse } from '../lib/standings.js';
import { readVideos, publicVideos, adminVideos, videoFile } from '../lib/videos.js';
import { privacyReceipt } from '../lib/privacy-receipts.js';
import { pitchAnalyticsResponse, pitchSeasonResponse, pitchPlayerSeasonResponse } from '../lib/pitch-analytics.js';
import { resolveInstagramToken } from '../lib/instagram-token.js';

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-ICV-Admin-Token, X-ICV-Cron-Token",
};

const DEFAULT_SOURCES = [
  {
    name: "Juventus.com diretto",
    url: "https://www.juventus.com/it/",
    category: "juventus",
    reliability: "official",
  },
  {
    name: "Juventus ufficiale - Google News",
    url: "https://news.google.com/rss/search?q=site%3Ajuventus.com%2Fit%2Fnews%20Juventus&hl=it&gl=IT&ceid=IT:it",
    category: "juventus",
    reliability: "official",
  },
  {
    name: "Sky Sport Juventus",
    url: "https://news.google.com/rss/search?q=Juventus%20Sky%20Sport&hl=it&gl=IT&ceid=IT:it",
    category: "juventus",
    reliability: "trusted",
  },
  {
    name: "Juventus ultime 3 giorni",
    url: "https://news.google.com/rss/search?q=Juventus%20when%3A3d&hl=it&gl=IT&ceid=IT:it",
    category: "juventus",
    reliability: "aggregator",
  },
  {
    name: "Di Marzio Juventus",
    url: "https://news.google.com/rss/search?q=Juventus%20Di%20Marzio&hl=it&gl=IT&ceid=IT:it",
    category: "calciomercato",
    reliability: "trusted",
  },
  {
    name: "Fabrizio Romano Juventus",
    url: "https://t.me/s/fabrizioromanotg",
    category: "calciomercato",
    reliability: "trusted",
  },
  {
    name: "Il Bianconero",
    url: "https://feeds.footballco.com/ilbianconero/feed/x2mb7fql9vce6t1p",
    category: "juventus",
    reliability: "trusted",
  },
  {
    name: "JuventusNews24",
    url: "https://www.juventusnews24.com/feed/",
    category: "juventus",
    reliability: "aggregator",
  },
  {
    name: "Google News mercato",
    url: "https://news.google.com/rss/search?q=Juventus%20calciomercato&hl=it&gl=IT&ceid=IT:it",
    category: "calciomercato",
    reliability: "aggregator",
  },
  {
    name: "Mercato Juve ultime 3 giorni",
    url: "https://news.google.com/rss/search?q=Juventus%20mercato%20when%3A3d&hl=it&gl=IT&ceid=IT:it",
    category: "calciomercato",
    reliability: "aggregator",
  },
];

const DEFAULT_YOUTUBE_CHANNELS = [
  { name: "Romeo Agresti", channel: "@RomeoAgresti" },
  { name: "Gianni Balzarini", channel: "@GianniBalzariniofficial" },
  { name: "Luca Toselli", channel: "@LucaToselli" },
];

const OFFICIAL_SOURCE_PATTERNS = [
  "juventus.com",
  "legaseriea.it",
  "uefa.com",
  "fifa.com",
];

const TRUSTED_SOURCE_DOMAINS = ["sky.it", "gianlucadimarzio.com", "gazzetta.it", "fabrizioromano.com"];

const BLOCKED_NEWS_TOPIC_PATTERNS = [
  /\bjuve\s+stabia\b/,
  /\bjuvestabia\b/,
];

const NEWS_MAX_AGE_MS = 72 * 60 * 60 * 1000;
const OFFICIAL_NEWS_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const NEWS_ROUNDUP_PATTERNS = [
  /^pagina\s+\d+\b/i,
  /\bcalciomercato\s+(?:juventus|juve)?\s*h24\b/i,
  /^live\s+calciomercato\b/i,
  /^le\s+notizie\s+(?:di\s+)?calciomercato\b/i,
  /\bnews\s+di\s+oggi\s+in\s+diretta\b/i,
  /\baffari\s+e\s+trattative\s+in\s+diretta\b/i,
];

const OTHER_CLUB_PATTERNS = [
  /\binter\b/i, /\bmilan\b/i, /\bnapoli\b/i, /\broma\b/i, /\blazio\b/i,
  /\bfiorentina\b/i, /\batalanta\b/i, /\bchelsea\b/i, /\barsenal\b/i,
];

const DEFAULT_RADAR = {
  kicker: "Centro di controllo",
  title: "Estate Juve",
  copy: "Quando non c'e una partita, la home deve diventare il punto dove si capisce cosa sta cambiando: chi arriva, chi parte, quali ruoli sono scoperti e quando riparte il calendario.",
  cards: [
    { title: "Mercato", text: "Trattative, fonti e affidabilita prima di pubblicare." },
    { title: "Calendario", text: "Amichevoli, ritiro e prime date ufficiali appena escono." },
    { title: "Rosa", text: "Ruoli scoperti, esuberi e giocatori da rilanciare." },
    { title: "Social", text: "Post e Reel ICV importati automaticamente da Instagram." },
  ],
  watch: [
    { title: "Nuovo ciclo", text: "Che idea tecnica sta nascendo per la stagione 2026/27." },
    { title: "Priorita rosa", text: "Difesa, centrocampo e attacco: cosa manca davvero." },
    { title: "Fonti pulite", text: "Ufficiali e affidabili sopra rumor e aggregatori." },
    { title: "Contenuti ICV", text: "Reel e post recenti pronti da rilanciare sul sito." },
  ],
};

const DEFAULT_GRAPHICS = [];
const GRAPHICS_BUCKET = "graphics";
const COMMUNITY_BUCKET = "community";
const MAX_GRAPHIC_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_COMMUNITY_UPLOAD_BYTES = 6 * 1024 * 1024;
const MAX_GRAPHIC_DATA_URL_LENGTH = 1100 * 1024;

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === "OPTIONS") return new Response(null, { headers: JSON_HEADERS });

  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, "");

  try {
    if (path === 'admin/videos' || path === 'admin/video-file') {
      requireAdmin(request, env);
      if (path === 'admin/videos') return await adminVideos(request, env, sb);
      if (request.method === 'GET') return await videoFile(request, env, sb, true);
      return json({ error: 'Metodo non consentito' }, 405);
    }
    if (path === 'public/videos' && request.method === 'GET') return new Response(JSON.stringify({ videos: hasSupabase(env) ? publicVideos(await readVideos(env, sb)) : [] }), { headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store' } });
    if (path === 'public/video-file' && request.method === 'GET') return await videoFile(request, env, sb);
    if (path === 'admin/match-gallery' || path === 'admin/match-photo') {
      requireAdmin(request, env);
      if (path === 'admin/match-photo' && request.method === 'GET') return await matchPhotoResponse(request, env, sb, true);
      if (path === 'admin/match-gallery') return await adminMatchGallery(request, env, sb);
      return json({ error: 'Metodo non consentito' }, 405);
    }
    if (path === 'public/match-gallery' && request.method === 'GET') return json({ gallery: publicMatchGallery(await readMatchGallery(env, sb)) });
    if (path === 'public/match-photo' && request.method === 'GET') return await matchPhotoResponse(request, env, sb);
    if (path === "public/home") return await publicHome(env, request, context);
    if (path === 'public/standings' && request.method === 'GET') return await standingsResponse(url,env);
    if (path === 'public/season-analytics' && request.method === 'GET') return pitchSeasonResponse(request, env, async () => {
      const response = await standingsResponse(url, env);
      return response.ok ? response.json() : null;
    });
    if (path === 'public/player-season-analytics' && request.method === 'GET') return pitchPlayerSeasonResponse(request, env, async () => {
      const response = await standingsResponse(url, env);
      return response.ok ? response.json() : null;
    });
    if (path === 'public/media' && request.method === 'GET') return await publicMedia(env);
    if (path === "public/conference-thumbnail" && request.method === "GET") return await publicConferenceThumbnail(env, url);
    if (path === "public/instagram-thumbnail" && request.method === "GET") return await publicInstagramThumbnail(env, url);
    if (path === 'public/highlights-thumbnail' && request.method === 'GET') {
      const highlights = publicHighlights(await readHighlightsSetting(env));
      const id = url.searchParams.get('id');
      const archive = highlights ? await getSiteSetting(env, 'match_highlights', []) : [];
      const allowed = highlights && (id === highlights.video_id || Array.isArray(archive) && archive.some(item => publicHighlights(item)?.video_id === id));
      if (!allowed) return json({error:'Anteprima non disponibile'},404);
      return await highlightsThumbnail(id);
    }
    if (path === "public/players") return publicPlayers(env, url);
    if (/^public\/players\/[a-z0-9-]+$/i.test(path)) return publicPlayer(env, path.split("/").pop());
    if (path === "public/match" && request.method === "GET") return publicMatch(env, url);
    if (path === "public/match-analytics" && request.method === "GET") return pitchAnalyticsResponse(request, env, async () => {
      const response = await publicMatch(env, url);
      return response.ok ? response.json() : null;
    });
    if (path === "public/match-content" && request.method === "GET") return publicMatchContent(env, url);
    if (path === "public/search" && request.method === "GET") return publicSearch(env, url);
    if (path === "public/graphics") return publicGraphics(env, url);
    if (path === "public/news") return publicNews(env, url);
    if (path === "world-cup/overview") return worldCupOverview(request, env, context);
    if (path === "world-cup/live") return worldCupLive(request, env);
    if (path === "world-cup/calendar.ics") return worldCupCalendar(request, env);
    if (path === "juventus/calendar.ics") return juventusCalendar(request, env, context);
    if (path === "subscribe") return subscribeWorldCup(request, env);
    if (path === "quiz-result") return sendQuizResult(request, env);
  if (path === "privacy/receipt") return privacyReceipt(request, receipt => sb(env, "/privacy_receipts?on_conflict=id", {
    method: "POST", body: [receipt], prefer: "resolution=ignore-duplicates,return=minimal"
  }));
  if (path === "analytics") return analyticsRoute(request, env, url);
    if (path === "admin/analytics") return adminAnalytics(request, env, url);
    if (path === "community/config") return communityConfig(env);
    if (path === "community/feed" || path.startsWith("community/")) return await communityRoute(request, env, url, path.replace(/^community\/?/, ""));
    if (path === "admin/news") return await adminNews(request, env);
    if (path === "admin/automate") return await adminAutomate(request, env);
    if (path === "cron/autopilot") return cronAutopilot(request, env);
    if (path === "cron/news-batch") return await cronNewsBatch(request, env);
    if (path === "cron/task") return await cronTask(request, env);
    if (path.startsWith("football-data/")) return footballDataProxy(path, url, env);
    return json({ error: "Endpoint non disponibile" }, 404);
  } catch (err) {
    const status = Number(err.status) || 500;
    const payload = { error: err.message || "Errore API", ...(err.details || {}) };
    if (status === 429 && payload.retry_after_seconds) {
      return new Response(JSON.stringify(payload), {
        status,
        headers: { ...JSON_HEADERS, "Retry-After": String(payload.retry_after_seconds) },
      });
    }
    return json(payload, status);
  }
}

export async function onScheduled(context) {
  return runScheduledAutomations({
    env: context.env,
    cron: context.cron || "",
    scheduledTime: context.scheduledTime || Date.now(),
  });
}

export async function scheduled(controller, env, ctx) {
  const promise = runScheduledAutomations({
    env,
    cron: controller && controller.cron || "",
    scheduledTime: controller && controller.scheduledTime || Date.now(),
  });
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(promise);
  return promise;
}

async function cronAutopilot(request, env) {
  const url = new URL(request.url);
  const expected = env.CRON_SECRET || env.ADMIN_TOKEN;
  const token = request.headers.get("X-ICV-Cron-Token") || url.searchParams.get("token") || "";
  if (!expected || token !== expected) return json({ error: "Token cron non valido" }, 401);

  const job = url.searchParams.get("job") || "all";
  return json(await runScheduledAutomations({ env, cron: "manual:" + job, scheduledTime: Date.now(), job, scheduledMatch: url.searchParams.get("scheduled") === "1" }));
}

async function runScheduledAutomations({ env, cron = "", scheduledTime = Date.now(), job = "", scheduledMatch = false }) {
  const tasks = [];
  const normalizedJob = cleanText(job || "").toLowerCase();
  const shouldRunYoutube = youtubeScoutEnabled(env) && (normalizedJob === "all" || normalizedJob === "youtube" || cron === "15 6 * * *");
  const shouldRunMarket = normalizedJob === "all" || normalizedJob === "market";
  const shouldRunMatch = normalizedJob === "match";
  const shouldRunHome = normalizedJob
    ? normalizedJob === "all" || normalizedJob === "home"
    : cron !== "15 6 * * *";

  if (shouldRunMatch) {
    const matchResult = scheduledMatch ? await generateScheduledMatchCenter(env) : await generateMatchCenter(env);
    tasks.push({ type: "match_center", result: matchResult });
    if (!matchResult.skipped) await logRun(env, "match_center", matchResult);
  }

  if (shouldRunHome) {
    tasks.push({ type: "home_autopilot", result: await runHomeAutopilot(env, { includeMarket: false }) });
  }

  if (shouldRunMarket) {
    const marketResult = await runMarketAutomation(env, { sourceLimit: 2, draftLimit: 6 });
    tasks.push({ type: "market", result: marketResult });
    await logRun(env, "market", marketResult);
  }

  if (shouldRunYoutube) {
    tasks.push({ type: "youtube_scout", result: await runYoutubeScoutAutomation(env) });
  }

  const result = {
    ok: tasks.every(task => task.result && task.result.ok !== false),
    cron,
    scheduled_at: new Date(scheduledTime).toISOString(),
    tasks,
    ...(shouldRunMatch && tasks[0]?.result?.next_check_at ? { next_check_at: tasks[0].result.next_check_at } : {}),
  };
  if (!tasks.every(task => task.result?.skipped)) await logRun(env, "scheduled_autopilot", result);
  return result;
}

async function publicHome(env, request, context) {
  if (!hasSupabase(env)) {
    return json({
      news: [],
      market: [],
      matches: [],
      live_desk: [],
      social: [],
      graphics: DEFAULT_GRAPHICS,
      radar: DEFAULT_RADAR,
      auto: {
        enabled: false,
        interval_hours: Math.max(Number(env.HOME_AUTO_INTERVAL_HOURS || 6), 1),
        last_run_at: null,
        status: "missing_supabase",
      },
    });
  }

  // Cache only the public snapshot, before querying or transforming its sources.
  const cache = request?.method === "GET" && typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = cache ? new Request(new URL("/api/cache/public-home-v2", request.url)) : null;
  if (cacheKey) {
    try {
      const cached = await cache.match(cacheKey);
      if (cached) return new Response(cached.body, { headers: { ...JSON_HEADERS, "Cache-Control": "no-store", "X-ICV-Cache": "HIT" } });
    } catch {}
  }
  let readsFailed = false;
  const read = async (operation, fallback) => {
    try { return await operation(); }
    catch { readsFailed = true; return fallback; }
  };
  const [news, market, marketNews, matches, social, auto, radar, conference, highlights] = await Promise.all([
    read(() => sb(env, "/news?visible=eq.true&order=created_at.desc&limit=48"), []),
    read(() => sb(env, "/market_items?order=updated_at.desc&limit=12"), []),
    read(() => sb(env, "/news?visible=eq.true&category=eq.calciomercato&order=created_at.desc&limit=18"), []),
    read(() => readHomeMatchReports(env), []),
    read(() => sb(env, "/social_drafts?platform=eq.instagram&visible=eq.true&post_url=not.is.null&order=published_at.desc.nullslast,created_at.desc&limit=12"), []),
    read(async () => (await sb(env, "/automation_runs?type=eq.home_autopilot&select=created_at&order=created_at.desc&limit=1"))[0] || null, null),
    read(() => getSiteSetting(env, "radar_home", DEFAULT_RADAR), DEFAULT_RADAR),
    read(() => publicConferences(env), null),
    read(() => readHighlightsSetting(env), null),
  ]);
  let allCleanNews = publicNewsRows(news);
  const orderedMatches = orderPublicMatches(matches).slice(0, 12);
  let resolvedMatches = orderedMatches;
  let socialRows = publicSocialRows(social);
  const needsEmergencyData = !allCleanNews.length || !resolvedMatches.length || !socialRows.length;
  if (needsEmergencyData) {
    const emergency = await emergencyPublicHome(env, {
      news: !allCleanNews.length,
      matches: !resolvedMatches.length,
      social: !socialRows.length,
    });
    if (!allCleanNews.length) allCleanNews = publicNewsRows(emergency.news);
    if (!resolvedMatches.length) resolvedMatches = orderPublicMatches(emergency.matches).slice(0, 12);
    if (!socialRows.length) socialRows = publicSocialRows(emergency.social);
  }
  const cleanMarketNews = publicNewsRows(marketNews);
  const cleanMarket = publicMarketRows([
    ...publicMarketFromNews([...allCleanNews, ...cleanMarketNews]),
    ...(market || []),
  ]);
  const aggregatedMarket = aggregateMarketItems(cleanMarket);
  const { news: cleanNews, deskNews } = selectHomeStories(allCleanNews, aggregatedMarket);
  const playerIndex = buildPlayerIndex(aggregatedMarket, cleanNews);
  const linkedNews = cleanNews.map(row => ({ ...row, related_players: playerEntitiesInText([row.title, row.body].join(" "), playerIndex) }));
  const payload = {
    news: linkedNews,
    market: aggregatedMarket,
    matches: resolvedMatches,
    live_desk: buildLiveDeskEntries({ news: deskNews, matches: resolvedMatches.filter(row => !/finished|final|awarded/i.test(row.status)) }, 6),
    social: socialRows.map(({id,hook,caption,post_url,media_type,published_at,created_at,thumbnail_url,media_url}) => ({
      id,hook,caption,post_url,media_type,published_at,created_at,
      cover: Number.isSafeInteger(Number(id)) && Number(id)>0 && instagramThumbnail(thumbnail_url || (media_type !== "video" && media_url))
        ? "/api/public/instagram-thumbnail?id=" + Number(id) : null,
    })),
    featured_conference: conference?.featured || null,
    recent_conferences: conference?.recent || [],
    featured_highlights: publicHighlights(highlights),
    graphics: [],
    radar,
    auto: { enabled: true, interval_hours: Math.max(Number(env.HOME_AUTO_INTERVAL_HOURS || 6), 1), last_run_at: auto && auto.created_at },
  };
  const hasContent = linkedNews.length || aggregatedMarket.length || resolvedMatches.length || payload.social.length || conference?.featured || highlights;
  const response = json(payload);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-ICV-Cache", "MISS");
  if (hasContent && !readsFailed && cacheKey) {
    const stored = response.clone();
    stored.headers.set("Cache-Control", "public, max-age=30");
    try {
      const write = cache.put(cacheKey, stored).catch(() => {});
      if (context && typeof context.waitUntil === "function") context.waitUntil(write);
      else await write;
    } catch {}
  }
  return response;
}

async function readHomeMatchReports(env) {
  const fields = ["id", "match_id", "opponent", "competition", "match_date", "status", "title", "summary", "tactical_key", "created_at", "updated_at"];
  const payloadFields = ["id", "score", "goals", "bookings", "minute", "venue", "matchday", "competition", "icv_manual", "icv_meta"];
  const selection = [...fields, ...payloadFields.map(key => "payload_" + key + ":source_payload->" + key),
    ...["homeTeam", "awayTeam"].flatMap(team => ["name", "formation", "lineup"].map(key => team + "_" + key + ":source_payload->" + team + "->" + key))];
  const rows = await sb(env, "/match_reports?order=match_date.asc&limit=80&select=" + encodeURIComponent(selection.join(",")));
  return rows.map(row => {
    if (row.source_payload) return row;
    const report = Object.fromEntries(fields.map(key => [key, row[key]]));
    const payload = Object.fromEntries(payloadFields.filter(key => row["payload_" + key] != null).map(key => [key, row["payload_" + key]]));
    for (const team of ["homeTeam", "awayTeam"]) payload[team] = Object.fromEntries(["name", "formation", "lineup"].map(key => [key, row[team + "_" + key]]));
    return { ...report, source_payload: payload };
  });
}

async function emergencyPublicHome(env, requested) {
  const tasks = await Promise.all([
    requested.news ? emergencyOfficialNews() : [],
    requested.matches ? emergencyMatchReports(env) : [],
    requested.social ? emergencyInstagramRows(env) : [],
  ]);
  return { news: tasks[0], matches: tasks[1], social: tasks[2] };
}

async function emergencyOfficialNews() {
  const source = DEFAULT_SOURCES.find(item => item.reliability === "official" && isNewsRssSource(item.url));
  if (!source) return [];
  try {
    const xml = await emergencyFetchText(source.url);
    return parseRss(xml).slice(0, 24).map(item => {
      const normalized = normalizeGoogleTitle(item.title);
      const title = normalized.title;
      const sourceName = normalized.source || item.source || source.name;
      const body = cleanNewsDescription(item.description || title, sourceName, title).slice(0, 500);
      if (newsItemRejectionReason(item, title, body, source, sourceName)) return null;
      return {
        id: "emergency-" + canonicalNewsTitle(title),
        title,
        body,
        category: source.category || inferCategory(title),
        urgency: inferUrgency(title, body, source.category, "official"),
        source: sourceName,
        source_url: item.link || source.url,
        reliability: "official",
        editorial_status: "verified",
        visible: true,
        created_at: item.pubDate || null,
      };
    }).filter(Boolean);
  } catch {
    return [];
  }
}

async function emergencyMatchReports(env) {
  if (!env.FOOTBALL_DATA_KEY) return [];
  const now = new Date();
  const dateFrom = isoDateOffset(now, -3);
  const dateTo = isoDateOffset(now, 60);
  const sourceUrl = "https://api.football-data.org/v4/teams/109/matches?dateFrom=" + dateFrom + "&dateTo=" + dateTo + "&limit=30";
  try {
    const data = await emergencyFetchJson(sourceUrl, {
      "X-Auth-Token": env.FOOTBALL_DATA_KEY,
      "X-Unfold-Lineups": "true",
      "X-Unfold-Bookings": "true",
      "X-Unfold-Subs": "true",
      "X-Unfold-Goals": "true",
    });
    return (data.matches || []).map(match => matchReportFromFootballData(match, { sourceUrl })).filter(Boolean);
  } catch {
    return [];
  }
}

async function emergencyInstagramRows(env) {
  if (!env.IG_ACCESS_TOKEN) return [];
  const fields = "id,caption,media_type,media_url,permalink,timestamp,thumbnail_url";
  try {
    const { token } = await instagramAccess(env).catch(() => ({ token: env.IG_ACCESS_TOKEN }));
    const url = "https://graph.instagram.com/me/media?fields=" + encodeURIComponent(fields) + "&limit=25&access_token=" + encodeURIComponent(token);
    const data = await emergencyFetchJson(url, { "User-Agent": "ICV Scout/1.0" });
    return (Array.isArray(data.data) ? data.data : []).filter(item => item.permalink).map(item => ({
      id: "emergency-instagram-" + item.id,
      platform: "instagram",
      hook: hookFromCaption(item.caption) || labelInstagramMedia(item.media_type),
      caption: item.caption || "",
      card_text: item.caption || labelInstagramMedia(item.media_type),
      post_url: item.permalink,
      media_type: String(item.media_type || "post").toLowerCase(),
      instagram_id: item.id,
      media_url: item.media_url || item.thumbnail_url || "",
      thumbnail_url: item.thumbnail_url || item.media_url || "",
      published_at: item.timestamp || null,
      status: "published",
      visible: true,
    }));
  } catch {
    return [];
  }
}

async function emergencyFetchText(url, headers = {}) {
  const response = await emergencyFetch(url, headers);
  return response.text();
}

async function emergencyFetchJson(url, headers = {}) {
  const response = await emergencyFetch(url, headers);
  return response.json();
}

async function emergencyFetch(url, headers) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url, { headers: { ...fetchHeadersForUrl(url), ...headers }, signal: controller.signal });
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

async function readHighlightsSetting(env) {
  if (!hasSupabase(env)) return {mode:'off'};
  // A failed read must not revive a hidden video; only an absent setting uses the initial selection.
  const rows = await sb(env, '/site_settings?key=eq.featured_highlights&select=value&limit=1');
  return highlightsSetting(rows.length ? rows[0].value : DEFAULT_HIGHLIGHTS);
}

async function conferenceRows(env, setting) {
  const query = setting.mode === 'manual' && setting.post_id
    ? '/social_drafts?id=eq.' + setting.post_id + '&limit=1'
    : '/social_drafts?platform=eq.instagram&media_type=eq.video&visible=eq.true&status=eq.published&order=published_at.desc.nullslast&limit=100';
  return sb(env, query);
}

async function featuredConference(env) {
  const setting = conferenceSetting(await getSiteSetting(env,'featured_conference',{}));
  if (setting.mode === 'off') return null;
  return chooseConference(await conferenceRows(env,setting),setting);
}

async function publicConferences(env) {
  const setting = conferenceSetting(await getSiteSetting(env,'featured_conference',{}));
  if (setting.mode === 'off') return {featured:null,recent:[]};
  const rows = await conferenceRows(env,{mode:'auto'});
  if (setting.mode === 'manual' && !rows.some(row=>Number(row.id)===setting.post_id)) {
    rows.push(...await conferenceRows(env,setting));
  }
  return conferenceCollection(rows,setting);
}

async function publicMedia(env) {
  if (!hasSupabase(env)) return json({conferences:[],albums:[]});
  const [rows,setting,gallery] = await Promise.all([
    conferenceRows(env,{mode:'auto'}),
    getSiteSetting(env,'featured_conference',{}),
    readMatchGallery(env,sb),
  ]);
  return json({conferences:conferenceArchive(rows,setting),albums:publicMatchAlbums(gallery),videos:publicVideos(await readVideos(env,sb))});
}

async function publicConferenceThumbnail(env, url) {
  const id = Number(url.searchParams.get('id'));
  if (!hasSupabase(env) || !Number.isSafeInteger(id) || id<=0) return json({error:'Anteprima non disponibile'},404);
  const collection = await publicConferences(env);
  if (![collection.featured,...collection.recent].some(item=>item && Number(item.id)===id)) {
    const setting = await getSiteSetting(env,'featured_conference',{});
    const archived = await sb(env,'/social_drafts?id=eq.'+id+'&limit=1');
    if (!conferenceArchive(archived,setting).length) return json({error:'Anteprima non disponibile'},404);
  }
  const rows = await sb(env,'/social_drafts?id=eq.'+id+'&select=thumbnail_url&limit=1');
  return serveInstagramThumbnail(rows[0]?.thumbnail_url);
}

async function publicInstagramThumbnail(env, url) {
  const id = Number(url.searchParams.get("id"));
  if (!hasSupabase(env) || !Number.isSafeInteger(id) || id <= 0) return json({error:"Anteprima non disponibile"},404);
  const [row] = await sb(env, "/social_drafts?id=eq."+id+"&platform=eq.instagram&visible=eq.true&status=eq.published&select=post_url,media_type,thumbnail_url,media_url&limit=1");
  if (!row || !/^https:\/\/(?:www\.)?instagram\.com\/(?:p|reel)\//i.test(row.post_url)) return json({error:"Anteprima non disponibile"},404);
  return serveInstagramThumbnail(row.thumbnail_url || (row.media_type !== "video" && row.media_url));
}

async function serveInstagramThumbnail(value) {
  const source = instagramThumbnail(value);
  if (!source) return json({error:'Anteprima non disponibile'},404);
  const response = await fetch(source,{redirect:'manual',signal:AbortSignal.timeout(8000)});
  const type = response.headers.get('content-type')?.split(';')[0];
  if (!response.ok || !['image/jpeg','image/png','image/webp'].includes(type)) return json({error:'Anteprima non disponibile'},502);
  const limit = 4*1024*1024;
  if (Number(response.headers.get('content-length'))>limit) {await response.body?.cancel();return json({error:'Anteprima troppo grande'},502);}
  const reader=response.body.getReader();let size=0;const chunks=[];
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();return json({error:'Anteprima troppo grande'},502);}chunks.push(value);}
  const image=new Uint8Array(size);let offset=0;for(const chunk of chunks){image.set(chunk,offset);offset+=chunk.byteLength;}
  return new Response(image,{headers:{'Content-Type':type,'Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
}

function orderPublicMatches(rows, options = {}) {
  const now = new Date(options.now || Date.now()).getTime();
  const liveStatuses = new Set(["live", "in_play", "paused", "halftime"]);
  const finishedStatuses = new Set(["finished", "cancelled", "postponed"]);
  return (Array.isArray(rows) ? rows : [])
    .map(row => {
      if (!row) return row;
      const payload = matchSourcePayload(row.source_payload);
      const corrected = correctScheduledJuventusMatch({ ...payload, utcDate: row.match_date, status: row.status });
      return corrected.utcDate === row.match_date ? row : {
        ...row, match_date: corrected.utcDate,
        source_payload: { ...payload, utcDate: corrected.utcDate, icv_schedule_updated_at: corrected.icv_schedule_updated_at },
      };
    })
    .filter(row => row && row.match_date && Number.isFinite(new Date(row.match_date).getTime()))
    .map((row, index) => {
      const matchTime = new Date(row.match_date).getTime();
      const status = cleanText(row.status).toLowerCase();
      const isLive = liveStatuses.has(status);
      const isUpcoming = !isLive && !finishedStatuses.has(status) && matchTime >= now;
      return { row, index, matchTime, group: isLive ? 0 : isUpcoming ? 1 : 2 };
    })
    .sort((a, b) => {
      if (a.group !== b.group) return a.group - b.group;
      if (a.group === 2) return b.matchTime - a.matchTime || a.index - b.index;
      return a.matchTime - b.matchTime || a.index - b.index;
    })
    .map(item => item.row);
}

async function publicPlayers(env, url) {
  const query = cleanText(url.searchParams.get("q") || "").toLowerCase();
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 40), 1), 80);
  const rows = await publicPlayerIndexData(env);
  return json(rows.filter(row => !query || normalizeEntityText([row.name, ...(row.aliases || [])].join(" ")).includes(normalizeEntityText(query))).slice(0, limit));
}

async function publicPlayer(env, slug) {
  if (!hasSupabase(env)) return json({ error: "Profilo giocatore non disponibile" }, 404);
  const [index, newsRows, posts] = await Promise.all([
    publicPlayerIndexData(env),
    sb(env, "/news?visible=eq.true&order=created_at.desc&limit=160"),
    safeAdminRead(() => sb(env, "/community_posts?status=eq.published&select=id,body,category,created_at,author:community_profiles!community_posts_user_id_fkey(username,display_name,avatar_url,quiz_badge)&order=created_at.desc&limit=120"), []),
  ]);
  const player = index.find(row => row.slug === cleanText(slug).toLowerCase());
  if (!player) return json({ error: "Giocatore non trovato" }, 404);
  const news = publicNewsRows(newsRows).filter(row => playerEntityMatches([row.title, row.body].join(" "), player)).slice(0, 12);
  const discussions = posts.filter(row => playerEntityMatches(row.body, player)).slice(0, 12);
  const related = index.filter(row => row.slug !== player.slug && news.some(item => playerEntityMatches([item.title, item.body].join(" "), row))).slice(0, 6);
  return json({
    player: { ...player, updated_at: newestEntityDate(player.market, news, discussions) },
    market: player.market || [],
    news,
    discussions,
    related,
    counts: { market: (player.market || []).length, news: news.length, discussions: discussions.length },
  });
}

async function publicPlayerIndexData(env) {
  if (!hasSupabase(env)) return [];
  const [market, marketNews, news] = await Promise.all([
    sb(env, "/market_items?order=updated_at.desc&limit=80"),
    sb(env, "/news?visible=eq.true&category=eq.calciomercato&order=created_at.desc&limit=80"),
    sb(env, "/news?visible=eq.true&order=created_at.desc&limit=120"),
  ]);
  const cleanNews = publicNewsRows(news);
  const marketRows = aggregateMarketItems(publicMarketRows([
    ...publicMarketFromNews([...cleanNews, ...publicNewsRows(marketNews)]),
    ...(market || []),
  ]));
  return buildPlayerIndex(marketRows, cleanNews);
}

async function publicGraphics(env, url) {
  if (!hasSupabase(env)) return json(DEFAULT_GRAPHICS);
  const graphics = publicGraphicsRows(await getSiteSetting(env, "graphics_gallery", DEFAULT_GRAPHICS));
  const id = cleanText(url.searchParams.get("id") || "");

  if (id && url.searchParams.get("image") === "1") {
    const graphic = graphics.find(item => item.id === id);
    if (!graphic) return json({ error: "Grafica non trovata" }, 404);
    return publicGraphicImage(graphic);
  }

  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || graphics.length), 1), 48);
  const rows = graphics.slice(0, limit);
  if (url.searchParams.get("meta") === "1") {
    return json(rows.map(item => publicGraphicMetadata(item)));
  }
  return json(rows);
}

function publicMarketFromNews(rows) {
  return (rows || []).filter(isMarketRelevantNewsRow).slice(0, 24).map(row => ({
    player_name: extractPlayer(cleanText(row.title || "")) || "Mercato Juve",
    status: cleanText(row.editorial_status || statusFromReliability(row.reliability)),
    category: "calciomercato",
    source_name: cleanText(row.source || "ICV"),
    source_url: row.source_url,
    reliability: row.reliability || "trusted",
    note: cleanText(row.title),
    updated_at: row.created_at,
  }));
}

function isMarketRelevantNewsRow(row) {
  const text = normalizeTopicKey([row && row.title, row && row.body].join(" "));
  const source = normalizeTopicKey(row && row.source);
  const juventusContext = /\bjuve(?:ntus)?\b|bianconer/.test(text) || /juventus/.test(source);
  if (!juventusContext) return false;
  if (/mai incontrato|non rincorro nessuno|nessun contatto|non interessa|mercato i direttori sono/.test(text)) return false;
  return /calciomercato|mercato|cessione|cedut|prestito|trasfer|accordo|offerta|trattativa|contatti|rinnovo|ai saluti|saluta|nuovo giocatore|ufficiale/.test(text);
}

async function runHomeAutopilot(env, options = {}) {
  if (!hasSupabase(env)) return { ok: false, error: "Configura Supabase per Home Autopilot" };
  const includeMarket = options.includeMarket !== false;
  const intervalHours = Math.max(Number(env.HOME_AUTO_INTERVAL_HOURS || 6), 1);
  const latest = await latestAutomationRun(env, "home_autopilot");
  if (!options.force && latest && Date.now() - new Date(latest.created_at).getTime() < intervalHours * 3600000) {
    return { ok: true, skipped: true, reason: "interval_not_elapsed", interval_hours: intervalHours, last_run_at: latest.created_at };
  }

  const result = { ok: true, interval_hours: intervalHours, tasks: [] };

  if (env.IG_ACCESS_TOKEN) {
    try {
      const instagramResult = await isolatedAutomation(env, "instagram_import");
      result.tasks.push({ type: "instagram_import", result: instagramResult });
    } catch (err) {
      const instagramFailure = automationFailure(err, "Errore Instagram");
      result.ok = false;
      result.tasks.push({ type: "instagram_import", error: instagramFailure.error });
      await logRun(env, "instagram_import", instagramFailure);
    }
  }

  try {
    const newsResult = await isolatedAutomation(env, "fetch_news");
    result.tasks.push({ type: "news", result: newsResult });

    if (includeMarket) {
      const marketResult = await isolatedAutomation(env, "market");
      result.tasks.push({ type: "market", result: marketResult });
    }
  } catch (err) {
    result.ok = false;
    result.tasks.push({ type: "news_market", error: err.message || "Errore news/mercato" });
    await logRun(env, "news", automationFailure(err, "Errore news/mercato"));
  }

  if (env.FOOTBALL_DATA_KEY) {
    try {
      const matchResult = await isolatedAutomation(env, "match_center");
      result.tasks.push({ type: "match_center", result: matchResult });
    } catch (err) {
      result.tasks.push({ type: "match_center", error: err.message || "Errore Match Center" });
      await logRun(env, "match_center", automationFailure(err, "Errore Match Center"));
    }
  }

  await logRun(env, "home_autopilot", result);
  return result;
}

async function latestAutomationRun(env, type) {
  try {
    const rows = await sb(env, "/automation_runs?type=eq." + encodeURIComponent(type) + "&order=created_at.desc&limit=1");
    return rows[0] || null;
  } catch {
    return null;
  }
}

async function publicNews(env, url) {
  const limit = Math.min(Number(url.searchParams.get("limit") || 12), 30);
  if (!hasSupabase(env)) return json([]);
  try {
    const rows = await sb(env, "/news?visible=eq.true&order=created_at.desc&limit=" + Math.max(limit, 30));
    return json(publicNewsRows(rows).slice(0, limit));
  } catch {
    return json([]);
  }
}

async function publicMatchContent(env, url) {
  const response = await publicMatch(env, url, true);
  if (!response.ok) return response;
  const match = await response.json();
  const results = await Promise.allSettled([
    publicMedia(env).then(response => response.json()),
    readHighlightsSetting(env),
    hasSupabase(env) ? sb(env, '/match_reports?status=in.(finished,FINISHED,awarded,AWARDED)&order=match_date.desc&limit=1') : Promise.resolve([]),
    hasSupabase(env) ? getSiteSetting(env, 'match_highlights', []) : Promise.resolve([]),
  ]);
  const media = results[0].status === 'fulfilled' ? results[0].value : { albums: [], conferences: [] };
  const highlights = results[1].status === 'fulfilled' ? publicHighlights(results[1].value) : null;
  const latest = results[2].status === 'fulfilled' ? results[2].value[0] : null;
  const setting = results[1].status === 'fulfilled' ? results[1].value : null;
  const currentHighlights = highlights && (setting.match_id ? String(setting.match_id) === String(match.match_id)
    : namesMatch(highlights.title, match) && (setting.match_date ? setting.match_date === matchDay(match.date) : String(latest?.match_id || '') === String(match.match_id)));
  const archive = results[3].status === 'fulfilled' && Array.isArray(results[3].value) ? results[3].value : [];
  const archivedHighlights = setting?.mode === 'manual' ? archive.find(item => String(item.match_id) === String(match.match_id)) : null;
  return json({
    highlights: currentHighlights ? highlights : publicHighlights(archivedHighlights),
    conferences: (media.conferences || []).filter(item => belongsToMatch(item, match, 'conference')),
    albums: (media.albums || []).filter(item => belongsToMatch(item, match, 'album')),
    community_key: match.community_key || '',
    partial: !hasSupabase(env) || results.some(result => result.status === 'rejected'),
  });
}

async function publicMatch(env, url, skipEnrichment = false) {
  const matchId = cleanText(url.searchParams.get("match_id") || "");
  const dateValue = cleanText(url.searchParams.get("date") || "");
  if (!matchId && !Number.isFinite(Date.parse(dateValue))) return json({ error: "Partita non valida" }, 400);
  let rows = [];
  if (hasSupabase(env) && matchId) {
    rows = await safeAdminRead(() => sb(env, "/match_reports?match_id=eq." + encodeURIComponent(matchId) + "&limit=1"), []);
  } else if (hasSupabase(env)) {
    const date = new Date(dateValue);
    const start = new Date(date); start.setUTCHours(0, 0, 0, 0);
    const end = new Date(date); end.setUTCHours(23, 59, 59, 999);
    rows = await safeAdminRead(() => sb(env, "/match_reports?match_date=gte." + encodeURIComponent(start.toISOString()) + "&match_date=lte." + encodeURIComponent(end.toISOString()) + "&limit=20"), []);
    const homeQuery = normalizeEntityText(url.searchParams.get("home") || "");
    const awayQuery = normalizeEntityText(url.searchParams.get("away") || "");
    if (homeQuery || awayQuery) rows = rows.filter(row => {
      const payload = matchSourcePayload(row.source_payload);
      return (!homeQuery || normalizeEntityText(payload.homeTeam?.name || "").includes(homeQuery))
        && (!awayQuery || normalizeEntityText(payload.awayTeam?.name || "").includes(awayQuery));
    });
    rows.sort((a, b) => Math.abs(new Date(a.match_date).getTime() - date.getTime()) - Math.abs(new Date(b.match_date).getTime() - date.getTime()));
  }
  const verifiedId = matchId || verifiedMatchIdByFixture(dateValue, url.searchParams.get("home"), url.searchParams.get("away"));
  const verifiedFallback = VERIFIED_PUBLIC_MATCH_DETAILS[verifiedId]?.fallback;
  const usingVerifiedFallback = !rows.length && !!verifiedFallback;
  if (usingVerifiedFallback) rows = [{ match_id: verifiedId, ...verifiedFallback }];
  if (!rows.length && !skipEnrichment && env.FOOTBALL_DATA_KEY) {
    try {
      const headers = { "X-Auth-Token": env.FOOTBALL_DATA_KEY, "X-Unfold-Lineups": "true", "X-Unfold-Bookings": "true", "X-Unfold-Goals": "true" };
      let candidate = null;
      if (matchId && /^\d+$/.test(matchId)) {
        candidate = await fetchJson("https://api.football-data.org/v4/matches/" + encodeURIComponent(matchId), headers);
      } else {
        const day = new Date(dateValue).toISOString().slice(0, 10);
        const data = await fetchJson("https://api.football-data.org/v4/teams/109/matches?dateFrom=" + day + "&dateTo=" + day, headers);
        const homeQuery = normalizeEntityText(url.searchParams.get("home") || "");
        const awayQuery = normalizeEntityText(url.searchParams.get("away") || "");
        candidate = (data.matches || []).find(item => {
          const home = normalizeEntityText(item.homeTeam?.name || ""), away = normalizeEntityText(item.awayTeam?.name || "");
          return (!homeQuery || home.includes(homeQuery)) && (!awayQuery || away.includes(awayQuery));
        }) || null;
      }
      const report = matchReportFromFootballData(correctScheduledJuventusMatch(candidate), { sourceUrl: "https://api.football-data.org/v4/teams/109/matches" });
      if (report) rows = [report];
    } catch {
      // The match archive remains authoritative when the upstream provider is unavailable.
    }
  }
  if (!rows.length) {
    const fixture = scheduledJuventusFixture(dateValue, url.searchParams.get("home"), url.searchParams.get("away"));
    if (fixture && Date.parse(fixture.date) > Date.now()) return json(fixture);
    return json({ error: "Dettaglio partita non trovato" }, 404);
  }
  let row = rows[0];
  const storedPayload = matchSourcePayload(row.source_payload);
  const storedStatus = cleanText(storedPayload.icv_manual?.status || row.status || storedPayload.status || "").toLowerCase();
  const needsDetails = !Array.isArray(storedPayload.goals) || !storedPayload.goals.length
    || !Array.isArray(storedPayload.homeTeam?.lineup) || !storedPayload.homeTeam.lineup.length
    || !Array.isArray(storedPayload.awayTeam?.lineup) || !storedPayload.awayTeam.lineup.length;
  if (!skipEnrichment && !usingVerifiedFallback && env.FOOTBALL_DATA_KEY && /^\d+$/.test(String(row.match_id || ""))
      && footballDataMatchStatus(storedStatus) === "finished" && needsDetails) {
    try {
      const id = encodeURIComponent(String(row.match_id));
      const detailUrl = "https://api.football-data.org/v4/matches/" + id;
      const detail = await fetchJson(detailUrl, {
        "X-Auth-Token": env.FOOTBALL_DATA_KEY,
        "X-Unfold-Lineups": "true",
        "X-Unfold-Bookings": "true",
        "X-Unfold-Goals": "true",
      });
      const detailedReport = matchReportFromFootballData(detail, { sourceUrl: detailUrl });
      if (detailedReport) {
        const detailedPayload = matchSourcePayload(detailedReport.source_payload);
        row = {
          ...row,
          source_payload: {
            ...storedPayload,
            ...detailedPayload,
            homeTeam: { ...storedPayload.homeTeam, ...detailedPayload.homeTeam,
              lineup: storedPayload.homeTeam?.lineup?.length ? storedPayload.homeTeam.lineup : detailedPayload.homeTeam?.lineup || [],
              formation: storedPayload.homeTeam?.formation || detailedPayload.homeTeam?.formation || "" },
            awayTeam: { ...storedPayload.awayTeam, ...detailedPayload.awayTeam,
              lineup: storedPayload.awayTeam?.lineup?.length ? storedPayload.awayTeam.lineup : detailedPayload.awayTeam?.lineup || [],
              formation: storedPayload.awayTeam?.formation || detailedPayload.awayTeam?.formation || "" },
            goals: storedPayload.goals?.length ? storedPayload.goals : detailedPayload.goals || [],
            bookings: storedPayload.bookings?.length ? storedPayload.bookings : detailedPayload.bookings || [],
            icv_manual: storedPayload.icv_manual,
            icv_meta: { ...detailedPayload.icv_meta, ...storedPayload.icv_meta,
              source_url: detailUrl, provider: "football-data.org", fetched_at: detailedPayload.icv_meta?.fetched_at },
          },
        };
      }
    } catch {
      // Keep the stored result available if the provider cannot supply the full report.
    }
  }
  row = applyVerifiedMatchDetails(row, verifiedId);
  const payload = matchSourcePayload(row.source_payload);
  const manual = payload.icv_manual && payload.icv_manual.active !== false ? payload.icv_manual : {};
  const score = payload.score?.fullTime || payload.score?.regularTime || {};
  const scheduledFixture = scheduledJuventusFixture(row.match_date || payload.utcDate, payload.homeTeam?.name, payload.awayTeam?.name);
  const status = cleanText(manual.status || row.status || payload.status || "scheduled").toLowerCase();
  return json({
    match_id: String(row.match_id || payload.id || ""),
    community_key: communityMatchKey(row),
    date: scheduledFixture && ["scheduled", "timed", "pre_match"].includes(status) ? scheduledFixture.date : row.match_date || payload.utcDate || null,
    status,
    competition: cleanText(row.competition || payload.competition?.name || "Match Center"),
    matchday: payload.matchday || null,
    roundLabel: cleanText(payload.icv_meta?.round_label || scheduledFixture?.roundLabel || ""),
    broadcaster: cleanText(payload.icv_meta?.broadcaster || scheduledFixture?.broadcaster || ""),
    home: cleanText(payload.homeTeam?.name || "Juventus"),
    away: cleanText(payload.awayTeam?.name || ""),
    homeScore: manual.home_score ?? score.home ?? null,
    awayScore: manual.away_score ?? score.away ?? null,
    venue: cleanText(payload.venue || scheduledFixture?.venue || ""),
    scorers: cleanText(manual.scorers || (Array.isArray(payload.goals) ? payload.goals.map(goal => {
      const name = cleanText(goal.scorer?.name || "");
      if (!name) return "";
      const minute = goal.minute == null ? "" : " " + goal.minute + (goal.injuryTime ? "+" + goal.injuryTime : "") + "'";
      const type = goal.type === "OWN_GOAL" ? " (aut.)" : goal.type === "PENALTY" ? " (rig.)" : "";
      return name + minute + type;
    }).filter(Boolean).join(" · ") : "") || ""),
    goals: Array.isArray(payload.goals) ? payload.goals.map(goal => ({
      minute: goal.minute ?? null,
      injuryTime: goal.injuryTime ?? null,
      player: cleanText(goal.scorer?.name || ""),
      team: cleanText(goal.team?.name || ""),
      type: cleanText(goal.type || "REGULAR"),
    })) : [],
    bookings: Array.isArray(payload.bookings) ? payload.bookings.map(item => ({
      minute: item.minute ?? null,
      player: cleanText(item.player?.name || ""),
      card: cleanText(item.card || "YELLOW_CARD"),
      team: cleanText(item.team?.name || ""),
    })) : [],
    substitutions: Array.isArray(payload.icv_verified_details?.substitutions) ? payload.icv_verified_details.substitutions : [],
    homeFormation: cleanText(payload.homeTeam?.formation || ""),
    awayFormation: cleanText(payload.awayTeam?.formation || ""),
    homeLineup: Array.isArray(payload.homeTeam?.lineup) ? payload.homeTeam.lineup.map(player => ({ name: cleanText(player.name || ""), position: cleanText(player.position || "") })) : [],
    awayLineup: Array.isArray(payload.awayTeam?.lineup) ? payload.awayTeam.lineup.map(player => ({ name: cleanText(player.name || ""), position: cleanText(player.position || "") })) : [],
    source: cleanText(payload.icv_meta?.provider || "football-data.org"),
    sourceUrl: publicSearchHref(payload.icv_meta?.source_url || "", ""),
    updatedAt: manual.updated_at || payload.icv_meta?.fetched_at || row.updated_at || null,
    mvp: cleanText(manual.mvp || ""),
  });
}

function verifiedFinal(date, competition, matchday, home, away, homeScore, awayScore, venue, sourcePath, goals, homeLineup, awayLineup) {
  return {
    sourceUrl: "https://www.juventus.com/it/news/articoli/" + sourcePath,
    fallback: {
      match_date: date, status: "finished", competition,
      source_payload: {
        homeTeam: { name: home }, awayTeam: { name: away },
        score: { fullTime: { home: homeScore, away: awayScore } }, matchday, venue,
      },
    },
    goals: goals.map(([minute, name, side, injuryTime, type = "REGULAR"]) => ({
      minute, injuryTime, scorer: { name }, team: { name: side === "home" ? home : away }, type,
    })),
    homeLineup: homeLineup.map(name => ({ name })),
    awayLineup: awayLineup.map(name => ({ name })),
  };
}

const VERIFIED_PUBLIC_MATCH_DETAILS = {
  "558481": { ...verifiedFinal("2026-12-19T19:45:00Z", "Serie A", 16, "AS Roma", "Juventus FC", 0, 3,
    "Stadio Olimpico · Roma", "serie-a-roma-juventus-il-tabellino-x7421", [
      [18, "Kolo Muani", "away"], [42, "Woltemade", "away", null, "PENALTY"], [79, "Conceição", "away"],
    ], ["Svilar", "Balerdi", "Ndicka", "Hermoso", "Lulli", "De Roon", "Cristante", "Rensch", "Soulé", "Dybala", "Malen"],
    ["Vicario", "Kalulu", "Bremer", "Lucumí", "Çelik", "McKennie", "Koopmeiners", "Cambiaso", "Nico González", "Woltemade", "Kolo Muani"]),
    updatedAt: "2026-12-19T21:39:04.724Z",
  },
  "558496": { ...verifiedFinal("2026-12-14T19:45:00Z", "Serie A", 15, "Juventus FC", "AC Monza", 1, 2,
    "Allianz Stadium · Torino", "serie-a-juventus-monza-il-tabellino", [
      [35, "Woltemade", "home"], [77, "Touré", "away"], [87, "Gatti", "away", null, "OWN_GOAL"],
    ], ["Vicario", "Kalulu", "Bremer", "Lucumí", "Çelik", "McKennie", "Koopmeiners", "Cambiaso", "Conceição", "Alajbegović", "Woltemade"],
    ["Thiam", "Kouadio", "Ziółkowski", "Carboni", "Touré", "Colombo", "Pessina", "Mangas", "Mota", "Robinson", "Varela"]),
    updatedAt: "2026-12-14T21:42:44.178Z",
  },
  "558500": { ...verifiedFinal("2026-12-06T17:00:00Z", "Serie A", 14, "Juventus FC", "Udinese", 4, 0,
    "Allianz Stadium · Torino", "serie-a-juventus-udinese-il-tabellino-x0316", [
      [17, "Kabasele", "home", null, "OWN_GOAL"], [51, "Woltemade", "home"],
      [77, "Alajbegović", "home"], [80, "Boga", "home"],
    ], ["Vicario", "Kalulu", "Bremer", "Kelly", "Çelik", "Koopmeiners", "McKennie", "Conceição", "Alajbegović", "Cambiaso", "Woltemade"],
    ["Okoye", "Abankwah", "Kabasele", "Solet", "Vojvoda", "Zarraga", "Karlstrom", "Kamara", "Lovric", "Ekkelenkamp", "Zaniolo"]),
    updatedAt: "2026-12-06T20:03:05Z",
  },
  "ci-20261203": {
    source: "Sky Sport",
    sourceUrl: "https://sport.sky.it/calcio/coppa-italia/partite/2026/ottavi/juventus-sassuolo",
    updatedAt: "2026-12-04T00:04:31Z",
    fallback: {
      match_date: "2026-12-03T20:00:00Z", status: "finished", competition: "Coppa Italia",
      source_payload: {
        homeTeam: { name: "Juventus" }, awayTeam: { name: "Sassuolo" },
        score: { fullTime: { home: 2, away: 1 } }, venue: "Allianz Stadium · Torino",
      },
    },
    goals: [
      [11, "Douglas Luiz", "Juventus", "REGULAR"],
      [21, "Cabal", "Sassuolo", "OWN_GOAL"],
      [43, "Kolo Muani", "Juventus", "PENALTY"],
    ].map(([minute, name, team, type]) => ({ minute, scorer: { name }, team: { name: team }, type })),
  },
  "558511": { ...verifiedFinal("2026-11-29T19:45:00Z", "Serie A", 13, "Como 1907", "Juventus FC", 3, 0,
    "Stadio Giuseppe Sinigaglia · Como", "serie-a-como-juventus-il-tabellino", [
      [45, "Nico Paz", "home", 1], [63, "Douvikas", "home"], [80, "Douvikas", "home"],
    ], ["Butez", "Couto", "Ramon", "Chalobah", "Valle", "Milla", "Perrone", "Da Cunha", "Nico Paz", "Baturina", "Douvikas"],
    ["Vicario", "Kalulu", "Bremer", "Lucumí", "Çelik", "McKennie", "Sarr", "Koopmeiners", "Cambiaso", "Kolo Muani", "Woltemade"]),
    updatedAt: "2026-11-29T21:40:47.760Z",
  },
  "558552": verifiedFinal("2026-10-28T19:45:00Z", "Serie A", 9, "Genoa CFC", "Juventus FC", 2, 0,
    "Stadio Luigi Ferraris · Genova", "serie-a-genoa-juventus-il-tabellino", [
      [12, "Ehizibue", "home"], [28, "Baldanzi", "home"],
    ], ["Bijlow", "Marcandalli", "Ostigard", "Vasquez", "Ehizibue", "Frendrup", "Amorim", "Ellertsson", "Baldanzi", "Vitinha", "Osmajic"],
    ["Vicario", "Gatti", "Bremer", "Lucumi", "Kalulu", "McKennie", "Douglas Luiz", "Sarr", "Cambiaso", "Kolo Muani", "Alajbegovic"]),
  "558547": verifiedFinal("2026-11-01T19:45:00Z", "Serie A", 10, "Juventus FC", "SSC Napoli", 2, 0,
    "Allianz Stadium · Torino", "serie-a-juventus-napoli-il-tabellino-x1174", [
      [70, "Alajbegovic", "home"], [87, "Boga", "home"],
    ], ["Vicario", "Kalulu", "Bremer", "Lucumi", "Cabal", "Douglas Luiz", "Koopmeiners", "McKennie", "Alajbegovic", "Woltemade", "Kolo Muani"],
    ["Meret", "Di Lorenzo", "Marianucci", "Marin", "Olivera", "Anguissa", "De Bruyne", "McTominay", "Politano", "Lucca", "Lang"]),
  "uel-az-20261105": verifiedFinal("2026-11-05T20:00:00Z", "Europa League", 4, "AZ Alkmaar", "Juventus FC", 1, 2,
    "AFAS Stadion · Alkmaar", "uefa-europa-league-az-alkmaar-juventus-il-tabellino", [
      [19, "Koopmeiners", "away"], [37, "Kolo Muani", "away"], [88, "Meerdink", "home"],
    ], ["De Busser", "Kasius", "Goes", "Schouten", "de Wilt", "Kwakman", "Byskov", "Koopmeiners", "Stengs", "Meerdink", "Daal"],
    ["Vicario", "Gatti", "Lucumi", "Kelly", "Kalulu", "Sarr", "Koopmeiners", "Cambiaso", "Alajbegovic", "Woltemade", "Kolo Muani"]),
  "558529": verifiedFinal("2026-11-08T19:45:00Z", "Serie A", 11, "ACF Fiorentina", "Juventus FC", 2, 2,
    "Stadio Artemio Franchi · Firenze", "serie-a-fiorentina-juventus-il-tabellino-x1037", [
      [4, "Pellegrino", "home"], [32, "Woltemade", "away"], [54, "Njie", "home"], [66, "Bremer", "away"],
    ], ["De Gea", "Jimenez", "Dragusin", "Viery", "Joao Mario", "Ndour", "Oulai", "Goncalves", "Mastantuono", "Pellegrino", "Njie"],
    ["Vicario", "Kalulu", "Bremer", "Lucumi", "Cabal", "Douglas Luiz", "Koopmeiners", "McKennie", "Woltemade", "Boga", "Kolo Muani"]),
  "uel-2050162": { ...verifiedFinal("2026-12-10T17:45:00Z", "Europa League", 6, "Hapoel Beer-Sheva", "Juventus", 1, 5,
    "Arena Giulești · Bucarest", "uefa-europa-league-hapoel-beer-sheva-juventus-il-tabellino", [
      [1, "Ekhator", "away"], [7, "Nico González", "away"], [32, "Kolo Muani", "away"],
      [53, "Ekhator", "away"], [80, "Kolo Muani", "away"], [87, "João Victor", "home"],
    ], ["Wolff", "Mizrahi", "Vitor", "Nachmias", "Amador", "Forson", "Yehoshuha", "Peretz", "Rumi", "Zlatanovic", "Ahmad"],
    ["Neto", "Gatti", "Bremer", "Lucumí", "Çelik", "Douglas Luiz", "Sarr", "Cambiaso", "Nico González", "Ekhator", "Kolo Muani"]),
    updatedAt: "2026-12-10T19:45:03Z",
  },
  "uel-2050129": { ...verifiedFinal("2026-11-26T20:00:00Z", "Europa League", 5, "Juventus", "Omonia Nicosia", 4, 1,
    "Allianz Stadium · Torino", "uefa-europa-league-juventus-omonia-il-tabellino", [
      [15, "Šatka", "away"], [37, "Cambiaso", "home"], [43, "Ekhator", "home"],
      [68, "Conceição", "home"], [73, "Boga", "home"],
    ], ["Neto", "Gatti", "Lucumí", "Kelly", "Cambiaso", "Douglas Luiz", "Sarr", "Cabal", "Conceição", "Ekhator", "Boga"],
    ["Kaminski", "Négo", "Coulibaly", "Šatka", "Duverne", "Andreou", "Marić", "Tănase", "Tanković", "Montnor", "Kakoullis"]),
    updatedAt: "2026-11-26T21:53:00Z",
  },
  "558521": {
    sourceUrl: "https://www.juventus.com/it/news/articoli/serie-a-juventus-venezia-il-tabellino",
    fallback: {
      match_date: "2026-11-22T11:30:00Z", status: "finished", competition: "Serie A",
      source_payload: {
        homeTeam: { name: "Juventus FC" }, awayTeam: { name: "Venezia FC" },
        score: { fullTime: { home: 4, away: 0 } }, matchday: 12, venue: "Allianz Stadium · Torino",
      },
    },
    goals: [
      [53, "Woltemade", "REGULAR"], [59, "Koopmeiners", "REGULAR"],
      [65, "Cabal", "REGULAR"], [71, "Kolo Muani", "PENALTY"],
    ].map(([minute, name, type]) => ({ minute, scorer: { name }, team: { name: "Juventus FC" }, type })),
    homeLineup: [
      "Vicario", "Celik", "Bremer", "Kelly", "Cabal", "McKennie", "Douglas Luiz",
      "Koopmeiners", "Zhegrova", "Kolo Muani", "Alajbegovic",
    ].map(name => ({ name })),
    awayLineup: [
      "Stankovic", "Halhal", "Moreno", "Juan Jesus", "Hainaut", "Perez", "Busio",
      "Sohm", "Haps", "Lauberbach", "Adams",
    ].map(name => ({ name })),
    substitutions: [
      [46, "Sarr", "Douglas Luiz"], [46, "Woltemade", "Alajbegovic"], [68, "Gatti", "Celik"],
      [74, "Cambiaso", "Cabal"], [84, "Boga", "Kolo Muani"],
    ].map(([minute, player, replacedPlayer]) => ({ minute, player, replacedPlayer, team: "Juventus FC" }))
      .concat([
        [64, "Sagrado", "Hainaut"], [67, "Dagasso", "Sohm"], [67, "Yeboah", "Lauberbach"],
        [84, "Fanne", "Perez"], [87, "Rrahmani", "Adams"],
      ].map(([minute, player, replacedPlayer]) => ({ minute, player, replacedPlayer, team: "Venezia FC" }))),
  },
  "558584": {
    sourceUrl: "https://www.juventus.com/it/news/articoli/serie-a-cagliari-juventus-il-tabellino-x8571",
    homeFormation: "4-3-2-1",
    awayFormation: "4-2-3-1",
    goals: [
      { minute: 20, injuryTime: null, scorer: { name: "Maldini" }, team: { name: "Cagliari Calcio" }, type: "REGULAR" },
      { minute: 81, injuryTime: null, scorer: { name: "Kolo Muani" }, team: { name: "Juventus FC" }, type: "REGULAR" },
    ],
    homeLineup: [
      ["Caprile", "Goalkeeper"], ["Ze Pedro", "Defence"], ["Mina", "Defence"], ["Rodriguez", "Defence"], ["Obert", "Defence"],
      ["Adopo", "Midfield"], ["Winks", "Midfield"], ["Romano", "Midfield"], ["Massolin", "Forward"], ["Maldini", "Forward"], ["Mendy", "Forward"],
    ].map(([name, position]) => ({ name, position })),
    awayLineup: [
      ["Vicario", "Goalkeeper"], ["Kalulu", "Defence"], ["Bremer", "Defence"], ["Lucumi", "Defence"], ["Celik", "Defence"],
      ["Douglas Luiz", "Midfield"], ["Sarr", "Midfield"], ["Conceicao", "Forward"], ["McKennie", "Midfield"], ["Nico Gonzalez", "Forward"], ["Kolo Muani", "Forward"],
    ].map(([name, position]) => ({ name, position })),
    substitutions: [
      [46, "Deiola", "Rodriguez", "Cagliari Calcio"], [46, "Zhegrova", "Conceicao", "Juventus FC"], [46, "Alajbegovic", "McKennie", "Juventus FC"],
      [60, "Fadera", "Massolin", "Cagliari Calcio"], [60, "Woltemade", "Nico Gonzalez", "Juventus FC"], [64, "Cambiaso", "Celik", "Juventus FC"],
      [69, "Sugawara", "Maldini", "Cagliari Calcio"], [69, "Nzola", "Mendy", "Cagliari Calcio"],
      [84, "Fazzini", "Obert", "Cagliari Calcio"], [84, "Koopmeiners", "Douglas Luiz", "Juventus FC"],
    ].map(([minute, player, replacedPlayer, team]) => ({ minute, player, replacedPlayer, team })),
  },
  "558595": {
    sourceUrl: "https://www.juventus.com/it/news/articoli/serie-a-juventus-atalanta-il-tabellino-x3128",
    homeFormation: "4-2-3-1",
    awayFormation: "4-3-3",
    goals: [
      { minute: 28, injuryTime: null, scorer: { name: "Francisco Conceicao" }, team: { name: "Juventus FC" }, type: "REGULAR" },
      { minute: 77, injuryTime: null, scorer: { name: "Bremer" }, team: { name: "Juventus FC" }, type: "REGULAR" },
    ],
    bookings: [
      { minute: 17, player: { name: "Thomas Kristensen" }, card: "YELLOW_CARD", team: { name: "Atalanta BC" } },
      { minute: 22, player: { name: "Francisco Conceicao" }, card: "YELLOW_CARD", team: { name: "Juventus FC" } },
      { minute: 43, player: { name: "Franck Kessie" }, card: "YELLOW_CARD", team: { name: "Atalanta BC" } },
    ],
    homeLineup: [
      ["Guglielmo Vicario", "Goalkeeper"], ["Pierre Kalulu", "Defence"], ["Bremer", "Defence"], ["Jhon Lucumi", "Defence"], ["Zeki Celik", "Defence"],
      ["Weston McKennie", "Midfield"], ["Douglas Luiz", "Midfield"], ["Francisco Conceicao", "Forward"], ["Nico Gonzalez", "Forward"], ["Kerim Alajbegovic", "Forward"], ["Randal Kolo Muani", "Forward"],
    ].map(([name, position]) => ({ name, position })),
    awayLineup: [
      ["Marco Carnesecchi", "Goalkeeper"], ["Raoul Bellanova", "Defence"], ["Giorgio Scalvini", "Defence"], ["Thomas Kristensen", "Defence"], ["Lorenzo Bernasconi", "Defence"],
      ["Lazar Samardzic", "Midfield"], ["Franck Kessie", "Midfield"], ["Ederson", "Midfield"], ["Charles De Ketelaere", "Forward"], ["Nikola Krstovic", "Forward"], ["Jon Rowe", "Forward"],
    ].map(([name, position]) => ({ name, position })),
    substitutions: [
      [46, "Pape Sarr", "Kerim Alajbegovic", "Juventus FC"], [63, "Giacomo Raspadori", "Lazar Samardzic", "Atalanta BC"],
      [73, "Edon Zhegrova", "Francisco Conceicao", "Juventus FC"], [73, "Teun Koopmeiners", "Nico Gonzalez", "Juventus FC"],
      [73, "Roberto Gaetano", "Franck Kessie", "Atalanta BC"], [73, "Gianluca Scamacca", "Nikola Krstovic", "Atalanta BC"],
      [84, "Eljif Elmas", "Jon Rowe", "Atalanta BC"], [86, "Nick Woltemade", "Weston McKennie", "Juventus FC"],
      [89, "Lloyd Kelly", "Randal Kolo Muani", "Juventus FC"],
    ].map(([minute, player, replacedPlayer, team]) => ({ minute, player, replacedPlayer, team })),
  },
};

function verifiedMatchIdByFixture(date, home, away) {
  const day = matchDay(date);
  if (!day || !home || !away) return "";
  return Object.keys(VERIFIED_PUBLIC_MATCH_DETAILS).find(id => {
    const fallback = VERIFIED_PUBLIC_MATCH_DETAILS[id].fallback;
    return fallback && matchDay(fallback.match_date) === day
      && normalizedClubName(fallback.source_payload.homeTeam.name) === normalizedClubName(home)
      && normalizedClubName(fallback.source_payload.awayTeam.name) === normalizedClubName(away);
  }) || "";
}

function applyVerifiedMatchDetails(row, fixtureId) {
  const details = VERIFIED_PUBLIC_MATCH_DETAILS[String(row.match_id || "")] || VERIFIED_PUBLIC_MATCH_DETAILS[fixtureId];
  if (!details) return row;
  const payload = matchSourcePayload(row.source_payload);
  const fallback = details.fallback;
  const useVerifiedFinal = fallback && footballDataMatchStatus(row.status || payload.status) !== "finished";
  const score = payload.score?.fullTime || payload.score?.regularTime;
  return {
    ...row,
    status: useVerifiedFinal ? fallback.status : row.status,
    source_payload: {
      ...payload,
      score: fallback && (useVerifiedFinal || score?.home == null || score?.away == null) ? fallback.source_payload.score : payload.score,
      venue: payload.venue || fallback?.source_payload.venue,
      homeTeam: { ...payload.homeTeam, formation: payload.homeTeam?.formation || details.homeFormation,
        lineup: payload.homeTeam?.lineup?.length ? payload.homeTeam.lineup : details.homeLineup },
      awayTeam: { ...payload.awayTeam, formation: payload.awayTeam?.formation || details.awayFormation,
        lineup: payload.awayTeam?.lineup?.length ? payload.awayTeam.lineup : details.awayLineup },
      goals: !useVerifiedFinal && payload.goals?.length ? payload.goals : details.goals,
      bookings: payload.bookings?.length ? payload.bookings : details.bookings,
      icv_verified_details: { ...payload.icv_verified_details, substitutions: payload.icv_verified_details?.substitutions?.length
        ? payload.icv_verified_details.substitutions : details.substitutions },
      icv_meta: { ...payload.icv_meta, provider: details.source || "Juventus.com", source_url: details.sourceUrl },
    },
  };
}

async function publicSearch(env, url) {
  const query = cleanText(url.searchParams.get("q") || "").slice(0, 100);
  const normalizedQuery = normalizeEntityText(query);
  if (normalizedQuery.length < 2) return json({ query, results: [] });
  if (!hasSupabase(env)) return json({ query, results: [] });
  const [newsRows, marketRows, matchRows, socialRows] = await Promise.all([
    safeAdminRead(() => sb(env, "/news?visible=eq.true&order=created_at.desc&limit=120"), []),
    safeAdminRead(() => sb(env, "/market_items?order=updated_at.desc&limit=100"), []),
    safeAdminRead(() => sb(env, "/match_reports?order=match_date.desc&limit=160"), []),
    safeAdminRead(() => sb(env, "/social_drafts?platform=eq.instagram&visible=eq.true&post_url=not.is.null&order=published_at.desc.nullslast,created_at.desc&limit=80"), []),
  ]);
  const news = publicNewsRows(newsRows);
  const market = aggregateMarketItems(publicMarketRows([
    ...publicMarketFromNews(news), ...(marketRows || []),
  ]));
  const players = buildPlayerIndex(market, news);
  const matches = orderPublicMatches(matchRows).map(row => {
    const payload = matchSourcePayload(row.source_payload);
    const home = cleanText(payload.homeTeam?.name || "");
    const away = cleanText(payload.awayTeam?.name || "");
    return {
      type: "match", id: String(row.match_id || payload.id || ""),
      title: home + " – " + away,
      summary: [row.competition, payload.matchday ? payload.matchday + "ª giornata" : "", row.summary].filter(Boolean).join(" · "),
      date: row.match_date, href: "/partita?match_id=" + encodeURIComponent(row.match_id || payload.id || ""),
      haystack: [home, away, row.competition, row.summary, payload.status].join(" "),
    };
  });
  const records = [
    ...matches,
    ...news.map(row => ({ type: "news", id: String(row.id), title: row.title, summary: cleanText(row.body).slice(0, 220), date: row.created_at, href: publicSearchHref(row.source_url, "/community?news=" + encodeURIComponent(row.id)), haystack: [row.title, row.body, row.source, row.category].join(" ") })),
    ...players.map(row => ({ type: "player", id: row.slug, title: row.name, summary: [row.position, row.club].filter(Boolean).join(" · "), href: "/giocatore?slug=" + encodeURIComponent(row.slug), haystack: [row.name, ...(row.aliases || []), row.position, row.club].join(" ") })),
    ...market.map(row => ({ type: "market", id: String(row.id || row.player_name), title: row.player_name || "Mercato Juventus", summary: [row.status, row.note, row.source_name].filter(Boolean).join(" · "), date: row.updated_at, href: publicSearchHref(row.source_url, "/#news"), haystack: [row.player_name, row.status, row.note, row.source_name, row.category].join(" ") })),
    ...publicSocialRows(socialRows).map(row => ({ type: "social", id: String(row.id), title: cleanText(row.caption).split("\n")[0] || "Post ICV", summary: cleanText(row.caption).slice(0, 220), date: row.published_at || row.created_at, href: publicSearchHref(row.post_url, "/#news"), haystack: [row.caption, row.platform].join(" ") })),
  ];
  const words = normalizedQuery.split(/\s+/).filter(Boolean);
  const results = records.filter(record => {
    const text = normalizeEntityText([record.title, record.summary, record.haystack].join(" "));
    return words.every(word => text.includes(word));
  }).map(record => {
    const title = normalizeEntityText(record.title);
    return { ...record, score: (title.includes(normalizedQuery) ? 4 : 0) + words.reduce((total, word) => total + (title.includes(word) ? 2 : 0), 0) };
  }).sort((a, b) => b.score - a.score || new Date(b.date || 0) - new Date(a.date || 0)).slice(0, 50)
    .map(({ haystack, score, ...record }) => record);
  return json({ query, results });
}

function publicSearchHref(value, fallback) {
  const candidate = cleanText(value);
  if (candidate.startsWith("/") && !candidate.startsWith("//")) return candidate;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" ? url.href : fallback;
  } catch {
    return fallback;
  }
}

function communityConfig(env) {
  const url = cleanText(env.SUPABASE_URL || "");
  const anonKey = cleanText(env.SUPABASE_ANON_KEY || "");
  return json({
    configured: Boolean(url && anonKey),
    supabase_url: url,
    supabase_anon_key: anonKey,
  });
}

async function communityRoute(request, env, url, route) {
  if (!hasSupabase(env)) throw communityError("Community non ancora configurata", 503);
  const method = request.method.toUpperCase();
  const category = normalizeCommunityCategory(url.searchParams.get("category"));

  if (route === "feed" && method === "GET") {
    const scope = cleanText(url.searchParams.get("scope") || "").toLowerCase();
    let viewerId = null;
    if (scope === "following") {
      const viewer = await requireCommunityUser(request, env);
      await ensureCommunityProfile(env, viewer);
      viewerId = viewer.id;
    }
    return json(await communityFeed(env, category, url.searchParams.get("before"), viewerId, url.searchParams.get("topic")));
  }

  if (route === "search" && method === "GET") return json(await communitySearch(env, url.searchParams.get("q")));

  const publicProfileMatch = route.match(/^profiles\/([a-z0-9._]{3,24})$/i);
  if (publicProfileMatch && method === "GET") return json(await communityPublicProfile(env, publicProfileMatch[1]));

  const publicPostMatch = route.match(/^posts\/([0-9a-f-]{36})$/i);
  if (publicPostMatch && method === "GET") return json(await communitySinglePost(env, publicPostMatch[1]));

  const publicNewsMatch = route.match(/^news\/(\d+)$/i);
  if (publicNewsMatch && method === "GET") return json(await communitySingleNews(env, Number(publicNewsMatch[1])));

  if (route === "suggestions" && method === "GET") {
    const profiles = await sb(env, "/community_profiles?status=eq.active&select=id,username,display_name,avatar_url,quiz_badge,role&order=created_at.desc&limit=5");
    return json(profiles);
  }

  const publicCommentMatch = route.match(/^posts\/([0-9a-f-]{36})\/comments$/i);
  if (publicCommentMatch && method === "GET") {
    return json(await communityComments(env, publicCommentMatch[1]));
  }

  const publicNewsCommentMatch = route.match(/^news\/(\d+)\/comments$/i);
  if (publicNewsCommentMatch && method === "GET") {
    return json(await communityNewsComments(env, Number(publicNewsCommentMatch[1])));
  }

  if (route === "match-room" && method === "GET") {
    const matchKey = normalizeCommunityMatchKey(url.searchParams.get("match_key"));
    if (!matchKey) throw communityError("Partita non valida", 400);
    const rows = await safeAdminRead(() => sb(env, "/community_match_messages?match_key=eq." + encodeURIComponent(matchKey) + "&status=eq.published&select=id,body,created_at,author:community_profiles!community_match_messages_user_id_fkey(id,username,display_name,avatar_url,quiz_badge)&order=created_at.asc&limit=100"), []);
    return json({ match_key: matchKey, messages: rows });
  }

  const user = await requireCommunityUser(request, env);
  const profile = await ensureCommunityProfile(env, user);
  if (profile.status === "suspended" && profile.suspended_until && new Date(profile.suspended_until) <= new Date()) {
    await sb(env, "/community_profiles?id=eq." + encodeURIComponent(user.id), { method: "PATCH", body: { status: "active", suspension_reason: null, suspended_until: null, updated_at: new Date().toISOString() } });
    profile.status = "active";
    profile.suspension_reason = null;
    profile.suspended_until = null;
  }
  if (profile.status === "suspended") {
    const until = profile.suspended_until ? " fino al " + new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Rome" }).format(new Date(profile.suspended_until)) : "";
    throw communityError("Profilo sospeso" + until + (profile.suspension_reason ? ": " + profile.suspension_reason : "."), 403);
  }

  if (route === "me" && method === "GET") return json(profile);

  if (route === "me" && method === "DELETE") {
    const body = await readBody(request);
    if (cleanText(body.confirmation || "").toUpperCase() !== "ELIMINA") {
      throw communityError("Scrivi ELIMINA per confermare", 400);
    }
    const base = env.SUPABASE_URL.replace(/\/$/, "");
    const key = env.SUPABASE_SERVICE_ROLE_KEY;
    const imageRows = await safeAdminRead(() => sb(env, "/community_posts?user_id=eq." + encodeURIComponent(user.id) + "&select=image_url"), []);
    const storagePaths = [profile.avatar_url, ...imageRows.map(row => row.image_url)].map(communityStoragePath).filter(Boolean);
    if (storagePaths.length) {
      await fetch(base + "/storage/v1/object/" + COMMUNITY_BUCKET, {
        method: "DELETE",
        headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: [...new Set(storagePaths)] }),
      });
    }
    const response = await fetch(base + "/auth/v1/admin/users/" + encodeURIComponent(user.id), {
      method: "DELETE",
      headers: { apikey: key, Authorization: "Bearer " + key },
    });
    if (!response.ok) throw communityError("Non è stato possibile eliminare l'account", 502);
    return json({ ok: true });
  }

  if (route === "notifications" && method === "GET") return json(await communityNotifications(env, user.id, url.searchParams.get("filter"), url.searchParams.get("before")));
  if (route === "preferences" && method === "GET") return json(await communityPreferences(env, user.id));
  if (route === "preferences" && method === "PATCH") {
    const body = await readBody(request);
    const patch = {};
    ["replies", "mentions", "reactions", "follows", "official_news", "match_room"].forEach(key => {
      if (typeof body[key] === "boolean") patch[key] = body[key];
    });
    patch.updated_at = new Date().toISOString();
    const rows = await sb(env, "/community_notification_preferences?on_conflict=user_id", { method: "POST", body: [{ user_id: user.id, ...patch }], prefer: "resolution=merge-duplicates,return=representation" });
    return json(rows[0] || { user_id: user.id, ...patch });
  }
  if (route === "muted-words" && method === "GET") {
    return json(await safeAdminRead(() => sb(env, "/community_muted_words?user_id=eq." + encodeURIComponent(user.id) + "&select=id,word,created_at&order=created_at.desc"), []));
  }
  if (route === "muted-words" && method === "POST") {
    const body = await readBody(request);
    const word = cleanText(body.word || "").toLowerCase().replace(/^#/, "").slice(0, 40);
    if (word.length < 2) throw communityError("Inserisci almeno 2 caratteri", 400);
    const rows = await sb(env, "/community_muted_words?on_conflict=user_id,word", { method: "POST", body: [{ user_id: user.id, word }], prefer: "resolution=ignore-duplicates,return=representation" });
    return json(rows[0] || { word }, 201);
  }
  const mutedWordMatch = route.match(/^muted-words\/([0-9a-f-]{36})$/i);
  if (mutedWordMatch && method === "DELETE") {
    await sb(env, "/community_muted_words?id=eq." + encodeURIComponent(mutedWordMatch[1]) + "&user_id=eq." + encodeURIComponent(user.id), { method: "DELETE" });
    return json({ ok: true });
  }
  if (route === "notifications/read" && method === "POST") {
    await safeAdminRead(() => sb(env, "/community_notifications?user_id=eq." + encodeURIComponent(user.id) + "&read_at=is.null", { method: "PATCH", body: { read_at: new Date().toISOString() } }), []);
    return json({ ok: true });
  }
  const notificationReadMatch = route.match(/^notifications\/([0-9a-f-]{36})\/read$/i);
  if (notificationReadMatch && method === "POST") {
    await sb(env, "/community_notifications?id=eq." + encodeURIComponent(notificationReadMatch[1]) + "&user_id=eq." + encodeURIComponent(user.id), { method: "PATCH", body: { read_at: new Date().toISOString() } });
    return json({ ok: true });
  }
  if (route === "saved" && method === "GET") return json(await communitySavedPosts(env, user.id));
  if (route === "blocked" && method === "GET") {
    const rows = await safeAdminRead(() => sb(env, "/community_blocks?blocker_id=eq." + encodeURIComponent(user.id) + "&select=blocked_id,created_at,profile:community_profiles!community_blocks_blocked_id_fkey(id,username,display_name,avatar_url)&order=created_at.desc"), []);
    return json(rows);
  }

  if (route === "me" && method === "PATCH") {
    const body = await readBody(request);
    const quizScore = Number(body.quiz_score);
    const nextUsername = normalizeCommunityUsername(body.username || profile.username);
    const usernameChanged = nextUsername !== profile.username;
    if (usernameChanged) {
      const changes = await safeAdminRead(() => sb(env, "/community_activity?user_id=eq." + encodeURIComponent(user.id) + "&action=eq.username_change&select=created_at&order=created_at.desc&limit=1"), []);
      const lastChange = changes[0] && new Date(changes[0].created_at);
      const nextAllowedAt = lastChange && new Date(lastChange.getTime() + 40 * 24 * 60 * 60 * 1000);
      if (nextAllowedAt && nextAllowedAt > new Date()) {
        throw communityError("Potrai cambiare nuovamente username dal " + new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Rome" }).format(nextAllowedAt) + ".", 429);
      }
    }
    const patch = {
      display_name: cleanText(body.display_name || profile.display_name).slice(0, 60),
      username: nextUsername,
      bio: cleanText(body.bio || "").slice(0, 180),
      avatar_url: body.avatar_url === undefined ? profile.avatar_url : safeCommunityImageUrl(body.avatar_url),
      quiz_badge: Number.isFinite(quizScore) && quizScore >= 10 && quizScore <= 40
        ? quizProfileFromScore(Math.round(quizScore)).title
        : cleanText(profile.quiz_badge || "Bianconero").slice(0, 50),
      updated_at: new Date().toISOString(),
    };
    const updated = await sb(env, "/community_profiles?id=eq." + encodeURIComponent(user.id), {
      method: "PATCH",
      body: patch,
      prefer: "return=representation",
    });
    if (usernameChanged) {
      await safeAdminRead(() => sb(env, "/community_activity", { method: "POST", body: [{ user_id: user.id, action: "username_change" }] }), null);
    }
    return json(updated[0] || { ...profile, ...patch });
  }

  if (route === "upload" && method === "POST") {
    const body = await readBody(request);
    if (!body.image_file && !body.image_data) throw communityError("Scegli un'immagine", 400);
    return json({ url: await uploadCommunityImage(env, body) }, 201);
  }

  if (route === "upload-ticket" && method === "POST") {
    const body = await readBody(request);
    return json(await createCommunityUploadTicket(env, body), 201);
  }

  if (route === "posts" && method === "POST") {
    await enforceCommunityRate(env, user.id, "post", 5, 600);
    const body = await readBody(request);
    const text = communityText(body.body, 1200);
    if (!text) throw communityError("Scrivi qualcosa prima di pubblicare", 400);
    await assertCommunityUniqueContent(env, user.id, "post", text);
    const poll = normalizeCommunityPoll(body);
    const quotePostId = body.quote_post_id && /^[0-9a-f-]{36}$/i.test(body.quote_post_id) ? body.quote_post_id : null;
    const scheduledAt = profile.role === "admin" && body.scheduled_at && new Date(body.scheduled_at) > new Date() ? new Date(body.scheduled_at).toISOString() : null;
    const inserted = await sb(env, "/community_posts", {
      method: "POST",
      body: [{
        user_id: user.id,
        category: normalizeCommunityCategory(body.category),
        body: text,
        image_url: safeCommunityImageUrl(body.image_url),
        quote_post_id: quotePostId,
        poll_question: poll && poll.question,
        poll_options: poll && poll.options,
        poll_ends_at: poll && poll.ends_at,
        scheduled_at: scheduledAt,
        is_official: profile.role === "admin",
        status: "published",
      }],
      prefer: "return=representation",
    });
    if (quotePostId) {
      const quoted = await safeAdminRead(() => sb(env, "/community_posts?id=eq." + encodeURIComponent(quotePostId) + "&select=user_id&limit=1"), []);
      await createCommunityNotification(env, { user_id: quoted[0] && quoted[0].user_id, actor_id: user.id, type: "quote", post_id: inserted[0] && inserted[0].id, text: "ha citato il tuo post" });
    }
    await notifyCommunityMentions(env, user.id, text, { post_id: inserted[0] && inserted[0].id });
    return json({ post: inserted[0] }, 201);
  }

  if (route === "match-room" && method === "POST") {
    await enforceCommunityRate(env, user.id, "match_message", 20, 300);
    const body = await readBody(request);
    const matchKey = normalizeCommunityMatchKey(body.match_key);
    const text = communityText(body.body, 400);
    if (!matchKey || !text) throw communityError("Messaggio o partita non validi", 400);
    await assertCommunityUniqueContent(env, user.id, "match", text);
    const inserted = await sb(env, "/community_match_messages", { method: "POST", body: [{ match_key: matchKey, user_id: user.id, body: text, status: "published" }], prefer: "return=representation" });
    return json({ message: inserted[0] }, 201);
  }

  const postMatch = route.match(/^posts\/([0-9a-f-]{36})$/i);
  if (postMatch && (method === "PATCH" || method === "DELETE")) {
    const postId = postMatch[1];
    const rows = await sb(env, "/community_posts?id=eq." + encodeURIComponent(postId) + "&select=id,user_id,status&limit=1");
    const post = rows[0];
    if (!post) throw communityError("Post non trovato", 404);
    if (post.user_id !== user.id && profile.role !== "admin") throw communityError("Non puoi modificare questo post", 403);

    if (method === "DELETE") {
      await sb(env, "/community_posts?id=eq." + encodeURIComponent(postId), {
        method: "PATCH",
        body: { status: "hidden", updated_at: new Date().toISOString() },
      });
      return json({ ok: true });
    }

    const body = await readBody(request);
    const text = communityText(body.body, 1200);
    if (!text) throw communityError("Il post non può essere vuoto", 400);
    const updated = await sb(env, "/community_posts?id=eq." + encodeURIComponent(postId), {
      method: "PATCH",
      body: { body: text, category: normalizeCommunityCategory(body.category), updated_at: new Date().toISOString() },
      prefer: "return=representation",
    });
    return json({ post: updated[0] }, 200);
  }

  const commentMatch = publicCommentMatch;
  if (commentMatch && method === "POST") {
    await enforceCommunityRate(env, user.id, "comment", 12, 300);
    const body = await readBody(request);
    const text = communityText(body.body, 600);
    if (!text) throw communityError("Il commento è vuoto", 400);
    await assertCommunityUniqueContent(env, user.id, "comment", text);
    const inserted = await sb(env, "/community_comments", {
      method: "POST",
      body: [{ post_id: commentMatch[1], parent_id: body.parent_id || null, user_id: user.id, body: text, status: "published" }],
      prefer: "return=representation",
    });
    const postRows = await safeAdminRead(() => sb(env, "/community_posts?id=eq." + encodeURIComponent(commentMatch[1]) + "&select=user_id&limit=1"), []);
    let recipientId = postRows[0] && postRows[0].user_id;
    let type = "comment";
    if (body.parent_id) {
      const parentRows = await safeAdminRead(() => sb(env, "/community_comments?id=eq." + encodeURIComponent(body.parent_id) + "&select=user_id&limit=1"), []);
      if (parentRows[0] && parentRows[0].user_id) recipientId = parentRows[0].user_id;
      type = "reply";
    }
    await createCommunityNotification(env, {
      user_id: recipientId,
      actor_id: user.id,
      type,
      post_id: commentMatch[1],
      comment_id: inserted[0] && inserted[0].id,
      text: type === "reply" ? "ha risposto al tuo commento" : "ha commentato il tuo post",
    });
    await notifyCommunityMentions(env, user.id, text, { post_id: commentMatch[1], comment_id: inserted[0] && inserted[0].id }, [recipientId]);
    return json({ comment: inserted[0] }, 201);
  }

  if (publicNewsCommentMatch && method === "POST") {
    await enforceCommunityRate(env, user.id, "comment", 12, 300);
    const newsId = Number(publicNewsCommentMatch[1]);
    const newsRows = await sb(env, "/news?id=eq." + encodeURIComponent(newsId) + "&visible=eq.true&select=id&limit=1");
    if (!newsRows.length) throw communityError("News non trovata", 404);
    const body = await readBody(request);
    const text = communityText(body.body, 600);
    if (!text) throw communityError("Il commento è vuoto", 400);
    await assertCommunityUniqueContent(env, user.id, "comment", text);
    const inserted = await sb(env, "/community_comments", {
      method: "POST",
      body: [{ news_id: newsId, parent_id: body.parent_id || null, user_id: user.id, body: text, status: "published" }],
      prefer: "return=representation",
    });
    let newsReplyRecipient = null;
    if (body.parent_id) {
      const parentRows = await safeAdminRead(() => sb(env, "/community_comments?id=eq." + encodeURIComponent(body.parent_id) + "&select=user_id&limit=1"), []);
      newsReplyRecipient = parentRows[0] && parentRows[0].user_id;
      await createCommunityNotification(env, { user_id: newsReplyRecipient, actor_id: user.id, type: "reply", news_id: newsId, comment_id: inserted[0] && inserted[0].id, text: "ha risposto al tuo commento" });
    }
    await notifyCommunityMentions(env, user.id, text, { news_id: newsId, comment_id: inserted[0] && inserted[0].id }, [newsReplyRecipient]);
    return json({ comment: inserted[0] }, 201);
  }

  const ownCommentMatch = route.match(/^comments\/([0-9a-f-]{36})$/i);
  if (ownCommentMatch && (method === "PATCH" || method === "DELETE")) {
    const rows = await sb(env, "/community_comments?id=eq." + encodeURIComponent(ownCommentMatch[1]) + "&select=id,user_id,status&limit=1");
    const comment = rows[0];
    if (!comment) throw communityError("Commento non trovato", 404);
    if (comment.user_id !== user.id && profile.role !== "admin") throw communityError("Non puoi modificare questo commento", 403);
    if (method === "DELETE") {
      await sb(env, "/community_comments?id=eq." + encodeURIComponent(comment.id), { method: "PATCH", body: { status: "hidden" } });
      return json({ ok: true });
    }
    const body = await readBody(request);
    const text = communityText(body.body, 600);
    if (!text) throw communityError("Il commento non può essere vuoto", 400);
    const updated = await sb(env, "/community_comments?id=eq." + encodeURIComponent(comment.id), { method: "PATCH", body: { body: text }, prefer: "return=representation" });
    return json({ comment: updated[0] });
  }

  const reactionMatch = route.match(/^posts\/([0-9a-f-]{36})\/reaction$/i);
  if (reactionMatch && method === "POST") {
    const postId = reactionMatch[1];
    const existing = await sb(env, "/community_reactions?post_id=eq." + encodeURIComponent(postId) + "&user_id=eq." + encodeURIComponent(user.id) + "&type=eq.like&limit=1");
    if (existing.length) {
      await sb(env, "/community_reactions?post_id=eq." + encodeURIComponent(postId) + "&user_id=eq." + encodeURIComponent(user.id) + "&type=eq.like", { method: "DELETE" });
      return json({ active: false });
    }
    await sb(env, "/community_reactions", { method: "POST", body: [{ post_id: postId, user_id: user.id, type: "like" }] });
    const likedPost = await safeAdminRead(() => sb(env, "/community_posts?id=eq." + encodeURIComponent(postId) + "&select=user_id&limit=1"), []);
    await createCommunityNotification(env, { user_id: likedPost[0] && likedPost[0].user_id, actor_id: user.id, type: "like", post_id: postId, text: "ha messo Mi piace al tuo post" });
    return json({ active: true });
  }

  const repostMatch = route.match(/^posts\/([0-9a-f-]{36})\/repost$/i);
  if (repostMatch && method === "POST") {
    const postId = repostMatch[1];
    const existing = await sb(env, "/community_reposts?post_id=eq." + encodeURIComponent(postId) + "&user_id=eq." + encodeURIComponent(user.id) + "&limit=1");
    if (existing.length) {
      await sb(env, "/community_reposts?post_id=eq." + encodeURIComponent(postId) + "&user_id=eq." + encodeURIComponent(user.id), { method: "DELETE" });
      return json({ active: false });
    }
    await sb(env, "/community_reposts", { method: "POST", body: [{ post_id: postId, user_id: user.id }] });
    const original = await safeAdminRead(() => sb(env, "/community_posts?id=eq." + encodeURIComponent(postId) + "&select=user_id&limit=1"), []);
    await createCommunityNotification(env, { user_id: original[0] && original[0].user_id, actor_id: user.id, type: "repost", post_id: postId, text: "ha ripubblicato il tuo post" });
    return json({ active: true });
  }

  const voteMatch = route.match(/^posts\/([0-9a-f-]{36})\/vote$/i);
  if (voteMatch && method === "POST") {
    const body = await readBody(request);
    const optionIndex = Number(body.option_index);
    const pollRows = await sb(env, "/community_posts?id=eq." + encodeURIComponent(voteMatch[1]) + "&status=eq.published&select=poll_options,poll_ends_at&limit=1");
    const pollPost = pollRows[0];
    if (!pollPost || !Array.isArray(pollPost.poll_options)) throw communityError("Sondaggio non trovato", 404);
    if (new Date(pollPost.poll_ends_at) <= new Date()) throw communityError("Il sondaggio è terminato", 409);
    if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= pollPost.poll_options.length) throw communityError("Opzione non valida", 400);
    await sb(env, "/community_poll_votes?on_conflict=post_id,user_id", { method: "POST", body: [{ post_id: voteMatch[1], user_id: user.id, option_index: optionIndex }], prefer: "resolution=merge-duplicates" });
    return json(await communityPollSummary(env, voteMatch[1], user.id));
  }

  if (route === "context-notes" && method === "POST") {
    if (!["moderator", "admin"].includes(profile.role)) throw communityError("Solo i profili verificati possono pubblicare una Nota ICV", 403);
    const body = await readBody(request);
    const text = communityText(body.body, 600);
    if (text.length < 20) throw communityError("La Nota ICV deve spiegare il contesto", 400);
    const sourceUrl = cleanText(body.source_url || "").slice(0, 700);
    if (sourceUrl && !/^https:\/\//i.test(sourceUrl)) throw communityError("La fonte deve usare HTTPS", 400);
    const reliability = ["official", "verified", "developing", "rumor"].includes(body.reliability) ? body.reliability : "verified";
    const row = { author_id: user.id, body: text, source_url: sourceUrl || null, reliability, status: "published", post_id: body.post_id || null, news_id: body.news_id || null };
    const inserted = await sb(env, "/community_context_notes", { method: "POST", body: [row], prefer: "return=representation" });
    return json({ note: inserted[0] }, 201);
  }

  const saveMatch = route.match(/^posts\/([0-9a-f-]{36})\/save$/i);
  if (saveMatch && method === "POST") {
    const postId = saveMatch[1];
    const existing = await sb(env, "/community_saves?post_id=eq." + encodeURIComponent(postId) + "&user_id=eq." + encodeURIComponent(user.id) + "&limit=1");
    if (existing.length) {
      await sb(env, "/community_saves?post_id=eq." + encodeURIComponent(postId) + "&user_id=eq." + encodeURIComponent(user.id), { method: "DELETE" });
      return json({ active: false });
    }
    await sb(env, "/community_saves", { method: "POST", body: [{ post_id: postId, user_id: user.id }] });
    return json({ active: true });
  }


  const newsSaveMatch = route.match(/^news\/(\d+)\/save$/i);
  if (newsSaveMatch && method === "POST") {
    const newsId = Number(newsSaveMatch[1]);
    const existing = await sb(env, "/community_saves?news_id=eq." + newsId + "&user_id=eq." + encodeURIComponent(user.id) + "&limit=1");
    if (existing.length) {
      await sb(env, "/community_saves?news_id=eq." + newsId + "&user_id=eq." + encodeURIComponent(user.id), { method: "DELETE" });
      return json({ active: false });
    }
    await sb(env, "/community_saves", { method: "POST", body: [{ news_id: newsId, user_id: user.id }] });
    return json({ active: true });
  }

  const followMatch = route.match(/^profiles\/([0-9a-f-]{36})\/follow$/i);
  if (followMatch && method === "POST") {
    if (followMatch[1] === user.id) throw communityError("Non puoi seguire te stesso", 400);
    const existing = await sb(env, "/community_follows?follower_id=eq." + encodeURIComponent(user.id) + "&following_id=eq." + encodeURIComponent(followMatch[1]) + "&limit=1");
    if (existing.length) {
      await sb(env, "/community_follows?follower_id=eq." + encodeURIComponent(user.id) + "&following_id=eq." + encodeURIComponent(followMatch[1]), { method: "DELETE" });
      return json({ active: false });
    }
    await sb(env, "/community_follows", { method: "POST", body: [{ follower_id: user.id, following_id: followMatch[1] }] });
    await createCommunityNotification(env, { user_id: followMatch[1], actor_id: user.id, type: "follow", text: "ha iniziato a seguirti" });
    return json({ active: true });
  }

  const blockMatch = route.match(/^profiles\/([0-9a-f-]{36})\/block$/i);
  if (blockMatch && method === "POST") {
    const blockedId = blockMatch[1];
    if (blockedId === user.id) throw communityError("Non puoi bloccare te stesso", 400);
    const existing = await sb(env, "/community_blocks?blocker_id=eq." + encodeURIComponent(user.id) + "&blocked_id=eq." + encodeURIComponent(blockedId) + "&limit=1");
    if (existing.length) {
      await sb(env, "/community_blocks?blocker_id=eq." + encodeURIComponent(user.id) + "&blocked_id=eq." + encodeURIComponent(blockedId), { method: "DELETE" });
      return json({ active: false });
    }
    await sb(env, "/community_blocks", { method: "POST", body: [{ blocker_id: user.id, blocked_id: blockedId }] });
    await safeAdminRead(() => sb(env, "/community_follows?or=(and(follower_id.eq." + encodeURIComponent(user.id) + ",following_id.eq." + encodeURIComponent(blockedId) + "),and(follower_id.eq." + encodeURIComponent(blockedId) + ",following_id.eq." + encodeURIComponent(user.id) + "))", { method: "DELETE" }), null);
    return json({ active: true });
  }

  if (route === "reports" && method === "POST") {
    await enforceCommunityRate(env, user.id, "report", 5, 3600);
    const body = await readBody(request);
    const reason = cleanText(body.reason || "Contenuto non appropriato").slice(0, 300);
    await sb(env, "/community_reports", {
      method: "POST",
      body: [{ reporter_id: user.id, post_id: body.post_id || null, comment_id: body.comment_id || null, reason }],
    });
    return json({ ok: true });
  }

  throw communityError("Azione community non supportata", 404);
}

async function communityFeed(env, category, before, viewerId, topic) {
  const categoryFilter = category === "per_te" ? "" : "&category=eq." + encodeURIComponent(category);
  const cursorFilter = before ? "&created_at=lt." + encodeURIComponent(before) : "";
  const scheduledFilter = "&or=(scheduled_at.is.null,scheduled_at.lte." + encodeURIComponent(new Date().toISOString()) + ")";
  const topicFilter = cleanText(topic || "").replace(/^#/, "").slice(0, 40);
  const followingRows = viewerId ? await safeAdminRead(() => sb(env, "/community_follows?follower_id=eq." + encodeURIComponent(viewerId) + "&select=following_id"), []) : [];
  const followingIds = followingRows.map(row => row.following_id).filter(Boolean);
  if (viewerId && !followingIds.length) return { posts: [], trending: [], next_cursor: null };
  const followingFilter = viewerId ? "&user_id=in.(" + followingIds.join(",") + ")" : "";
  const topicQuery = topicFilter ? "&body=ilike." + encodeURIComponent("*#" + topicFilter + "*") : "";
  const select = communityPostSelect();
  let posts = await sb(env, "/community_posts?status=eq.published" + categoryFilter + cursorFilter + scheduledFilter + followingFilter + topicQuery + "&select=" + select + "&order=created_at.desc&limit=12");
  if (viewerId) {
    const repostCursor = before ? "&created_at=lt." + encodeURIComponent(before) : "";
    const followedReposts = await safeAdminRead(() => sb(env, "/community_reposts?user_id=in.(" + followingIds.join(",") + ")" + repostCursor + "&select=post_id,user_id,created_at,reposter:community_profiles!community_reposts_user_id_fkey(id,username,display_name,avatar_url,quiz_badge)&order=created_at.desc&limit=18"), []);
    const repostIds = [...new Set(followedReposts.map(row => row.post_id).filter(Boolean))];
    const repostedPosts = repostIds.length
      ? await safeAdminRead(() => sb(env, "/community_posts?id=in.(" + repostIds.join(",") + ")&status=eq.published" + categoryFilter + topicQuery + "&select=" + select), [])
      : [];
    const repostMap = Object.fromEntries(followedReposts.map(row => [row.post_id, row]));
    const repostCards = repostedPosts.map(post => ({
      ...post,
      feed_created_at: repostMap[post.id].created_at,
      reposted_by: repostMap[post.id].reposter,
    }));
    posts = [...posts.map(post => ({ ...post, feed_created_at: post.created_at })), ...repostCards]
      .sort((a, b) => new Date(b.feed_created_at || b.created_at) - new Date(a.feed_created_at || a.created_at))
      .filter((post, index, all) => all.findIndex(item => item.id === post.id) === index)
      .slice(0, 12);
  }
  posts = await attachQuotedCommunityPosts(env, posts);
  const ids = posts.map(item => item.id).filter(Boolean);
  let reactions = [];
  let comments = [];
  let reposts = [];
  let votes = [];
  let notes = [];
  if (ids.length) {
    const filter = "in.(" + ids.join(",") + ")";
    [reactions, comments, reposts, votes, notes] = await Promise.all([
      safeAdminRead(() => sb(env, "/community_reactions?select=post_id&type=eq.like&post_id=" + filter), []),
      safeAdminRead(() => sb(env, "/community_comments?select=post_id&status=eq.published&post_id=" + filter), []),
      safeAdminRead(() => sb(env, "/community_reposts?select=post_id,user_id&post_id=" + filter), []),
      safeAdminRead(() => sb(env, "/community_poll_votes?select=post_id,user_id,option_index&post_id=" + filter), []),
      safeAdminRead(() => sb(env, "/community_context_notes?select=id,post_id,body,source_url,reliability,created_at,author:community_profiles!community_context_notes_author_id_fkey(username,display_name,role)&status=eq.published&post_id=" + filter), []),
    ]);
  }
  const reactionCounts = countCommunityRows(reactions);
  const commentCounts = countCommunityRows(comments);
  const repostCounts = countCommunityRows(reposts);
  const community = posts.map(post => ({
    ...post,
    reaction_count: reactionCounts[post.id] || 0,
    comment_count: commentCounts[post.id] || 0,
    repost_count: repostCounts[post.id] || 0,
    poll: post.poll_question ? communityPollData(post, votes, viewerId) : null,
    context_note: notes.find(note => note.post_id === post.id) || null,
    source: "community",
  }));

  const nextCursor = community.length === 12 ? (community[community.length - 1].feed_created_at || community[community.length - 1].created_at) : null;
  if (category !== "per_te" || viewerId || topicFilter) return { posts: community, trending: communityTrending(community), next_cursor: nextCursor };
  if (before) return { posts: community, trending: communityTrending(community), next_cursor: nextCursor };
  const news = await safeAdminRead(() => sb(env, "/news?visible=eq.true&order=created_at.desc&limit=3"), []);
  const officialRows = publicNewsRows(news).slice(0, 3);
  const newsIds = officialRows.map(item => item.id).filter(id => Number.isFinite(Number(id)));
  const newsComments = newsIds.length
    ? await safeAdminRead(() => sb(env, "/community_comments?select=news_id&status=eq.published&news_id=in.(" + newsIds.join(",") + ")"), [])
    : [];
  const newsCommentCounts = countCommunityRowsBy(newsComments, "news_id");
  const newsNotes = newsIds.length
    ? await safeAdminRead(() => sb(env, "/community_context_notes?select=id,news_id,body,source_url,reliability,created_at,author:community_profiles!community_context_notes_author_id_fkey(username,display_name,role)&status=eq.published&news_id=in.(" + newsIds.join(",") + ")"), [])
    : [];
  const official = officialRows.map(item => ({
    id: "news-" + item.id,
    news_id: item.id,
    category: item.category === "calciomercato" ? "mercato" : "per_te",
    body: officialNewsBody(item),
    image_url: "",
    is_official: true,
    created_at: item.created_at,
    reaction_count: 0,
    comment_count: newsCommentCounts[item.id] || 0,
    source: "news",
    source_url: item.source_url,
    context_note: newsNotes.find(note => Number(note.news_id) === Number(item.id)) || null,
    author: { username: "icv_scout", display_name: "ICV Scout", quiz_badge: "Ufficiale", role: "admin" },
  }));
  const merged = [...official, ...community].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  return { posts: merged, trending: communityTrending(merged), next_cursor: nextCursor };
}

async function communitySinglePost(env, postId) {
  const select = communityPostSelect();
  const rows = await sb(env, "/community_posts?id=eq." + encodeURIComponent(postId) + "&status=eq.published&select=" + select + "&limit=1");
  if (!rows.length) throw communityError("Post non trovato", 404);
  const hydratedRows = await attachQuotedCommunityPosts(env, rows);
  const [reactions, comments, reposts, votes, notes] = await Promise.all([
    safeAdminRead(() => sb(env, "/community_reactions?post_id=eq." + encodeURIComponent(postId) + "&type=eq.like&select=id"), []),
    safeAdminRead(() => sb(env, "/community_comments?post_id=eq." + encodeURIComponent(postId) + "&status=eq.published&select=id"), []),
    safeAdminRead(() => sb(env, "/community_reposts?post_id=eq." + encodeURIComponent(postId) + "&select=post_id"), []),
    safeAdminRead(() => sb(env, "/community_poll_votes?post_id=eq." + encodeURIComponent(postId) + "&select=option_index,user_id"), []),
    safeAdminRead(() => sb(env, "/community_context_notes?post_id=eq." + encodeURIComponent(postId) + "&status=eq.published&select=id,body,source_url,reliability,created_at,author:community_profiles!community_context_notes_author_id_fkey(username,display_name,role)&limit=1"), []),
  ]);
  const post = hydratedRows[0];
  return { ...post, reaction_count: reactions.length, comment_count: comments.length, repost_count: reposts.length, poll: post.poll_question ? communityPollData(post, votes, null) : null, context_note: notes[0] || null, source: "community" };
}

function communityPostSelect() {
  return "id,user_id,category,body,image_url,is_official,quote_post_id,poll_question,poll_options,poll_ends_at,scheduled_at,created_at,author:community_profiles!community_posts_user_id_fkey(id,username,display_name,avatar_url,quiz_badge,role)";
}

async function attachQuotedCommunityPosts(env, posts) {
  const quoteIds = [...new Set((posts || []).map(post => post.quote_post_id).filter(Boolean))];
  if (!quoteIds.length) return posts || [];
  const quoted = await safeAdminRead(
    () => sb(env, "/community_posts?id=in.(" + quoteIds.join(",") + ")&status=eq.published&select=id,body,image_url,created_at,author:community_profiles!community_posts_user_id_fkey(id,username,display_name,avatar_url,quiz_badge,role)"),
    []
  );
  const quoteMap = Object.fromEntries(quoted.map(post => [post.id, post]));
  return (posts || []).map(post => ({ ...post, quoted_post: quoteMap[post.quote_post_id] || null }));
}

async function communitySingleNews(env, newsId) {
  const rows = await safeAdminRead(() => sb(env, "/news?id=eq." + encodeURIComponent(newsId) + "&visible=eq.true&limit=1"), []);
  if (!rows.length) throw communityError("News non trovata", 404);
  const item = publicNewsRows(rows)[0];
  const [comments, notes] = await Promise.all([
    safeAdminRead(() => sb(env, "/community_comments?news_id=eq." + encodeURIComponent(newsId) + "&status=eq.published&select=id"), []),
    safeAdminRead(() => sb(env, "/community_context_notes?news_id=eq." + encodeURIComponent(newsId) + "&status=eq.published&select=id,body,source_url,reliability,created_at,author:community_profiles!community_context_notes_author_id_fkey(username,display_name,role)&limit=1"), []),
  ]);
  return {
    id: "news-" + item.id,
    news_id: item.id,
    category: item.category === "calciomercato" ? "mercato" : "per_te",
    body: officialNewsBody(item),
    image_url: "",
    is_official: true,
    created_at: item.created_at,
    reaction_count: 0,
    comment_count: comments.length,
    source: "news",
    source_url: item.source_url,
    context_note: notes[0] || null,
    author: { username: "icv_scout", display_name: "ICV Scout", quiz_badge: "Ufficiale", role: "admin" },
  };
}

async function communitySearch(env, query) {
  const q = cleanText(query || "").slice(0, 60);
  if (q.length < 2) return { players: [], profiles: [], posts: [], news: [] };
  const like = encodeURIComponent("*" + q.replace(/[%,]/g, "") + "*");
  const [players, profiles, posts, news] = await Promise.all([
    publicPlayerIndexData(env).then(rows => rows.filter(row => normalizeEntityText([row.name, ...(row.aliases || [])].join(" ")).includes(normalizeEntityText(q))).slice(0, 8)),
    safeAdminRead(() => sb(env, "/community_profiles?status=eq.active&or=(username.ilike." + like + ",display_name.ilike." + like + ")&select=id,username,display_name,avatar_url,quiz_badge,bio&limit=8"), []),
    safeAdminRead(() => sb(env, "/community_posts?status=eq.published&body=ilike." + like + "&select=id,body,category,created_at,author:community_profiles!community_posts_user_id_fkey(id,username,display_name,avatar_url,quiz_badge)&order=created_at.desc&limit=12"), []),
    safeAdminRead(() => sb(env, "/news?visible=eq.true&or=(title.ilike." + like + ",body.ilike." + like + ")&select=id,title,body,category,created_at,source_url&order=created_at.desc&limit=8"), []),
  ]);
  return { players, profiles, posts, news };
}

async function communityPublicProfile(env, username) {
  const profiles = await sb(env, "/community_profiles?username=eq." + encodeURIComponent(username.toLowerCase()) + "&status=eq.active&select=id,username,display_name,avatar_url,bio,quiz_badge,role,created_at&limit=1");
  const profile = profiles[0];
  if (!profile) throw communityError("Profilo non trovato", 404);
  const [posts, replies, repostRows, followers, following] = await Promise.all([
    safeAdminRead(() => sb(env, "/community_posts?user_id=eq." + encodeURIComponent(profile.id) + "&status=eq.published&select=id,user_id,category,body,image_url,is_official,created_at&order=created_at.desc&limit=20"), []),
    safeAdminRead(() => sb(env, "/community_comments?user_id=eq." + encodeURIComponent(profile.id) + "&status=eq.published&select=id,post_id,news_id,body,created_at,post:community_posts(id,body,category)&order=created_at.desc&limit=30"), []),
    safeAdminRead(() => sb(env, "/community_reposts?user_id=eq." + encodeURIComponent(profile.id) + "&select=created_at,post:community_posts!community_reposts_post_id_fkey(id,user_id,category,body,image_url,is_official,status,created_at,author:community_profiles!community_posts_user_id_fkey(id,username,display_name,avatar_url,quiz_badge))&order=created_at.desc&limit=30"), []),
    safeAdminRead(() => sb(env, "/community_follows?following_id=eq." + encodeURIComponent(profile.id) + "&select=follower_id"), []),
    safeAdminRead(() => sb(env, "/community_follows?follower_id=eq." + encodeURIComponent(profile.id) + "&select=following_id"), []),
  ]);
  const reposts = repostRows.filter(row => row.post && row.post.status === "published");
  return { profile, posts, replies, media: posts.filter(post => post.image_url), reposts, follower_count: followers.length, following_count: following.length };
}

function normalizeCommunityPoll(body) {
  const question = cleanText(body.poll_question || "").slice(0, 120);
  const options = Array.isArray(body.poll_options)
    ? body.poll_options.map(option => cleanText(option || "").slice(0, 80)).filter(Boolean).slice(0, 4)
    : [];
  if (!question && !options.length) return null;
  if (question.length < 4) throw communityError("Inserisci una domanda per il sondaggio", 400);
  if (options.length < 2) throw communityError("Il sondaggio deve avere almeno due opzioni", 400);
  if (new Set(options.map(option => option.toLowerCase())).size !== options.length) {
    throw communityError("Le opzioni del sondaggio devono essere diverse", 400);
  }
  const durationHours = Math.max(1, Math.min(168, Number(body.poll_duration_hours) || 24));
  return {
    question,
    options,
    ends_at: new Date(Date.now() + durationHours * 60 * 60 * 1000).toISOString(),
  };
}

function communityPollData(post, votes, viewerId) {
  const options = Array.isArray(post.poll_options) ? post.poll_options.slice(0, 4) : [];
  const postVotes = (votes || []).filter(vote => vote.post_id === post.id || !vote.post_id);
  const counts = options.map((_, index) => postVotes.filter(vote => Number(vote.option_index) === index).length);
  const selected = viewerId ? postVotes.find(vote => vote.user_id === viewerId) : null;
  const endsAt = post.poll_ends_at || null;
  return {
    question: cleanText(post.poll_question || ""),
    options: options.map((label, index) => ({ label, votes: counts[index] || 0 })),
    total_votes: counts.reduce((sum, count) => sum + count, 0),
    selected_option: selected ? Number(selected.option_index) : null,
    ends_at: endsAt,
    ended: Boolean(endsAt && new Date(endsAt) <= new Date()),
  };
}

async function communityPollSummary(env, postId, viewerId) {
  const rows = await sb(env, "/community_posts?id=eq." + encodeURIComponent(postId) + "&status=eq.published&select=id,poll_question,poll_options,poll_ends_at&limit=1");
  if (!rows.length || !rows[0].poll_question) throw communityError("Sondaggio non trovato", 404);
  const votes = await safeAdminRead(() => sb(env, "/community_poll_votes?post_id=eq." + encodeURIComponent(postId) + "&select=post_id,user_id,option_index"), []);
  return communityPollData(rows[0], votes, viewerId);
}

async function communityPreferences(env, userId) {
  const defaults = { replies: true, mentions: true, reactions: true, follows: true, official_news: true, match_room: true };
  const rows = await safeAdminRead(() => sb(env, "/community_notification_preferences?user_id=eq." + encodeURIComponent(userId) + "&select=replies,mentions,reactions,follows,official_news,match_room&limit=1"), []);
  return { ...defaults, ...(rows[0] || {}) };
}

async function createCommunityNotification(env, notification) {
  if (!notification.user_id || notification.user_id === notification.actor_id) return;
  const preferenceKey = {
    comment: "replies",
    reply: "replies",
    mention: "mentions",
    like: "reactions",
    repost: "reactions",
    quote: "reactions",
    follow: "follows",
    official_news: "official_news",
    match_room: "match_room",
  }[notification.type];
  if (preferenceKey) {
    const preferences = await communityPreferences(env, notification.user_id);
    if (preferences[preferenceKey] === false) return;
  }
  const row = {
    user_id: notification.user_id,
    actor_id: notification.actor_id || null,
    type: notification.type,
    post_id: notification.post_id || null,
    comment_id: notification.comment_id || null,
    news_id: notification.news_id || null,
    text: cleanText(notification.text || "").slice(0, 180),
  };
  await safeAdminRead(() => sb(env, "/community_notifications", { method: "POST", body: [row] }), null);
}

async function recordCommunityModeration(env, action) {
  await safeAdminRead(() => sb(env, "/community_moderation_actions", {
    method: "POST",
    body: [{
      moderator_label: "ICV Admin",
      target_user_id: action.target_user_id || null,
      post_id: action.post_id || null,
      comment_id: action.comment_id || null,
      action: cleanText(action.action || "moderation").slice(0, 80),
      reason: cleanText(action.reason || "").slice(0, 300) || null,
    }],
  }), null);
}

async function notifyCommunityMentions(env, actorId, text, target, excludedIds = []) {
  const usernames = [...new Set(Array.from(String(text || "").matchAll(/(?:^|\s)@([a-z0-9._]{3,24})\b/gi), match => match[1].toLowerCase()))];
  if (!usernames.length) return;
  const rows = await safeAdminRead(() => sb(env, "/community_profiles?username=in.(" + usernames.map(encodeURIComponent).join(",") + ")&status=eq.active&select=id"), []);
  const excluded = new Set([actorId, ...excludedIds].filter(Boolean));
  await Promise.all(rows.filter(row => !excluded.has(row.id)).map(row => createCommunityNotification(env, {
    user_id: row.id,
    actor_id: actorId,
    type: "mention",
    post_id: target.post_id,
    comment_id: target.comment_id,
    news_id: target.news_id,
    text: target.comment_id ? "ti ha menzionato in un commento" : "ti ha menzionato in un post",
  })));
}

async function communityNotifications(env, userId, filterName, before) {
  const filter = cleanText(filterName || "all").toLowerCase();
  const typeFilters = {
    mentions: "&type=eq.mention",
    interactions: "&type=in.(comment,reply,like,repost,quote,follow)",
    updates: "&type=in.(official_news,match_room)",
  };
  const typeFilter = typeFilters[filter] || "";
  const readFilter = filter === "unread" ? "&read_at=is.null" : "";
  const cursorFilter = before && !Number.isNaN(new Date(before).getTime()) ? "&created_at=lt." + encodeURIComponent(new Date(before).toISOString()) : "";
  const pageSize = 20;
  const stored = await safeAdminRead(() => sb(env, "/community_notifications?user_id=eq." + encodeURIComponent(userId) + typeFilter + readFilter + cursorFilter + "&select=id,type,text,read_at,created_at,post_id,comment_id,news_id,actor:community_profiles!community_notifications_actor_id_fkey(username,display_name,avatar_url)&order=created_at.desc&limit=" + (pageSize + 1)), null);
  if (Array.isArray(stored)) {
    const unreadRows = await safeAdminRead(() => sb(env, "/community_notifications?user_id=eq." + encodeURIComponent(userId) + "&read_at=is.null&select=id&limit=100"), []);
    const items = stored.slice(0, pageSize);
    return { items, unread_count: unreadRows.length, filter, next_cursor: stored.length > pageSize && items.length ? items[items.length - 1].created_at : null };
  }
  const profileRows = await safeAdminRead(() => sb(env, "/community_profiles?id=eq." + encodeURIComponent(userId) + "&select=username&limit=1"), []);
  const username = cleanText(profileRows[0] && profileRows[0].username).toLowerCase();
  const ownPosts = await safeAdminRead(() => sb(env, "/community_posts?user_id=eq." + encodeURIComponent(userId) + "&select=id,body&limit=80"), []);
  const ids = ownPosts.map(row => row.id);
  const postMap = Object.fromEntries(ownPosts.map(row => [row.id, row]));
  const postFilter = ids.length ? "in.(" + ids.join(",") + ")" : "eq.00000000-0000-0000-0000-000000000000";
  const mentionPattern = username ? encodeURIComponent("*@" + username + "*") : "*__no_username__*";
  const [comments, reactions, follows, mentionedPosts, mentionedComments] = await Promise.all([
    safeAdminRead(() => sb(env, "/community_comments?post_id=" + postFilter + "&user_id=neq." + encodeURIComponent(userId) + "&status=eq.published&select=id,post_id,body,created_at,actor:community_profiles!community_comments_user_id_fkey(username,display_name,avatar_url)&order=created_at.desc&limit=20"), []),
    safeAdminRead(() => sb(env, "/community_reactions?post_id=" + postFilter + "&user_id=neq." + encodeURIComponent(userId) + "&select=post_id,created_at,actor:community_profiles!community_reactions_user_id_fkey(username,display_name,avatar_url)&order=created_at.desc&limit=20"), []),
    safeAdminRead(() => sb(env, "/community_follows?following_id=eq." + encodeURIComponent(userId) + "&select=created_at,actor:community_profiles!community_follows_follower_id_fkey(username,display_name,avatar_url)&order=created_at.desc&limit=20"), []),
    safeAdminRead(() => sb(env, "/community_posts?user_id=neq." + encodeURIComponent(userId) + "&status=eq.published&body=ilike." + mentionPattern + "&select=id,body,created_at,actor:community_profiles!community_posts_user_id_fkey(username,display_name,avatar_url)&order=created_at.desc&limit=20"), []),
    safeAdminRead(() => sb(env, "/community_comments?user_id=neq." + encodeURIComponent(userId) + "&status=eq.published&body=ilike." + mentionPattern + "&select=id,post_id,news_id,body,created_at,actor:community_profiles!community_comments_user_id_fkey(username,display_name,avatar_url)&order=created_at.desc&limit=20"), []),
  ]);
  let items = [
    ...comments.filter(row => !username || !cleanText(row.body).toLowerCase().includes("@" + username)).map(row => ({ type: "comment", created_at: row.created_at, actor: row.actor, text: "ha commentato: " + cleanText(row.body).slice(0, 90), post_id: row.post_id, post: postMap[row.post_id] })),
    ...reactions.map(row => ({ type: "like", created_at: row.created_at, actor: row.actor, text: "ha messo Mi piace al tuo post", post_id: row.post_id, post: postMap[row.post_id] })),
    ...follows.map(row => ({ type: "follow", created_at: row.created_at, actor: row.actor, text: "ha iniziato a seguirti" })),
    ...mentionedPosts.map(row => ({ type: "mention", created_at: row.created_at, actor: row.actor, text: "ti ha menzionato in un post", post_id: row.id })),
    ...mentionedComments.map(row => ({ type: "mention", created_at: row.created_at, actor: row.actor, text: "ti ha menzionato in un commento", post_id: row.post_id, news_id: row.news_id })),
  ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  if (filter === "mentions") items = items.filter(item => item.type === "mention");
  if (filter === "interactions") items = items.filter(item => ["comment", "reply", "like", "repost", "quote", "follow"].includes(item.type));
  if (filter === "updates") items = items.filter(item => ["official_news", "match_room"].includes(item.type));
  if (filter === "unread") items = [];
  items = items.slice(0, pageSize);
  return { items, unread_count: 0, filter, next_cursor: null };
}

async function communitySavedPosts(env, userId) {
  return safeAdminRead(() => sb(env, "/community_saves?user_id=eq." + encodeURIComponent(userId) + "&select=created_at,post:community_posts!community_saves_post_id_fkey(id,user_id,category,body,image_url,is_official,status,created_at,author:community_profiles!community_posts_user_id_fkey(id,username,display_name,avatar_url,quiz_badge,role)),news:news!community_saves_news_id_fkey(id,title,body,source_url,category,created_at)&order=created_at.desc&limit=60"), []);
}

async function enforceCommunityRate(env, userId, action, maxCount, seconds) {
  const since = new Date(Date.now() - seconds * 1000).toISOString();
  const rows = await safeAdminRead(() => sb(env, "/community_activity?user_id=eq." + encodeURIComponent(userId) + "&action=eq." + encodeURIComponent(action) + "&created_at=gte." + encodeURIComponent(since) + "&select=id,created_at&order=created_at.asc&limit=" + maxCount), []);
  if (rows.length >= maxCount) {
    const oldest = new Date(rows[0].created_at).getTime();
    const retryAfter = Math.max(1, Math.ceil((oldest + seconds * 1000 - Date.now()) / 1000));
    const labels = { post: "post", comment: "commenti", match_message: "messaggi Match Room", report: "segnalazioni" };
    throw communityError(
      "Hai raggiunto il limite di " + maxCount + " " + (labels[action] || "operazioni") + " ogni " + communityDuration(seconds) + ". Riprova tra " + communityDuration(retryAfter) + ".",
      429,
      { code: "RATE_LIMIT", action, limit: maxCount, window_seconds: seconds, retry_after_seconds: retryAfter }
    );
  }
  await safeAdminRead(() => sb(env, "/community_activity", { method: "POST", body: [{ user_id: userId, action }] }), []);
}

function communityDuration(seconds) {
  if (seconds < 60) return seconds + " secondi";
  if (seconds < 3600) return Math.ceil(seconds / 60) + " minuti";
  return Math.ceil(seconds / 3600) + " ore";
}

async function assertCommunityUniqueContent(env, userId, kind, value) {
  const normalized = cleanText(value || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!normalized) return;
  const since = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  let path;
  if (kind === "post") path = "/community_posts?user_id=eq." + encodeURIComponent(userId) + "&status=eq.published&created_at=gte." + encodeURIComponent(since) + "&select=body&limit=20";
  else if (kind === "match") path = "/community_match_messages?user_id=eq." + encodeURIComponent(userId) + "&status=eq.published&created_at=gte." + encodeURIComponent(since) + "&select=body&limit=30";
  else path = "/community_comments?user_id=eq." + encodeURIComponent(userId) + "&status=eq.published&created_at=gte." + encodeURIComponent(since) + "&select=body&limit=30";
  const recent = await safeAdminRead(() => sb(env, path), []);
  if (recent.some(row => cleanText(row.body || "").toLowerCase().replace(/\s+/g, " ").trim() === normalized)) {
    throw communityError("Hai già pubblicato questo contenuto di recente.", 409);
  }
}

function normalizeCommunityMatchKey(value) {
  return cleanText(value || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 80);
}

const COMMUNITY_BLOCKED_LANGUAGE = [
  /\b(?:coglione|cogliona|coglioni|coglion[ae])\b/i,
  /\b(?:stronzo|stronza|stronzi|stronze)\b/i,
  /\b(?:bastardo|bastarda|bastardi|bastarde)\b/i,
  /\b(?:vaffanculo|fanculo)\b/i,
  /\b(?:figlio\s+di\s+puttana|figlia\s+di\s+puttana)\b/i,
  /\b(?:puttana|troia|zoccola)\b/i,
  /\b(?:merda|pezzo\s+di\s+merda)\b/i,
  /\b(?:idiota|imbecille|deficiente|ritardato|ritardata)\b/i,
  /\b(?:negro|negra|frocio|finocchio)\b/i,
];

function communityText(value, maxLength) {
  const text = cleanText(value || "").slice(0, maxLength);
  if (COMMUNITY_BLOCKED_LANGUAGE.some(pattern => pattern.test(text))) {
    throw communityError("Il contenuto contiene insulti o parole non consentite. Modificalo prima di pubblicare.", 422);
  }
  return text;
}

async function communityComments(env, postId) {
  const select = "id,post_id,parent_id,user_id,body,created_at,author:community_profiles!community_comments_user_id_fkey(id,username,display_name,avatar_url,quiz_badge)";
  return sb(env, "/community_comments?post_id=eq." + encodeURIComponent(postId) + "&status=eq.published&select=" + select + "&order=created_at.asc&limit=80");
}

async function communityNewsComments(env, newsId) {
  const select = "id,news_id,parent_id,user_id,body,created_at,author:community_profiles!community_comments_user_id_fkey(id,username,display_name,avatar_url,quiz_badge)";
  return sb(env, "/community_comments?news_id=eq." + encodeURIComponent(newsId) + "&status=eq.published&select=" + select + "&order=created_at.asc&limit=80");
}

function officialNewsBody(item) {
  const title = cleanText(item && item.title);
  const body = cleanText(item && item.body);
  if (!body || canonicalNewsTitle(body) === canonicalNewsTitle(title)) return title;
  return title + "\n\n" + body;
}

async function requireCommunityUser(request, env) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) throw communityError("Accedi per continuare", 401);
  const anonKey = env.SUPABASE_ANON_KEY;
  if (!anonKey) throw communityError("Configura SUPABASE_ANON_KEY su Cloudflare", 503);
  const response = await fetch(env.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/user", {
    headers: { apikey: anonKey, Authorization: "Bearer " + token },
  });
  if (!response.ok) throw communityError("Sessione scaduta: accedi di nuovo", 401);
  return response.json();
}

async function ensureCommunityProfile(env, user) {
  const existing = await safeAdminRead(() => sb(env, "/community_profiles?id=eq." + encodeURIComponent(user.id) + "&limit=1"), []);
  if (existing.length) return existing[0];
  const metadata = user.user_metadata || {};
  const fallback = cleanText(metadata.full_name || metadata.name || String(user.email || "Bianconero").split("@")[0]).slice(0, 60) || "Bianconero";
  const inserted = await sb(env, "/community_profiles?on_conflict=id", {
    method: "POST",
    body: [{
      id: user.id,
      username: "icv_" + String(user.id).replace(/-/g, "").slice(0, 10),
      display_name: fallback,
      avatar_url: cleanText(metadata.avatar_url || metadata.picture || "").slice(0, 700),
    }],
    prefer: "resolution=merge-duplicates,return=representation",
  });
  return inserted[0];
}

async function uploadCommunityFile(env, file, filename) {
  const contentType = cleanText(file.type || "image/jpeg").toLowerCase();
  if (!/^image\/(jpeg|png|webp|gif)$/.test(contentType)) throw communityError("Formato immagine non supportato", 400);
  if (file.size > MAX_COMMUNITY_UPLOAD_BYTES) throw communityError("Immagine troppo pesante: massimo 6 MB", 400);
  await ensureStorageBucket(env, COMMUNITY_BUCKET);
  const objectName = Date.now().toString(36) + "-" + safeStorageName(filename || file.name || "community", contentType);
  const base = env.SUPABASE_URL.replace(/\/$/, "");
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const response = await fetch(base + "/storage/v1/object/" + COMMUNITY_BUCKET + "/" + encodeURIComponent(objectName), {
    method: "POST",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": contentType, "x-upsert": "false" },
    body: await file.arrayBuffer(),
  });
  if (!response.ok) throw await communityStorageError(response);
  return base + "/storage/v1/object/public/" + COMMUNITY_BUCKET + "/" + encodeURIComponent(objectName);
}

async function uploadCommunityImage(env, body) {
  if (body.image_file) return uploadCommunityFile(env, body.image_file, body.filename || body.image_file.name);

  const match = String(body.image_data || "").match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([a-zA-Z0-9+/=\s]+)$/i);
  if (!match) throw communityError("Formato immagine non supportato", 400);
  const contentType = match[1].toLowerCase();
  const base64 = match[2].replace(/\s/g, "");
  const byteLength = Math.floor(base64.length * 3 / 4);
  if (byteLength > MAX_COMMUNITY_UPLOAD_BYTES) throw communityError("Immagine troppo pesante: massimo 6 MB", 400);

  await ensureStorageBucket(env, COMMUNITY_BUCKET);
  const objectName = Date.now().toString(36) + "-" + safeStorageName(body.filename || "avatar", contentType);
  const base = env.SUPABASE_URL.replace(/\/$/, "");
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const response = await fetch(base + "/storage/v1/object/" + COMMUNITY_BUCKET + "/" + encodeURIComponent(objectName), {
    method: "POST",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": contentType, "x-upsert": "false" },
    body: decodeBase64(base64),
  });
  if (!response.ok) throw await communityStorageError(response);
  return base + "/storage/v1/object/public/" + COMMUNITY_BUCKET + "/" + encodeURIComponent(objectName);
}

async function createCommunityUploadTicket(env, body) {
  const contentType = cleanText(body.content_type || "").toLowerCase();
  const size = Number(body.size || 0);
  if (!/^image\/(jpeg|png|webp|gif)$/.test(contentType)) throw communityError("Formato immagine non supportato", 400);
  if (!Number.isFinite(size) || size <= 0) throw communityError("Immagine non valida", 400);
  if (size > MAX_COMMUNITY_UPLOAD_BYTES) throw communityError("Immagine troppo pesante: massimo 6 MB", 400);

  await ensureStorageBucket(env, COMMUNITY_BUCKET);
  const objectName = Date.now().toString(36) + "-" + safeStorageName(body.filename || "avatar", contentType);
  const base = env.SUPABASE_URL.replace(/\/$/, "");
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const response = await fetch(base + "/storage/v1/object/upload/sign/" + COMMUNITY_BUCKET + "/" + encodeURIComponent(objectName), {
    method: "POST",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ upsert: false }),
  });
  if (!response.ok) throw await communityStorageError(response);
  const payload = await response.json();
  if (!payload.token) throw communityError("Supabase non ha generato il permesso di caricamento", 502);
  return {
    bucket: COMMUNITY_BUCKET,
    path: objectName,
    token: payload.token,
    url: base + "/storage/v1/object/public/" + COMMUNITY_BUCKET + "/" + encodeURIComponent(objectName),
  };
}

async function communityStorageError(response) {
  const raw = await response.text();
  let detail = "";
  try {
    const payload = JSON.parse(raw);
    detail = cleanText(payload.message || payload.error || "");
  } catch {
    detail = cleanText(raw);
  }
  console.error("Community image upload failed", response.status, detail.slice(0, 300));
  return communityError(detail ? "Caricamento immagine non riuscito: " + detail.slice(0, 160) : "Caricamento immagine non riuscito", 502);
}

function communityError(message, status, details) {
  const error = new Error(message);
  error.status = status;
  error.details = details || null;
  return error;
}

function normalizeCommunityCategory(value) {
  const category = cleanText(value || "per_te").toLowerCase().replace(/\s+/g, "_");
  return ["per_te", "mercato", "partite", "analisi"].includes(category) ? category : "per_te";
}

function normalizeCommunityUsername(value) {
  const username = cleanText(value || "").toLowerCase().replace(/[^a-z0-9._]/g, "").slice(0, 24);
  if (username.length < 3) throw communityError("Lo username deve avere almeno 3 caratteri", 400);
  return username;
}

function safeCommunityImageUrl(value) {
  const url = cleanText(value || "").slice(0, 700);
  if (!url) return null;
  if (!/^https:\/\//i.test(url)) throw communityError("Usa un URL immagine HTTPS", 400);
  return url;
}

function communityStoragePath(value) {
  const url = cleanText(value || "");
  const marker = "/storage/v1/object/public/" + COMMUNITY_BUCKET + "/";
  const index = url.indexOf(marker);
  if (index < 0) return "";
  try { return decodeURIComponent(url.slice(index + marker.length)); } catch { return ""; }
}

function countCommunityRows(rows) {
  return (rows || []).reduce((counts, row) => {
    counts[row.post_id] = (counts[row.post_id] || 0) + 1;
    return counts;
  }, {});
}

function countCommunityRowsBy(rows, field) {
  return (rows || []).reduce((counts, row) => {
    const key = row[field];
    if (key !== undefined && key !== null) counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {});
}

function communityTrending(posts) {
  const counts = {};
  (posts || []).forEach(post => {
    const tags = String(post.body || "").match(/#[\p{L}\p{N}_]+/gu) || [];
    tags.forEach(tag => { counts[tag] = (counts[tag] || 0) + 1; });
  });
  const fallback = [["#Juventus", 0], ["#MercatoJuve", 0], ["#SerieA", 0]];
  const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4);
  return (rows.length ? rows : fallback).map(item => ({ tag: item[0], count: item[1] }));
}

const ANALYTICS_EVENTS = new Set([
  "page_view", "navigation", "outbound_click",
  "community_post", "community_comment", "community_reaction",
  "community_repost", "community_save", "community_follow",
  "community_report", "community_match_message",
  "quiz_result", "newsletter_subscribe",
]);

async function analyticsRoute(request, env) {
  if (request.method !== "POST") return json({ error: "Metodo non consentito" }, 405);
  if (!hasSupabase(env)) return json({ accepted: false }, 202);
  const agent = cleanText(request.headers.get("User-Agent") || "");
  if (/bot|crawler|spider|headless|lighthouse|pagespeed|preview/i.test(agent)) return json({ accepted: false }, 202);
  const body = await readBody(request);
  const eventName = cleanText(body.event_name || "").toLowerCase();
  const sessionId = cleanText(body.session_id || "").replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 80);
  if (!ANALYTICS_EVENTS.has(eventName) || sessionId.length < 12) return json({ error: "Evento analytics non valido" }, 400);
  const path = normalizeAnalyticsPath(body.path);
  const pageType = normalizeAnalyticsLabel(body.page_type, 30, "site");
  const source = normalizeAnalyticsLabel(body.source, 60, "direct");
  const referrerHost = normalizeAnalyticsHost(body.referrer_host);
  const campaign = normalizeAnalyticsLabel(body.campaign, 100, "") || null;
  const deviceType = analyticsDeviceType(agent);
  const metadata = normalizeAnalyticsMetadata(body.metadata);
  await sb(env, "/analytics_events", {
    method: "POST",
    body: [{ event_name: eventName, session_id: sessionId, path, page_type: pageType, source, referrer_host: referrerHost, campaign, device_type: deviceType, metadata }],
    prefer: "return=minimal",
  });
  return json({ accepted: true }, 202);
}

async function adminAnalytics(request, env, url) {
  requireAdmin(request, env);
  if (request.method !== "GET") return json({ error: "Metodo non consentito" }, 405);
  if (!hasSupabase(env)) return json(emptyAnalyticsSummary(30));
  const days = Math.max(1, Math.min(90, Number(url.searchParams.get("days") || 30)));
  const end = new Date();
  const start = new Date(end.getTime() - days * 86400000);
  const previousStart = new Date(start.getTime() - days * 86400000);
  const rows = await safeAdminRead(() => sb(env, "/analytics_events?created_at=gte." + encodeURIComponent(previousStart.toISOString()) + "&select=event_name,session_id,path,page_type,source,referrer_host,campaign,device_type,metadata,created_at&order=created_at.desc&limit=10000"), []);
  const current = rows.filter(row => new Date(row.created_at) >= start);
  const previous = rows.filter(row => new Date(row.created_at) < start);
  return json({
    ...analyticsSummary(current, days, start, end),
    previous: analyticsSummary(previous, days, previousStart, start).totals,
    range: { days, start: start.toISOString(), end: end.toISOString() },
    capped: rows.length >= 10000,
  });
}

function matchAnalyticsUsage(rows) {
  const visits = new Set(), standings = new Set(), jumps = new Map(), maps = new Map();
  for (const row of rows) {
    const id = row.session_id;
    if (!id) continue;
    if (row.event_name === "page_view" && row.page_type === "classifica") standings.add(id);
    if (row.page_type !== "partita") continue;
    if (row.event_name === "page_view") visits.add(id);
    if (row.event_name !== "navigation") continue;
    const time = Date.parse(row.created_at);
    if (!Number.isFinite(time)) continue;
    if (row.metadata?.target === "match_stats_jump") jumps.set(id, Math.min(jumps.get(id) ?? Infinity, time));
    if (row.metadata?.target === "shot_map") maps.set(id, Math.max(maps.get(id) ?? -Infinity, time));
  }
  const usage = { visits: visits.size, standings: standings.size, jumps: 0, maps: 0, afterJump: 0 };
  for (const id of visits) {
    if (jumps.has(id)) usage.jumps++;
    if (maps.has(id)) usage.maps++;
    if (maps.has(id) && jumps.has(id) && maps.get(id) > jumps.get(id)) usage.afterJump++;
  }
  return usage;
}

function analyticsSummary(rows, days, start, end) {
  const pageViews = rows.filter(row => row.event_name === "page_view");
  const sessions = new Set(rows.map(row => row.session_id));
  const engagedSessions = new Set(rows.filter(row => row.event_name !== "page_view").map(row => row.session_id));
  const daily = [];
  for (let index = 0; index < days; index += 1) {
    const day = new Date(start.getTime() + index * 86400000).toISOString().slice(0, 10);
    const dayRows = rows.filter(row => String(row.created_at || "").slice(0, 10) === day);
    daily.push({ date: day, page_views: dayRows.filter(row => row.event_name === "page_view").length, sessions: new Set(dayRows.map(row => row.session_id)).size, actions: dayRows.filter(row => row.event_name !== "page_view").length });
  }
  return {
    totals: { page_views: pageViews.length, sessions: sessions.size, actions: rows.length - pageViews.length, engagement_rate: sessions.size ? Math.round(engagedSessions.size / sessions.size * 100) : 0 },
    daily,
    match_usage: matchAnalyticsUsage(rows),
    top_paths: analyticsTop(pageViews, "path", 10),
    top_sources: analyticsTop(pageViews, "source", 10),
    top_pages: analyticsTop(pageViews, "page_type", 8),
    devices: analyticsTop(pageViews, "device_type", 6),
    events: analyticsTop(rows.filter(row => row.event_name !== "page_view"), "event_name", 12),
    campaigns: analyticsTop(pageViews.filter(row => row.campaign), "campaign", 8),
  };
}

function analyticsTop(rows, field, limit) {
  const counts = new Map();
  rows.forEach(row => {
    const value = cleanText(row[field] || "unknown").slice(0, 240) || "unknown";
    counts.set(value, (counts.get(value) || 0) + 1);
  });
  return [...counts.entries()].sort((left, right) => right[1] - left[1]).slice(0, limit).map(([label, count]) => ({ label, count }));
}

function emptyAnalyticsSummary(days) {
  return { totals: { page_views: 0, sessions: 0, actions: 0, engagement_rate: 0 }, previous: { page_views: 0, sessions: 0, actions: 0, engagement_rate: 0 }, daily: [], match_usage: matchAnalyticsUsage([]), top_paths: [], top_sources: [], top_pages: [], devices: [], events: [], campaigns: [], range: { days }, capped: false };
}

function normalizeAnalyticsPath(value) {
  const path = cleanText(value || "/").split(/[?#]/)[0].slice(0, 240);
  return path.startsWith("/") ? path : "/";
}

function normalizeAnalyticsLabel(value, length, fallback) {
  const label = cleanText(value || "").toLowerCase().replace(/[^a-z0-9._:/-]/g, "-").replace(/-+/g, "-").slice(0, length);
  return label || fallback;
}

function normalizeAnalyticsHost(value) {
  const host = cleanText(value || "").toLowerCase().replace(/[^a-z0-9.-]/g, "").slice(0, 120);
  return host || null;
}

function normalizeAnalyticsMetadata(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).slice(0, 6).map(([key, item]) => [normalizeAnalyticsLabel(key, 40, "detail"), cleanText(item == null ? "" : item).slice(0, 180)]));
}

function analyticsDeviceType(agent) {
  if (/ipad|tablet/i.test(agent)) return "tablet";
  if (/mobile|iphone|android/i.test(agent)) return "mobile";
  return "desktop";
}

async function adminNews(request, env) {
  requireAdmin(request, env);

  if (!hasSupabase(env)) {
    return json({
      drafts: [],
      news: [],
      sources: DEFAULT_SOURCES,
      social: [],
      graphics: DEFAULT_GRAPHICS,
      market: [],
      matches: [],
      live_desk: [],
      runs: [],
      automation_monitor: buildAutomationMonitor([]),
      community_posts: [],
      community_reports: [],
      radar: DEFAULT_RADAR,
      setup: {
        supabase: false,
        message: "Configura SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY per salvare dati e automazioni.",
      },
    });
  }

  if (request.method === "GET") {
    const readWarnings = [];
    const readSection = async (section, action, fallback) => {
      try { return await action(); }
      catch { readWarnings.push(section); return fallback; }
    };
    const [drafts, news, sources, social, market, matches, runs, radar, graphics, communityPosts, communityReports, communityProfiles, communityComments, communityModerationActions, communityContextNotes] = await Promise.all([
      readSection("drafts", () => sb(env, "/news_drafts?order=created_at.desc&limit=80"), []),
      readSection("news", () => sb(env, "/news?order=created_at.desc&limit=80"), []),
      readSection("sources", () => getSources(env, { includeInactive: true }), []),
      safeAdminRead(() => sb(env, "/social_drafts?order=created_at.desc&limit=40"), []),
      safeAdminRead(() => sb(env, "/market_items?order=updated_at.desc&limit=60"), []),
      safeAdminRead(() => sb(env, "/match_reports?order=match_date.desc&limit=20"), []),
      readSection("monitor", () => readAutomationHistory(env), []),
      safeAdminRead(() => getSiteSetting(env, "radar_home", DEFAULT_RADAR), DEFAULT_RADAR),
      safeAdminRead(() => getSiteSetting(env, "graphics_gallery", DEFAULT_GRAPHICS), DEFAULT_GRAPHICS),
      safeAdminRead(() => sb(env, "/community_posts?select=id,user_id,category,body,image_url,is_official,status,created_at,author:community_profiles!community_posts_user_id_fkey(display_name,username)&order=created_at.desc&limit=80"), []),
      safeAdminRead(() => sb(env, "/community_reports?select=id,reason,status,created_at,post_id,comment_id,reporter:community_profiles!community_reports_reporter_id_fkey(display_name,username),post:community_posts(body),comment:community_comments(body)&order=created_at.desc&limit=80"), []),
      safeAdminRead(() => sb(env, "/community_profiles?select=id,username,display_name,avatar_url,quiz_badge,role,status,suspension_reason,suspended_until,created_at&order=created_at.desc&limit=100"), []),
      safeAdminRead(() => sb(env, "/community_comments?select=id,post_id,news_id,user_id,body,status,created_at,author:community_profiles!community_comments_user_id_fkey(display_name,username)&order=created_at.desc&limit=100"), []),
      safeAdminRead(() => sb(env, "/community_moderation_actions?select=id,action,reason,created_at,target_user_id,post_id,comment_id&order=created_at.desc&limit=100"), []),
      safeAdminRead(() => sb(env, "/community_context_notes?select=id,post_id,news_id,body,source_url,reliability,status,created_at&order=created_at.desc&limit=100"), []),
    ]);
    const conferenceConfig = conferenceSetting(await getSiteSetting(env,'featured_conference',{}));
    const conference = await safeAdminRead(() => featuredConference(env),null);
    const conferenceOptions = await safeAdminRead(() => conferenceRows(env,{mode:'auto'}),[]);
    const visibleNews = publicNewsRows(news).filter(item => item.visible !== false);
    const publicMarket = aggregateMarketItems(publicMarketRows(market));
    const homeInterval = Math.max(1, Number(env.HOME_AUTO_INTERVAL_HOURS || 6));
    return json({ read_warnings: readWarnings, drafts, news, sources, social, highlights_config:await safeAdminRead(() => readHighlightsSetting(env),{mode:'off'}), conference_config:conferenceConfig, featured_conference:conference, conference_options:conferenceOptions.map(row=>({id:row.id,hook:row.hook,published_at:row.published_at})), market: publicMarket, matches, live_desk: buildLiveDeskEntries({ news: visibleNews, market: publicMarket, matches }, 20), runs, automation_monitor: readWarnings.includes("monitor") ? null : buildAutomationMonitor(runs, { cadences: { home_autopilot: homeInterval, news: homeInterval, market: 6, match_center: 1 / 60, instagram_import: env.IG_ACCESS_TOKEN ? homeInterval : null, youtube_scout: youtubeScoutEnabled(env) ? 24 : null } }), radar, graphics, community_posts: communityPosts, community_reports: communityReports, community_profiles: communityProfiles, community_comments: communityComments, community_moderation_actions: communityModerationActions, community_context_notes: communityContextNotes });
  }

  const body = await readBody(request);
  if (request.method === 'PATCH' && body.type === 'featured_conference') {
    if (!['auto','manual','off'].includes(body.mode)) return json({error:'Modalita non valida'},400);
    const setting=conferenceSetting(body);
    if (setting.mode === 'manual') {
      if (!setting.post_id || !['pre','post','press'].includes(body.phase)) return json({error:'Seleziona video e tipo di conferenza'},400);
      if (!chooseConference(await conferenceRows(env,setting),setting)) return json({error:'Video non pubblicato o non visibile'},400);
    }
    await setSiteSetting(env,'featured_conference',setting);
    return json({conference_config:setting,featured_conference:await featuredConference(env)});
  }
  if (request.method === 'PATCH' && body.type === 'featured_highlights') {
    let setting;
    try { setting = highlightsSetting(body); }
    catch (error) { return json({error:error.message},400); }
    if (setting.mode === 'manual') {
      const [previous, saved, reports] = await Promise.all([
        readHighlightsSetting(env), getSiteSetting(env, 'match_highlights', []),
        sb(env, '/match_reports?status=in.(finished,FINISHED,awarded,AWARDED)&order=match_date.desc&limit=80'),
      ]);
      const archive = Array.isArray(saved) ? saved : [];
      for (const item of [previous, setting]) {
        if (!publicHighlights(item)) continue;
        if (!item.match_id) {
          const candidates = reports.filter(row => {
            const payload = matchSourcePayload(row.source_payload);
            return (!item.match_date || item.match_date === matchDay(row.match_date)) && namesMatch(item.title, {home:payload.homeTeam?.name,away:payload.awayTeam?.name});
          });
          if (candidates.length === 1) item.match_id = String(candidates[0].match_id);
        }
        if (item.match_id) {
          const index = archive.findIndex(entry => String(entry.match_id) === item.match_id);
          if (index >= 0) archive.splice(index, 1);
          archive.unshift(item);
        }
      }
      await setSiteSetting(env, 'match_highlights', archive.slice(0, 80));
    }
    await setSiteSetting(env,'featured_highlights',setting);
    return json({highlights_config:setting,featured_highlights:publicHighlights(setting)});
  }
  if (request.method === "POST") {
    if (body.type === "community_context_note") {
      const noteBody = communityText(body.body, 600);
      const postId = body.post_id && /^[0-9a-f-]{36}$/i.test(body.post_id) ? body.post_id : null;
      const newsId = Number.isFinite(Number(body.news_id)) ? Number(body.news_id) : null;
      if (noteBody.length < 20 || (!postId && !newsId)) return json({ error: "Nota o contenuto di destinazione non validi" }, 400);
      let adminProfiles = await safeAdminRead(() => sb(env, "/community_profiles?role=eq.admin&status=eq.active&select=id&order=created_at.asc&limit=1"), []);
      if (!adminProfiles.length) adminProfiles = await safeAdminRead(() => sb(env, "/community_profiles?status=eq.active&select=id&order=created_at.asc&limit=1"), []);
      if (!adminProfiles.length) return json({ error: "Nessun profilo Community attivo disponibile per firmare la Nota ICV" }, 409);
      const allowedReliability = ["official", "verified", "developing", "rumor"];
      const reliability = allowedReliability.includes(body.reliability) ? body.reliability : "verified";
      const sourceUrl = /^https?:\/\//i.test(cleanText(body.source_url || "")) ? cleanText(body.source_url).slice(0, 1000) : null;
      const inserted = await sb(env, "/community_context_notes", { method: "POST", body: [{ post_id: postId, news_id: newsId, author_id: adminProfiles[0].id, body: noteBody, source_url: sourceUrl, reliability, status: "published" }], prefer: "return=representation" });
      return json({ note: inserted[0] }, 201);
    }
    if (body.type === "manual_news") {
      const inserted = await insertNewsRow(env, {
          title: body.title,
          body: body.body,
          category: body.category || "juventus",
          urgency: normalizeNewsUrgencyForDb(body.urgency),
          source: body.source || "ICV",
          visible: body.visible !== false,
          auto_fetched: false,
          reliability: body.reliability || "trusted",
          editorial_status: body.editorial_status || "Confermato",
      });
      return json({ news: inserted[0] });
    }

    if (body.type === "approve_draft") {
      if (!Number.isSafeInteger(Number(body.id)) || Number(body.id) <= 0) return json({ error: "Bozza non valida" }, 400);
      const draft = await getOne(env, "/news_drafts?id=eq." + encodeURIComponent(body.id));
      const payload = normalizeNewsInsertPayload({
          title: body.title || draft.title,
          body: body.body || draft.body,
          category: body.category || draft.category,
          urgency: normalizeNewsUrgencyForDb(body.urgency || draft.urgency),
          source: draft.source_name,
          source_url: draft.source_url,
          visible: true,
          auto_fetched: true,
          reliability: draft.reliability,
          editorial_status: body.editorial_status || statusFromReliability(draft.reliability),
      });
      try {
        const approve = news => sb(env, "/rpc/icv_approve_news_draft", { method: "POST", body: { p_draft_id: Number(body.id), p_news: news } });
        let result;
        try { result = await approve(payload); }
        catch (error) { if (!isSupabaseCheckConstraintError(error)) throw error; result = await approve(compatNewsInsertPayload(payload)); }
        return json(result);
      } catch (error) {
        if (/ICV_DRAFT_DISCARDED/.test(error.message)) return json({ error: "La bozza e stata scartata. Aggiorna l'elenco." }, 409);
        throw error;
      }
    }

    if (body.type === "source") {
      const inserted = await sb(env, "/sources", {
        method: "POST",
        body: [{
          name: body.name,
          url: body.url,
          category: body.category || "juventus",
          reliability: body.reliability || "trusted",
          active: body.active !== false,
        }],
        prefer: "return=representation",
      });
      return json({ source: inserted[0] });
    }

    if (body.type === "instagram_pick") {
      const inserted = await sb(env, "/social_drafts", {
        method: "POST",
        body: [{
          platform: "instagram",
          hook: body.hook || "Post Instagram",
          caption: body.caption || "",
          post_url: body.post_url,
          media_type: body.media_type || "post",
          status: "published",
          visible: body.visible !== false,
        }],
        prefer: "return=representation",
      });
      return json({ social: inserted[0] });
    }

    if (body.type === "radar_settings") {
      const radar = normalizeRadar(body.radar);
      await setSiteSetting(env, "radar_home", radar);
      return json({ radar });
    }

    if (body.type === "graphic_inline") {
      let imageUrl = "";
      try {
        imageUrl = inlineGraphicImage(body);
      } catch (err) {
        return json({ error: err.message || "Errore caricamento grafica" }, 400);
      }
      if (!imageUrl) return json({ error: "Immagine non valida" }, 400);
      const current = await getSiteSetting(env, "graphics_gallery", DEFAULT_GRAPHICS);
      const graphics = normalizeGraphics([
        {
          id: "g_" + Date.now().toString(36),
          title: body.title,
          image_url: imageUrl,
          link_url: body.link_url,
          visible: body.visible !== false,
          created_at: new Date().toISOString(),
        },
        ...(Array.isArray(current) ? current : []),
      ]);
      await setSiteSetting(env, "graphics_gallery", graphics);
      return json({ graphic: graphics[0], graphics });
    }

    if (body.type === "graphic_upload") {
      let imageUrl = "";
      try {
        imageUrl = await uploadGraphicImage(env, body);
      } catch (err) {
        imageUrl = inlineGraphicImage(body);
        if (!imageUrl) return json({ error: err.message || "Errore caricamento grafica" }, 400);
      }
      const current = await getSiteSetting(env, "graphics_gallery", DEFAULT_GRAPHICS);
      const graphics = normalizeGraphics([
        {
          id: "g_" + Date.now().toString(36),
          title: body.title,
          image_url: imageUrl,
          link_url: body.link_url,
          visible: body.visible !== false,
          created_at: new Date().toISOString(),
        },
        ...(Array.isArray(current) ? current : []),
      ]);
      await setSiteSetting(env, "graphics_gallery", graphics);
      return json({ graphic: graphics[0], graphics });
    }

    if (body.type === "graphic") {
      if (!cleanText(body.image_url || "")) return json({ error: "URL immagine richiesto" }, 400);
      const current = await getSiteSetting(env, "graphics_gallery", DEFAULT_GRAPHICS);
      const graphics = normalizeGraphics([
        {
          id: "g_" + Date.now().toString(36),
          title: body.title,
          image_url: body.image_url,
          link_url: body.link_url,
          visible: body.visible !== false,
          created_at: new Date().toISOString(),
        },
        ...(Array.isArray(current) ? current : []),
      ]);
      await setSiteSetting(env, "graphics_gallery", graphics);
      return json({ graphic: graphics[0], graphics });
    }

    if (body.type === "migrate_graphics_to_storage") {
      const current = normalizeGraphics(await getSiteSetting(env, "graphics_gallery", DEFAULT_GRAPHICS));
      let migrated = 0;
      const graphics = [];
      for (const item of current) {
        if (!String(item.image_url || "").startsWith("data:image/")) {
          graphics.push(item);
          continue;
        }
        const imageUrl = await uploadGraphicImage(env, {
          image_data: item.image_url,
          filename: item.title || "grafica-icv",
        });
        graphics.push({ ...item, image_url: imageUrl });
        migrated += 1;
      }
      await setSiteSetting(env, "graphics_gallery", graphics);
      return json({ migrated, graphics });
    }
  }

  if (request.method === "PATCH") {
    if (body.type === "source_status") {
      if (typeof body.active !== "boolean") return json({ error: "Stato fonte non valido" }, 400);
      const allSources = await getSources(env, { includeInactive: true });
      const source = allSources.find(item => sourceKey(item) === canonicalNewsUrl(body.url));
      if (!source) return json({ error: "Fonte non trovata" }, 404);
      if (source.id) {
        await sb(env, "/sources?url=eq." + encodeURIComponent(source.url), { method: "PATCH", body: { active: body.active } });
      } else {
        await sb(env, "/sources", { method: "POST", body: [{ name: source.name, url: source.url, category: source.category, reliability: source.reliability, active: body.active }] });
      }
      return json({ ok: true, active: body.active });
    }
    if (body.type === "match_override") {
      const matchId = cleanText(body.match_id).slice(0, 80);
      if (!matchId) return json({ error: "Seleziona una partita" }, 400);
      const match = await getOne(env, "/match_reports?match_id=eq." + encodeURIComponent(matchId));
      const sourcePayload = matchSourcePayload(match.source_payload);
      if (body.clear === true) {
        delete sourcePayload.icv_manual;
        const restored = matchReportFromFootballData(sourcePayload, {
          sourceUrl: sourcePayload.icv_meta && sourcePayload.icv_meta.source_url,
        });
        const updated = await sb(env, "/match_reports?id=eq." + encodeURIComponent(match.id), {
          method: "PATCH",
          body: restored ? {
            status: restored.status,
            title: restored.title,
            summary: restored.summary,
            tactical_key: restored.tactical_key,
            source_payload: sourcePayload,
            updated_at: restored.updated_at,
          } : { source_payload: sourcePayload, updated_at: new Date().toISOString() },
          prefer: "return=representation",
        });
        return json({ match: updated[0], manual_override: false });
      }

      const allowedStatuses = ["pre_match", "in_play", "halftime", "finished", "postponed", "cancelled", "suspended"];
      const status = cleanText(body.status).toLowerCase();
      if (!allowedStatuses.includes(status)) return json({ error: "Stato partita non valido" }, 400);
      const homeScore = matchScoreValue(body.home_score);
      const awayScore = matchScoreValue(body.away_score);
      const homeScoreProvided = body.home_score !== "" && body.home_score != null;
      const awayScoreProvided = body.away_score !== "" && body.away_score != null;
      if ((homeScoreProvided && homeScore == null) || (awayScoreProvided && awayScore == null)) return json({ error: "Punteggio non valido" }, 400);
      if ((homeScore == null) !== (awayScore == null)) return json({ error: "Inserisci entrambi i punteggi" }, 400);
      const minute = body.minute === "" || body.minute == null ? null : Math.min(Math.max(Number(body.minute), 0), 130);
      if (minute != null && !Number.isFinite(minute)) return json({ error: "Minuto non valido" }, 400);
      const manual = {
        active: true,
        status,
        home_score: homeScore,
        away_score: awayScore,
        minute,
        scorers: cleanText(body.scorers).slice(0, 500),
        mvp: cleanText(body.mvp).slice(0, 120),
        worst: cleanText(body.worst).slice(0, 120),
        note: cleanText(body.note).slice(0, 300),
        updated_at: new Date().toISOString(),
      };
      sourcePayload.icv_manual = manual;
      const baseReport = { ...match, source_payload: sourcePayload };
      const fields = manualMatchReportFields(baseReport, manual);
      const updated = await sb(env, "/match_reports?id=eq." + encodeURIComponent(match.id), {
        method: "PATCH",
        body: { ...fields, source_payload: sourcePayload, updated_at: manual.updated_at },
        prefer: "return=representation",
      });
      await logRun(env, "match_manual_override", { ok: true, match_id: matchId, status, updated_at: manual.updated_at });
      return json({ match: updated[0], manual_override: true });
    }
    if (body.type === "delete_community_context_note") {
      await sb(env, "/community_context_notes?id=eq." + encodeURIComponent(body.id), { method: "PATCH", body: { status: "hidden" } });
      return json({ ok: true });
    }
    if (body.type === "hide_community_post" || body.type === "restore_community_post") {
      const status = body.type === "hide_community_post" ? "hidden" : "published";
      await sb(env, "/community_posts?id=eq." + encodeURIComponent(body.id), { method: "PATCH", body: { status, updated_at: new Date().toISOString() } });
      await recordCommunityModeration(env, { action: body.type, post_id: body.id, reason: cleanText(body.reason || "Azione manuale") });
      return json({ ok: true, status });
    }

    if (body.type === "close_community_report") {
      await sb(env, "/community_reports?id=eq." + encodeURIComponent(body.id), { method: "PATCH", body: { status: "closed" } });
      return json({ ok: true });
    }
    if (body.type === "hide_community_comment" || body.type === "restore_community_comment") {
      const status = body.type === "hide_community_comment" ? "hidden" : "published";
      await sb(env, "/community_comments?id=eq." + encodeURIComponent(body.id), { method: "PATCH", body: { status } });
      await recordCommunityModeration(env, { action: body.type, comment_id: body.id, reason: cleanText(body.reason || "Azione manuale") });
      return json({ ok: true, status });
    }
    if (body.type === "suspend_community_user" || body.type === "restore_community_user") {
      const status = body.type === "suspend_community_user" ? "suspended" : "active";
      const reason = cleanText(body.reason || "Violazione delle regole della Community").slice(0, 300);
      const days = Math.min(365, Math.max(1, Number(body.days) || 7));
      const suspendedUntil = status === "suspended" ? new Date(Date.now() + days * 86400000).toISOString() : null;
      await sb(env, "/community_profiles?id=eq." + encodeURIComponent(body.id), { method: "PATCH", body: { status, suspension_reason: status === "suspended" ? reason : null, suspended_until: suspendedUntil, updated_at: new Date().toISOString() } });
      if (status === "suspended") await sb(env, "/community_posts?user_id=eq." + encodeURIComponent(body.id), { method: "PATCH", body: { status: "hidden", updated_at: new Date().toISOString() } });
      await recordCommunityModeration(env, { action: body.type, target_user_id: body.id, reason: status === "suspended" ? reason + " (" + days + " giorni)" : reason });
      await createCommunityNotification(env, { user_id: body.id, type: "moderation", text: status === "suspended" ? "Il tuo profilo è stato sospeso: " + reason : "Il tuo profilo è stato riattivato" });
      return json({ ok: true, status, suspended_until: suspendedUntil });
    }

    if (body.type === "discard_draft") {
      const discarded = await sb(env, "/news_drafts?id=eq." + encodeURIComponent(body.id) + "&review_status=neq.approved", {
        method: "PATCH",
        body: { review_status: "discarded" },
        prefer: "return=representation",
      });
      if (!discarded.length) return json({ error: "Bozza gia approvata o non disponibile. Aggiorna l'elenco." }, 409);
      return json({ ok: true });
    }

    if (body.type === "update_draft") {
      const updated = await sb(env, "/news_drafts?id=eq." + encodeURIComponent(body.id), {
        method: "PATCH",
        body: pick(body, ["title", "body", "category", "urgency", "editorial_note", "review_status"]),
        prefer: "return=representation",
      });
      return json({ draft: updated[0] });
    }

    if (body.type === "toggle_news") {
      const updated = await sb(env, "/news?id=eq." + encodeURIComponent(body.id), {
        method: "PATCH",
        body: { visible: body.visible },
        prefer: "return=representation",
      });
      return json({ news: updated[0] });
    }

    if (body.type === "toggle_social") {
      const updated = await sb(env, "/social_drafts?id=eq." + encodeURIComponent(body.id), {
        method: "PATCH",
        body: { visible: body.visible, updated_at: new Date().toISOString() },
        prefer: "return=representation",
      });
      return json({ social: updated[0] });
    }

    if (body.type === "toggle_graphic") {
      const current = normalizeGraphics(await getSiteSetting(env, "graphics_gallery", DEFAULT_GRAPHICS));
      const graphics = current.map(item => item.id === body.id ? { ...item, visible: body.visible !== false } : item);
      await setSiteSetting(env, "graphics_gallery", graphics);
      return json({ graphics });
    }

    if (body.type === "move_graphic") {
      const current = normalizeGraphics(await getSiteSetting(env, "graphics_gallery", DEFAULT_GRAPHICS));
      const index = current.findIndex(item => item.id === body.id);
      const target = index + (body.direction === "down" ? 1 : -1);
      if (index >= 0 && target >= 0 && target < current.length) {
        const graphics = current.slice();
        const moving = graphics[index];
        graphics[index] = graphics[target];
        graphics[target] = moving;
        await setSiteSetting(env, "graphics_gallery", graphics);
        return json({ graphics });
      }
      return json({ graphics: current });
    }

    if (body.type === "delete_graphic") {
      const current = normalizeGraphics(await getSiteSetting(env, "graphics_gallery", DEFAULT_GRAPHICS));
      const graphics = current.filter(item => item.id !== body.id);
      await setSiteSetting(env, "graphics_gallery", graphics);
      return json({ graphics });
    }
  }

  if (request.method === "DELETE") {
    await sb(env, "/news?id=eq." + encodeURIComponent(body.id), { method: "DELETE" });
    return json({ ok: true });
  }

  return json({ error: "Azione non supportata" }, 400);
}

async function adminAutomate(request, env) {
  requireAdmin(request, env);
  const body = await readBody(request);
  const action = body.action || "fetch_news";

  if (action === "fetch_news") {
    const sources = await getSources(env);
    const result = await fetchNewsDrafts(env, sources);
    await logRun(env, "news", result);
    return json(result);
  }

  if (action === "match_center") {
    const result = await generateMatchCenter(env);
    await logRun(env, "match_center", result);
    return json(result);
  }

  if (action === "market") {
    const result = await runMarketAutomation(env);
    await logRun(env, "market", result);
    return json(result);
  }

  if (action === "social") {
    const result = await generateSocialDrafts(env);
    await logRun(env, "social", result);
    return json(result);
  }

  if (action === "instagram_import") {
    try {
      const result = await importInstagramMedia(env);
      await logRun(env, "instagram_import", result);
      return json(result);
    } catch (err) {
      await logRun(env, "instagram_import", automationFailure(err, "Errore Instagram"));
      throw err;
    }
  }

  if (action === "youtube_scout") {
    if (!youtubeScoutEnabled(env)) return json(youtubeScoutDisabledResult());
    const result = await runYoutubeScoutAutomation(env);
    return json(result);
  }

  if (action === "home_autopilot") {
    const result = await runHomeAutopilot(env, { force: true, includeMarket: body.include_market !== false });
    return json(result);
  }

  return json({ error: "Automazione non supportata" }, 400);
}

async function runMarketAutomation(env, options = {}) {
  try {
    const rawSources = options.sources || await getSources(env);
    const marketSources = rawSources.filter(s => s.category === "calciomercato");
    const defaultLimit = marketSources.length ? marketSources.length : DEFAULT_SOURCES.length;
    const sources = (marketSources.length ? marketSources : DEFAULT_SOURCES)
      .filter(s => s.category === "calciomercato" || !marketSources.length)
      .slice(0, Math.max(1, Number(options.sourceLimit || defaultLimit)));
    return await generateMarketDrafts(env, sources, { draftLimit: options.draftLimit || 8 });
  } catch (err) {
    return { ok: false, error: err.message || "Errore mercato", scanned: 0, inserted: 0, market_items: 0 };
  }
}

async function runYoutubeScoutAutomation(env) {
  if (!youtubeScoutEnabled(env)) return youtubeScoutDisabledResult();
  let result;
  try {
    result = await generateYoutubeScoutDrafts(env);
  } catch (err) {
    result = { ok: false, error: err.message || "Errore YouTube Scout", scanned: 0, inserted: 0 };
  }
  await logRun(env, "youtube_scout", result);
  return result;
}

function youtubeScoutEnabled(env) {
  return String(env.YOUTUBE_SCOUT_ENABLED || "").trim().toLowerCase() === "true";
}

function youtubeScoutDisabledResult() {
  return {
    ok: true,
    disabled: true,
    scanned: 0,
    inserted: 0,
    skipped: 0,
    errors: [],
    message: "YouTube Scout disattivato: non crea bozze automatiche.",
  };
}

async function isolatedAutomation(env, action, body = {}) {
  // Each authenticated phase gets its own Cloudflare subrequest allowance.
  const response = await fetch("https://icvscout-2026.pages.dev/api/cron/" + (action === "news-batch" ? action : "task"), {
    method: "POST", redirect: "manual",
    headers: { "Content-Type": "application/json", "X-ICV-Cron-Token": env.CRON_SECRET || env.ADMIN_TOKEN },
    body: JSON.stringify({ ...body, action }),
    signal: AbortSignal.timeout(action === "news-batch" ? 45000 : 90000),
  });
  if (response.status >= 300 && response.status < 400) {
    if (response.body) await response.body.cancel();
    throw new Error("Reindirizzamento inatteso della fase automazione");
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const error = new Error(payload?.provider === "instagram" && payload.error || "Fase automazione non disponibile (HTTP " + response.status + ")");
    if (payload?.provider === "instagram") error.details = pick(payload, ["provider", "provider_status", "provider_code", "provider_subcode", "action"]);
    throw error;
  }
  const result = await response.json();
  if (!result || result.ok !== true) throw new Error(result?.error || "Fase automazione non confermata");
  return result;
}

async function authorizedCronPost(request, env) {
  const expected = env.CRON_SECRET || env.ADMIN_TOKEN;
  const supplied = request.headers.get("X-ICV-Cron-Token");
  if (request.method !== "POST" || !expected || !supplied) return false;
  const encode = new TextEncoder();
  const hashes = await Promise.all([expected, supplied].map(value => crypto.subtle.digest("SHA-256", encode.encode(value))));
  const left = new Uint8Array(hashes[0]), right = new Uint8Array(hashes[1]);
  let difference = 0;
  for (let index = 0; index < left.length; index++) difference |= left[index] ^ right[index];
  return difference === 0;
}

async function cronTask(request, env) {
  if (!await authorizedCronPost(request, env)) return json({ error: "Accesso non autorizzato" }, 401);
  const { action } = await readBody(request);
  let result, type;
  if (action === "fetch_news") { type = "news"; result = await fetchNewsDrafts(env, await getSources(env)); }
  else if (action === "market") { type = action; result = await runMarketAutomation(env); }
  else if (action === "instagram_import") { type = action; result = await importInstagramMedia(env, { renew: true }); }
  else if (action === "match_center") { type = action; result = await generateMatchCenter(env); }
  else return json({ error: "Fase non supportata" }, 400);
  await logRun(env, type, result);
  return json(result);
}

async function cronNewsBatch(request, env) {
  if (!await authorizedCronPost(request, env)) return json({ error: "Accesso non autorizzato" }, 401);
  const body = await readBody(request);
  const source = (await getSources(env)).find(item => item.url === body.source_url && item.active !== false);
  if (!source || isBlacklistedSource(env, source)) return json({ error: "Fonte non disponibile" }, 400);
  const offset = Number(body.offset || 0);
  if (!Number.isInteger(offset) || offset < 0 || offset > 32) return json({ error: "Posizione non valida" }, 400);
  return json(await fetchNewsDraftBatch({ ...env, newsRequestBudget: { remaining: 40 } }, [source], { offset, cleanup: body.cleanup === true }));
}

async function fetchNewsDrafts(env, sources, options = {}) {
  const deadline = Date.now() + 35000;
  const active = sources.filter(source => source.active !== false && !isBlacklistedSource(env, source));
  const latest = await latestAutomationRun(env, options.type || "news");
  const cursor = automationRunPayload(latest).continuation;
  let start = cursor ? active.findIndex(source => source.url === cursor.source_url) : 0;
  if (start < 0) start = 0;
  const total = { ok: true, scanned: 0, inserted: 0, published: 0, updated: 0, skipped_duplicates: 0, skipped_blacklisted: 0, errors: [], sources_report: [], discoveries: [] };
  const reports = new Map();
  let batches = 0;
  for (let index = start; index < active.length; index++) {
    const source = active[index];
    let offset = index === start && cursor?.source_url === source.url ? Number(cursor.offset || 0) : 0;
    do {
      if (batches >= (options.maxBatches || 24) || batches > 0 && Date.now() >= deadline) {
        total.continuation = { source_url: source.url, offset };
        total.warning = "Giro parziale: le fonti rimanenti saranno controllate nel prossimo giro.";
        total.sources_report = [...reports.values()];
        return total;
      }
      try {
        const batch = await isolatedAutomation(env, "news-batch", { source_url: source.url, offset, cleanup: batches === 0 });
        if (!Array.isArray(batch.sources_report) || !Object.hasOwn(batch, "next_offset") || batch.next_offset != null && (!Number.isInteger(batch.next_offset) || batch.next_offset <= offset || batch.next_offset > 32)) throw new Error("Risposta del blocco news incompleta");
        for (const key of ["scanned", "inserted", "published", "updated", "skipped_duplicates", "skipped_blacklisted"]) total[key] += Number(batch[key] || 0);
        total.errors.push(...(batch.errors || []));
        for (const discovery of batch.discoveries || []) addFetchDiscovery(total.discoveries, { ...discovery, sourceName: discovery.source, sourceUrl: discovery.source_url }, discovery.outcome);
        for (const report of batch.sources_report || []) {
          const previous = reports.get(report.url) || { source: report.source, url: report.url };
          for (const [key, value] of Object.entries(report)) if (typeof value === "number") previous[key] = Number(previous[key] || 0) + value;
          if (report.error) previous.error = report.error;
          if (report.warning) previous.warning = report.warning;
          reports.set(report.url, previous);
        }
        offset = batch.next_offset;
      } catch (error) {
        total.errors.push({ source: source.name, error: error.message });
        reports.set(source.url, { source: source.name, url: source.url, error: error.message });
        offset = null;
      }
      batches++;
    } while (offset != null);
  }
  total.sources_report = [...reports.values()];
  return total;
}

async function fetchNewsDraftBatch(env, sources, options = {}) {
  let scanned = 0;
  let inserted = 0;
  let published = 0;
  let updated = 0;
  let skippedDuplicates = 0;
  let skippedBlacklisted = 0;
  const errors = [];
  const sourcesReport = [];
  const discoveries = [];
  const recentNews = await recentNewsRows(env);
  const recentDrafts = await recentDraftRows(env);
  const romanoCleanup = options.cleanup ? await cleanupFabrizioRows(env, recentNews, recentDrafts, 4) : { updated: 0, errors: [] };
  updated += romanoCleanup.updated;
  if (romanoCleanup.errors.length) errors.push(...romanoCleanup.errors);
  const queueCleanup = options.cleanup ? await cleanupNewsDraftQueue(env, recentDrafts) : { discarded: 0, errors: [] };
  updated += queueCleanup.discarded;
  if (queueCleanup.errors.length) errors.push(...queueCleanup.errors);
  const activeRecentDrafts = recentDrafts.filter(row => row.review_status !== "discarded");

  let nextOffset = null;
  for (const source of sources.filter(s => s.active !== false)) {
    const report = {
      source: source.name,
      url: source.url,
      scanned: 0,
      relevant: 0,
      inserted: 0,
      published: 0,
      updated: 0,
      skipped_duplicates: 0,
      skipped_stale: 0,
      skipped_noise: 0,
      skipped_off_topic: 0,
    };
    try {
      if (isBlacklistedSource(env, source)) {
        skippedBlacklisted++;
        continue;
      }

      const items = (await fetchSourceItems(source, env.newsRequestBudget)).slice(0, itemScanLimitForSource(source));
      const offset = options.offset || 0;
      scanned += offset === 0 ? items.length : 0;
      report.scanned = offset === 0 ? items.length : 0;
      nextOffset = offset + 4 < items.length ? offset + 4 : null;

      for (const item of items.slice(offset, offset + 4)) {
        const normalized = normalizeGoogleTitle(item.title);
        const title = normalized.title;
        const sourceName = normalized.source || item.source || source.name;
        const rejection = newsItemRejectionReason(item, title, item.description, source, sourceName);
        if (rejection) {
          report["skipped_" + rejection] = (report["skipped_" + rejection] || 0) + 1;
          continue;
        }
        report.relevant++;
        const url = item.link || source.url;
        const body = cleanNewsDescription(item.description || title, sourceName, title).slice(0, 500);
        const category = source.category || inferCategory(title);
        const reliability = reliabilityForSourceTier(sourceTier(env, source, sourceName, url));
        if (reliability === "blacklist") {
          skippedBlacklisted++;
          continue;
        }
        const urgency = inferUrgency(title, body, category, reliability);
        const editorialStatus = statusFromReliability(reliability);
        const hash = await digest(dedupeKey(title, sourceName, item.pubDate));
        const candidate = { title, body, category, urgency, sourceName, sourceUrl: url, reliability, editorialStatus };

        const existingNews = findExistingNewsInRows(recentNews, candidate);
        if (existingNews) {
          const wasUpdated = await updateExistingNewsFromCandidate(env, existingNews, candidate);
          if (wasUpdated) {
            Object.assign(existingNews, {
              body: candidate.body && candidate.body.length > String(existingNews.body || "").length ? candidate.body : existingNews.body,
              source: mergeSourceNames(existingNews.source, candidate.sourceName),
              source_url: existingNews.source_url || candidate.sourceUrl,
              reliability: priorityForReliability(candidate.reliability) > priorityForReliability(existingNews.reliability) ? candidate.reliability : existingNews.reliability,
              editorial_status: priorityForReliability(candidate.reliability) > priorityForReliability(existingNews.reliability) ? candidate.editorialStatus : existingNews.editorial_status,
              urgency: priorityForUrgency(candidate.urgency) > priorityForUrgency(existingNews.urgency) ? candidate.urgency : existingNews.urgency,
            });
            updated++;
            report.updated++;
          }
          addFetchDiscovery(discoveries, candidate, wasUpdated ? "updated" : "published_duplicate");
          skippedDuplicates++;
          report.skipped_duplicates++;
          continue;
        }

        const existingDraft = findExistingDraftInRows(activeRecentDrafts, candidate, hash);
        if (existingDraft) {
          if (existingDraft.review_status === "approved") {
            skippedDuplicates++; report.skipped_duplicates++;
            addFetchDiscovery(discoveries, candidate, "published_duplicate");
            continue;
          }
          const promotedDraft = await promoteExistingDraftFromCandidate(env, existingDraft, candidate, activeRecentDrafts);
          Object.assign(existingDraft, promotedDraft);
          if (shouldAutoPublishCandidate(env, source, candidate)) {
            const news = await publishDraftAsNews(env, promotedDraft, { skipExistingCheck: true });
            if (news) {
              recentNews.unshift(news);
              await markDraftApproved(env, existingDraft.id);
              existingDraft.review_status = "approved";
              published++;
              report.published++;
            }
          } else if (promotedDraft.review_status === "ready" && existingDraft.review_status !== "ready") {
            updated++;
            report.updated++;
          }
          addFetchDiscovery(discoveries, candidate, existingDraft.review_status === "approved" ? "auto_published" : (promotedDraft.review_status === "ready" ? "draft_ready" : "draft_duplicate"));
          skippedDuplicates++;
          report.skipped_duplicates++;
          continue;
        }

        const trustedConfirmation = reliability === "trusted" ? findTrustedConfirmationInRows(activeRecentDrafts, candidate) : null;
        const shouldPublish = shouldAutoPublishCandidate(env, source, candidate);
        const reviewStatus = shouldPublish ? "ready" : reviewStatusForReliability(reliability, trustedConfirmation);
        const existingDraftByHash = await sb(env, "/news_drafts?content_hash=eq." + encodeURIComponent(hash) + "&select=id&limit=1");
        if (existingDraftByHash.length) {
          addFetchDiscovery(discoveries, candidate, "draft_duplicate");
          skippedDuplicates++;
          report.skipped_duplicates++;
          continue;
        }
        let draftRows = [];
        try {
          draftRows = await sb(env, "/news_drafts?on_conflict=content_hash", {
            method: "POST",
            body: [{
              title,
              body,
              category,
              urgency,
              source_name: sourceName,
              source_url: url,
              reliability,
              editorial_status: editorialStatus,
              review_status: reviewStatus,
              content_hash: hash,
              raw_payload: {
                ...item,
                source_policy: {
                  tier: reliability,
                  auto_publish: shouldPublish,
                  trusted_confirmation: trustedConfirmation,
                },
              },
            }],
            prefer: "resolution=ignore-duplicates,return=representation",
          });
        } catch (err) {
          if (isSupabaseEmptyJsonError(err) || isSupabaseUniqueViolation(err)) {
            skippedDuplicates++;
            report.skipped_duplicates++;
            continue;
          }
          throw err;
        }
        if (!draftRows.length) {
          addFetchDiscovery(discoveries, candidate, "draft_duplicate");
          skippedDuplicates++;
          report.skipped_duplicates++;
          continue;
        }
        const draft = draftRows[0];
        if (draft) activeRecentDrafts.unshift(draft);
        inserted++;
        report.inserted++;
        let autoPublished = false;
        if (shouldPublish) {
          const news = await publishDraftAsNews(env, draft, { skipExistingCheck: true });
          if (news) {
            recentNews.unshift(news);
            await markDraftApproved(env, draft.id);
            draft.review_status = "approved";
            published++;
            report.published++;
            autoPublished = true;
          }
        }
        addFetchDiscovery(discoveries, candidate, autoPublished ? "auto_published" : "new_draft");
      }
    } catch (err) {
      nextOffset = null;
      if (isTransientFetchError(err)) {
        report.warning = err.message;
      } else {
        report.error = err.message;
        errors.push({ source: source.name, error: err.message });
      }
    } finally {
      sourcesReport.push(report);
    }
  }

  return { ok: true, scanned, inserted, published, updated, skipped_duplicates: skippedDuplicates, skipped_blacklisted: skippedBlacklisted, errors, sources_report: sourcesReport, discoveries, romano_cleanup: romanoCleanup, queue_cleanup: queueCleanup, next_offset: nextOffset };
}

function addFetchDiscovery(rows, candidate, outcome) {
  if (!Array.isArray(rows) || !candidate) return;
  if (rows.length >= 30) {
    if (outcome === "published_duplicate" || outcome === "draft_duplicate") return;
    const duplicateIndex = rows.findIndex(row => row.outcome === "published_duplicate" || row.outcome === "draft_duplicate");
    if (duplicateIndex < 0) return;
    rows.splice(duplicateIndex, 1);
  }
  rows.push({
    title: cleanText(candidate.title),
    source: cleanText(candidate.sourceName),
    source_url: candidate.sourceUrl || null,
    reliability: cleanText(candidate.reliability) || "aggregator",
    outcome,
  });
}

async function generateMarketDrafts(env, sources, options = {}) {
  const result = await fetchNewsDrafts(env, sources, { type: "market", maxBatches: 12 });
  const draftLimit = Math.max(1, Math.min(Number(options.draftLimit || 8), 12));
  const drafts = await sb(env, "/news_drafts?category=eq.calciomercato&review_status=in.(needs_review,ready)&order=created_at.desc&limit=" + draftLimit);
  let inserted = 0;
  const errors = Array.isArray(result.errors) ? result.errors.slice() : [];

  for (const draft of drafts) {
    if (isStaleMarketDraft(draft)) continue;
    const player = marketTopicName({ player_name: extractPlayer(draft.title), note: draft.title }).slice(0, 80);
    if (!player || player === "Mercato Juve") continue;
    try {
      const existing = await sb(env, "/market_items?player_name=eq." + encodeURIComponent(player) + "&select=id,source_name,source_url,reliability,status,note&limit=1");
      const sourceName = cleanText(draft.source_name || "").slice(0, 120);
      const sourceUrl = draft.source_url;
      const payload = {
        player_name: player,
        status: draft.editorial_status === "Rumor" ? "da verificare" : "monitorato",
        category: "calciomercato",
        source_name: sourceName,
        source_url: sourceUrl,
        reliability: draft.reliability || "rumor",
        note: cleanText(draft.title || "").slice(0, 500),
        updated_at: new Date().toISOString(),
      };
      if (existing.length) {
        payload.source_name = mergeSourceNames(existing[0].source_name, sourceName);
        payload.source_url = existing[0].source_url || sourceUrl;
        payload.reliability = bestReliability(existing[0].reliability, payload.reliability);
        payload.status = mergedMarketStatus(existing[0].status, payload.status, payload.reliability);
        await sb(env, "/market_items?id=eq." + existing[0].id, { method: "PATCH", body: payload });
      } else {
        await sb(env, "/market_items", { method: "POST", body: [payload] });
        inserted++;
      }
    } catch (err) {
      errors.push({ draft: draft.id, title: draft.title, error: err.message || "Errore market item" });
    }
  }

  return { ...result, errors, market_items: inserted };
}

function isStaleMarketDraft(draft) {
  const createdAt = new Date(draft && draft.created_at || 0).getTime();
  if (!createdAt) return false;
  return Date.now() - createdAt > 72 * 3600000;
}

export async function generateScheduledMatchCenter(env, now = new Date()) {
  if (!env.FOOTBALL_DATA_KEY) return { ok: false, error: "FOOTBALL_DATA_KEY non configurata" };
  const time = now.getTime();
  const rows = await sb(env, "/match_reports?select=match_id,match_date,status&match_date=gte." + encodeURIComponent(new Date(time - 4 * 3600000).toISOString()) + "&order=match_date.asc&limit=30");
  const eligible = rows.filter(row => !["postponed", "cancelled", "suspended"].includes(String(row.status).toLowerCase()));
  const active = eligible.filter(row => /^\d+$/.test(String(row.match_id)) && Date.parse(row.match_date) >= time - 4 * 3600000 && Date.parse(row.match_date) <= time + 90 * 60000);
  if (active.length) {
    let changed = 0;
    for (const row of active.slice(0, 2)) {
      const sourceUrl = "https://api.football-data.org/v4/matches/" + row.match_id;
      const match = await fetchJson(sourceUrl, { "X-Auth-Token": env.FOOTBALL_DATA_KEY, "X-Unfold-Lineups": "true", "X-Unfold-Bookings": "true", "X-Unfold-Subs": "true", "X-Unfold-Goals": "true" });
      const report = matchReportFromFootballData(match, { sourceUrl });
      if (!report) throw new Error("Il provider non ha restituito la partita richiesta");
      if (await upsertMatchReport(env, report)) changed++;
    }
    const finished = active.every(row => ["finished", "awarded"].includes(String(row.status).toLowerCase()));
    return { ok: true, mode: "match_window", matches: active.length, changed, next_check_at: new Date(time + (finished ? 300000 : 60000)).toISOString() };
  }
  const lastCalendar = await latestAutomationRun(env, "match_calendar");
  let refreshed = null;
  if (!lastCalendar || lastCalendar.status === "error" || !Number.isFinite(Date.parse(lastCalendar.created_at)) || time - Date.parse(lastCalendar.created_at) >= 6 * 3600000) {
    refreshed = await generateMatchCenter(env, { calendarOnly: true });
    await logRun(env, "match_calendar", refreshed);
  }
  const nextMatch = eligible.find(row => Date.parse(row.match_date) > time);
  const kickoff = Math.min(Date.parse(nextMatch?.match_date) || Infinity, Date.parse(refreshed?.next_match_at) || Infinity);
  const next = Math.max(time + 60000, Math.min(time + 30 * 60000, kickoff - 90 * 60000));
  return { ok: refreshed?.ok !== false, skipped: !refreshed, reason: "outside_match_window", ...(refreshed ? { calendar: refreshed } : {}), next_check_at: new Date(next).toISOString() };
}

async function generateMatchCenter(env, options = {}) {
  const key = env.FOOTBALL_DATA_KEY;
  if (!key) return { ok: false, error: "FOOTBALL_DATA_KEY non configurata" };

  const now = new Date();
  const dateFrom = isoDateOffset(now, -3);
  const dateTo = isoDateOffset(now, 60);
  const headers = {
    "X-Auth-Token": key,
    ...(!options.calendarOnly ? {
    "X-Unfold-Lineups": "true",
    "X-Unfold-Bookings": "true",
    "X-Unfold-Subs": "true",
    "X-Unfold-Goals": "true",
    } : {}),
  };
  const sourceUrl = "https://api.football-data.org/v4/teams/109/matches?dateFrom=" + dateFrom + "&dateTo=" + dateTo + "&limit=30";
  const data = await fetchJson(sourceUrl, headers);
  if (!Array.isArray(data.matches)) return { ok: false, error: "Risposta calendario del provider non valida" };
  const reports = (data.matches || []).map(match => matchReportFromFootballData(match, { sourceUrl })).filter(Boolean)
    .filter(report => !options.calendarOnly || report.status === "pre_match" && Date.parse(report.match_date) > now.getTime());
  if (!reports.length && !options.calendarOnly) {
    return { ok: false, error: "Il provider non ha restituito partite Juventus nel periodo controllato", date_from: dateFrom, date_to: dateTo };
  }
  const writes = await Promise.all(reports.map(report => upsertMatchReport(env, report, options)));
  const live = reports.filter(report => ["live", "in_play", "paused", "halftime"].includes(report.status));
  const finished = reports.filter(report => report.status === "finished");
  const scheduled = reports.filter(report => report.status === "pre_match").sort((a, b) => new Date(a.match_date) - new Date(b.match_date));
  return {
    ok: true,
    matches: reports.length,
    changed: writes.filter(Boolean).length,
    next_match: scheduled[0] ? scheduled[0].title : null,
    next_match_at: scheduled[0]?.match_date || null,
    final_results: finished.length,
    live_matches: live.length,
    checked_at: new Date().toISOString(),
    date_from: dateFrom,
    date_to: dateTo,
  };
}

function isoDateOffset(value, days) {
  const date = new Date(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function footballDataMatchStatus(value) {
  const status = cleanText(value).toUpperCase();
  if (["IN_PLAY", "LIVE", "EXTRA_TIME", "PENALTY_SHOOTOUT"].includes(status)) return "in_play";
  if (["PAUSED", "HALFTIME", "HALF_TIME"].includes(status)) return "halftime";
  if (["FINISHED", "AWARDED"].includes(status)) return "finished";
  if (status === "POSTPONED") return "postponed";
  if (status === "CANCELLED") return "cancelled";
  if (status === "SUSPENDED") return "suspended";
  return "pre_match";
}

function footballDataGoals(match) {
  return (Array.isArray(match && match.goals) ? match.goals : []).map(goal => ({
    minute: Number.isFinite(Number(goal.minute)) ? Number(goal.minute) : null,
    injuryTime: Number.isFinite(Number(goal.injuryTime)) ? Number(goal.injuryTime) : null,
    type: cleanText(goal.type || "REGULAR"),
    team: goal.team ? { id: goal.team.id, name: cleanText(goal.team.name) } : null,
    scorer: goal.scorer ? { id: goal.scorer.id, name: cleanText(goal.scorer.name) } : null,
    assist: goal.assist ? { id: goal.assist.id, name: cleanText(goal.assist.name) } : null,
    score: goal.score || null,
  })).filter(goal => goal.scorer && goal.scorer.name);
}

function footballDataScorers(goals) {
  return (goals || []).map(goal => {
    const minute = goal.minute == null ? "" : " " + goal.minute + (goal.injuryTime ? "+" + goal.injuryTime : "") + "'";
    return goal.scorer.name + minute;
  }).join(" · ");
}

function matchReportFromFootballData(match, options = {}) {
  if (!match || !match.id || !match.homeTeam || !match.awayTeam) return null;
  match = correctScheduledJuventusMatch(match);
  const home = cleanText(match.homeTeam.name);
  const away = cleanText(match.awayTeam.name);
  const isHome = Number(match.homeTeam.id) === 109;
  const opponent = isHome ? away : home;
  const status = footballDataMatchStatus(match.status);
  const score = match.score && (match.score.fullTime || match.score.regularTime) || {};
  const hasScore = score.home != null && score.away != null &&
    Number.isFinite(Number(score.home)) && Number.isFinite(Number(score.away));
  const scoreline = hasScore ? `${Number(score.home)}-${Number(score.away)}` : "";
  const goals = footballDataGoals(match);
  const scorers = footballDataScorers(goals);
  const matchName = isHome ? `Juventus-${opponent}` : `${opponent}-Juventus`;
  const isFinal = status === "finished";
  const isLive = ["in_play", "halftime"].includes(status);
  const fetchedAt = new Date().toISOString();
  return {
    match_id: String(match.id),
    opponent,
    competition: cleanText(match.competition && match.competition.name),
    match_date: match.utcDate,
    status,
    title: (isFinal || isLive) && scoreline ? `${home} ${scoreline} ${away}` : "Verso " + matchName,
    summary: isFinal && scoreline
      ? `Finale · ${home} ${scoreline} ${away}` + (scorers ? ` · ${scorers}` : "")
      : isLive && scoreline
        ? `In diretta · ${home} ${scoreline} ${away}` + (scorers ? ` · ${scorers}` : "")
        : "",
    tactical_key: "",
    source_payload: {
      ...match,
      goals,
      icv_meta: {
        provider: "football-data.org",
        source_url: options.sourceUrl || "https://api.football-data.org/v4/teams/109/matches",
        fetched_at: fetchedAt,
      },
    },
    updated_at: fetchedAt,
  };
}

export async function upsertMatchReport(env, report, options = {}) {
  const existing = await sb(env, "/match_reports?match_id=eq." + encodeURIComponent(report.match_id) + "&select=id,source_payload,opponent,competition,match_date,status,title,summary,tactical_key&limit=1");
  if (existing.length) {
    const previousPayload = matchSourcePayload(existing[0].source_payload);
    if (options.calendarOnly) {
      report = { ...report, source_payload: { ...previousPayload, ...report.source_payload, goals: previousPayload.goals || report.source_payload.goals } };
    }
    const manual = previousPayload.icv_manual;
    const nextReport = manual && manual.active !== false
      ? { ...report, source_payload: { ...report.source_payload, icv_manual: manual }, ...manualMatchReportFields(report, manual) }
      : report;
    if (matchReportSnapshot(existing[0]) === matchReportSnapshot(nextReport)) return false;
    await sb(env, "/match_reports?id=eq." + existing[0].id, { method: "PATCH", body: nextReport });
    return true;
  }
  await sb(env, "/match_reports", { method: "POST", body: [report] });
  return true;
}

function matchReportSnapshot(report) {
  const payload = matchSourcePayload(report.source_payload);
  const { fetched_at, ...meta } = payload.icv_meta || {};
  const snapshot = {
    opponent: report.opponent, competition: report.competition, match_date: report.match_date,
    status: report.status, title: report.title, summary: report.summary, tactical_key: report.tactical_key,
    source_payload: { ...payload, icv_meta: meta },
  };
  // PostgreSQL JSONB can return object keys in a different order than the provider.
  const canonical = value => Array.isArray(value) ? value.map(canonical)
    : value && typeof value === "object" ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
  return JSON.stringify(canonical(snapshot));
}

function matchSourcePayload(value) {
  if (value && typeof value === "object") return value;
  if (typeof value === "string") {
    try { return JSON.parse(value) || {}; } catch { return {}; }
  }
  return {};
}

function matchScoreValue(value) {
  if (value === "" || value == null) return null;
  const score = Number(value);
  return Number.isInteger(score) && score >= 0 && score <= 30 ? score : null;
}

function manualMatchReportFields(report, manual) {
  const status = footballDataMatchStatus(manual.status || report.status);
  const payload = matchSourcePayload(report.source_payload);
  const home = cleanText(payload.homeTeam && payload.homeTeam.name);
  const away = cleanText(payload.awayTeam && payload.awayTeam.name);
  const hasScore = Number.isFinite(Number(manual.home_score)) && Number.isFinite(Number(manual.away_score));
  const scoreline = hasScore ? `${Number(manual.home_score)}-${Number(manual.away_score)}` : "";
  const isFinal = status === "finished";
  const isLive = ["in_play", "halftime"].includes(status);
  const prefix = isFinal ? "Finale" : isLive ? "In diretta" : "";
  return {
    status,
    title: scoreline && (isFinal || isLive) ? `${home} ${scoreline} ${away}` : report.title,
    summary: prefix && scoreline ? `${prefix} · ${home} ${scoreline} ${away}` + (cleanText(manual.scorers) ? ` · ${cleanText(manual.scorers)}` : "") : report.summary,
    tactical_key: cleanText(manual.mvp || manual.note || report.tactical_key),
  };
}

async function generateSocialDrafts(env) {
  const news = await sb(env, "/news?visible=eq.true&order=created_at.desc&limit=8");
  let inserted = 0;
  for (const item of news) {
    const existing = await sb(env, "/social_drafts?news_id=eq." + item.id + "&select=id&limit=1");
    if (existing.length) continue;
    await sb(env, "/social_drafts", {
      method: "POST",
      body: [{
        news_id: item.id,
        platform: "instagram",
        hook: hookFromTitle(item.title),
        caption: buildCaption(item),
        card_text: item.title,
        status: "draft",
      }],
    });
    inserted++;
  }
  return { ok: true, inserted };
}

async function generateYoutubeScoutDrafts(env) {
  if (!hasSupabase(env)) throw new Error("Configura Supabase per salvare le bozze YouTube Scout");
  if (!transcriptApiKey(env)) throw new Error("Configura TRANSCRIPT_API_KEY su Cloudflare per YouTube Scout");

  const channels = youtubeScoutChannels(env);
  const maxPerChannel = Math.max(1, Math.min(Number(env.YOUTUBE_SCOUT_MAX_PER_CHANNEL || 1), 3));
  let scanned = 0;
  let inserted = 0;
  const errors = [];
  const channelReports = [];

  for (const channel of channels) {
    const report = {
      channel: channel.name,
      handle: channel.channel,
      videos: 0,
      relevant: 0,
      scanned: 0,
      inserted: 0,
      skipped: 0,
      errors: [],
    };
    try {
      const videos = (await fetchYoutubeLatestVideos(env, channel.channel)).slice(0, 15);
      report.videos = videos.length;
      const relevant = videos.filter(isRelevantYoutubeVideo).slice(0, maxPerChannel);
      report.relevant = relevant.length;
      scanned += relevant.length;
      report.scanned = relevant.length;

      for (const video of relevant) {
        const videoId = youtubeVideoId(video);
        if (!videoId) {
          const detail = { channel: channel.name, video: videoTitle(video), error: "Video senza ID riconoscibile" };
          errors.push(detail);
          report.errors.push(detail);
          continue;
        }
        const hash = await digest("youtube-scout|" + videoId);
        const existing = await sb(env, "/news_drafts?content_hash=eq." + encodeURIComponent(hash) + "&select=id&limit=1");
        if (existing.length) {
          report.skipped++;
          continue;
        }

        const transcript = await fetchYoutubeTranscript(env, videoId);
        const transcriptText = normalizeTranscriptText(transcript);
        if (!hasUsableYoutubeTranscript(transcriptText)) {
          const detail = { channel: channel.name, video: videoTitle(video), error: "Trascrizione non utile o non Juventus-related" };
          errors.push(detail);
          report.errors.push(detail);
          continue;
        }

        const title = youtubeDraftTitle(video, transcriptText);
        const body = youtubeDraftBody(video, transcriptText, channel.name);
        const insertedRows = await sb(env, "/news_drafts?on_conflict=content_hash", {
          method: "POST",
          body: [{
            title,
            body,
            category: inferCategory(title + " " + body),
            urgency: inferUrgency(title + " " + body),
            source_name: "YouTube · " + channel.name,
            source_url: youtubeVideoUrl(videoId),
            reliability: "trusted",
            editorial_status: "Da verificare",
            review_status: "needs_review",
            editorial_note: "Bozza generata da YouTube Scout usando trascrizione. Verificare sempre prima di approvare.",
            content_hash: hash,
            raw_payload: {
              channel: channel.name,
              video_id: videoId,
              video_title: videoTitle(video),
              published_at: video.published_at || video.published || video.publishedAt || null,
              transcript_excerpt: transcriptText.slice(0, 1200),
            },
          }],
          prefer: "resolution=ignore-duplicates,return=representation",
        });
        if (!insertedRows.length) {
          report.skipped++;
          continue;
        }
        inserted++;
        report.inserted++;
      }
    } catch (err) {
      const detail = { channel: channel.name, error: err.message || "Errore canale YouTube" };
      errors.push(detail);
      report.errors.push(detail);
    }
    channelReports.push(report);
  }

  return { ok: true, scanned, inserted, skipped: channelReports.reduce((sum, item) => sum + item.skipped, 0), errors, channels: channelReports };
}

async function instagramAccess(env, renew = false) {
  const key = "instagram_token_encrypted_v1";
  return resolveInstagramToken(env.IG_ACCESS_TOKEN, {
    renew,
    read: async () => {
      const rows = await sb(env, "/site_settings?key=eq." + key + "&select=value&limit=1");
      return rows[0]?.value || null;
    },
    save: async value => {
      await sb(env, "/site_settings?on_conflict=key", {
        method: "POST",
        body: [{ key, value, updated_at: new Date().toISOString() }],
        prefer: "resolution=merge-duplicates,return=minimal",
      });
    },
    refresh: token => fetchInstagramJson("https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=" + encodeURIComponent(token)),
  });
}

async function importInstagramMedia(env, { renew = false } = {}) {
  if (!env.IG_ACCESS_TOKEN) throw new Error("Configura IG_ACCESS_TOKEN per importare Instagram");
  const access = await instagramAccess(env, renew);
  const fields = "id,caption,media_type,media_url,permalink,timestamp,thumbnail_url";
  const url = "https://graph.instagram.com/me/media?fields=" + encodeURIComponent(fields) + "&limit=25&access_token=" + encodeURIComponent(access.token);
  const data = await fetchInstagramJson(url);
  const media = Array.isArray(data.data) ? data.data : [];
  const existingRows = await sb(env, "/social_drafts?platform=eq.instagram&post_url=not.is.null&select=id,post_url,visible&limit=200");
  const existingByUrl = new Map();
  for (const row of existingRows) {
    if (row.post_url && !existingByUrl.has(row.post_url)) existingByUrl.set(row.post_url, row);
  }
  const newRows = [];

  for (const item of media) {
    if (!item.permalink) continue;
    const existing = existingByUrl.get(item.permalink);
    const payload = {
      platform: "instagram",
      hook: hookFromCaption(item.caption) || labelInstagramMedia(item.media_type),
      caption: item.caption || "",
      card_text: item.caption || labelInstagramMedia(item.media_type),
      post_url: item.permalink,
      media_type: String(item.media_type || "post").toLowerCase(),
      instagram_id: item.id,
      media_url: item.media_url || item.thumbnail_url || "",
      thumbnail_url: item.thumbnail_url || item.media_url || "",
      published_at: item.timestamp || null,
      status: "published",
      visible: existing ? existing.visible !== false : true,
      updated_at: new Date().toISOString(),
    };

    if (existing) {
      await sb(env, "/social_drafts?id=eq." + existing.id, { method: "PATCH", body: payload });
    } else {
      newRows.push(payload);
    }
  }

  if (newRows.length) await sb(env, "/social_drafts", { method: "POST", body: newRows });

  return {
    ok: true, imported: media.length, inserted: newRows.length,
    ...(access.warning ? { warning: access.warning } : {}),
    ...(access.expiresAt ? { instagram_token_expires_at: access.expiresAt } : {}),
    ...(access.refreshed ? { instagram_token_refreshed: true } : {}),
  };
}

async function fetchInstagramJson(url) {
  const response = await fetch(url, {
    headers: {
      "Accept": "application/json",
      "User-Agent": "ICV Scout/1.0",
    },
  });
  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }
  if (!response.ok) {
    const failure = instagramFailureDetails(response.status, data);
    const error = new Error(failure.message);
    error.status = failure.status;
    error.details = failure.details;
    throw error;
  }
  return data;
}

function instagramFailureDetails(httpStatus, payload) {
  const meta = payload && typeof payload.error === "object" ? payload.error : {};
  const providerMessage = cleanText(meta.message || "");
  const code = Number(meta.code || 0);
  const subcode = Number(meta.error_subcode || 0);
  let message = "Instagram non ha completato l'importazione (HTTP " + Number(httpStatus || 500) + ")";
  let action = "retry";

  if (code === 190 || Number(httpStatus) === 401) {
    message = "Token Instagram scaduto o revocato. Genera un nuovo token Meta e aggiorna IG_ACCESS_TOKEN in Cloudflare.";
    action = "refresh_token";
  } else if ([10, 200].includes(code) || /permission|permissions|not authorized/i.test(providerMessage)) {
    message = "Permessi Instagram insufficienti. Ricollega l'account Meta e verifica i permessi per leggere i contenuti.";
    action = "check_permissions";
  } else if (Number(httpStatus) === 429 || [4, 17, 32, 613].includes(code)) {
    message = "Instagram ha temporaneamente limitato le richieste. Attendi qualche minuto e riprova.";
    action = "retry_later";
  } else if ([500, 502, 503, 504].includes(Number(httpStatus))) {
    message = "Instagram non è disponibile in questo momento. Riprova tra qualche minuto.";
    action = "retry_later";
  } else if (/session has expired|(?:invalid|expired|revoked) access token|access token.*(?:invalid|expired|revoked)/i.test(providerMessage)) {
    message = "Token Instagram scaduto o revocato. Genera un nuovo token Meta e aggiorna IG_ACCESS_TOKEN in Cloudflare.";
    action = "refresh_token";
  }
  if (code) message += " (Meta " + code + (subcode ? "/" + subcode : "") + ")";

  return {
    message,
    status: 502,
    details: {
      provider: "instagram",
      provider_status: Number(httpStatus || 0),
      provider_code: code || undefined,
      provider_subcode: subcode || undefined,
      action,
    },
  };
}

function automationFailure(err, fallback) {
  return {
    ok: false,
    error: cleanText(err && err.message || fallback || "Errore automazione"),
    ...(err && err.details || {}),
  };
}

async function footballDataProxy(path, url, env) {
  if (!env.FOOTBALL_DATA_KEY) return json({ error: "FOOTBALL_DATA_KEY non configurata" }, 500);
  const endpoint = path.replace(/^football-data\/?/, "");
  const target = "https://api.football-data.org/v4/" + endpoint + url.search;
  const response = await fetch(target, { headers: { "X-Auth-Token": env.FOOTBALL_DATA_KEY } });
  return new Response(await response.text(), {
    status: response.status,
    headers: { ...JSON_HEADERS, "Cache-Control": "public, max-age=900" },
  });
}

async function worldCupOverview(request, env, context) {
  if (!env.FOOTBALL_DATA_KEY) return json({ error: "FOOTBALL_DATA_KEY non configurata" }, 500);

  const requestUrl = new URL(request.url);
  const forceRefresh = requestUrl.searchParams.has("refresh");
  const cacheUrl = new URL(request.url);
  cacheUrl.search = "";
  const cacheKey = new Request(cacheUrl.toString(), { method: "GET" });
  const cache = typeof caches !== "undefined" ? caches.default : null;
  if (cache && !forceRefresh) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  const headers = { "X-Auth-Token": env.FOOTBALL_DATA_KEY };
  const base = "https://api.football-data.org/v4/competitions/WC";
  const [competition, matchesData, standingsData, scorersData] = await Promise.all([
    fetchJson(base, headers),
    fetchJson(base + "/matches", headers),
    fetchJson(base + "/standings", headers),
    fetchJson(base + "/scorers?limit=25", headers).catch(() => ({ scorers: [] })),
  ]);

  let matches = (matchesData.matches || []).map(match => ({
    id: match.id,
    utcDate: match.utcDate,
    status: match.status,
    stage: match.stage,
    group: match.group,
    matchday: match.matchday,
    homeTeam: compactTeam(match.homeTeam),
    awayTeam: compactTeam(match.awayTeam),
    score: match.score,
    isLive: isWorldCupMatchLive(match),
  }));
  matches = await enrichWorldCupLiveGoals(matches, env, request, cache, context);
  const standings = (standingsData.standings || []).map(group => ({
    stage: group.stage,
    type: group.type,
    group: group.group,
    table: (group.table || []).map(row => ({
      position: row.position,
      team: compactTeam(row.team),
      playedGames: row.playedGames,
      won: row.won,
      draw: row.draw,
      lost: row.lost,
      points: row.points,
      goalsFor: row.goalsFor,
      goalsAgainst: row.goalsAgainst,
      goalDifference: row.goalDifference,
      form: row.form,
    })),
  }));
  const scorers = (scorersData.scorers || []).map(row => ({
    player: { id: row.player && row.player.id, name: row.player && row.player.name },
    team: compactTeam(row.team),
    goals: row.goals || 0,
    assists: row.assists || 0,
    penalties: row.penalties || 0,
  }));
  const live = matches.some(match => match.isLive);
  const maxAge = live ? 8 : 180;
  const payload = {
    competition: {
      id: competition.id,
      name: competition.name,
      code: competition.code,
      emblem: competition.emblem,
    },
    season: competition.currentSeason,
    resultSet: matchesData.resultSet,
    matches,
    standings,
    scorers,
    live,
    fetchedAt: new Date().toISOString(),
  };
  const response = new Response(JSON.stringify(payload), {
    headers: {
      ...JSON_HEADERS,
      "Cache-Control": live
        ? `public, max-age=${maxAge}, must-revalidate`
        : `public, max-age=${maxAge}, stale-while-revalidate=300`,
    },
  });
  if (cache && context && typeof context.waitUntil === "function") {
    context.waitUntil(cache.put(cacheKey, response.clone()));
  }
  return response;
}

async function worldCupLive(request, env) {
  const games = await fetchWorldCup26Games();
  const matches = games.map(compactWorldCup26Game).filter(Boolean);
  return new Response(JSON.stringify({
    matches,
    live: matches.some(match => match.isLive),
    fetchedAt: new Date().toISOString(),
  }), {
    headers: {
      ...JSON_HEADERS,
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

async function worldCupCalendar(request, env) {
  if (request.method !== "GET") return json({ error: "Metodo non consentito" }, 405);
  if (!env.FOOTBALL_DATA_KEY) return json({ error: "FOOTBALL_DATA_KEY non configurata" }, 500);

  const headers = { "X-Auth-Token": env.FOOTBALL_DATA_KEY };
  const data = await fetchJson("https://api.football-data.org/v4/competitions/WC/matches", headers);
  const now = new Date();
  const calendarSequence = Math.floor(now.getTime() / (60 * 60 * 1000));
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ICV Scout//Mondiali 2026//IT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:ICV Mondiali 2026",
    "X-WR-CALDESC:Calendario aggiornato delle 104 partite dei Mondiali 2026",
    "X-APPLE-CALENDAR-COLOR:#C99837",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];

  for (const match of data.matches || []) {
    const kickoff = new Date(match.utcDate);
    if (!Number.isFinite(kickoff.getTime())) continue;
    const end = new Date(kickoff.getTime() + 2 * 60 * 60 * 1000);
    const home = worldCupTeamName(match.homeTeam, "Squadra da definire");
    const away = worldCupTeamName(match.awayTeam, "Squadra da definire");
    const stage = worldCupStageLabel(match.stage, match.group);
    const teamsDefined = home !== "Squadra da definire" || away !== "Squadra da definire";
    const summary = teamsDefined
      ? `Mondiali 2026: ${home} - ${away}`
      : `Mondiali 2026: ${stage}`;
    const description = [
      stage,
      teamsDefined ? "" : "Squadre aggiornate automaticamente appena definite.",
      "Orario aggiornato automaticamente da ICV Scout.",
      "https://ilcalciodivince.com/mondiali",
    ].filter(Boolean).join("\n");

    lines.push(
      "BEGIN:VEVENT",
      `UID:wc2026-${match.id || formatIcsDate(kickoff)}@ilcalciodivince.com`,
      `DTSTAMP:${formatIcsDate(now)}`,
      `LAST-MODIFIED:${formatIcsDate(now)}`,
      `SEQUENCE:${calendarSequence}`,
      `DTSTART:${formatIcsDate(kickoff)}`,
      `DTEND:${formatIcsDate(end)}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      `URL:https://ilcalciodivince.com/mondiali`,
      `STATUS:${match.status === "CANCELLED" ? "CANCELLED" : "CONFIRMED"}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "TRIGGER:-PT30M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText(summary)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  const calendar = lines.map(foldIcsLine).join("\r\n") + "\r\n";
  return new Response(calendar, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ICV-Mondiali-2026.ics"',
      "Cache-Control": "no-store, max-age=0, must-revalidate",
      "Pragma": "no-cache",
      "Expires": "0",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

const JUVENTUS_SERIE_A_2026_27 = [
  [1, "2026-08-23", "Frosinone", "Juventus", "2026-08-23T16:30:00Z"],
  [2, "2026-08-30", "Juventus", "Parma", "2026-08-29T18:45:00Z"],
  [3, "2026-09-06", "Juventus", "Milan", "2026-09-06T18:45:00Z"],
  [4, "2026-09-13", "Sassuolo", "Juventus", "2026-09-13T18:45:00Z"],
  [5, "2026-09-20", "Juventus", "Atalanta", "2026-09-20T16:00:00Z"],
  [6, "2026-10-11", "Cagliari", "Juventus", "2026-10-11T18:45:00Z"],
  [7, "2026-10-18", "Juventus", "Lazio", "2026-10-18T18:45:00Z"],
  [8, "2026-10-25", "Lecce", "Juventus", "2026-10-25T17:00:00Z"],
  [9, "2026-10-28", "Genoa", "Juventus", "2026-10-28T19:45:00Z"],
  [10, "2026-11-01", "Juventus", "Napoli", "2026-11-01T19:45:00Z"],
  [11, "2026-11-08", "Fiorentina", "Juventus", "2026-11-08T19:45:00Z"],
  [12, "2026-11-22", "Juventus", "Venezia", "2026-11-22T11:30:00Z"],
  [13, "2026-11-29", "Como", "Juventus", "2026-11-29T19:45:00Z"],
  [14, "2026-12-06", "Juventus", "Udinese", "2026-12-06T17:00:00Z"],
  [15, "2026-12-14", "Juventus", "Monza", "2026-12-14T19:45:00Z"],
  [16, "2026-12-19", "Roma", "Juventus", "2026-12-19T19:45:00Z"],
  [17, "2027-01-03", "Bologna", "Juventus", "2027-01-03T19:45:00Z"],
  [18, "2027-01-06", "Juventus", "Torino", "2027-01-06T11:30:00Z"],
  [19, "2027-01-10", "Inter", "Juventus", "2027-01-10T19:45:00Z"],
  [20, "2027-01-17", "Juventus", "Genoa", null],
  [21, "2027-01-24", "Juventus", "Cagliari", null],
  [22, "2027-01-31", "Milan", "Juventus", null],
  [23, "2027-02-07", "Juventus", "Sassuolo", null],
  [24, "2027-02-14", "Napoli", "Juventus", null],
  [25, "2027-02-21", "Juventus", "Bologna", null],
  [26, "2027-02-28", "Monza", "Juventus", null],
  [27, "2027-03-07", "Juventus", "Roma", null],
  [28, "2027-03-14", "Lazio", "Juventus", null],
  [29, "2027-03-21", "Juventus", "Como", null],
  [30, "2027-04-04", "Torino", "Juventus", null],
  [31, "2027-04-11", "Juventus", "Lecce", null],
  [32, "2027-04-18", "Venezia", "Juventus", null],
  [33, "2027-04-25", "Juventus", "Fiorentina", null],
  [34, "2027-05-02", "Atalanta", "Juventus", null],
  [35, "2027-05-09", "Udinese", "Juventus", null],
  [36, "2027-05-16", "Juventus", "Inter", null],
  [37, "2027-05-23", "Parma", "Juventus", null],
  [38, "2027-05-30", "Juventus", "Frosinone", null],
].map(([matchday, date, home, away, kickoff]) => ({
  matchday, date, home, away, kickoff,
  ...(matchday === 4 ? { previousKickoff:"2026-09-12T16:00:00Z", updatedAt:"2026-08-31T10:44:56Z" } : {}),
  ...(matchday >= 6 && matchday <= 11 ? {
    updatedAt:"2026-09-03T12:46:00Z",
    sourceUrl:"https://www.legaseriea.it/serie-a/news/quando-si-gioca-anticipi-e-posticipi-fino-alla-12a-giornata",
  } : {}),
  ...(matchday === 12 ? {
    previousKickoff:"2026-11-23T19:45:00Z",
    updatedAt:"2026-09-25T00:00:00Z",
    sourceUrl:"https://www.legaseriea.it/serie-a/news",
    broadcaster:"DAZN",
  } : {}),
  ...(matchday >= 13 && matchday <= 19 ? {
    ...(matchday === 15 ? { previousDate:"2026-12-13" } : {}),
    updatedAt:"2026-09-25T00:00:00Z",
    sourceUrl:"https://www.juventus.com/it/news/articoli/il-calendario-della-juventus-nella-serie-a-2026-27",
  } : {}),
}));

function scheduledJuventusFixture(dateValue, home, away) {
  const date = new Date(dateValue);
  if (!Number.isFinite(date.getTime())) return null;
  const day = date.toISOString().slice(0, 10);
  const homeName = cleanText(home || "");
  const awayName = cleanText(away || "");
  if (!homeName || !awayName) return null;
  const fixture = ALL_JUVENTUS_FIXTURES.find(item => (item.date === day
      || item.previousDate === day
      || item.previousKickoff && new Date(item.previousKickoff).getTime() === new Date(dateValue).getTime())
    && normalizedClubName(item.home) === normalizedClubName(homeName)
    && normalizedClubName(item.away) === normalizedClubName(awayName));
  if (!fixture) return null;
  return {
    date: fixture.kickoff,
    status: "scheduled",
    competition: fixture.competition,
    roundLabel: fixture.roundLabel || "",
    matchday: fixture.matchday,
    home: fixture.home,
    away: fixture.away,
    homeScore: null,
    awayScore: null,
    venue: fixture.home === "Juventus" ? "Allianz Stadium · Torino" : "",
    goals: [],
    bookings: [],
    homeFormation: "",
    awayFormation: "",
    homeLineup: [],
    awayLineup: [],
    broadcaster: fixture.broadcaster || "",
    source: "Lega Serie A",
    sourceUrl: fixture.sourceUrl || "",
    updatedAt: fixture.updatedAt || null,
    mvp: "",
  };
}

const JUVENTUS_EUROPA_LEAGUE_2026_27 = [
  [1, "2026-09-17T19:00:00Z", "Juventus", "NEC Nijmegen"],
  [2, "2026-10-15T19:00:00Z", "Celta Vigo", "Juventus"],
  [3, "2026-10-22T16:45:00Z", "Juventus", "Rennes"],
  [4, "2026-11-05T20:00:00Z", "AZ Alkmaar", "Juventus"],
  [5, "2026-11-26T20:00:00Z", "Juventus", "Omonia Nicosia"],
  [6, "2026-12-10T17:45:00Z", "Hapoel Beer-Sheva", "Juventus"],
  [7, "2027-01-21T17:45:00Z", "Ferencvárosi", "Juventus"],
  [8, "2027-01-28T20:00:00Z", "Juventus", "Real Sociedad"],
].map(([matchday, kickoff, home, away]) => ({ matchday, kickoff, home, away, competition:"Europa League", code:"EL", uidKey:"europa-league", roundKey:"g" + matchday, roundLabel:matchday + "ª giornata" }));

const JUVENTUS_COPPA_ITALIA_2026_27 = [{
  date:"2026-12-03",
  kickoff:"2026-12-03T20:00:00Z",
  home:"Juventus",
  away:"Sassuolo",
  competition:"Coppa Italia",
  code:"CI",
  uidKey:"coppa-italia",
  roundKey:"ottavi",
  roundLabel:"Ottavi di finale",
  source:"Lega Serie A, Comunicato Ufficiale n. 41",
  updatedAt:"2026-09-25T00:00:00Z",
}];

const ALL_JUVENTUS_FIXTURES = [
  ...JUVENTUS_SERIE_A_2026_27.map(fixture => ({...fixture, competition:"Serie A", code:"SA", uidKey:"serie-a", roundKey:"g" + fixture.matchday, roundLabel:fixture.matchday + "ª giornata"})),
  ...JUVENTUS_EUROPA_LEAGUE_2026_27,
  ...JUVENTUS_COPPA_ITALIA_2026_27,
];

function normalizedClubName(value) {
  const normalized = String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(fc|calcio|football club)\b/g, "")
    .replace(/[^a-z0-9]/g, "");
  const clubs = [
    "juventus", "frosinone", "parma", "milan", "sassuolo", "atalanta", "cagliari",
    "lazio", "lecce", "genoa", "napoli", "fiorentina", "venezia", "como", "udinese",
    "monza", "roma", "bologna", "torino", "inter",
  ];
  const europeanClubs = [
    [/nijmegen|^nec$/, "necnijmegen"], [/rennes|rennais/, "rennes"],
    [/celta/, "celtavigo"], [/omonia/, "omonianicosia"],
    [/ferencvar/, "ferencvarosi"], [/beersheva/, "hapoelbeersheva"],
    [/alkmaar|^az$/, "azalkmaar"], [/realsociedad/, "realsociedad"],
  ];
  const europeanClub = europeanClubs.find(([pattern]) => pattern.test(normalized));
  if (europeanClub) return europeanClub[1];
  return clubs.find(club => normalized.includes(club)) || normalized;
}

function officialFixtureMatch(match, fixture) {
  if (match && match.competition && match.competition.code && match.competition.code !== fixture.code) return false;
  if (fixture.matchday != null && Number(match && match.matchday) !== fixture.matchday) return false;
  const home = worldCupTeamName(match && match.homeTeam, "");
  const away = worldCupTeamName(match && match.awayTeam, "");
  return normalizedClubName(home) === normalizedClubName(fixture.home)
    && normalizedClubName(away) === normalizedClubName(fixture.away);
}

function compactIcsDate(date) {
  return String(date || "").replace(/-/g, "");
}

function correctScheduledJuventusMatch(match) {
  if (!match || !["scheduled", "timed", "pre_match"].includes(String(match.status || "").toLowerCase())) return match;
  // Replace provider placeholders or superseded slots, while preserving later rescheduling.
  const fixture = JUVENTUS_SERIE_A_2026_27.find(item => {
    if (!item.kickoff || !officialFixtureMatch(match, { ...item, code:"SA" })) return false;
    if (item.previousKickoff && new Date(match.utcDate).getTime() === new Date(item.previousKickoff).getTime()) return true;
    if (item.previousDate && String(match.utcDate || "").slice(0, 10) === item.previousDate) return true;
    const status = String(match.status || "").toLowerCase();
    if (status === "scheduled" || status === "pre_match") return true;
    const sameOfficialDay = String(match.utcDate || "").slice(0, 10) === item.date;
    const providerUpdatedAt = new Date(match.lastUpdated || 0).getTime();
    const officialUpdatedAt = new Date(item.updatedAt || 0).getTime();
    return sameOfficialDay && (!providerUpdatedAt || providerUpdatedAt <= officialUpdatedAt);
  });
  return fixture ? { ...match, utcDate:fixture.kickoff, icv_schedule_updated_at:fixture.updatedAt } : match;
}

function nextCalendarDate(date) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 10);
}

async function juventusCalendar(request, env, context) {
  if (request.method !== "GET") return json({ error: "Metodo non consentito" }, 405);

  const cache = typeof caches !== "undefined" ? caches.default : null;
  const key = new Request(new URL("/api/cache/juventus-calendar-2026-27-v2", request.url));
  if (cache) {
    try {
      const cached = await cache.match(key);
      if (cached) {
        const response = new Response(cached.body, cached);
        response.headers.set("X-ICV-Cache", "HIT");
        response.headers.set("Cache-Control", "public, max-age=900, stale-while-revalidate=3600");
        return response;
      }
    } catch {}
  }

  let providerMatches = [];
  let providerAvailable = true;
  if (env.FOOTBALL_DATA_KEY) {
    try {
      const headers = { "X-Auth-Token": env.FOOTBALL_DATA_KEY };
      const data = await fetchJson("https://api.football-data.org/v4/teams/109/matches?season=2026", headers);
      providerMatches = Array.isArray(data.matches) ? data.matches : [];
      providerAvailable = Array.isArray(data.matches);
    } catch (error) {
      providerAvailable = false;
      console.warn("Calendario Juventus: aggiornamento esterno non disponibile", error);
    }
  }
  const now = new Date();
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ICV Scout//Juventus 2026-27//IT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:ICV Juventus 2026/27",
    "X-WR-CALDESC:Calendario Juventus con orari e risultati aggiornati automaticamente",
    "X-APPLE-CALENDAR-COLOR:#C99837",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];

  const fixtures = [
    ...JUVENTUS_SERIE_A_2026_27.map(fixture => ({...fixture, competition:"Serie A", code:"SA", uidKey:"serie-a", roundKey:"g" + fixture.matchday, roundLabel:fixture.matchday + "ª giornata"})),
    ...JUVENTUS_EUROPA_LEAGUE_2026_27,
    ...JUVENTUS_COPPA_ITALIA_2026_27,
  ];
  for (const fixture of fixtures) {
    const match = correctScheduledJuventusMatch(providerMatches.find(candidate => officialFixtureMatch(candidate, fixture)));
    // SCHEDULED contains a date placeholder, not a confirmed kickoff time.
    const providerHasTime = match && ['TIMED','IN_PLAY','PAUSED','FINISHED','AWARDED'].includes(match.status);
    const providerKickoff = providerHasTime && new Date(match.utcDate);
    const officialKickoff = fixture.kickoff && new Date(fixture.kickoff);
    const kickoff = providerKickoff && Number.isFinite(providerKickoff.getTime())
      ? providerKickoff
      : officialKickoff && Number.isFinite(officialKickoff.getTime()) ? officialKickoff : null;
    const end = kickoff ? new Date(kickoff.getTime() + 2 * 60 * 60 * 1000) : null;
    const home = fixture.home;
    const away = fixture.away;
    const verified = VERIFIED_PUBLIC_MATCH_DETAILS[verifiedMatchIdByFixture(fixture.kickoff, home, away)];
    const providerScore = match && ["FINISHED", "AWARDED"].includes(match.status) ? match.score?.fullTime : null;
    const verifiedScore = verified?.updatedAt ? verified.fallback?.source_payload.score.fullTime : null;
    const score = verifiedScore || providerScore || {};
    const finished = Number.isFinite(score.home) && Number.isFinite(score.away);
    const result = finished ? `${home} ${score.home}-${score.away} ${away}` : "";
    const summary = finished ? `Juventus: ${result}` : `${fixture.competition}: ${home} - ${away}`;
    const description = [
      `${fixture.roundLabel || fixture.matchday + "ª giornata"} di ${fixture.competition} 2026/27`,
      finished ? `Risultato finale: ${result}` : kickoff ? "Data e orario confermati." : "Data del turno; giorno e orario da confermare.",
      fixture.broadcaster ? `Diretta: ${fixture.broadcaster}.` : "",
      fixture.code === "EL"
        ? "Calendario ufficiale: https://www.juventus.com/it/news/articoli/uefa-europa-league-date-e-orari-delle-partite-della-juventus"
        : fixture.code === "CI"
          ? "Programmazione da Comunicato Ufficiale n. 41 della Lega Serie A, 25 settembre 2026."
        : `Calendario ufficiale: ${fixture.sourceUrl || "https://www.juventus.com/it/news/articoli/il-calendario-della-juventus-nella-serie-a-2026-27"}`,
    ].join("\n");
    const modified = match && match.lastUpdated ? new Date(match.lastUpdated) : null;
    const baseModified = modified && Number.isFinite(modified.getTime()) ? modified : new Date(fixture.code === "EL" ? "2026-08-29T00:00:00Z" : "2026-06-05T00:00:00Z");
    const correctedPlaceholder = match?.status === 'SCHEDULED' && !fixture.kickoff;
    const revisionDate = correctedPlaceholder ? '2026-08-31T11:20:00Z' : verified?.updatedAt || fixture.updatedAt;
    const validModified = revisionDate ? new Date(Math.max(baseModified.getTime(), new Date(revisionDate).getTime())) : baseModified;
    const sequence = match || revisionDate ? Math.floor(validModified.getTime() / 1000) : 0;

    lines.push(
      "BEGIN:VEVENT",
      `UID:juventus-${fixture.uidKey}-2026-27-${fixture.roundKey || "g" + fixture.matchday}@ilcalciodivince.com`,
      `DTSTAMP:${formatIcsDate(now)}`,
      `LAST-MODIFIED:${formatIcsDate(validModified)}`,
      `SEQUENCE:${sequence}`,
      kickoff ? `DTSTART:${formatIcsDate(kickoff)}` : `DTSTART;VALUE=DATE:${compactIcsDate(fixture.date)}`,
      kickoff ? `DTEND:${formatIcsDate(end)}` : `DTEND;VALUE=DATE:${compactIcsDate(nextCalendarDate(fixture.date))}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      "URL:https://ilcalciodivince.com/calendario-juventus",
      `CATEGORIES:${fixture.competition},Juventus`,
      `STATUS:${match && match.status === "CANCELLED" ? "CANCELLED" : "CONFIRMED"}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "TRIGGER:-PT30M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText(summary)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  const calendar = lines.map(foldIcsLine).join("\r\n") + "\r\n";
  const response = new Response(calendar, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ICV-Juventus-2026-27.ics"',
      "Cache-Control": "public, max-age=900, stale-while-revalidate=3600",
      "X-ICV-Cache": "MISS",
      "X-ICV-Data": providerAvailable ? "live" : "fallback",
      "Access-Control-Allow-Origin": "*",
    },
  });
  if (cache && providerAvailable) {
    try {
      const stored = response.clone();
      stored.headers.set("Cache-Control", "public, max-age=900");
      const write = cache.put(key, stored).catch(() => {});
      if (context && typeof context.waitUntil === "function") context.waitUntil(write);
      else await write;
    } catch {}
  }
  return response;
}

async function subscribeWorldCup(request, env) {
  if (request.method !== "POST") return json({ error: "Metodo non consentito" }, 405);
  const body = await readBody(request);
  const email = cleanText(body.email || "").toLowerCase();
  if (body.website) return json({ ok: true, subscribed: false });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "Email non valida" }, 400);
  }

  const listId = Number(env.BREVO_LIST_ID);
  const apiKey = brevoApiKey(env);
  if (!apiKey || !Number.isFinite(listId)) {
    return json({ ok: true, subscribed: false, configured: false });
  }

  const response = await fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Accept": "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, listIds: [listId], updateEnabled: true }),
  });
  if (response.ok) return json({ ok: true, subscribed: true });

  const error = await response.json().catch(() => ({}));
  if (error && error.code === "duplicate_parameter") {
    return json({ ok: true, subscribed: true });
  }
  console.error("[subscribe] Brevo error", response.status, error);
  return json({ ok: false, subscribed: false }, 502);
}

async function sendQuizResult(request, env) {
  if (request.method !== "POST") return json({ error: "Metodo non consentito" }, 405);
  const body = await readBody(request);
  const email = cleanText(body.email || "").toLowerCase();
  if (body.website) return json({ ok: true, sent: false, subscribed: false });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "Email non valida" }, 400);
  }

  const numericScore = Number(body.score);
  if (!Number.isFinite(numericScore)) {
    return json({ error: "Risultato quiz non valido" }, 400);
  }
  const score = Math.max(10, Math.min(40, Math.round(numericScore)));
  const profile = quizProfileFromScore(score);
  const subscribed = await upsertBrevoContact(email, env).catch((err) => {
    console.error("[quiz-result] Brevo contact error", err && err.message || err);
    return false;
  });

  const apiKey = brevoApiKey(env);
  const senderEmail = cleanText(env.QUIZ_EMAIL_SENDER || env.BREVO_SENDER_EMAIL || "");
  const senderName = cleanText(env.QUIZ_EMAIL_SENDER_NAME || env.BREVO_SENDER_NAME || "Il Calcio di Vince");
  if (!apiKey || !senderEmail) {
    return json({ ok: true, sent: false, subscribed, configured: false });
  }

  let response;
  try {
    response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Accept": "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email }],
        subject: "Il tuo profilo ICV: " + profile.title,
        htmlContent: quizResultEmailHtml(profile, score),
        textContent: quizResultEmailText(profile, score),
      }),
    });
  } catch (err) {
    console.error("[quiz-result] Brevo email fetch failed", err && err.message || err);
    return json({
      ok: false,
      sent: false,
      subscribed,
      error: "Invio mail non disponibile: controlla la chiave API Brevo salvata su Cloudflare.",
    });
  }

  if (response.ok) return json({ ok: true, sent: true, subscribed });
  const error = await response.json().catch(() => ({}));
  console.error("[quiz-result] Brevo email error", response.status, error);
  return json({
    ok: false,
    sent: false,
    subscribed,
    error: brevoPublicErrorMessage(response.status, error),
  });
}

async function upsertBrevoContact(email, env) {
  const listId = Number(env.BREVO_LIST_ID);
  const apiKey = brevoApiKey(env);
  if (!apiKey || !Number.isFinite(listId)) return false;
  const response = await fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Accept": "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      listIds: [listId],
      updateEnabled: true,
      attributes: { SOURCE: "quiz-juve" },
    }),
  });
  if (response.ok) return true;
  const error = await response.json().catch(() => ({}));
  if (error && error.code === "duplicate_parameter") return true;
  console.error("[quiz-result] Brevo contact upsert error", response.status, error);
  return false;
}

function brevoApiKey(env) {
  return String(env.BREVO_API_KEY || "").replace(/\s+/g, "").trim();
}

function brevoPublicErrorMessage(status, error = {}) {
  const code = cleanText(error.code || "");
  const message = cleanText(error.message || "");
  const publicDetail = [code, message].filter(Boolean).join(": ");
  const detail = (code + " " + message).toLowerCase();
  if (status === 401 || detail.includes("unauthorized") || detail.includes("authentication")) {
    return "Brevo non ha accettato la chiave API: ricontrolla BREVO_API_KEY su Cloudflare.";
  }
  if (detail.includes("sender") || detail.includes("from") || detail.includes("mittente")) {
    return "Brevo non ha accettato il mittente: verifica che QUIZ_EMAIL_SENDER sia una mail mittente confermata.";
  }
  return publicDetail
    ? "Brevo " + status + ": " + publicDetail
    : "Brevo non ha accettato l'invio adesso. Controlla mittente e piano Email transazionali.";
}

function quizProfileFromScore(score) {
  const profiles = [
    {
      min: 10,
      max: 17,
      title: "Tifoso occasionale",
      text: "La Juve ti interessa, ma scegli i momenti. ICV può essere il tuo riepilogo pulito: poche cose, buone fonti, niente confusione.",
    },
    {
      min: 18,
      max: 25,
      title: "Bianconero da matchday",
      text: "Il giorno della partita cambia ritmo. Segui risultato, emozioni e notizie principali: sei dentro, ma senza vivere ogni voce di mercato come una finale.",
    },
    {
      min: 26,
      max: 33,
      title: "Sempre sul pezzo",
      text: "Hai occhio per fonti, rosa e momenti chiave. Non ti basta sapere cosa è successo: vuoi capire perché conta.",
    },
    {
      min: 34,
      max: 38,
      title: "Scout ICV",
      text: "Sei il tipo che legge la partita e pesa le notizie. Fonti, ruoli, calendario e mercato per te sono parti dello stesso quadro.",
    },
    {
      min: 39,
      max: 40,
      title: "Malato di Juve",
      text: "Vivi la Juve ogni giorno. Non segui solo le partite: segui umore, fonti, dettagli, giovani, mercato e tutto quello che può cambiare la stagione.",
    },
  ];
  return profiles.find((profile) => score >= profile.min && score <= profile.max) || profiles[0];
}

function quizResultEmailHtml(profile, score) {
  const safeTitle = escapeHtml(profile.title);
  const safeText = escapeHtml(profile.text);
  const scoreText = escapeHtml(score + "/40");
  const links = [
    ["ICV Scout", "https://ilcalciodivince.com/"],
    ["News Juventus", "https://ilcalciodivince.com/#news"],
    ["Calendario Juventus", "https://ilcalciodivince.com/calendario-juventus"],
    ["Instagram", "https://instagram.com/ilcalciodivince_"],
    ["TikTok", "https://www.tiktok.com/@ilcalciodivince"],
    ["X", "https://x.com/VikBrancato"],
  ];
  const linkHtml = links.map(([label, href]) => {
    return '<a href="' + escapeHtml(href) + '" style="display:block;margin:8px 0;color:#d3a536;font-weight:800;text-decoration:none">' + escapeHtml(label) + '</a>';
  }).join("");
  return [
    '<div style="margin:0;padding:24px;background:#080808;color:#f5f2ea;font-family:Arial,Helvetica,sans-serif">',
    '<div style="max-width:620px;margin:0 auto;background:#151515;border:1px solid rgba(211,165,54,.35);border-radius:10px;padding:28px">',
    '<p style="margin:0 0 10px;color:#d3a536;font-size:12px;font-weight:900;letter-spacing:.12em;text-transform:uppercase">Il Calcio di Vince</p>',
    '<h1 style="margin:0 0 12px;font-size:34px;line-height:1.05">Il tuo profilo: ' + safeTitle + '</h1>',
    '<p style="margin:0 0 18px;color:#aaa;font-size:15px;line-height:1.6">Hai chiuso il quiz con <strong style="color:#f5d479">' + scoreText + '</strong>.</p>',
    '<p style="margin:0 0 22px;color:#ddd;font-size:16px;line-height:1.65">' + safeText + '</p>',
    '<h2 style="margin:24px 0 10px;font-size:20px">Resta aggiornato sulla Juventus</h2>',
    linkHtml,
    '<p style="margin:24px 0 0;color:#777;font-size:12px;line-height:1.5">Ricevi questa mail perché hai completato il quiz ICV “Quanto sei juventino?”.</p>',
    '</div>',
    '</div>',
  ].join("");
}

function quizResultEmailText(profile, score) {
  return [
    "Il tuo profilo ICV: " + profile.title,
    "",
    "Punteggio: " + score + "/40",
    "",
    profile.text,
    "",
    "Link ICV:",
    "ICV Scout: https://ilcalciodivince.com/",
    "News Juventus: https://ilcalciodivince.com/#news",
    "Calendario Juventus: https://ilcalciodivince.com/calendario-juventus",
    "Instagram: https://instagram.com/ilcalciodivince_",
    "TikTok: https://www.tiktok.com/@ilcalciodivince",
    "X: https://x.com/VikBrancato",
  ].join("\n");
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function worldCupTeamName(team, fallback) {
  return cleanText(team && (team.name || team.shortName || team.tla)) || fallback;
}

function worldCupStageLabel(stage, group) {
  const labels = {
    GROUP_STAGE: group ? "Fase a gironi - " + String(group).replace(/^GROUP_?/i, "Gruppo ") : "Fase a gironi",
    LAST_32: "Sedicesimi di finale",
    LAST_16: "Ottavi di finale",
    QUARTER_FINALS: "Quarti di finale",
    SEMI_FINALS: "Semifinale",
    THIRD_PLACE: "Finale terzo posto",
    FINAL: "Finale",
  };
  return labels[stage] || cleanText(stage || "Mondiali 2026").replace(/_/g, " ");
}

function formatIcsDate(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(value) {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export function foldIcsLine(line) {
  const parts = [];
  let current = "";
  let bytes = 0;
  for (const char of String(line)) {
    const point = char.codePointAt(0);
    const size = point < 0x80 ? 1 : point < 0x800 ? 2 : point < 0x10000 ? 3 : 4;
    if (current && bytes + size > 73) {
      parts.push(current);
      current = " " + char;
      bytes = 1 + size;
    } else {
      current += char;
      bytes += size;
    }
  }
  parts.push(current);
  return parts.join("\r\n");
}

function isWorldCupMatchLive(match, now = Date.now()) {
  const liveStatuses = ["IN_PLAY", "PAUSED", "EXTRA_TIME", "PENALTY_SHOOTOUT"];
  if (!match || ["FINISHED", "AWARDED"].includes(match.status)) return false;
  if (liveStatuses.includes(match.status)) return true;
  if (!["TIMED", "SCHEDULED"].includes(match.status)) return false;
  const kickoff = Date.parse(match.utcDate || "");
  return Number.isFinite(kickoff) && now >= kickoff && now <= kickoff + 150 * 60 * 1000;
}

function compactTeam(team) {
  return {
    id: team && team.id,
    name: team && team.name,
    shortName: team && team.shortName,
    tla: team && team.tla,
    crest: team && team.crest,
  };
}

async function enrichWorldCupLiveGoals(matches, env, request, cache, context) {
  const liveMatches = matches.filter(match => match.isLive);
  if (!liveMatches.length) return matches;

  try {
    const cachedGoals = new Map();
    const cachedFallbacks = new Map();
    await Promise.all(liveMatches.map(async match => {
      const cached = await readLiveGoalCache(match, request, cache);
      if (cached) cachedFallbacks.set(match.id, cached);
    }));

    const worldCup26Games = await fetchWorldCup26Games().catch(() => []);
    liveMatches.forEach(match => {
      const game = findWorldCup26Game(match, worldCup26Games);
      if (!game) return;
      const liveScore = worldCup26Score(game);
      const goalEvents = compactWorldCup26Goals(game);
      const sourceGoals = liveScore.home + liveScore.away;
      if (sourceGoals < worldCupExpectedGoals(match) || goalEvents.length < sourceGoals) return;
      const value = {
        source: "worldcup2026",
        scoreKey: `${liveScore.home}:${liveScore.away}`,
        liveScore,
        goalEvents,
      };
      cachedGoals.set(match.id, value);
      writeLiveGoalCache(match, value, request, cache, context);
    });

    const unresolved = liveMatches
      .filter(match => !cachedGoals.has(match.id))
      .map(match => ({ match, cached: cachedFallbacks.get(match.id) }));
    if (!unresolved.length || !env.APISPORTS_KEY) {
      return applyWorldCupLiveGoals(matches, cachedGoals, cachedFallbacks);
    }

    const headers = { "x-apisports-key": env.APISPORTS_KEY };
    const needsFixture = unresolved.filter(link => !(link.cached && link.cached.fixtureId));
    const dates = [...new Set(needsFixture.map(link => String(link.match.utcDate || "").slice(0, 10)).filter(Boolean))];
    const fixturePayloads = await Promise.all(dates.map(date => fetchJson(
      `https://v3.football.api-sports.io/fixtures?league=1&season=2026&date=${encodeURIComponent(date)}&timezone=UTC`,
      headers
    )));
    const fixtures = fixturePayloads.flatMap(payload => Array.isArray(payload.response) ? payload.response : []);
    const links = unresolved.map(link => {
      if (link.cached && link.cached.fixtureId) return { ...link, fixtureId: link.cached.fixtureId };
      const fixture = findApiSportsFixture(link.match, fixtures);
      return { ...link, fixtureId: fixture && fixture.fixture && fixture.fixture.id };
    }).filter(link => link.fixtureId);
    if (!links.length) {
      return applyWorldCupLiveGoals(matches, cachedGoals, cachedFallbacks);
    }

    const eventPayloads = await Promise.all(links.map(link => fetchJson(
      `https://v3.football.api-sports.io/fixtures/events?fixture=${encodeURIComponent(link.fixtureId)}`,
      headers
    ).catch(() => ({ response: [] }))));
    links.forEach((link, index) => {
      const events = Array.isArray(eventPayloads[index].response) ? eventPayloads[index].response : [];
      const goalEvents = compactGoalEvents(events, link.match);
      if (goalEvents.length < worldCupExpectedGoals(link.match)) return;
      const value = {
        fixtureId: link.fixtureId,
        scoreKey: worldCupScoreKey(link.match),
        goalEvents,
      };
      cachedGoals.set(link.match.id, value);
      writeLiveGoalCache(link.match, value, request, cache, context);
    });
    return applyWorldCupLiveGoals(matches, cachedGoals, cachedFallbacks);
  } catch (error) {
    console.warn("World Cup live goals unavailable", error && error.message ? error.message : error);
    return matches;
  }
}

async function fetchWorldCup26Games() {
  const worldCup26Payload = await fetchJson("https://worldcup26.ir/get/games");
  return Array.isArray(worldCup26Payload)
    ? worldCup26Payload
    : (Array.isArray(worldCup26Payload && worldCup26Payload.games)
      ? worldCup26Payload.games
      : (Array.isArray(worldCup26Payload && worldCup26Payload.data) ? worldCup26Payload.data : []));
}

function compactWorldCup26Game(game) {
  if (!game) return null;
  const liveScore = worldCup26Score(game);
  const status = worldCup26Status(game);
  return {
    source: "worldcup2026",
    sourceId: game.id || game._id || "",
    utcDate: game.local_date || "",
    status,
    isLive: status === "IN_PLAY" || status === "PAUSED",
    homeTeam: { name: cleanText(game.home_team_name_en), id: game.home_team_id || null },
    awayTeam: { name: cleanText(game.away_team_name_en), id: game.away_team_id || null },
    score: { fullTime: liveScore },
    goalEvents: compactWorldCup26Goals(game),
    timeElapsed: cleanText(game.time_elapsed),
  };
}

function worldCup26Status(game) {
  const finished = String(game && game.finished || "").toLowerCase();
  const elapsed = String(game && game.time_elapsed || "").toLowerCase();
  if (finished === "true" || elapsed === "finished" || elapsed === "ft") return "FINISHED";
  if (elapsed === "pause" || elapsed === "paused" || elapsed === "ht") return "PAUSED";
  if (/^\d+/.test(elapsed) || elapsed === "live" || elapsed === "in_play") return "IN_PLAY";
  return "TIMED";
}

function applyWorldCupLiveGoals(matches, freshGoals, cachedFallbacks) {
  return matches.map(match => {
    const value = freshGoals.get(match.id) || cachedFallbacks.get(match.id);
    if (!value) return match;
    const candidateScore = value.liveScore;
    const liveScore = candidateScore
      && candidateScore.home + candidateScore.away >= worldCupExpectedGoals(match)
      ? candidateScore
      : null;
    const score = liveScore ? {
      ...match.score,
      fullTime: {
        ...(match.score && match.score.fullTime || {}),
        home: liveScore.home,
        away: liveScore.away,
      },
    } : match.score;
    return { ...match, score, goalEvents: value.goalEvents };
  });
}

function liveGoalCacheKey(match, request) {
  const url = new URL(request.url);
  url.pathname = `/api/world-cup/live-goals/${encodeURIComponent(match.id)}`;
  url.search = "";
  return new Request(url.toString(), { method: "GET" });
}

async function readLiveGoalCache(match, request, cache) {
  if (!cache) return null;
  try {
    const response = await cache.match(liveGoalCacheKey(match, request));
    if (!response) return null;
    const value = await response.json();
    return value && Array.isArray(value.goalEvents) ? value : null;
  } catch {
    return null;
  }
}

function writeLiveGoalCache(match, value, request, cache, context) {
  if (!cache || !context || typeof context.waitUntil !== "function") return;
  const response = new Response(JSON.stringify(value), {
    headers: { ...JSON_HEADERS, "Cache-Control": "public, max-age=8, must-revalidate" },
  });
  context.waitUntil(cache.put(liveGoalCacheKey(match, request), response));
}

function worldCupScoreKey(match) {
  const score = match && match.score || {};
  const current = score.fullTime || score.regularTime || {};
  return `${current.home ?? ""}:${current.away ?? ""}`;
}

function worldCupExpectedGoals(match) {
  const score = match && match.score || {};
  const current = score.fullTime || score.regularTime || {};
  return Math.max(0, Number(current.home) || 0) + Math.max(0, Number(current.away) || 0);
}

function findWorldCup26Game(match, games) {
  return games.find(game => sameWorldCupTeam(match.homeTeam && match.homeTeam.name, game && game.home_team_name_en)
    && sameWorldCupTeam(match.awayTeam && match.awayTeam.name, game && game.away_team_name_en)) || null;
}

function worldCup26Score(game) {
  return {
    home: Math.max(0, Number(game && game.home_score) || 0),
    away: Math.max(0, Number(game && game.away_score) || 0),
  };
}

function compactWorldCup26Goals(game) {
  return [
    ...parseWorldCup26Scorers(game && game.home_scorers, "home"),
    ...parseWorldCup26Scorers(game && game.away_scorers, "away"),
  ].sort((a, b) => (a.minute + a.extra / 100) - (b.minute + b.extra / 100));
}

function parseWorldCup26Scorers(rawValue, side) {
  const raw = String(rawValue || "").trim();
  if (!raw || raw.toLowerCase() === "null") return [];
  const entries = raw.replace(/[“”]/g, '"').replace(/^\s*\{|\}\s*$/g, "").split(/\s*,\s*/);
  return entries.map(entry => {
    const clean = entry.replace(/^"+|"+$/g, "").trim();
    const match = clean.match(/^(.*?)\s+(\d+)'(?:\+(\d+)')?\s*(.*)$/);
    if (!match) return null;
    const marker = match[4] || "";
    return {
      minute: Number(match[2]) || 0,
      extra: Number(match[3]) || 0,
      player: match[1].trim() || "Marcatore da confermare",
      assist: "",
      detail: /\bog\b/i.test(marker) ? "Own Goal" : (/\(\s*p\s*\)/i.test(marker) ? "Penalty" : "Normal Goal"),
      side,
    };
  }).filter(Boolean);
}

function findApiSportsFixture(match, fixtures) {
  const kickoff = Date.parse(match.utcDate || "");
  return fixtures
    .filter(item => {
      const home = item && item.teams && item.teams.home && item.teams.home.name;
      const away = item && item.teams && item.teams.away && item.teams.away.name;
      return sameWorldCupTeam(match.homeTeam && match.homeTeam.name, home)
        && sameWorldCupTeam(match.awayTeam && match.awayTeam.name, away);
    })
    .sort((a, b) => Math.abs(Date.parse(a.fixture.date) - kickoff) - Math.abs(Date.parse(b.fixture.date) - kickoff))[0] || null;
}

function sameWorldCupTeam(left, right) {
  const aliases = {
    "bosnia herzegovina": "bosnia",
    "congo dr": "dr congo",
    "cote d ivoire": "ivory coast",
    "korea republic": "south korea",
    "usa": "united states",
  };
  const normalize = value => {
    const clean = String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/\b(fc|national team)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
    return aliases[clean] || clean;
  };
  const a = normalize(left);
  const b = normalize(right);
  return !!a && !!b && (a === b || a.includes(b) || b.includes(a));
}

function compactGoalEvents(events, match) {
  return events.filter(event => event && event.type === "Goal" && !/missed/i.test(event.detail || ""))
    .map(event => ({
      minute: Number(event.time && event.time.elapsed) || 0,
      extra: Number(event.time && event.time.extra) || 0,
      player: event.player && event.player.name || "Marcatore da confermare",
      assist: event.assist && event.assist.name || "",
      detail: event.detail || "Normal Goal",
      side: sameWorldCupTeam(match.homeTeam && match.homeTeam.name, event.team && event.team.name) ? "home" : "away",
    }))
    .sort((a, b) => (a.minute + a.extra / 100) - (b.minute + b.extra / 100));
}

async function getSources(env, options = {}) {
  const sources = await sb(env, "/sources?order=reliability.asc,name.asc,id.desc");
  const merged = mergeDefaultSources(sources);
  return options.includeInactive ? merged : merged.filter(source => source.active !== false);
}

function mergeDefaultSources(sources) {
  const rows = [];
  for (const source of Array.isArray(sources) ? sources : []) {
    const index = rows.findIndex(item => sourceKey(item) === sourceKey(source));
    if (index < 0) rows.push(source);
    else if (source.active === false) rows[index] = source;
  }
  const seen = new Set(rows.map(sourceKey));
  for (const source of DEFAULT_SOURCES) {
    const key = sourceKey(source);
    if (!seen.has(key)) {
      rows.push(source);
      seen.add(key);
    }
  }
  return rows.length ? rows : DEFAULT_SOURCES;
}

function sourceKey(source) {
  return canonicalNewsUrl(source && source.url) || canonicalSourceName(source && source.name);
}

async function sb(env, path, options = {}) {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Configura SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY nelle variabili ambiente");
  const method = options.method || "GET";
  const hasBody = Object.prototype.hasOwnProperty.call(options, "body");
  let requestBody;
  if (hasBody) {
    const normalizedBody = normalizeSupabaseBody(options.body);
    if (isEmptySupabaseBody(normalizedBody)) {
      if (/^PATCH$/i.test(method)) return [];
      throw new Error("Body JSON vuoto per " + method + " " + path);
    }
    requestBody = JSON.stringify(normalizedBody);
    if (requestBody === undefined) throw new Error("Body JSON non valido per " + method + " " + path);
  } else if (/^(POST|PATCH|PUT)$/i.test(method)) {
    throw new Error("Body JSON mancante per " + method + " " + path);
  }

  const attempts = method === "GET" ? 2 : 1;
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), method === "GET" ? 3500 : 8000);
    try {
      const response = await budgetFetch(env.newsRequestBudget, url.replace(/\/$/, "") + "/rest/v1" + path, {
        method,
        headers: {
          "Content-Type": "application/json",
          "apikey": key,
          "Authorization": "Bearer " + key,
          ...(options.prefer ? { "Prefer": options.prefer } : {}),
        },
        body: requestBody,
        signal: controller.signal,
      });

      if (!response.ok) {
        const text = await response.text();
        const error = new Error("Supabase " + response.status + " " + method + " " + path + ": " + text);
        error.upstreamStatus = response.status;
        throw error;
      }
      if (response.status === 204) return [];
      const text = await response.text();
      return text ? JSON.parse(text) : [];
    } catch (error) {
      lastError = error;
      const transient = !Number(error && error.upstreamStatus) || [502, 503, 504].includes(Number(error.upstreamStatus));
      if (!transient || attempt === attempts - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 150 * (attempt + 1)));
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastError;
}

function normalizeSupabaseBody(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeSupabaseBody).filter(item => item !== undefined);
  }
  if (value && typeof value === "object" && !(value instanceof ArrayBuffer) && !(value instanceof Uint8Array)) {
    return Object.entries(value).reduce((acc, entry) => {
      const key = entry[0];
      const clean = normalizeSupabaseBody(entry[1]);
      if (clean !== undefined) acc[key] = clean;
      return acc;
    }, {});
  }
  return value;
}

function isEmptySupabaseBody(value) {
  if (value === undefined) return true;
  if (Array.isArray(value)) return value.length === 0 || value.every(isEmptySupabaseRow);
  return isEmptySupabaseRow(value);
}

function isEmptySupabaseRow(value) {
  if (value === undefined) return true;
  if (value && typeof value === "object" && !(value instanceof ArrayBuffer) && !(value instanceof Uint8Array)) return Object.keys(value).length === 0;
  return false;
}

function isSupabaseEmptyJsonError(err) {
  const msg = String(err && err.message || err || "");
  return /PGRST102|empty or invalid json|Body JSON vuoto|Body JSON non valido/i.test(msg);
}

function isSupabaseCheckConstraintError(err) {
  return /23514|violates check constraint|new row for relation .* violates check constraint/i.test(String(err && err.message || err || ""));
}

function isSupabaseUniqueViolation(err) {
  return /23505|duplicate key value violates unique constraint/i.test(String(err && err.message || err || ""));
}

async function safeAdminRead(read, fallback) {
  try {
    return await read();
  } catch {
    return fallback;
  }
}

function hasSupabase(env) {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
}

async function getOne(env, path) {
  const rows = await sb(env, path + (path.includes("?") ? "&" : "?") + "limit=1");
  if (!rows.length) throw new Error("Elemento non trovato");
  return rows[0];
}

function requireAdmin(request, env) {
  const expected = env.ADMIN_TOKEN;
  if (!expected) {
    const error = new Error("Configura ADMIN_TOKEN nelle variabili ambiente");
    error.status = 503;
    throw error;
  }
  const token = request.headers.get("X-ICV-Admin-Token") || (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (token !== expected) {
    const error = new Error("Token admin non valido");
    error.status = 401;
    throw error;
  }
}

async function readBody(request) {
  const contentType = request.headers.get("Content-Type") || "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const body = {};
    for (const [key, value] of form.entries()) {
      if (key === "image") {
        body.image_file = value;
        body.filename = value && value.name;
      } else {
        body[key] = value;
      }
    }
    return body;
  }
  try { return await request.json(); } catch { return {}; }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

async function budgetFetch(budget, url, options) {
  if (budget && budget.remaining-- <= 0) throw new Error("Limite preventivo del blocco news raggiunto");
  return fetch(url, options);
}

async function fetchText(url, budget) {
  let lastStatus = 0;
  const retryDelays = [350, 900];
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      let target = url;
      let response;
      for (let redirects = 0; redirects < 4; redirects++) {
        response = await budgetFetch(budget, target, { headers: fetchHeadersForUrl(target), signal: controller.signal, ...(budget ? { redirect: "manual" } : {}) });
        if (!budget || ![301, 302, 303, 307, 308].includes(response.status)) break;
        const location = response.headers.get("Location");
        if (response.body) await response.body.cancel();
        if (!location || redirects === 3) throw new Error("Troppi reindirizzamenti della fonte");
        target = new URL(location, target).href;
      }
      if (response.ok) return await response.text();
      lastStatus = response.status;
      if (response.body) await response.body.cancel();
    } catch (error) {
      if (!controller.signal.aborted) throw error;
      lastStatus = 504;
    } finally {
      clearTimeout(timeout);
    }
    if (!isTransientHttpStatus(lastStatus) || attempt === 2) break;
    await delay(retryDelays[attempt]);
  }
  throw new Error("HTTP " + lastStatus);
}

function fetchHeadersForUrl(url) {
  if (isTelegramWebSource(url) || isNewsRssSource(url)) {
    return {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0 Safari/537.36 ICVScout/1.0",
      "Accept": isNewsRssSource(url) ? "application/rss+xml,application/xml;q=0.9,text/xml;q=0.8,*/*;q=0.7" : "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "it-IT,it;q=0.9,en;q=0.8",
    };
  }
  return { "User-Agent": "ICV Scout/1.0" };
}

function isNewsRssSource(url) {
  return /:\/\/(?:news\.google\.com|www\.bing\.com)\/(?:rss\/search|news\/search)/i.test(String(url || ""));
}

async function fetchJson(url, headers) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}

function isTransientHttpStatus(status) {
  return [429, 500, 502, 503, 504].includes(Number(status));
}

function isTransientFetchError(err) {
  const msg = String(err && err.message || err || "");
  const match = msg.match(/HTTP\s+(\d{3})/i);
  return !!match && isTransientHttpStatus(match[1]);
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function transcriptApiBase(env) {
  const raw = String(env.TRANSCRIPT_API_BASE || "https://transcriptapi.com/api/v2").replace(/\/$/, "");
  return raw.endsWith("/api/v2") ? raw : raw + "/api/v2";
}

function transcriptApiKey(env) {
  return env.TRANSCRIPT_API_KEY || env.TRANSCRIPTAPI_KEY || env.TRANSCRIPTAPI_API_KEY || "";
}

function transcriptApiHeaders(env) {
  return { "Authorization": "Bearer " + transcriptApiKey(env), "Accept": "application/json" };
}

async function fetchYoutubeLatestVideos(env, channel) {
  const base = transcriptApiBase(env);
  const param = encodeURIComponent(channel);
  const urls = [
    base + "/youtube/channel/latest?channel=" + param,
    base + "/youtube/channel/videos?channel=" + param,
  ];
  let lastError;
  for (const url of urls) {
    try {
      const data = await fetchJson(url, transcriptApiHeaders(env));
      const rows = normalizeYoutubeVideos(data);
      if (rows.length) return rows;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("Nessun video trovato per " + channel);
}

async function fetchYoutubeTranscript(env, videoId) {
  const base = transcriptApiBase(env);
  const videoUrl = encodeURIComponent(youtubeVideoUrl(videoId));
  const videoParam = encodeURIComponent(videoId);
  const urls = [
    base + "/youtube/transcript?video_url=" + videoUrl,
    base + "/youtube/transcript?video_url=" + videoParam,
  ];
  let lastError;
  for (const url of urls) {
    try {
      return await fetchJson(url, transcriptApiHeaders(env));
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("Trascrizione non trovata");
}

function normalizeYoutubeVideos(data) {
  const rows = Array.isArray(data) ? data : (data && (data.results || data.videos || data.items || data.data)) || [];
  return Array.isArray(rows) ? rows : [];
}

function youtubeScoutChannels(env) {
  const raw = String(env.YOUTUBE_SCOUT_CHANNELS || "").trim();
  if (!raw) return DEFAULT_YOUTUBE_CHANNELS;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length) {
      return parsed.map((item, index) => ({
        name: cleanText(item.name || item.channel || item.handle || "YouTube " + (index + 1)),
        channel: cleanText(item.channel || item.handle || item.url || item.name),
      })).filter(item => item.channel);
    }
  } catch {}
  return raw.split(",").map(value => cleanText(value)).filter(Boolean).map(value => ({ name: value.replace(/^@/, ""), channel: value }));
}

function isRelevantYoutubeVideo(video) {
  const text = [videoTitle(video), video.description, video.summary].join(" ");
  return /juve|juventus|bianconer|serie a|champions|europa league|mercato|calciomercato|spalletti|comolli|vlahovic/i.test(text);
}

function youtubeVideoId(video) {
  const raw = video.video_id || video.videoId || video.id || video.youtube_id || "";
  if (/^[A-Za-z0-9_-]{8,20}$/.test(String(raw))) return String(raw);
  const url = String(video.url || video.link || video.watch_url || "");
  const match = url.match(/[?&]v=([A-Za-z0-9_-]{8,20})|youtu\.be\/([A-Za-z0-9_-]{8,20})|\/shorts\/([A-Za-z0-9_-]{8,20})/);
  return match ? (match[1] || match[2] || match[3]) : "";
}

function youtubeVideoUrl(videoId) {
  return "https://www.youtube.com/watch?v=" + encodeURIComponent(videoId);
}

function videoTitle(video) {
  return cleanText(video.title || video.name || video.video_title || "Video YouTube");
}

function normalizeTranscriptText(data) {
  const transcript = data && (data.transcript || data.text || data.content || data.data || data.segments || data.items);
  if (typeof transcript === "string") return cleanText(transcript);
  if (Array.isArray(transcript)) {
    return cleanText(transcript.map(item => typeof item === "string" ? item : (item.text || item.content || item.caption || "")).join(" "));
  }
  if (transcript && typeof transcript === "object") return normalizeTranscriptText(transcript);
  return cleanText(JSON.stringify(data || ""));
}

function hasUsableYoutubeTranscript(text) {
  return text.length > 280 && /juve|juventus|bianconer|spalletti|comolli|vlahovic|mercato|calciomercato/i.test(text);
}

function isRelevantNewsItem(title, description, source) {
  const text = normalizeTopicKey([title, description].join(" "));
  if (isBlockedNewsTopic(text)) return false;
  if (isJuventusNewsText(text)) return true;
  if ((source && source.category) === "calciomercato" && isJuventusMarketText(text)) return true;
  return false;
}

function newsItemRejectionReason(item, title, description, source, sourceName = "", now = Date.now()) {
  if (isStaleNewsItem(item, source, sourceName, now)) return "stale";
  if (isEditorialNoiseStory(title, description, source, sourceName)) return "noise";
  if (!isRelevantNewsItem(title, description, source) || !isJuventusPrimaryStory(title, description, source, sourceName)) return "off_topic";
  return "";
}

function isStaleNewsItem(item, source, sourceName = "", now = Date.now()) {
  const publishedAt = newsPublishedAt(item);
  if (!publishedAt) return false;
  const maxAge = isOfficialSource(source, sourceName, item && item.link) ? OFFICIAL_NEWS_MAX_AGE_MS : NEWS_MAX_AGE_MS;
  return now - publishedAt > maxAge || publishedAt - now > 6 * 60 * 60 * 1000;
}

function newsPublishedAt(item) {
  const raw = item && (item.pubDate || item.published_at || item.publishedAt || item.published || item.timestamp);
  const value = raw ? Date.parse(raw) : NaN;
  return Number.isFinite(value) ? value : 0;
}

function isEditorialNoiseStory(title, description, source, sourceName = "") {
  const cleanTitle = cleanText(title);
  const normalizedTitle = normalizeTopicKey(cleanTitle);
  if (NEWS_ROUNDUP_PATTERNS.some(pattern => pattern.test(cleanTitle))) return true;
  if (/\b(?:ex giocatore|ex portiere|ex bianconero)\b/.test(normalizeTopicKey([title, description].join(" ")))) return true;
  if (!isOfficialSource(source, sourceName, source && source.url) && looksPredominantlyEnglish(title, description)) return true;
  const otherClubs = OTHER_CLUB_PATTERNS.filter(pattern => pattern.test(cleanTitle)).length;
  if (otherClubs >= 3 && !/^(?:juve|juventus)\b/.test(normalizedTitle)) return true;
  return false;
}

function looksPredominantlyEnglish(title, description) {
  const text = " " + cleanText([title, description].join(" ")).toLowerCase() + " ";
  const english = (text.match(/\b(?:the|and|with|how|watch|stream|channel|match|scheduled|team|player|friendly)\b/g) || []).length;
  const italian = (text.match(/\b(?:della|dello|dalla|contro|partita|squadra|giocatore|amichevole|mercato|juventus)\b/g) || []).length;
  return english >= 4 && english > italian;
}

function isJuventusPrimaryStory(title, description, source, sourceName = "") {
  if (isOfficialSource(source, sourceName, source && source.url)) return true;
  const normalizedTitle = normalizeTopicKey(title);
  const normalizedBody = normalizeTopicKey(description);
  if (/\b(?:juve|juventus|bianconer)\b/.test(normalizedTitle)) return true;
  return isJuventusNewsText(normalizedTitle) && /\b(?:juve|juventus|bianconer)\b/.test(normalizedBody);
}

function isBlockedNewsTopic(text) {
  return BLOCKED_NEWS_TOPIC_PATTERNS.some(pattern => pattern.test(text));
}

function isJuventusNewsText(text) {
  return /juve|juventus|bianconer|spalletti|comolli|vlahovic|dusan|bremer|cambiaso|sorloth|sorlot|kolo muani|openda|locatelli|conceicao|douglas luiz|kenan|yildiz|dibu martinez|vicario|di gregorio|perin|kalulu|koopmeiners|thuram|gatti|milik/.test(text);
}

function isJuventusMarketText(text) {
  return isJuventusNewsText(text) && /mercato|calciomercato|rinnovo|cessione|trattativa|prestito|offerta|contatti|priorita|ingaggio|porta|attacco|difesa/.test(text);
}

function youtubeDraftTitle(video, transcriptText) {
  return youtubeEditorialAngle(video, transcriptText).title;
}

function youtubeDraftBody(video, transcriptText, channelName) {
  const title = videoTitle(video);
  const angle = youtubeEditorialAngle(video, transcriptText);
  const evidence = youtubeEditorialEvidence(transcriptText).slice(0, 2);
  const source = channelName ? " da " + channelName : "";
  const body = [
    "Secondo quanto emerge dal video" + source + ", " + angle.lead,
    evidence.length ? "Il passaggio chiave: " + evidence.join(" ") : "",
    "La bozza resta da verificare prima della pubblicazione. Fonte video: " + title,
  ].filter(Boolean).join(" ");
  return cleanText(body).slice(0, 760);
}

function youtubeEditorialAngle(video, transcriptText) {
  const text = normalizeTopicKey([videoTitle(video), transcriptText.slice(0, 1800)].join(" "));
  const hasVlahovic = /vlahovic|vlawic|blaovic|duan|dusan/.test(text);
  const hasPostVlahovic = /post vlahovic|dopo vlahovic|senza vlahovic|sostituto/.test(text);
  const hasSorloth = /sorloth|sorlot|solot/.test(text);
  const hasKolo = /kolo muani|colomin|muani/.test(text);
  const hasOpenda = /openda/.test(text);
  const hasPerin = /perin|vice portiere|secondo portiere/.test(text);
  const hasDodo = /\bdodo\b|fiorentina/.test(text);
  const hasComolli = /comolli/.test(text);
  const hasSpalletti = /spalletti/.test(text);
  const hasEuropaLeague = /europa league/.test(text);
  const hasBudget = /ingaggio|stipendio|cifra|disponibilita|sacrifici|accordo|rinnovo/.test(text);
  const hasDelay = /ritardo|anticipare|subire|garanzie|programmazione|sesto posto/.test(text);
  const hasSales = /fare soldi|incassare|cessione|uscita|vendere|liberarsi|sacrifici/.test(text);

  if (hasVlahovic && (hasSorloth || hasKolo || hasOpenda || hasPostVlahovic)) {
    const names = [hasSorloth ? "Sorloth" : "", hasKolo ? "Kolo Muani" : "", hasOpenda ? "Openda" : ""].filter(Boolean).slice(0, 2).join(" e ");
    return {
      title: names ? "Juve, dopo Vlahovic prende quota il dossier " + names : "Juve, dopo Vlahovic si apre il dossier attacco",
      lead: names ? "la Juventus sta ragionando sul dopo Vlahovic e il nome di " + names + " resta tra i profili da monitorare." : "la Juventus sta ragionando sul dopo Vlahovic, con il reparto offensivo al centro delle valutazioni di mercato.",
    };
  }
  if (hasVlahovic && hasBudget) {
    return {
      title: "Juve-Vlahovic, il nodo economico spinge verso l'addio",
      lead: "il futuro di Vlahovic resta legato soprattutto al nodo economico, tra rinnovo complicato, ingaggio e possibile separazione.",
    };
  }
  if (hasVlahovic) {
    return {
      title: "Juve-Vlahovic, futuro sempre piu lontano",
      lead: "il futuro di Vlahovic continua a essere uno dei temi centrali della giornata bianconera.",
    };
  }
  if (hasPerin) {
    return {
      title: "Juve, nodo Perin: possibile intervento sul vice",
      lead: "la situazione di Perin puo incidere sulle mosse bianconere tra porta, gerarchie interne e possibili interventi sul mercato.",
    };
  }
  if (hasDodo && hasSales) {
    return {
      title: "Juve, cessioni e incassi restano centrali nel mercato",
      lead: "la necessita di fare cassa resta un tema sensibile per la Juventus, con uscite e opportunita da monitorare.",
    };
  }
  if (hasDelay) {
    return {
      title: "Juve, mercato gia sotto pressione: serve accelerare",
      lead: "la programmazione bianconera viene indicata come un punto da seguire con attenzione, tra ritardi, garanzie tecniche e necessita di anticipare le mosse.",
    };
  }
  if (hasComolli || hasSpalletti) {
    return {
      title: "Juve, il confronto tecnico guida le mosse di mercato",
      lead: "la linea tecnica e dirigenziale della Juventus resta al centro delle prossime mosse, con mercato e progetto sportivo da riallineare.",
    };
  }
  if (hasEuropaLeague || hasBudget) {
    return {
      title: "Juve, mercato condizionato da budget ed Europa League",
      lead: "la prossima sessione bianconera potrebbe essere condizionata da budget, appeal europeo e necessita di fare scelte mirate.",
    };
  }
  const topic = cleanYoutubeTopic(extractPlayer(videoTitle(video) + " " + transcriptText.slice(0, 500)));
  return {
    title: topic ? "Juve, focus su " + topic : "Juve, spunto mercato da verificare",
    lead: "emerge uno spunto Juventus da trattare con cautela editoriale e da verificare con altre fonti prima della pubblicazione.",
  };
}

function youtubeEditorialEvidence(transcriptText) {
  return transcriptText
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map(cleanText)
    .filter(sentence => sentence.length >= 55 && sentence.length <= 260)
    .map(sentence => ({ sentence, score: youtubeSentenceScore(sentence) }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(item => item.sentence);
}

function youtubeSentenceScore(sentence) {
  let score = 0;
  if (/buonasera|stavo dicendo|sto guardando|allenamento|rigori|riccione|ci si porta avanti/i.test(sentence)) score -= 5;
  if (/juve|juventus|bianconer/i.test(sentence)) score += 3;
  if (/mercato|calciomercato|cessione|rinnovo|trattativa|accordo|offerta|ingaggio/i.test(sentence)) score += 3;
  if (/spalletti|comolli|vlahovic|alisson|icardi|bremer|kolo muani|douglas luiz|conceicao|locatelli|perin|openda|cambiaso|sorloth|dodo/i.test(sentence)) score += 2;
  if (/ritardo|anticipare|subire|garanzie|fare soldi|incassare|uscita|vendere|sacrifici|vice/i.test(sentence)) score += 2;
  if (/secondo|notizia|conferma|situazione|scenario|futuro|rottura/i.test(sentence)) score += 1;
  if (sentence.length < 45 || sentence.length > 320) score -= 2;
  return score;
}

function cleanYoutubeTopic(topic) {
  const value = cleanText(topic);
  if (!value || isBadYoutubeTopic(value)) return "";
  return value;
}

function isBadYoutubeTopic(value) {
  return /^(siamo|buonasera|buongiorno|adesso|oggi|ieri|domani|juve|juventus|mercato|calciomercato|fonte|video|tema|focus|luca|romeo|gianni|toselli|agresti|balzarini)$/i.test(cleanText(value));
}

async function fetchSourceItems(source, budget) {
  let text;
  try {
    text = await fetchText(source.url, budget);
  } catch (err) {
    const fallbackUrl = googleNewsFallbackUrl(source.url);
    if (!fallbackUrl || !isTransientFetchError(err)) throw err;
    text = await fetchText(fallbackUrl, budget);
  }
  if (isTelegramWebSource(source.url)) return parseTelegramWeb(text, source);
  if (isJuventusOfficialHomepage(source.url)) return parseJuventusOfficialPage(text);
  return parseRss(text);
}

function googleNewsFallbackUrl(value) {
  try {
    const url = new URL(String(value || ""));
    if (url.hostname !== "news.google.com" || url.pathname !== "/rss/search") return "";
    const query = cleanText(url.searchParams.get("q"));
    if (!query) return "";
    const fallback = new URL("https://www.bing.com/news/search");
    fallback.searchParams.set("q", query);
    fallback.searchParams.set("format", "rss");
    fallback.searchParams.set("setlang", "it-it");
    return fallback.toString();
  } catch {
    return "";
  }
}

function isTelegramWebSource(url) {
  return /:\/\/t\.me\/s\//i.test(String(url || ""));
}

function isJuventusOfficialHomepage(url) {
  try {
    const parsed = new URL(String(url || ""));
    return /(^|\.)juventus\.com$/i.test(parsed.hostname) && /^\/it\/?$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

function itemScanLimitForSource(source) {
  if (isTelegramWebSource(source && source.url)) return 32;
  if (isJuventusOfficialHomepage(source && source.url)) return 10;
  if (/juventusnews24\.com/i.test(String(source && source.url || ""))) return 8;
  return 18;
}

function parseJuventusOfficialPage(html) {
  const scripts = String(html || "").match(/<script[^>]*type=["']application\/ld(?:\+|&#x2B;)json["'][^>]*>[\s\S]*?<\/script>/gi) || [];
  const seen = new Set();
  const items = [];

  for (const script of scripts) {
    const raw = script.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "").trim();
    let data;
    try {
      data = JSON.parse(decodeXml(raw));
    } catch {
      continue;
    }

    const list = data && data["@type"] === "ItemList" && Array.isArray(data.itemListElement)
      ? data.itemListElement
      : [];
    for (const entry of list) {
      const link = normalizeJuventusArticleUrl(entry && entry.url);
      const title = cleanText(entry && entry.name);
      if (!link || !title || seen.has(link)) continue;
      seen.add(link);
      items.push({
        title,
        link,
        description: title,
        pubDate: "",
        source: "Juventus.com",
      });
    }
  }

  return items;
}

function normalizeJuventusArticleUrl(value) {
  try {
    const url = new URL(String(value || ""), "https://www.juventus.com");
    if (!/(^|\.)juventus\.com$/i.test(url.hostname)) return "";
    url.protocol = "https:";
    url.hostname = "www.juventus.com";
    url.pathname = url.pathname.replace(/^\/it\/it\//i, "/it/");
    url.search = "";
    url.hash = "";
    return /^\/it\/news\/articoli\//i.test(url.pathname) ? url.toString() : "";
  } catch {
    return "";
  }
}

function parseTelegramWeb(html, source) {
  const chunks = html.match(/<div class="tgme_widget_message[^\"]*"[^>]*data-post=[\s\S]*?(?=<div class="tgme_widget_message[^\"]*"[^>]*data-post=|<\/section>|<\/body>)/gi) || [];
  return chunks.map(chunk => {
    const textMatch = chunk.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    const text = cleanTelegramText(textMatch ? textMatch[1] : "");
    const editorial = telegramEditorialText(text);
    const link = canonicalTelegramPostUrl(tagAttr(chunk, "data-post"), source.url);
    const date = telegramDate(chunk);
    return {
      title: editorial.title,
      link,
      description: editorial.body,
      pubDate: date,
    };
  }).filter(item => item.title);
}

function tagAttr(html, attrName) {
  const re = new RegExp("\\s" + attrName + "=[\"']([^\"']+)[\"']", "i");
  const match = html.match(re);
  return match ? decodeXml(match[1]) : "";
}

function telegramDate(html) {
  const time = html.match(/<time[^>]+datetime=["']([^"']+)["']/i);
  if (time) return decodeXml(time[1]);
  const dateLink = html.match(/class=["'][^"']*tgme_widget_message_date[^"']*["'][\s\S]*?<a[^>]+href=["'][^"']+["'][^>]*>([\s\S]*?)<\/a>/i);
  return dateLink ? cleanText(dateLink[1]) : "";
}

function canonicalTelegramPostUrl(post, fallbackUrl) {
  const value = String(post || "").replace(/^@/, "").trim();
  if (value && value.includes("/")) return "https://t.me/" + value;
  return fallbackUrl || "";
}

function cleanTelegramText(value) {
  return cleanText(String(value || "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<a[^>]+href=["'][^"']*["'][^>]*>([\s\S]*?)<\/a>/gi, "$1")
  )
    .replace(/^RT\s+@?FabrizioRomano:\s*/i, "")
    .replace(/\s*[-—]\s*Fabrizio Romano\s*\(@FabrizioRomano\).*$/i, "")
    .replace(/\s*(YouTube|X \(formerly Twitter\)|Twitter)\s+.*$/i, "")
    .replace(/[🚨⚪⚫🔵🌎🔃🎥📺🎬🔗❤👍🔥😁🤩✍🙏🤔⚡👌😐👀🇮🇹🇦🇹]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function telegramTitle(text) {
  const clean = cleanText(text);
  if (!clean) return "";
  const firstSentence = clean.split(/(?<=[.!?])\s+/)[0] || clean;
  return firstSentence.length > 140 ? firstSentence.slice(0, 137).trim() + "..." : firstSentence;
}

function telegramEditorialText(text) {
  const clean = cleanTelegramText(text);
  const topic = normalizeTopicKey(clean);

  if (/juventus.*dibu martinez|dibu martinez.*juventus/.test(topic)) {
    return {
      title: "Juve, Dibu Martinez e la priorita per la porta",
      body: "Secondo Fabrizio Romano, la Juventus considera Dibu Martinez una priorita per la porta dopo lo stop alla pista Alisson. Sono partiti i contatti per capire prezzo e dettagli contrattuali; resta sullo sfondo anche Vicario.",
    };
  }

  if (/juve.*sorloth|sorloth.*juve|sorloth.*juventus/.test(topic)) {
    return {
      title: "Juve, Sorloth resta un nome caldo per l'attacco",
      body: "Secondo Fabrizio Romano, Sorloth resta un profilo da seguire per l'attacco bianconero. La Juventus continua a monitorare il mercato offensivo in vista delle prossime mosse.",
    };
  }

  if (/carnevali.*(?:ceo|chief executive|comolli)|(?:ceo|chief executive|comolli).*carnevali/.test(topic)) {
    return {
      title: "Juventus, Carnevali scelto come nuovo amministratore delegato",
      body: "Secondo Fabrizio Romano, il piano della Juventus e definito: Giovanni Carnevali e destinato a diventare il nuovo amministratore delegato al posto di Damien Comolli.",
    };
  }

  if (/juventus|juve/.test(topic)) {
    const translated = translateTelegramJuventusText(clean);
    if (hasUntranslatedEnglish(translated)) return { title: "", body: "" };
    return {
      title: telegramTitle(translated),
      body: translated.slice(0, 500),
    };
  }

  return { title: "", body: "" };
}

function translateTelegramJuventusText(text) {
  return cleanText(text)
    .replace(/\bJuventus want\b/gi, "La Juventus vuole")
    .replace(/\bJuve want\b/gi, "La Juve vuole")
    .replace(/\bas priority target\b/gi, "come obiettivo prioritario")
    .replace(/\bfor GK position\b/gi, "per la porta")
    .replace(/\bafter Alisson deal off\b/gi, "dopo lo stop alla pista Alisson")
    .replace(/\bTalks have started to ask about price and contract details\b/gi, "Sono iniziati i contatti per capire prezzo e dettagli contrattuali")
    .replace(/\bhigh salary but Juve keen to explore move\b/gi, "ingaggio alto, ma la Juve vuole esplorare l'operazione")
    .replace(/\bAnother option remains Spurs GK Vicario\b/gi, "Resta tra le opzioni anche Vicario del Tottenham");
}

function hasUntranslatedEnglish(value) {
  return /\b(?:the|with|after|before|from|into|will|would|have|has|had|want|wants|wanted|talks|deal|agreement|confirmed|expected|set to|new ceo|replace|join|leave|move|club|player|sign|signed|signing)\b/i.test(cleanText(value));
}

function parseRss(xml) {
  const chunks = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  return chunks.map(chunk => {
    const description = decodeXml(tag(chunk, "description"));
    const content = decodeXml(tag(chunk, "content:encoded"));
    return {
      title: decodeXml(tag(chunk, "title")),
      link: decodeXml(tag(chunk, "link")),
      description: description || content,
      pubDate: decodeXml(tag(chunk, "pubDate")),
      source: decodeXml(tag(chunk, "source")),
    };
  }).filter(item => item.title);
}

function tag(xml, name) {
  const match = xml.match(new RegExp("<" + name + "[^>]*>([\\s\\S]*?)<\\/" + name + ">", "i"));
  return match ? match[1].replace(/^<!\[CDATA\[|\]\]>$/g, "") : "";
}

function decodeXml(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;|&#160;|\u00a0/gi, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => decodeCodePoint(code, 16))
    .replace(/&#([0-9]+);/g, (_, code) => decodeCodePoint(code, 10))
    .trim();
}

function decodeCodePoint(value, radix) {
  const code = Number.parseInt(value, radix);
  try {
    return Number.isFinite(code) ? String.fromCodePoint(code) : "";
  } catch {
    return "";
  }
}

function cleanText(value) {
  return decodeXml(String(value || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function cleanNewsDescription(description, sourceName = "", title = "") {
  let text = cleanText(description || title);
  const source = cleanText(sourceName);
  text = cleanText(text
    .replace(/\s*[-–—]\s*Juventus Football Club\s*-\s*Sito Ufficiale\s*$/i, "")
    .replace(/\s*[-–—]\s*Juventus Football Club\s*$/i, "")
    .replace(/\s*[-–—]\s*Sito Ufficiale\s*$/i, "")
    .replace(/\s+Juventus Football Club\s*-\s*Sito Ufficiale\s*$/i, "")
    .replace(/\s+Juventus Football Club\s*$/i, "")
    .replace(/\s+Sito Ufficiale\s*$/i, "")
    .replace(/^Juventus Football Club\s*-\s*Sito Ufficiale$/i, "")
    .replace(/^Juventus Football Club$/i, "")
    .replace(/^Sito Ufficiale$/i, ""));
  if (source) {
    text = text.replace(new RegExp("\\s*[-–—]\\s*" + escapeRegExp(source) + "\\s*$", "i"), "");
    text = text.replace(new RegExp("\\s+" + escapeRegExp(source) + "\\s*$", "i"), "");
  }
  return cleanText(text.replace(/\s*[-–—:·]\s*$/i, ""));
}

function escapeRegExp(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeGoogleTitle(title) {
  const clean = cleanText(title);
  const parts = clean.match(/^(.+?)\s+-\s+([^-]{3,80})$/);
  return { title: parts ? parts[1].trim() : clean, source: parts ? parts[2].trim() : "" };
}

async function digest(text) {
  const data = new TextEncoder().encode(text.toLowerCase().trim());
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function reliabilityForSource(source, url) {
  if (isOfficialSource(null, source, url)) return "official";
  if (isTrustedSource(null, source, url)) return "trusted";
  if (isNewsAggregatorUrl(url)) return "aggregator";
  return "rumor";
}

function statusFromReliability(reliability) {
  if (reliability === "official") return "Ufficiale";
  if (reliability === "trusted") return "Confermato";
  if (reliability === "aggregator") return "Da verificare";
  if (reliability === "blacklist") return "Ignorata";
  return "Rumor";
}

function aggregateMarketItems(rows) {
  const byTopic = new Map();
  for (const row of rows || []) {
    if (isIgnoredMarketSignal(row)) continue;
    const topic = marketTopicName(row);
    if (!topic || topic === "Mercato Juve" || isIgnoredMarketSignal({ ...row, player_name: topic })) continue;
    const key = normalizeTopicKey(topic);
    if (!key) continue;
    const existing = byTopic.get(key);
    const sourceName = cleanText(row.source_name || "");
    if (!existing) {
      byTopic.set(key, {
        ...row,
        player_name: topic,
        source_name: sourceName,
        source_count: splitSourceNames(sourceName).length,
        related_count: 1,
      });
      continue;
    }
    const mergedSources = mergeSourceNames(existing.source_name, sourceName);
    const existingEvidence = marketEvidenceRank(existing);
    const nextEvidence = marketEvidenceRank(row);
    existing.source_name = mergedSources;
    existing.source_count = splitSourceNames(mergedSources).length;
    existing.related_count = Number(existing.related_count || 1) + 1;
    existing.reliability = bestReliability(existing.reliability, row.reliability);
    existing.status = mergedMarketStatus(existing.status, row.status, existing.reliability);
    if (!existing.source_url || nextEvidence > existingEvidence) existing.source_url = row.source_url || existing.source_url;
    if (nextEvidence > existingEvidence || (
      nextEvidence === existingEvidence
      && new Date(row.updated_at || 0) > new Date(existing.updated_at || 0)
    )) {
      existing.note = row.note || existing.note;
      existing.updated_at = row.updated_at;
    }
  }
  return Array.from(byTopic.values())
    .map(row => ({ ...row, player_slug: playerEntitySlug(row.player_name), ...marketDealMetadata(row) }))
    .sort((a, b) => {
      const stageDiff = marketStageRank(b.deal_stage) - marketStageRank(a.deal_stage);
      if (stageDiff) return stageDiff;
      return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
    });
}

function marketEvidenceRank(row) {
  const text = cleanText([row && row.note, row && row.status].join(" ")).toLowerCase();
  const reliability = cleanText(row && row.reliability).toLowerCase();
  if (reliability === "official" || /ufficial|comunicato|nuovo giocatore/.test(text)) return 5;
  if (reliability === "trusted" && /accordo|visite mediche|fatta|chiusura|vicin/.test(text)) return 4;
  if (reliability === "trusted") return 3;
  if (reliability === "aggregator") return 2;
  return 1;
}

const JUVENTUS_CURRENT_MARKET_PLAYERS = new Set([
  "openda", "gatti", "joao mario", "vlahovic", "bremer", "cambiaso", "douglas luiz",
  "nico gonzalez", "locatelli", "conceicao", "rouhi", "adzic", "perin", "milik",
  "di gregorio", "miretti", "jonathan david", "celik", "tommaso mancini",
]);

function marketDealMetadata(row) {
  const text = cleanText([row && row.player_name, row && row.note, row && row.status].join(" ")).toLowerCase();
  const reliability = cleanText(row && row.reliability).toLowerCase();
  const playerKey = normalizeTopicKey(row && row.player_name);
  const currentJuventusPlayer = JUVENTUS_CURRENT_MARKET_PLAYERS.has(playerKey);
  const anotherClubPursuit = /\b(?:napoli|inter|milan|roma|fiorentina|lazio|atalanta|bologna|lione|lyon|chelsea|arsenal|barcellona|real madrid|psg|paris saint germain|tottenham|aston villa)\b.{0,28}\b(?:avanza|insiste|accelera|punta|si muove|offerta|accordo)\b.{0,24}\bper\b/.test(text);
  const anotherClubDeal = /\b(?:napoli|inter|milan|roma|fiorentina|lazio|atalanta|bologna|sassuolo|lione|lyon|chelsea|arsenal|barcellona|real madrid|psg|paris saint germain|tottenham|aston villa|carrarese|sion)\b/.test(text)
    && /accordo|prestito|cessione|cedut|trasfer|ai saluti|saluta|offerta/.test(text);
  let direction = "incoming";
  if (
    /cessione|cedut|partenza|in uscita|lascia (?:la )?juve|lascer[aà] (?:la )?(?:juve|juventus|torino)|saluta (?:la )?(?:juve|juventus)|addio|ai saluti|trasfer(?:imento|isce)|va al |vendita|plusvalenza|passaggio (?:al|alla|all )/.test(text)
    || /verso (?:il|la|lo|l |i|gli|le) (?!juve(?:ntus)?\b)/.test(text)
    || /offerta (?:presentata|arrivata|recapitata) alla juve(?:ntus)?\b/.test(text)
    || /quanto chiede la juve(?:ntus)?\b/.test(text)
    || (currentJuventusPlayer && /ufficiale (?:al|alla|all[' ]|in prestito)|in prestito (?:al|alla|all[' ])/.test(text))
    || (currentJuventusPlayer && anotherClubPursuit)
    || (currentJuventusPlayer && anotherClubDeal)
    || (currentJuventusPlayer && /nessuna offerta|oltre i sondaggi|cerca acquirenti|sul mercato|mette gli occhi su/.test(text))
  ) direction = "outgoing";
  else if (/rinnovo|prolungamento|adeguamento|nuovo contratto/.test(text)) direction = "renewal";
  else if (/alternativ|scenario|piano b|possibili nomi|lista dei nomi|opzione per il futuro/.test(text)) direction = "scenario";

  let dealStage = "interest";
  if (
    /depositato|firma(?:to|ta)?|e un nuovo giocatore|è un nuovo giocatore|ufficiale.{0,45}(?:nuovo giocatore|cedut|prestito|rinnovo|trasfer)|(?:cedut|prestito|rinnovo|trasfer).{0,45}ufficiale/.test(text)
    || (reliability === "official" && /cedut|cessione|prestito|rinnova|rinnovo|trasfer|passa (?:al|alla|in)|nuovo giocatore/.test(text))
  ) dealStage = "official";
  else if (/saltat|tramont|sfumat|stop alla pista|non convince|rifiutat|lontan|frenata|bloccata/.test(text)) dealStage = "stalled";
  else if (/visite mediche|\baccordo\b|fatta|chiusura|in dirittura|ultimi dettagli|ore decisive|vicinissimo|sempre piu vicino/.test(text)) dealStage = "advanced";
  else if (/offerta|trattativa|negoziat|rilancio|contatti? (?:avviati|in corso)|dialogo aperto|si lavora (?:ad|a) un prestito/.test(text)) dealStage = "negotiation";
  else if (/sondaggio|monitor|interesse|nel mirino|obiettivo|idea|ipotesi|profilo/.test(text)) dealStage = "interest";

  const sourceCount = Math.max(Number(row && row.source_count || 0), splitSourceNames(row && row.source_name).length, 1);
  let confidence = "low";
  if (dealStage === "official" || reliability === "official") confidence = "official";
  else if (reliability === "trusted" && sourceCount > 1) confidence = "high";
  else if (reliability === "trusted" || sourceCount > 1) confidence = "medium";

  return { direction, deal_stage: dealStage, confidence, source_count: sourceCount };
}

function marketStageRank(stage) {
  return { official: 6, advanced: 5, negotiation: 4, interest: 3, stalled: 2 }[stage] || 1;
}

const MARKET_PLAYER_PATTERNS = [
  ["Donnarumma", /\bdonnarumma\b/i],
  ["Kayode", /\bkayode\b/i],
  ["Grabara", /\bgrabara\b/i],
  ["Neto", /\bneto\b/i],
  ["Di Gregorio", /\b(?:michele\s+)?di\s+gregorio\b/i],
  ["Tommaso Mancini", /\btommaso\s+mancini\b/i],
  ["Lucumi", /\blucum[iì]\b/i],
  ["Suzuki", /\bsuzuki\b/i],
  ["Musso", /\bmusso\b/i],
  ["Chevalier", /\bchevalier\b/i],
  ["Miretti", /\bmiretti\b/i],
  ["Zirkzee", /\bzirkzee\b/i],
  ["Celik", /\b[çc]elik\b/i],
  ["Sorloth", /s[øo]rloth|sorlot|solot/i],
  ["Kolo Muani", /kolo\s+muani|muani/i],
  ["Joao Mario", /\bjoao\s+mario\b/i],
  ["Alajbegovic", /\balajbegovi(?:c\b|ć(?=\s|$))/i],
  ["Openda", /\bopenda\b/i],
  ["Gatti", /\bgatti\b/i],
  ["Vicario", /\bvicario\b/i],
  ["Rouhi", /\brouhi\b/i],
  ["Adzic", /\bad[zž]i[cć]\b/i],
  ["Lorenzo Villa", /\blorenzo\s+villa\b/i],
  ["Goretzka", /\bgoretzka\b/i],
  ["Dibu Martinez", /\bdibu\s+martinez\b|\bjuve\s+su\s+martinez\b|\bmartinez\b.*\b(porta|portiere|juve|juventus)\b/i],
  ["Kessie", /\bkessi(?:e|é)?\b/i],
  ["Brahim Diaz", /\bbrahim\s+diaz\b/i],
  ["Jonathan David", /\bjonathan\s+david\b|\bdavid\b/i],
  ["Maignan", /\bmaignan\b/i],
  ["Alisson", /\balisson\b/i],
  ["Icardi", /\bicardi\b/i],
  ["Robertson", /\brobertson\b/i],
  ["Vlahovic", /\bvlahovic\b|vlawic|blaovic|du[sc]an/i],
  ["Bremer", /\bbremer\b/i],
  ["Cambiaso", /\bcambiaso\b/i],
  ["Douglas Luiz", /douglas\s+luiz/i],
  ["Nico Gonzalez", /nico\s+gonzalez/i],
  ["Locatelli", /\blocatelli\b/i],
  ["Conceicao", /concei[cç]ao/i],
];

function marketTopicName(row) {
  const name = cleanText(row && row.player_name);
  const text = cleanText([name, row && row.note, row && row.source_name].join(" "));
  for (const [topic, pattern] of MARKET_PLAYER_PATTERNS) {
    if (pattern.test(name)) return topic;
  }
  for (const [topic, pattern] of MARKET_PLAYER_PATTERNS) {
    if (pattern.test(text)) return topic;
  }
  if (/youtube\s+scout/i.test(name) && /post\s+vlahovic|dopo\s+vlahovic|attacco|s[øo]rloth|sorlot|solot/i.test(text)) return "Sorloth";
  const extracted = extractPlayer(text);
  if (extracted && extracted.includes(" ") && !isBadMarketTopic(extracted)) return extracted;
  return isBadMarketTopic(name) ? "Mercato Juve" : (name || "Mercato Juve");
}

function isIgnoredMarketSignal(row) {
  const name = cleanText(row && row.player_name);
  const text = cleanText([name, row && row.note, row && row.source_name].join(" ")).toLowerCase();
  const hasIdentifiedPlayer = MARKET_PLAYER_PATTERNS.some(([, pattern]) => pattern.test(text));
  const signalAt = new Date(row && (row.updated_at || row.created_at) || 0).getTime();
  if (signalAt && Date.now() - signalAt > 96 * 3600000) return true;
  if (!isActionableMarketSignal(row)) return true;
  if (!hasIdentifiedPlayer && /^(pagina(?:\s+\d+)?|punto mercato|mercato juve|spalletti|comolli|next gen|l['’]ultima|domenica|nodo|colpo juve|real madrid|soldatino celik|asse juve)$/i.test(name)) return true;
  if (/^(pap|papa|marzio|di marzio|luca toselli|romeo agresti|gianni balzarini)$/i.test(name)) return true;
  if (/youtube/.test(text) && isBadMarketTopic(name)) return true;
  if (/youtube scout:/.test(text)) return true;
  if (/del piero.{0,24}(?:figlia|dorotea)|(?:figlia|dorotea).{0,24}del piero/.test(text)) return true;
  if (/maradona|ferlaino|salas|cristiano ronaldo alla juventus sfumo|cristiano ronaldo alla juventus sfumò/.test(text)) return true;
  if (/mai incontrato|non rincorro nessuno|nessun contatto|non interessa|mercato\??\s+i direttori sono/.test(text)) return true;
  return false;
}

function isBadMarketTopic(value) {
  if (/^(quanto|come|quando|perche|perché|ecco|ultimissime|rebus|svolta|clamoroso|ufficiale)(?:\s+\1)?$/i.test(cleanText(value))) return true;
  return /^(youtube\s+)?scout$|^pagina(?:\s+\d+)?$|^punto\s+mercato$|^mercato\s+juve$|^ufficiale$|^spalletti$|^comolli$|^marzio$|^di\s+marzio$|^dalla\s+sicilia$|^siamo$|^buonasera$|^buongiorno$|^adesso$|^oggi$|^domenica$|^nodo$|^next\s+gen$|^l['’]ultima$|^colpo\s+juve$|^soldatino\s+celik$|^asse\s+juve$|^perch$|^pap$|^papa$|^inter$|^milan$|^roma$|^napoli$|^udinese$|^real\s+madrid$|^chelsea$|^arsenal$|^psg$|^solet$|^atta$|^greenwood$|^luca\s+toselli$|^romeo\s+agresti$|^gianni\s+balzarini$/i.test(cleanText(value));
}

function isActionableMarketSignal(row) {
  const text = cleanText([row && row.player_name, row && row.note, row && row.status].join(" ")).toLowerCase();
  return /nuovo giocatore|cedut|cessione|prestito|rinnova|rinnovo|prolungamento|contratto|visite mediche|accordo|offerta|trattativa|negoziat|contatti|sondaggio|interesse|obiettivo|nel mirino|punta su|passa (?:al|alla|in)|saluta|addio|in uscita|permanenza|clausola|trasfer|sfuma|vicin|priorit[aà]|si lavora per|si lavora (?:al|alla|a un)|mette gli occhi/.test(text);
}

function normalizeTopicKey(value) {
  return cleanText(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ø/g, "o")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function splitSourceNames(value) {
  const seen = new Set();
  return cleanText(value)
    .split(/\s*,\s*/)
    .map(source => source.trim())
    .filter(Boolean)
    .filter(source => {
      const key = source.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function mergeSourceNames(...values) {
  return splitSourceNames(values.filter(Boolean).join(", ")).slice(0, 5).join(", ");
}

function bestReliability(...values) {
  const rank = { official: 4, trusted: 3, aggregator: 2, rumor: 1, blacklist: -1 };
  return values.filter(Boolean).sort((a, b) => (rank[b] || 0) - (rank[a] || 0))[0] || "rumor";
}

function mergedMarketStatus(oldStatus, nextStatus, reliability) {
  const text = [oldStatus, nextStatus].join(" ").toLowerCase();
  if (/ufficial/.test(text) || reliability === "official") return "ufficiale";
  if (/rumor|verificare/.test(text) || reliability === "aggregator" || reliability === "rumor") return "da verificare";
  return "monitorato";
}

function isOfficialSource(source, sourceName = "", url = "") {
  return sourceDomainMatches(url || source && source.url, OFFICIAL_SOURCE_PATTERNS);
}

function isTrustedSource(source, sourceName = "", url = "") {
  return sourceDomainMatches(url || source && source.url, TRUSTED_SOURCE_DOMAINS) || isVerifiedRomanoUrl(url || source && source.url);
}

function sourceOrigin(value) {
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return null;
    // Bing RSS carries the publisher URL in a structured redirect parameter.
    if (url.hostname === "www.bing.com" || url.hostname === "bing.com") {
      if (url.pathname === "/news/apiclick.aspx" && url.searchParams.has("url")) {
        const original = new URL(url.searchParams.get("url"));
        return ["https:", "http:"].includes(original.protocol) && !original.username && !original.password ? original : null;
      }
    }
    return url;
  } catch { return null; }
}

function sourceDomainMatches(value, domains) {
  const url = sourceOrigin(value);
  return !!url && domains.some(domain => url.hostname === domain || url.hostname.endsWith("." + domain));
}

function isNewsAggregatorUrl(value) {
  return sourceDomainMatches(value, ["news.google.com", "bing.com"]);
}

function isVerifiedRomanoUrl(value) {
  const url = sourceOrigin(value);
  if (!url) return false;
  return (url.hostname === "t.me" && /^\/s\/fabrizioromanotg(?:\/\d+)?\/?$/.test(url.pathname)) ||
    (["x.com", "www.x.com", "twitter.com", "www.twitter.com"].includes(url.hostname) && /^\/FabrizioRomano(?:\/status\/\d+)?\/?$/i.test(url.pathname));
}

function isAutoPublishTrustedSource(env, source, sourceName = "", url = "") {
  const envPatterns = String(env && env.NEWS_TRUSTED_AUTOPUBLISH || "")
    .split(",")
    .map(item => item.trim().toLowerCase())
    .filter(Boolean);
  if (isVerifiedRomanoUrl(url || source && source.url)) return true;
  // Custom exceptions are administrator-configured exact names or domains, not article text.
  return envPatterns.some(pattern => pattern.includes(".")
    ? sourceDomainMatches(url || source && source.url, [pattern])
    : cleanText(source && source.name).toLowerCase() === pattern);
}

function shouldAutoPublishCandidate(env, source, candidate) {
  if (!candidate) return false;
  if (candidate.reliability === "official" && isOfficialSource(source, candidate.sourceName, candidate.sourceUrl)) return true;
  return candidate.reliability === "trusted" && isAutoPublishTrustedSource(env, source, candidate.sourceName, candidate.sourceUrl);
}

function sourceTier(env, source, sourceName = "", url = "") {
  const explicit = String(source && source.reliability || "").toLowerCase();
  if (isBlacklistedSource(env, source, sourceName, url)) return "blacklist";
  if (explicit === "official" && isOfficialSource(source, sourceName, url)) return "official";
  if (isOfficialSource(source, sourceName, url)) return "official";
  if (explicit === "trusted" || isTrustedSource(source, sourceName, url)) return "trusted";
  if (explicit === "aggregator") return "aggregator";
  if (explicit === "rumor") return "rumor";
  return reliabilityForSource(sourceName || source && source.name, url || source && source.url);
}

function reliabilityForSourceTier(tier) {
  if (tier === "blacklist") return "blacklist";
  if (tier === "official") return "official";
  if (tier === "trusted") return "trusted";
  if (tier === "aggregator") return "aggregator";
  return "rumor";
}

function reviewStatusForReliability(reliability, trustedConfirmation) {
  if (reliability === "official") return "ready";
  if (reliability === "trusted" && trustedConfirmation) return "ready";
  return "needs_review";
}

function isBlacklistedSource(env, source, sourceName = "", url = "") {
  if (String(source && source.reliability || "").toLowerCase() === "blacklist") return true;
  const patterns = String(env && env.NEWS_BLACKLIST || "")
    .split(",")
    .map(item => item.trim().toLowerCase())
    .filter(Boolean);
  return patterns.length ? matchesAnySourcePattern(sourceText(source, sourceName, url), patterns) : false;
}

function sourceText(source, sourceName = "", url = "") {
  return safeDecodeURIComponent([source && source.name, source && source.url, sourceName, url].filter(Boolean).join(" ")).toLowerCase();
}

function matchesAnySourcePattern(text, patterns) {
  return patterns.some(pattern => text.includes(pattern));
}

function safeDecodeURIComponent(value) {
  try {
    return decodeURIComponent(String(value || ""));
  } catch {
    return String(value || "");
  }
}

async function findTrustedConfirmation(env, candidate) {
  const rows = await sb(env, "/news_drafts?order=created_at.desc&select=id,title,source_name,source_url,reliability,review_status,created_at&limit=80");
  return findTrustedConfirmationInRows(rows, candidate);
}

function findTrustedConfirmationInRows(rows, candidate) {
  const similar = findSimilarRow(
    rows.filter(row =>
      row.reliability &&
      row.reliability !== "blacklist" &&
      row.reliability !== "aggregator" &&
      row.source_name !== candidate.sourceName
    ),
    candidate,
    { urlField: "source_url" }
  );
  if (!similar) return null;
  return {
    draft_id: similar.id,
    source_name: similar.source_name,
    reliability: similar.reliability,
  };
}

async function findExistingNews(env, candidate) {
  const exact = await findExactNews(env, candidate);
  if (exact) return exact;

  const recent = await sb(env, "/news?order=created_at.desc&select=id,title,body,source,source_url,reliability,editorial_status,urgency&limit=80");
  return findSimilarRow(recent, candidate, { urlField: "source_url" });
}

async function recentNewsRows(env) {
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  return sb(env, "/news?created_at=gte." + encodeURIComponent(since) + "&order=created_at.desc&select=id,title,body,category,source,source_url,reliability,editorial_status,urgency,visible,created_at&limit=120");
}

async function recentDraftRows(env) {
  const since = new Date(Date.now() - 14 * 86400000).toISOString();
  return sb(env, "/news_drafts?created_at=gte." + encodeURIComponent(since) + "&order=created_at.desc&select=id,title,body,category,urgency,source_name,source_url,reliability,editorial_status,review_status,content_hash,raw_payload,created_at&limit=200");
}

async function cleanupNewsDraftQueue(env, recentDrafts) {
  const plan = planNewsDraftCleanup(recentDrafts);
  if (!plan.ids.length) return { discarded: 0, reasons: plan.reasons, errors: [] };
  try {
    await sb(env, "/news_drafts?id=in.(" + plan.ids.map(id => encodeURIComponent(id)).join(",") + ")", {
      method: "PATCH",
      body: { review_status: "discarded", updated_at: new Date().toISOString() },
    });
    const discardedIds = new Set(plan.ids.map(String));
    for (const row of recentDrafts || []) {
      if (discardedIds.has(String(row.id))) row.review_status = "discarded";
    }
    return { discarded: plan.ids.length, reasons: plan.reasons, errors: [] };
  } catch (err) {
    return { discarded: 0, reasons: plan.reasons, errors: [{ source: "Pulizia coda bozze", error: err.message || "Errore pulizia bozze" }] };
  }
}

function planNewsDraftCleanup(rows, now = Date.now()) {
  const pending = (rows || []).filter(row => row && ["needs_review", "ready"].includes(row.review_status));
  const discarded = new Map();
  const grouped = new Map();

  for (const row of pending) {
    const source = { category: row.category, reliability: row.reliability, name: row.source_name, url: row.source_url };
    const raw = row.raw_payload && typeof row.raw_payload === "object" ? row.raw_payload : {};
    const reason = newsItemRejectionReason(raw, row.title, row.body, source, row.source_name, now);
    if (reason) {
      discarded.set(String(row.id), reason);
      continue;
    }
    const key = canonicalNewsTitle(row.title);
    if (!key) continue;
    const group = grouped.get(key) || [];
    group.push(row);
    grouped.set(key, group);
  }

  for (const group of grouped.values()) {
    if (group.length < 2) continue;
    const ordered = group.slice().sort((left, right) => draftKeepScore(right) - draftKeepScore(left));
    for (const duplicate of ordered.slice(1)) discarded.set(String(duplicate.id), "duplicate");
  }

  const reasons = {};
  for (const reason of discarded.values()) reasons[reason] = (reasons[reason] || 0) + 1;
  return { ids: Array.from(discarded.keys()), reasons };
}

function draftKeepScore(row) {
  const reliability = priorityForReliability(row && row.reliability) * 100;
  const ready = row && row.review_status === "ready" ? 20 : 0;
  const date = Date.parse(row && row.created_at || 0);
  return reliability + ready + (Number.isFinite(date) ? date / 1e15 : 0);
}

async function cleanupFabrizioRows(env, recentNews, recentDrafts, limit = 8) {
  let updated = 0;
  let hidden = 0;
  let discarded = 0;
  const errors = [];

  for (const row of (recentNews || []).filter(row => isFabrizioSourceName(row.source)).slice(0, limit)) {
    try {
      const fixed = existingFabrizioEditorial(row);
      const patch = {};
      if (fixed) {
        if (fixed.title && fixed.title !== row.title) patch.title = fixed.title;
        if (fixed.body && fixed.body !== row.body) patch.body = fixed.body;
      } else if (row.visible !== false) {
        patch.visible = false;
      }
      if (!Object.keys(patch).length) continue;
      await sb(env, "/news?id=eq." + encodeURIComponent(row.id), {
        method: "PATCH",
        body: patch,
      });
      Object.assign(row, patch);
      updated++;
      if (patch.visible === false) hidden++;
    } catch (err) {
      errors.push({ source: row.source || "Fabrizio Romano", error: err.message || "Errore pulizia news Fabrizio" });
    }
  }

  for (const row of (recentDrafts || []).filter(row => isFabrizioSourceName(row.source_name) && row.review_status !== "approved" && row.review_status !== "discarded").slice(0, limit)) {
    try {
      const fixed = existingFabrizioEditorial(row);
      const patch = { updated_at: new Date().toISOString() };
      if (fixed) {
        if (fixed.title && fixed.title !== row.title) patch.title = fixed.title;
        if (fixed.body && fixed.body !== row.body) patch.body = fixed.body;
      } else {
        patch.review_status = "discarded";
      }
      if (Object.keys(patch).length === 1) continue;
      const rows = await sb(env, "/news_drafts?id=eq." + encodeURIComponent(row.id), {
        method: "PATCH",
        body: patch,
        prefer: "return=representation",
      });
      Object.assign(row, rows[0] || patch);
      updated++;
      if (patch.review_status === "discarded") discarded++;
    } catch (err) {
      errors.push({ source: row.source_name || "Fabrizio Romano", error: err.message || "Errore pulizia bozza Fabrizio" });
    }
  }

  return { updated, hidden, discarded, errors };
}

function existingFabrizioEditorial(row) {
  const text = cleanTelegramText([row && row.title, row && row.body].join(" "));
  const editorial = telegramEditorialText(text);
  if (!isRelevantNewsItem(editorial.title, editorial.body, { category: (row && row.category) || "calciomercato" })) return null;
  return editorial.title && editorial.body ? editorial : null;
}

function findExistingNewsInRows(rows, candidate) {
  const exact = findExactNewsInRows(rows, candidate);
  return exact || findSimilarRow(rows, candidate, { urlField: "source_url" });
}

function findExactNewsInRows(rows, candidate) {
  const canonicalUrl = canonicalNewsUrl(candidate.sourceUrl);
  if (candidate.sourceUrl) {
    const byUrl = rows.find(row => row.source_url === candidate.sourceUrl);
    if (byUrl) return byUrl;
  }
  if (canonicalUrl) {
    const byCanonicalUrl = rows.find(row => canonicalNewsUrl(row.source_url) === canonicalUrl);
    if (byCanonicalUrl) return byCanonicalUrl;
  }
  return rows.find(row => row.title === candidate.title && row.source === (candidate.sourceName || "")) || null;
}

async function findExactNews(env, candidate) {
  const canonicalUrl = canonicalNewsUrl(candidate.sourceUrl);
  if (candidate.sourceUrl) {
    const rows = await sb(env, "/news?source_url=eq." + encodeURIComponent(candidate.sourceUrl) + "&select=id,title,body,source,source_url,reliability,editorial_status,urgency&limit=1");
    if (rows.length) return rows[0];
  }

  if (canonicalUrl) {
    const recentByUrl = await sb(env, "/news?order=created_at.desc&select=id,title,body,source,source_url,reliability,editorial_status,urgency&limit=80");
    const byCanonicalUrl = recentByUrl.find(row => canonicalNewsUrl(row.source_url) === canonicalUrl);
    if (byCanonicalUrl) return byCanonicalUrl;
  }

  const sameTitleSource = await sb(
    env,
    "/news?title=eq." + encodeURIComponent(candidate.title) +
    "&source=eq." + encodeURIComponent(candidate.sourceName || "") +
    "&select=id,title,body,source,source_url,reliability,editorial_status,urgency&limit=1"
  );
  return sameTitleSource[0] || null;
}

async function findExistingDraft(env, candidate, hash) {
  const byHash = await sb(env, "/news_drafts?content_hash=eq." + encodeURIComponent(hash) + "&select=id,title,body,category,urgency,source_name,source_url,reliability,editorial_status,review_status&limit=1");
  if (byHash.length) return byHash[0];

  const recent = await sb(env, "/news_drafts?order=created_at.desc&select=id,title,body,category,urgency,source_name,source_url,reliability,editorial_status,review_status&limit=80");
  return findSimilarRow(recent, candidate, { urlField: "source_url" });
}

function findExistingDraftInRows(rows, candidate, hash) {
  const byHash = rows.find(row => row.content_hash && row.content_hash === hash);
  return byHash || findSimilarRow(rows, candidate, { urlField: "source_url" });
}

function findSimilarRow(rows, candidate, fields) {
  const candidateTitle = canonicalNewsTitle(candidate.title);
  const candidateUrl = canonicalNewsUrl(candidate.sourceUrl);
  const candidateTokens = titleTokens(candidateTitle);

  for (const row of rows || []) {
    if (candidateUrl && canonicalNewsUrl(row[fields.urlField]) === candidateUrl) return row;

    const rowTitle = canonicalNewsTitle(row.title);
    if (rowTitle && rowTitle === candidateTitle) return row;

    const rowTokens = titleTokens(rowTitle);
    if (titleSimilarity(candidateTokens, rowTokens) >= 0.72) return row;
  }

  return null;
}

async function updateExistingNewsFromCandidate(env, existing, candidate) {
  if (!existing || !existing.id) return false;
  const patch = {};

  if (candidate.sourceUrl && !existing.source_url) patch.source_url = candidate.sourceUrl;
  if (isFabrizioCandidate(candidate) && candidate.title && candidate.title !== existing.title) patch.title = candidate.title;
  if (isFabrizioCandidate(candidate) && candidate.body && candidate.body !== existing.body) patch.body = candidate.body;
  if (!patch.body && candidate.body && candidate.body.length > String(existing.body || "").length) patch.body = candidate.body;
  if (priorityForUrgency(candidate.urgency) > priorityForUrgency(existing.urgency)) patch.urgency = normalizeNewsUrgencyForDb(candidate.urgency);
  const mergedSource = mergeSourceNames(existing.source, candidate.sourceName);
  if (mergedSource !== cleanText(existing.source || "")) patch.source = mergedSource;
  if (priorityForReliability(candidate.reliability) > priorityForReliability(existing.reliability)) {
    patch.reliability = candidate.reliability;
    patch.editorial_status = candidate.editorialStatus;
  }

  if (!Object.keys(patch).length) return false;
  await patchNewsRow(env, existing.id, patch);
  return true;
}

async function patchNewsRow(env, id, patch) {
  const path = "/news?id=eq." + encodeURIComponent(id);
  try {
    return await sb(env, path, {
      method: "PATCH",
      body: patch,
    });
  } catch (err) {
    if (!isSupabaseCheckConstraintError(err)) throw err;
    return sb(env, path, {
      method: "PATCH",
      body: compatNewsUpdatePayload(patch),
    });
  }
}

function compatNewsUpdatePayload(patch) {
  const compatible = { ...patch };
  if (Object.prototype.hasOwnProperty.call(compatible, "urgency")) {
    compatible.urgency = compatible.urgency === "breaking" || compatible.urgency === "rumor"
      ? compatible.urgency
      : "normal";
  }
  if (Object.prototype.hasOwnProperty.call(compatible, "category")) {
    compatible.category = normalizeNewsCategoryForDb(compatible.category);
  }
  return compatible;
}

function isFabrizioCandidate(candidate) {
  return isFabrizioSourceName(candidate && candidate.sourceName);
}

function isFabrizioSourceName(value) {
  return /fabrizio\s+romano/i.test(cleanText(value || ""));
}

async function promoteExistingDraftFromCandidate(env, existing, candidate, recentDrafts = null) {
  if (!existing || !existing.id) return existing;

  const confirmation = candidate.reliability === "trusted"
    ? (Array.isArray(recentDrafts) ? findTrustedConfirmationInRows(recentDrafts, candidate) : await findTrustedConfirmation(env, candidate))
    : null;
  const patch = {
    updated_at: new Date().toISOString(),
  };

  if (isFabrizioCandidate(candidate) && candidate.title && candidate.title !== existing.title) patch.title = candidate.title;
  if (isFabrizioCandidate(candidate) && candidate.body && candidate.body !== existing.body) patch.body = candidate.body;
  if (!patch.body && candidate.body && candidate.body.length > String(existing.body || "").length) patch.body = candidate.body;
  if (priorityForUrgency(candidate.urgency) > priorityForUrgency(existing.urgency)) patch.urgency = candidate.urgency;

  if (priorityForReliability(candidate.reliability) > priorityForReliability(existing.reliability)) {
    patch.source_name = candidate.sourceName;
    patch.source_url = candidate.sourceUrl;
    patch.reliability = candidate.reliability;
    patch.editorial_status = candidate.editorialStatus;
  }

  if (candidate.reliability === "official") {
    patch.review_status = "ready";
  } else if (candidate.reliability === "trusted" && confirmation && existing.review_status !== "ready") {
    patch.review_status = "ready";
    patch.editorial_note = "Confermata da almeno due fonti affidabili: " + confirmation.source_name + " e " + candidate.sourceName;
  }

  if (Object.keys(patch).length === 1) return existing;
  const rows = await sb(env, "/news_drafts?id=eq." + encodeURIComponent(existing.id), {
    method: "PATCH",
    body: patch,
    prefer: "return=representation",
  });
  return rows[0] || { ...existing, ...patch };
}

function dedupeKey(title, sourceName, publishedAt) {
  const parsed = publishedAt ? Date.parse(publishedAt) : NaN;
  const dayBucket = new Date(Number.isFinite(parsed) ? parsed : Date.now()).toISOString().slice(0, 10);
  return [canonicalNewsTitle(title), canonicalSourceName(sourceName), dayBucket].filter(Boolean).join("|");
}

function canonicalNewsUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid", "ref"].forEach(key => url.searchParams.delete(key));
    url.hash = "";
    const path = url.pathname.replace(/\/+$/, "");
    return (url.hostname.replace(/^www\./, "").toLowerCase() + path + (url.search ? url.search : "")).toLowerCase();
  } catch {
    return cleanText(value).toLowerCase().replace(/\/+$/, "");
  }
}

function canonicalSourceName(value) {
  return cleanText(value)
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(www\.)?juventus(\.com)?\b/g, "juve")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function canonicalNewsTitle(value) {
  return cleanText(value)
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\bjuventus\b/g, "juve")
    .replace(/\bfc\b/g, "")
    .replace(/\b(ufficiale|official|comunicato|comunica|annuncia|annuncio|news|live)\b/g, " ")
    .replace(/\b(calcio|sport|tuttosport|gazzetta|sky|di marzio)\b/g, " ")
    .replace(/^pagina\s+\d+\s*/g, " ")
    .replace(/\b(?:diretta|ultimissime|il punto|le ultime)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function titleTokens(title) {
  const ignored = new Set([
    "la", "il", "lo", "le", "gli", "i", "un", "una", "di", "da", "del", "della", "dei", "a", "al", "alla", "con", "per", "e", "in", "su", "tra", "fra", "juve",
    "arriva", "arrivo", "nuovo", "nuova", "firma", "firmato", "accordo", "contratto", "giocatore", "giocatrice", "bianconero", "bianconera",
  ]);
  return new Set(String(title || "").split(/\s+/).filter(token => token.length > 2 && !ignored.has(token)));
}

function titleSimilarity(left, right) {
  if (!left.size || !right.size) return 0;
  let shared = 0;
  for (const token of left) if (right.has(token)) shared++;
  return shared / Math.max(left.size, right.size);
}

function priorityForReliability(value) {
  if (value === "official") return 4;
  if (value === "trusted") return 3;
  if (value === "aggregator") return 2;
  if (value === "rumor") return 1;
  if (value === "blacklist") return -1;
  return 0;
}

function priorityForUrgency(value) {
  if (value === "breaking") return 3;
  if (value === "important") return 2;
  if (value === "normal") return 1;
  if (value === "low") return 0;
  if (value === "rumor") return -1;
  return 0;
}

async function publishDraftAsNews(env, draft, options = {}) {
  if (!draft) return null;
  if (!options.skipExistingCheck) {
    const existing = await findExistingNews(env, { title: draft.title, sourceName: draft.source_name, sourceUrl: draft.source_url });
    if (existing) return null;
  }

  const inserted = await insertNewsRow(env, {
      title: draft.title,
      body: draft.body,
      category: draft.category,
      urgency: normalizeNewsUrgencyForDb(draft.urgency),
      source: draft.source_name,
      source_url: draft.source_url,
      visible: true,
      auto_fetched: true,
      reliability: draft.reliability,
      editorial_status: draft.editorial_status || statusFromReliability(draft.reliability),
  });
  return inserted[0] || null;
}

async function insertNewsRow(env, payload) {
  const cleanPayload = normalizeNewsInsertPayload(payload);
  try {
    return await sb(env, "/news", {
      method: "POST",
      body: [cleanPayload],
      prefer: "return=representation",
    });
  } catch (err) {
    if (!isSupabaseCheckConstraintError(err)) throw err;
    return sb(env, "/news", {
      method: "POST",
      body: [compatNewsInsertPayload(cleanPayload)],
      prefer: "return=representation",
    });
  }
}

function normalizeNewsInsertPayload(payload) {
  const reliability = normalizeReliabilityForDb(payload && payload.reliability);
  return {
    title: cleanText(payload && payload.title).slice(0, 220) || "News Juventus",
    body: cleanText(payload && payload.body).slice(0, 1000) || cleanText(payload && payload.title).slice(0, 500) || "Aggiornamento Juventus.",
    category: normalizeNewsCategoryForDb(payload && payload.category),
    urgency: normalizeNewsUrgencyForDb(payload && payload.urgency),
    source: cleanText(payload && payload.source).slice(0, 120) || "ICV",
    source_url: cleanText(payload && payload.source_url).slice(0, 500) || null,
    visible: payload && payload.visible === false ? false : true,
    auto_fetched: payload && payload.auto_fetched === true,
    reliability,
    editorial_status: normalizeEditorialStatusForDb(payload && payload.editorial_status, reliability),
  };
}

function compatNewsInsertPayload(payload) {
  return {
    title: payload.title,
    body: payload.body,
    category: "juventus",
    urgency: "normal",
    source: payload.source,
    source_url: payload.source_url,
    visible: payload.visible,
    auto_fetched: payload.auto_fetched,
  };
}

async function markDraftApproved(env, id) {
  await sb(env, "/news_drafts?id=eq." + encodeURIComponent(id), {
    method: "PATCH",
    body: { review_status: "approved", updated_at: new Date().toISOString() },
  });
}

function inferCategory(title) {
  return /mercato|trattativa|rinnovo|prestito|acquisto|cessione|offerta/i.test(title) ? "calciomercato" : "juventus";
}

function inferUrgency(title, body = "", category = "", reliability = "") {
  const text = cleanText([title, body, category, reliability].join(" "))
    .replace(/\bjuventus football club\b|\bsito ufficiale\b/gi, " ")
    .toLowerCase();

  if (isLowValueOfficialText(text)) {
    return "low";
  }

  if (/rumor|indiscrezione|sondaggio|interesse|contatti|offerta|trattativa|osserva|piace|nel mirino/.test(text) && reliability !== "official") {
    return "rumor";
  }

  if (/breaking|ufficiale|comunicato|esonero|dimissioni|nuovo allenatore|allenatore|infortunio|lesione|operazione|intervento|acquisto ufficiale|cessione ufficiale|depositato|firma|ha firmato/.test(text)) {
    return "breaking";
  }

  if (/convocati|convocate|calendario|conferenza stampa|rinnovo|ritiro|amichevole|presentazione|accordo|lista champions|lista uefa|sorteggio|coppa|europa league|serie a|designazione arbitrale|arbitro/.test(text)) {
    return "important";
  }

  if (/sponsor|store|maglia|academy|under 23|under23|women|charity|museum|membership|ticketing|biglietti|partnership|evento/.test(text)) {
    return "low";
  }

  return "normal";
}

function isLowValueOfficialText(text) {
  return /academy|settore giovanile|under\s?\d+|u\d{2}|women|femminile|convocate con le nazionali|agenda del mese|buon compleanno|compleanno|commemorazione|museo|museum|membership|ticketing|biglietti/.test(text);
}

function extractPlayer(title) {
  const text = cleanText(title);
  const identified = MARKET_PLAYER_PATTERNS.find(([, pattern]) => pattern.test(text));
  if (identified) return identified[0];
  const ignored = new Set(["Juventus", "Juve", "Mercato", "Calciomercato", "Serie", "Sky", "Sport", "Scout", "YouTube", "Marzio", "Sicilia", "Buongiorno", "Buonasera", "Siamo", "Adesso", "Fonte", "Pap", "Papa", "Inter", "Milan", "Roma", "Napoli", "Udinese", "Solet", "Atta", "Greenwood", "Luca Toselli", "Romeo Agresti", "Gianni Balzarini"]);
  const names = text.match(/\b[A-ZÀ-Ý][a-zà-ÿ']{2,}(?:\s+[A-ZÀ-Ý][a-zà-ÿ']{2,})?\b/g) || [];
  return names.find(name => {
    const parts = name.split(" ");
    return !ignored.has(parts[0]) && !ignored.has(name) && !isBadMarketTopic(name) && !isBadYoutubeTopic(name);
  }) || "";
}

const PLAYER_ENTITY_ALIASES = {
  "kolo-muani": ["Kolo Muani", "Randal Kolo Muani", "Muani"],
  "dibu-martinez": ["Dibu Martinez", "Emiliano Martinez"],
  "nico-gonzalez": ["Nico Gonzalez", "Nico González"],
  "douglas-luiz": ["Douglas Luiz"],
  "brahim-diaz": ["Brahim Diaz", "Brahim Díaz"],
  "jonathan-david": ["Jonathan David"],
  "conceicao": ["Conceicao", "Conceição"],
  "vlahovic": ["Vlahovic", "Dušan Vlahović", "Dusan Vlahovic"],
  "kessie": ["Kessie", "Kessié"],
  "sorloth": ["Sorloth", "Sørloth"],
};

function playerEntitySlug(value) {
  return normalizeEntityText(value).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function normalizeEntityText(value) {
  return cleanText(value).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ø/g, "o");
}

function playerEntityAliases(name, slug) {
  const aliases = [name, ...(PLAYER_ENTITY_ALIASES[slug] || [])].map(cleanText).filter(Boolean);
  return [...new Map(aliases.map(alias => [normalizeEntityText(alias), alias])).values()];
}

function isValidPlayerEntityName(value) {
  const name = cleanText(value);
  if (!name || name.length < 4 || name.length > 42 || isBadMarketTopic(name)) return false;
  return !/punto mercato|mercato juve|alisson-juve|comolli|spalletti|carnevali|giuntoli|juventus|juve|scenario/i.test(name);
}

function buildPlayerIndex(marketRows, newsRows) {
  const bySlug = new Map();
  for (const market of marketRows || []) {
    const name = cleanText(market.player_name);
    if (!isValidPlayerEntityName(name)) continue;
    const slug = playerEntitySlug(name);
    if (!slug) continue;
    const existing = bySlug.get(slug) || { name, slug, aliases: playerEntityAliases(name, slug), market: [], news_count: 0, discussion_count: 0 };
    existing.market.push(market);
    bySlug.set(slug, existing);
  }
  const rows = Array.from(bySlug.values());
  for (const player of rows) {
    player.news_count = (newsRows || []).filter(row => playerEntityMatches([row.title, row.body].join(" "), player)).length;
  }
  return rows.sort((a, b) => {
    const freshness = new Date(b.market[0] && b.market[0].updated_at || 0) - new Date(a.market[0] && a.market[0].updated_at || 0);
    return freshness || b.news_count - a.news_count || a.name.localeCompare(b.name, "it");
  });
}

function playerEntityMatches(text, player) {
  const normalized = " " + normalizeEntityText(text).replace(/[^a-z0-9]+/g, " ") + " ";
  return (player.aliases || [player.name]).some(alias => normalized.includes(" " + normalizeEntityText(alias).replace(/[^a-z0-9]+/g, " ").trim() + " "));
}

function playerEntitiesInText(text, players) {
  return (players || []).filter(player => playerEntityMatches(text, player)).slice(0, 4).map(({ name, slug }) => ({ name, slug }));
}

function newestEntityDate(...groups) {
  return groups.flat().reduce((latest, row) => {
    const value = row && (row.updated_at || row.created_at);
    return value && new Date(value) > new Date(latest || 0) ? value : latest;
  }, null);
}

function hookFromTitle(title) {
  return "Occhio a questa notizia: " + title;
}

function hookFromCaption(caption) {
  const clean = cleanText(caption || "").split(/\n+/)[0].trim();
  return clean.length > 90 ? clean.slice(0, 87).trim() + "..." : clean;
}

function labelInstagramMedia(type) {
  const t = String(type || "").toUpperCase();
  if (t === "VIDEO" || t === "REELS" || t === "REEL") return "Nuovo Reel Instagram";
  if (t === "CAROUSEL_ALBUM") return "Nuovo carosello Instagram";
  return "Nuovo post Instagram";
}

function publicNewsRows(rows) {
  return (rows || [])
    .map(row => {
      const normalized = {
        ...row,
        title: cleanNewsDescription(row.title, row.source) || cleanText(row.title),
        body: cleanNewsDescription(row.body, row.source, row.title),
        category: cleanText(row.category),
        urgency: normalizeUrgency(row.urgency),
        source: cleanText(row.source),
        editorial_status: cleanText(row.editorial_status),
      };
      if (!isFabrizioSourceName(normalized.source)) return normalized;
      const editorial = existingFabrizioEditorial(normalized);
      return editorial ? { ...normalized, title: editorial.title, body: editorial.body } : null;
    })
    .filter(Boolean)
    .filter(row => !isFabrizioSourceName(row.source) || isRelevantNewsItem(row.title, row.body, { category: row.category || "calciomercato" }))
    .filter(row => !isLowValuePublicNews(row))
    .sort((a, b) => {
      const scoreDiff = newsPriorityScore(b) - newsPriorityScore(a);
      if (scoreDiff) return scoreDiff;
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });
}

function isLowValuePublicNews(row) {
  const text = cleanText([row && row.title, row && row.body].join(" ")).toLowerCase();
  const official = cleanText(row && row.reliability).toLowerCase() === "official" || /juventus\.com|sito ufficiale/i.test(cleanText(row && row.source));
  return official && isLowValueOfficialText(text);
}

function normalizeUrgency(value) {
  const clean = cleanText(value).toLowerCase();
  if (clean === "breaking" || clean === "important" || clean === "normal" || clean === "low" || clean === "rumor") return clean;
  return "normal";
}

function normalizeNewsUrgencyForDb(value) {
  const urgency = normalizeUrgency(value);
  return urgency === "low" ? "normal" : urgency;
}

function normalizeNewsCategoryForDb(value) {
  const clean = cleanText(value).toLowerCase();
  if (clean === "calciomercato" || clean === "mercato") return "calciomercato";
  if (clean === "statistiche" || clean === "stats") return "statistiche";
  if (clean === "grafiche" || clean === "graphics") return "grafiche";
  return "juventus";
}

function normalizeReliabilityForDb(value) {
  const clean = cleanText(value).toLowerCase();
  if (clean === "official" || clean === "trusted" || clean === "aggregator" || clean === "rumor") return clean;
  return "trusted";
}

function normalizeEditorialStatusForDb(value, reliability = "trusted") {
  const clean = cleanText(value);
  if (/^ufficiale$/i.test(clean)) return "Ufficiale";
  if (/^confermato$/i.test(clean)) return "Confermato";
  if (/^da verificare$/i.test(clean)) return "Da verificare";
  if (/^rumor$/i.test(clean)) return "Rumor";
  return statusFromReliability(reliability);
}

function newsPriorityScore(row) {
  const urgencyScore = {
    breaking: 50,
    important: 35,
    normal: 20,
    low: 8,
    rumor: 0,
  }[normalizeUrgency(row && row.urgency)] || 20;
  const reliabilityScore = {
    official: 8,
    trusted: 5,
    aggregator: -2,
    rumor: -4,
  }[cleanText(row && row.reliability).toLowerCase()] || 0;
  const ageHours = Math.max(0, (Date.now() - new Date(row && row.created_at || 0).getTime()) / 3600000);
  const recencyScore = Math.max(0, 12 - ageHours);
  return urgencyScore + reliabilityScore + recencyScore;
}

function publicMarketRows(rows) {
  return (rows || []).map(row => ({
    ...row,
    player_name: cleanText(row.player_name),
    status: cleanText(row.status),
    category: cleanText(row.category),
    source_name: cleanText(row.source_name),
    reliability: cleanText(row.reliability),
    note: cleanText(row.note),
  }));
}

function selectHomeStories(rows, market) {
  const seen = [];
  const news = [], deskNews = [];
  const original = row => /^(?:il calcio di vince|icv(?: scout)?|redazione icv)$/i.test(row.source) && !row.auto_fetched;
  const ordered = rows.filter(row => original(row) || (!isLowValueLiveDeskText([row.title,row.source].join(" ")) &&
    !/holidays at home|new year.s pack|^juventus$/i.test(row.title.trim()) &&
    !/\b(?:legends-club|match-program|hospitality)\b/i.test(sourceOrigin(row.source_url)?.pathname || "")))
    .sort((a,b) => Number(original(b))-Number(original(a)) || Date.parse(b.created_at)-Date.parse(a.created_at));
  const fixtures = new Set();
  for (const row of [...market, ...ordered]) {
    const title = canonicalNewsTitle(row.title || row.note).replace(/\s+(?:aggiornamento|ultime|novita)$/, "");
    const tokens = titleTokens(title);
    const origin = sourceOrigin(row.source_url);
    const url = canonicalNewsUrl(origin?.href || row.source_url);
    if (!title || seen.some(item => item.title === title || (url && url === item.url) ||
      (tokens.size >= 3 && titleSimilarity(tokens, item.tokens) >= .7))) continue;
    seen.push({title, tokens, url});
    if (!row.title || row.category === "calciomercato" ||
      /\b(?:calciomercato|mercato|prestito|cessione|trattativa|trasferimento|rinnovo)\b/i.test(row.title)) continue;
    const fixture = title.match(/\b(\w+) juve\b|\bjuve (\w+)\b/);
    if (fixture && /\b(?:matchday|stats|statistiche|convocati|interviste|tabellino|pagelle)\b/.test(title)) {
      const opponent = fixture[1] || fixture[2];
      if (fixtures.has(opponent)) continue;
      fixtures.add(opponent);
    }
    const story = origin?.protocol === "https:" ? {...row,source_url:origin.href} : row;
    if (news.length < 3) news.push(story);
    else deskNews.push(story);
  }
  return {news, deskNews};
}

function buildLiveDeskEntries({ news = [], market = [], matches = [] } = {}, limit = 10) {
  const now = Date.now();
  const entries = [];

  (news || []).forEach(row => {
    const title = cleanText(row && row.title);
    if (!title || row.visible === false) return;
    const reliability = cleanText(row.reliability).toLowerCase() || "trusted";
    const editorial = cleanText(row.editorial_status);
    const category = cleanText(row.category).toLowerCase();
    const text = cleanText([title, row.body].join(" ")).toLowerCase();
    if (isLowValueLiveDeskText(text)) return;
    const official = reliability === "official" || /^ufficiale$/i.test(editorial) || /juventus\.com|sito ufficiale/i.test(cleanText(row.source));
    const matchNews = /formazioni|convocati|partita|risultato|finale|pagelle|infortun|allenamento|amichevole|match/i.test(text);
    const quote = /conferenza|dichiara|ha detto|spalletti:|carnevali:|«|”|"/i.test(title);
    const kind = matchNews ? "match" : (official ? "official" : (category === "calciomercato" ? "market" : (quote ? "quote" : "news")));
    entries.push({
      id: "news-" + row.id,
      kind,
      label: kind === "match" ? "Campo" : (official ? "Ufficiale" : (kind === "market" ? "Mercato" : (kind === "quote" ? "Hanno detto" : "Ultimissima"))),
      title,
      summary: cleanText(row.body).slice(0, 180),
      reliability,
      source: cleanText(row.source || "ICV Scout"),
      source_url: row.source_url || null,
      occurred_at: row.created_at || row.updated_at || null,
      priority: (official ? 100 : 50) + (normalizeUrgency(row.urgency) === "breaking" ? 30 : 0),
    });
  });

  (market || []).forEach(row => {
    const title = cleanText(row.note || row.player_name);
    if (!title) return;
    entries.push({
      id: "market-" + (row.id || liveDeskKey(title)),
      kind: "market",
      label: "Mercato",
      title,
      summary: cleanText(row.player_name && row.note ? row.player_name : ""),
      reliability: cleanText(row.reliability).toLowerCase() || "trusted",
      source: cleanText(row.source_name || "ICV Scout"),
      source_url: row.source_url || null,
      occurred_at: row.updated_at || row.created_at || null,
      priority: 60,
    });
  });

  (matches || []).forEach(row => {
    const status = cleanText(row.status).toLowerCase();
    const matchTime = new Date(row.match_date || 0).getTime();
    const closeToKickoff = Number.isFinite(matchTime) && Math.abs(matchTime - now) <= 48 * 3600000;
    if (!/live|finished|final|in_play|paused/i.test(status) && !closeToKickoff) return;
    const title = cleanText(row.title || row.opponent || "Match Center");
    if (!title) return;
    entries.push({
      id: "match-" + (row.id || row.match_id || liveDeskKey(title)),
      kind: "match",
      label: /live|in_play|paused/i.test(status) ? "Live" : (/finished|final/i.test(status) ? "Finale" : "Match"),
      title,
      summary: cleanText(row.summary).slice(0, 180),
      reliability: "official",
      source: cleanText(row.competition || "Match Center ICV"),
      source_url: null,
      occurred_at: row.updated_at || row.match_date || row.created_at || null,
      priority: /live|in_play|paused/i.test(status) ? 140 : 110,
      status,
    });
  });

  const seen = new Set();
  const coreKindLimit = Math.max(2, Math.ceil(limit / 3));
  const kindLimits = {
    official: coreKindLimit,
    match: coreKindLimit,
    market: coreKindLimit,
    quote: Math.max(1, Math.ceil(limit / 5)),
    news: coreKindLimit
  };
  const kindCounts = {};
  return entries
    .filter(item => {
      const timestamp = new Date(item.occurred_at || 0).getTime();
      return !!item.status || (timestamp > 0 && timestamp >= now - 10 * 86400000 && timestamp <= now);
    })
    .sort((a, b) => {
      const dateDiff = new Date(b.occurred_at || 0) - new Date(a.occurred_at || 0);
      return dateDiff || b.priority - a.priority;
    })
    .filter(item => {
      const key = liveDeskKey(item.title);
      if (!key || seen.has(key)) return false;
      const used = kindCounts[item.kind] || 0;
      if (used >= (kindLimits[item.kind] || 3)) return false;
      seen.add(key);
      kindCounts[item.kind] = used + 1;
      return true;
    })
    .slice(0, Math.min(Math.max(Number(limit) || 10, 1), 30));
}

function isLowValueLiveDeskText(value) {
  return /membership|abbonament|creator lab|documentario|partnership|cygames|juventus play|lg tv|casa juventus|gallery|bigliett|museum|store|academy|women|femminile|next gen|under [0-9]|u[0-9]{2}/i.test(cleanText(value));
}

function liveDeskKey(value) {
  return cleanText(value).toLowerCase().replace(/[^a-z0-9à-ÿ]+/gi, " ").trim().split(" ").filter(word => word.length > 2).slice(0, 10).join(" ");
}

function publicSocialRows(rows) {
  const seen = new Set();
  const realPosts = (rows || []).filter(s => /instagram\.com\/(p|reel)\//.test(String(s.post_url || "")));
  const sourceRows = realPosts.length ? realPosts : (rows || []);
  return sourceRows
    .filter(s => s.visible !== false && s.post_url)
    .sort((a, b) => new Date(b.published_at || b.created_at || 0) - new Date(a.published_at || a.created_at || 0))
    .filter(s => {
      const key = String(s.post_url || "").replace(/\/$/, "");
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 3);
}

function publicGraphicsRows(rows) {
  return normalizeGraphics(rows)
    .filter(item => item.visible !== false && item.image_url);
}

function publicGraphicMetadata(item) {
  const imageUrl = String(item.image_url || "");
  return {
    id: item.id,
    title: item.title,
    link_url: item.link_url,
    created_at: item.created_at,
    image_url: imageUrl.startsWith("data:image/")
      ? "/api/public/graphics?id=" + encodeURIComponent(item.id) + "&image=1"
      : imageUrl,
  };
}

function publicGraphicImage(item) {
  const imageUrl = String(item.image_url || "");
  if (!imageUrl.startsWith("data:image/")) {
    return Response.redirect(imageUrl, 302);
  }
  const match = imageUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([a-zA-Z0-9+/=\s]+)$/);
  if (!match) return json({ error: "Immagine grafica non valida" }, 500);
  return new Response(decodeBase64(match[2].replace(/\s/g, "")), {
    headers: {
      "Content-Type": match[1],
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

function inlineGraphicImage(body) {
  const dataUrl = String(body.image_data || "").trim();
  if (!/^data:image\/[a-zA-Z0-9.+-]+;base64,[a-zA-Z0-9+/=\s]+$/.test(dataUrl)) return "";
  if (dataUrl.length > MAX_GRAPHIC_DATA_URL_LENGTH) throw new Error("Immagine troppo pesante: prova a ridurla o salvarla in JPG");
  return dataUrl.replace(/\s/g, "");
}

async function uploadGraphicImage(env, body) {
  if (body.image_file) return uploadGraphicFile(env, body.image_file, body.filename || body.image_file.name);

  const dataUrl = String(body.image_data || "");
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([a-zA-Z0-9+/=\s]+)$/);
  if (!match) throw new Error("Immagine non valida");

  const contentType = cleanText(body.content_type || match[1]).toLowerCase();
  if (!contentType.startsWith("image/")) throw new Error("File immagine richiesto");

  const base64 = match[2].replace(/\s/g, "");
  const byteLength = Math.floor(base64.length * 3 / 4);
  if (byteLength > MAX_GRAPHIC_UPLOAD_BYTES) throw new Error("Immagine troppo pesante");

  await ensureStorageBucket(env, GRAPHICS_BUCKET);

  const bytes = decodeBase64(base64);
  const objectName = Date.now().toString(36) + "-" + safeStorageName(body.filename || "grafica", contentType);
  const base = env.SUPABASE_URL.replace(/\/$/, "");
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const response = await fetch(base + "/storage/v1/object/" + GRAPHICS_BUCKET + "/" + encodeURIComponent(objectName), {
    method: "POST",
    headers: {
      "apikey": key,
      "Authorization": "Bearer " + key,
      "Content-Type": contentType,
      "x-upsert": "true",
    },
    body: bytes,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error("Upload Supabase " + response.status + ": " + text);
  }

  return base + "/storage/v1/object/public/" + GRAPHICS_BUCKET + "/" + encodeURIComponent(objectName);
}

async function uploadGraphicFile(env, file, filename) {
  const contentType = cleanText(file.type || "image/jpeg").toLowerCase();
  if (!contentType.startsWith("image/")) throw new Error("File immagine richiesto");
  if (file.size > MAX_GRAPHIC_UPLOAD_BYTES) throw new Error("Immagine troppo pesante");

  await ensureStorageBucket(env, GRAPHICS_BUCKET);

  const objectName = Date.now().toString(36) + "-" + safeStorageName(filename || file.name || "grafica", contentType);
  const base = env.SUPABASE_URL.replace(/\/$/, "");
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const response = await fetch(base + "/storage/v1/object/" + GRAPHICS_BUCKET + "/" + encodeURIComponent(objectName), {
    method: "POST",
    headers: {
      "apikey": key,
      "Authorization": "Bearer " + key,
      "Content-Type": contentType,
      "x-upsert": "true",
    },
    body: await file.arrayBuffer(),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error("Upload Supabase " + response.status + ": " + text);
  }

  return base + "/storage/v1/object/public/" + GRAPHICS_BUCKET + "/" + encodeURIComponent(objectName);
}

async function ensureStorageBucket(env, bucket) {
  const base = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new Error("Configura SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY nelle variabili ambiente");
  const root = base.replace(/\/$/, "");
  const headers = {
    "Content-Type": "application/json",
    "apikey": key,
    "Authorization": "Bearer " + key,
  };

  const existing = await fetch(root + "/storage/v1/bucket/" + encodeURIComponent(bucket), { headers });
  if (existing.ok) return;
  const existingText = await existing.text();
  let bucketMissing = existing.status === 404;
  try {
    const payload = JSON.parse(existingText);
    bucketMissing = bucketMissing || Number(payload.statusCode) === 404 || /bucket not found/i.test(payload.message || "");
  } catch {
    bucketMissing = bucketMissing || /bucket not found/i.test(existingText);
  }
  if (!bucketMissing) {
    const text = existingText;
    throw new Error("Storage Supabase " + existing.status + ": " + text);
  }

  const created = await fetch(root + "/storage/v1/bucket", {
    method: "POST",
    headers,
    body: JSON.stringify({
      id: bucket,
      name: bucket,
      public: true,
    }),
  });

  if (!created.ok && created.status !== 409) {
    const text = await created.text();
    throw new Error("Creazione bucket Supabase " + created.status + ": " + text);
  }
}

function decodeBase64(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function safeStorageName(filename, contentType) {
  const clean = cleanText(filename || "grafica").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  const extension = extensionForImage(contentType, clean);
  const base = clean.replace(/\.(png|jpe?g|webp|gif)$/i, "").slice(0, 70) || "grafica";
  return base + extension;
}

function extensionForImage(contentType, filename) {
  const existing = String(filename || "").match(/\.(png|jpe?g|webp|gif)$/i);
  if (existing) return existing[0].toLowerCase().replace(".jpeg", ".jpg");
  if (contentType === "image/png") return ".png";
  if (contentType === "image/webp") return ".webp";
  if (contentType === "image/gif") return ".gif";
  return ".jpg";
}

function normalizeGraphics(input) {
  const rows = Array.isArray(input) ? input : [];
  return rows
    .map((item, index) => {
      const rawImageUrl = String(item && item.image_url || "").trim();
      const imageUrl = rawImageUrl.startsWith("data:image/") ? rawImageUrl.slice(0, MAX_GRAPHIC_DATA_URL_LENGTH) : cleanText(rawImageUrl).slice(0, 700);
      const title = cleanText(item && item.title || "Grafica ICV").slice(0, 90);
      const linkUrl = cleanText(item && item.link_url || "").slice(0, 700);
      return {
        id: cleanText(item && item.id || "g_" + index).slice(0, 80),
        title,
        image_url: imageUrl,
        link_url: linkUrl,
        visible: item && item.visible === false ? false : true,
        created_at: item && item.created_at || new Date().toISOString(),
      };
    })
    .filter(item => item.image_url);
}

function normalizeRadar(input) {
  const value = input && typeof input === "object" ? input : {};
  return {
    kicker: cleanText(value.kicker || DEFAULT_RADAR.kicker).slice(0, 80),
    title: cleanText(value.title || DEFAULT_RADAR.title).slice(0, 80),
    copy: cleanText(value.copy || DEFAULT_RADAR.copy).slice(0, 280),
    cards: normalizeRadarList(value.cards, DEFAULT_RADAR.cards, 4),
    watch: normalizeRadarList(value.watch, DEFAULT_RADAR.watch, 4),
  };
}

function normalizeRadarList(input, fallback, limit) {
  const rows = Array.isArray(input) ? input : fallback;
  return rows.slice(0, limit).map((item, index) => ({
    title: cleanText(item && item.title || fallback[index] && fallback[index].title || "").slice(0, 60),
    text: cleanText(item && item.text || fallback[index] && fallback[index].text || "").slice(0, 140),
  }));
}

async function getSiteSetting(env, key, fallback) {
  try {
    const rows = await sb(env, "/site_settings?key=eq." + encodeURIComponent(key) + "&select=value&limit=1");
    return rows[0] && rows[0].value ? rows[0].value : fallback;
  } catch {
    return fallback;
  }
}

async function setSiteSetting(env, key, value) {
  const existing = await sb(env, "/site_settings?key=eq." + encodeURIComponent(key) + "&select=key&limit=1");
  const payload = { key, value, updated_at: new Date().toISOString() };
  if (existing.length) {
    await sb(env, "/site_settings?key=eq." + encodeURIComponent(key), { method: "PATCH", body: payload });
  } else {
    await sb(env, "/site_settings", { method: "POST", body: [payload] });
  }
}

function buildCaption(item) {
  const source = item.source ? "\n\nFonte: " + item.source : "";
  return item.title + "\n\n" + cleanText(item.body || "").slice(0, 220) + source + "\n\n#Juventus #ICVScout #IlCalcioDiVince";
}

function pick(obj, keys) {
  return keys.reduce((acc, key) => {
    if (obj[key] !== undefined) acc[key] = obj[key];
    return acc;
  }, {});
}

function automationRunPayload(run) {
  if (!run) return {};
  if (run.payload && typeof run.payload === "object") return run.payload;
  if (typeof run.payload === "string") {
    try {
      const parsed = JSON.parse(run.payload);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

function automationRunProblems(payload, depth = 0) {
  if (!payload || typeof payload !== "object" || depth > 5) return [];
  const problems = [];
  if (payload.error) problems.push(cleanText(payload.error));
  if (payload.warning) problems.push(cleanText(payload.warning));
  if (Array.isArray(payload.errors)) {
    payload.errors.forEach(item => problems.push(cleanText(typeof item === "string" ? item : item && (item.error || item.warning))));
  }
  if (Array.isArray(payload.tasks)) {
    payload.tasks.forEach(item => {
      if (item && item.error) problems.push(cleanText(item.type ? item.type + ": " + item.error : item.error));
      if (item && item.result) {
        const nested = automationRunProblems(item.result, depth + 1);
        if (item.result.ok === false && !nested.length) nested.push("Operazione non riuscita");
        nested.forEach(problem => problems.push((item.type ? cleanText(item.type) + ": " : "") + problem));
      }
    });
  }
  if (Array.isArray(payload.sources_report)) {
    payload.sources_report.forEach(item => {
      if (item && (item.error || item.warning)) problems.push(cleanText((item.source ? item.source + ": " : "") + (item.error || item.warning)));
    });
  }
  return [...new Set(problems.filter(Boolean))];
}

function automationRunOutcome(run) {
  const payload = automationRunPayload(run);
  if (run.status === "error" || payload.ok === false) return "error";
  if (automationRunProblems(payload).length) return "warning";
  if (payload.skipped === true) return "skipped";
  return run.status === "ok" || run.status === "success" ? "completed" : "unknown";
}

const MONITORED_AUTOMATIONS = ["home_autopilot", "news", "market", "match_center", "instagram_import", "youtube_scout"];

async function readAutomationHistory(env) {
  // A busy minute-level job must not evict the history of slower jobs.
  const histories = await Promise.all([...MONITORED_AUTOMATIONS, "scheduled_autopilot"].map(type =>
    sb(env, "/automation_runs?type=eq." + type + "&order=created_at.desc&limit=20")
  ));
  return histories.flat().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

function buildAutomationMonitor(runs, options = {}) {
  const now = new Date(options.now || Date.now());
  const cadenceOverrides = options.cadences || {};
  const definitions = [
    { key: "home_autopilot", label: "Home autopilot", cadence_hours: 6 },
    { key: "news", label: "Bozze news", cadence_hours: 6 },
    { key: "market", label: "Mercato", cadence_hours: 6 },
    { key: "match_center", label: "Match Center", cadence_hours: 12 },
    { key: "instagram_import", label: "Instagram", cadence_hours: 24 },
    { key: "youtube_scout", label: "YouTube Scout", cadence_hours: 24 },
  ].map(item => ({ ...item, cadence_hours: Object.hasOwn(cadenceOverrides, item.key) ? cadenceOverrides[item.key] : item.cadence_hours }));
  const orderedRuns = (Array.isArray(runs) ? runs : []).filter(run => run && run.type && Number.isFinite(Date.parse(run.created_at)) && Date.parse(run.created_at) <= now.getTime()).slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const jobs = definitions.map(definition => {
    const history = orderedRuns.filter(run => run.type === definition.key);
    const latest = history.find(run => automationRunOutcome(run) !== "skipped") || null;
    const attempt = history[0] || null;
    const lastAttempt = { last_attempt_at: attempt?.created_at || null, last_attempt_outcome: attempt ? automationRunOutcome(attempt) : null };
    if (!latest) return { ...definition, ...lastAttempt, status: "idle", age_hours: null, last_run_at: null, last_error: null, success_streak: 0, warning_count: 0 };
    const payload = automationRunPayload(latest);
    const problems = automationRunProblems(payload);
    const ageHours = Math.max(0, (now.getTime() - new Date(latest.created_at).getTime()) / 3600000);
    const failed = latest.status === "error" || payload.ok === false;
    const delayed = definition.cadence_hours > 0 && ageHours > Math.max(definition.cadence_hours * 1.75, 0.1);
    const status = failed ? "error" : delayed ? "delayed" : problems.length || automationRunOutcome(latest) === "unknown" ? "degraded" : "healthy";
    let successStreak = 0;
    for (const run of history) {
      const runPayload = automationRunPayload(run);
      if (automationRunOutcome(run) === "skipped") continue;
      if (automationRunOutcome(run) !== "completed") break;
      successStreak += 1;
    }
    return {
      ...definition,
      ...lastAttempt,
      status,
      age_hours: Math.round(ageHours * 10) / 10,
      last_run_at: latest.created_at,
      last_error: problems[0] || null,
      warning_count: problems.length,
      success_streak: successStreak,
      last_run_status: latest.status,
    };
  });
  const latestNewsRun = orderedRuns.find(run => run.type === "news" && automationRunOutcome(run) !== "skipped");
  const newsPayload = automationRunPayload(latestNewsRun);
  const sources = (Array.isArray(newsPayload.sources_report) ? newsPayload.sources_report : []).filter(item => item && typeof item === "object").map(item => ({
    source: cleanText(item.source || "Fonte"),
    url: item.url || null,
    last_checked_at: latestNewsRun?.created_at || null,
    status: item.error ? "error" : item.warning ? "degraded" : "healthy",
    scanned: Number(item.scanned || 0),
    relevant: Number(item.relevant || 0),
    changed: Number(item.published || 0) + Number(item.updated || 0) + Number(item.inserted || 0),
    detail: cleanText(item.error || item.warning || "Fonte operativa"),
  }));
  const counts = jobs.reduce((acc, job) => {
    acc[job.status] = (acc[job.status] || 0) + 1;
    return acc;
  }, { healthy: 0, degraded: 0, delayed: 0, error: 0, idle: 0 });
  return {
    generated_at: now.toISOString(),
    counts,
    jobs,
    sources,
    recent_runs: definitions.flatMap(definition => orderedRuns.filter(run => run.type === definition.key).slice(0, 4)).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).map(run => ({
      id: run.id,
      type: run.type,
      status: run.status,
      outcome: automationRunOutcome(run),
      reason: cleanText(automationRunPayload(run).reason || ""),
      problems: automationRunProblems(automationRunPayload(run)).slice(0, 8),
      created_at: run.created_at,
      warning_count: automationRunProblems(automationRunPayload(run)).length,
    })),
  };
}

async function logRun(env, type, result) {
  try {
    await sb(env, "/automation_runs", {
      method: "POST",
      body: [{ type, status: result.ok === false ? "error" : "ok", payload: result }],
    });
  } catch {
    // Logging non deve bloccare la pubblicazione.
  }
}

export { sourceTier, shouldAutoPublishCandidate, aggregateMarketItems, buildLiveDeskEntries, isMarketRelevantNewsRow, marketDealMetadata, marketTopicName, publicMarketFromNews, isIgnoredMarketSignal, parseJuventusOfficialPage, playerEntitySlug, buildPlayerIndex, playerEntityMatches, buildAutomationMonitor, fetchSourceItems, fetchHeadersForUrl, googleNewsFallbackUrl, instagramFailureDetails, newsItemRejectionReason, planNewsDraftCleanup, canonicalNewsTitle, orderPublicMatches, footballDataMatchStatus, matchReportFromFootballData };
