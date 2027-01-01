import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/[[path]].js';

const env = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'test' };

test('la home assegna ogni notizia a un solo spazio e distingue le firme ICV', async t => {
  const rows = [
    ['Juventus, Kelly nel mirino della Premier', 'Sky Sport', 'calciomercato'],
    ['Roma-Juventus | Le interviste', 'Juventus.com'],
    ['Roma-Juve | Le stats post match', 'Juventus.com'],
    ['Locatelli parla della stagione', 'Sky Sport'],
    ['Le condizioni di Bremer', 'Juventus.com'],
    ['Le condizioni di Bremer, aggiornamento', 'Sky Sport'],
    ['Come cambia il centrocampo', 'Il Calcio di Vince'],
  ].map(([title,source,category='juventus'],i)=>({id:i+1,title,source,category,visible:true,created_at:new Date(Date.now()-1000*i).toISOString()}));
  t.mock.method(globalThis,'fetch',async input=>Response.json(new URL(input).pathname.endsWith('/news')?rows:[]));
  const response = await onRequest({request:new Request('https://example.test/api/public/home'),env});
  const data = await response.json();
  assert.equal(data.news[0].source,'Il Calcio di Vince');
  const titles = [...data.news,...data.live_desk].map(row=>row.title);
  assert.equal(titles.filter(title=>title.includes('Roma')).length,1);
  assert.equal(titles.filter(title=>title.includes('Bremer')).length,1);
  assert.equal(titles.filter(title=>title.includes('Kelly')).length,0);
  assert.equal(new Set(titles).size,titles.length);
  assert.equal(data.live_desk.length,1);
});

test('la home riconosce le fonti dietro Bing e non rilancia vecchie interviste come live',async t=>{
  const direct='https://www.juventus.com/it/news/articoli/roma-juventus';
  const rows=[
    {title:'Roma-Juventus | Le interviste',source_url:'http://www.bing.com/news/apiclick.aspx?url='+encodeURIComponent(direct)},
    {title:'Voci bianconere',source_url:direct},
    {title:'JUVENTUS',source_url:'https://www.juventus.com/it/news/articoli/juventus-monza-match-program-legends-club-nord'},
    {title:'Legends Club Nord',source_url:'https://www.juventus.com/it/news/articoli/juventus-monza-match-program-legends-club-sud'},
    {title:'Allenamento della squadra'},
    {title:'La conferenza del tecnico'},
    {title:'Le formazioni di dicembre'}
  ].map((row,i)=>({...row,id:i+1,visible:true,category:'juventus',source:'Juventus.com',created_at:new Date(Date.now()-(i===6?14*86400000:i*1000)).toISOString()}));
  t.mock.method(globalThis,'fetch',async input=>Response.json(new URL(input).pathname.endsWith('/news')?rows:[]));
  const response=await onRequest({request:new Request('https://example.test/api/public/home'),env});
  const data=await response.json();
  assert.equal(data.news[0].source_url,direct);
  assert.equal(data.news.length,3);
  assert.ok(!data.news.some(row=>row.title==='Voci bianconere'));
  assert.deepEqual(data.news.map(row=>row.title),['Roma-Juventus | Le interviste','Allenamento della squadra','La conferenza del tecnico']);
  assert.deepEqual(data.live_desk,[]);
});

test('le copertine Instagram sono limitate ai post pubblici e ai CDN autorizzati',async t=>{
  let rows=[];
  t.mock.method(globalThis,'fetch',async input=>{
    const url=new URL(input);
    if(url.hostname==='db.test'){
      assert.equal(url.searchParams.get('visible'),'eq.true');
      assert.equal(url.searchParams.get('status'),'eq.published');
      return Response.json(rows);
    }
    assert.equal(url.hostname,'scontent.cdninstagram.com');
    return new Response('image',{headers:{'Content-Type':'image/jpeg'}});
  });
  const request = new Request('https://example.test/api/public/instagram-thumbnail?id=42');
  assert.equal((await onRequest({request,env})).status,404);
  rows=[{post_url:'https://www.instagram.com/p/TEST/',thumbnail_url:'https://example.test/image.jpg'}];
  assert.equal((await onRequest({request,env})).status,404);
  rows[0].thumbnail_url='https://scontent.cdninstagram.com/image.jpg';
  const response=await onRequest({request,env});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('content-type'),'image/jpeg');
});

test('la home ritenta i timeout Supabase temporanei senza restituire errore 500', async t => {
  let newsAttempts = 0;
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.pathname.endsWith('/news') && !url.searchParams.has('category')) {
      newsAttempts += 1;
      if (newsAttempts === 1) return new Response('connection timeout', { status: 503 });
      return Response.json([{ id: 1, title: 'Notizia ufficiale', visible: true, created_at: '2026-09-08T10:00:00Z' }]);
    }
    return Response.json([]);
  });

  const response = await onRequest({ request: new Request('https://example.test/api/public/home'), env });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(newsAttempts, 2);
  assert.equal(body.news[0].title, 'Notizia ufficiale');
});

test('una sorgente Supabase non disponibile non svuota le altre sezioni della home', async t => {
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.pathname.endsWith('/market_items')) return new Response('connection timeout', { status: 503 });
    if (url.pathname.endsWith('/news') && !url.searchParams.has('category')) {
      return Response.json([{ id: 2, title: 'Contenuto disponibile', visible: true, created_at: '2026-09-08T10:00:00Z' }]);
    }
    return Response.json([]);
  });

  const response = await onRequest({ request: new Request('https://example.test/api/public/home'), env });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.news[0].title, 'Contenuto disponibile');
  assert.deepEqual(body.market, []);
});

test('la home legge i provider ufficiali direttamente quando Supabase non risponde', async t => {
  const pubDate = new Date().toUTCString();
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.pathname.startsWith('/rest/v1/')) return new Response('connection timeout', { status: 503 });
    if (url.hostname === 'news.google.com') {
      return new Response(`<rss><channel><item>
        <title>Serie A | Sassuolo-Juventus | I convocati - Juventus Football Club</title>
        <link>https://www.juventus.com/it/news/articoli/sassuolo-juventus-convocati</link>
        <description>La lista ufficiale dei convocati per Sassuolo-Juventus.</description>
        <pubDate>${pubDate}</pubDate><source>Juventus.com</source>
      </item></channel></rss>`);
    }
    if (url.hostname === 'api.football-data.org') {
      return Response.json({ matches: [{
        id: 77,
        utcDate: '2026-09-13T18:45:00Z',
        status: 'SCHEDULED',
        competition: { name: 'Serie A' },
        homeTeam: { id: 471, name: 'US Sassuolo Calcio' },
        awayTeam: { id: 109, name: 'Juventus FC' },
        score: {},
      }] });
    }
    if (url.hostname === 'graph.instagram.com') {
      return Response.json({ data: [{
        id: 'ig-1',
        caption: 'Allenamento verso Sassuolo-Juventus',
        media_type: 'IMAGE',
        media_url: 'https://example.test/training.jpg',
        permalink: 'https://www.instagram.com/p/TEST/',
        timestamp: '2026-09-09T18:00:00Z',
      }] });
    }
    throw new Error(`Unexpected request: ${url}`);
  });

  const fallbackEnv = {
    ...env,
    FOOTBALL_DATA_KEY: 'football-key',
    IG_ACCESS_TOKEN: 'instagram-key',
  };
  const response = await onRequest({ request: new Request('https://example.test/api/public/home'), env: fallbackEnv });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.news.length, 1);
  assert.equal(body.news[0].source, 'Juventus Football Club');
  assert.equal(body.matches.length, 1);
  assert.equal(body.social.length, 1);
});
