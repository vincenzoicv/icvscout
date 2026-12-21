const BASE = 'https://api.pitchapi.dev/v1/';
const COMPETITIONS = { 'serie a': 'l_0ALvwF', 'europa league': 'l_38d9HA', 'uefa europa league': 'l_38d9HA' };
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const teamName = value => {
  const name = normalize(value).split(' ').filter(word => !['fc','ac','as','ss','us','cfc','ssc','acf','calcio','1907','1909','1900'].includes(word)).join(' ');
  return ({ 'internazionale milano': 'inter', 'az alkmaar': 'az' })[name] || name;
};
const number = value => value !== null && value !== undefined && String(value).trim() !== '' && Number.isFinite(Number(value)) ? Number(value) : null;

export function matchingPitchMatch(match, candidates) {
  const competition = COMPETITIONS[normalize(match.competition)];
  const kickoff = Date.parse(match.date);
  if (!competition || match.status !== 'finished' || !Number.isFinite(kickoff) || ![match.homeScore, match.awayScore].every(Number.isInteger) || ![match.home, match.away].some(name => teamName(name) === 'juventus')) return null;
  const matches = candidates.filter(item => item.status === 'finished' && item.league?.id === competition
    && teamName(item.home_team?.name) === teamName(match.home) && teamName(item.away_team?.name) === teamName(match.away)
    && Date.parse(item.time_utc) === kickoff && item.score_home === match.homeScore && item.score_away === match.awayScore
    && /^m_[a-z0-9]+$/i.test(item.id));
  return matches.length === 1 ? matches[0] : null;
}

export function normalizePitchStats(fixture, stats, shots, advanced) {
  const teams = [fixture.home_team.id, fixture.away_team.id];
  if (stats?.match_id !== fixture.id || shots?.match_id !== fixture.id || stats.home_team?.id !== teams[0] || stats.away_team?.id !== teams[1]) return null;
  const items = stats.periods?.find(period => period.period === 'All')?.groups?.flatMap(group => group.items || []) || [];
  const events = shots.periods?.flatMap(period => period.shots || []) || [];
  if (!events.length || new Set(events.map(shot => shot.id)).size !== events.length || events.some(shot => !teams.includes(shot.team_id))) return null;
  const rows = [];
  const add = (label, home, away, decimals = 0, unit = '') => {
    if ([home, away].every(value => value !== null && Number.isFinite(value) && value >= 0)) rows.push({ label, home, away, decimals, unit });
  };
  const pair = key => { const stat = items.find(item => item.key === key); return [number(stat?.home), number(stat?.away)]; };
  const xg = pair('expected_goals');
  const total = pair('total_shots');
  for (let i=0; i<teams.length; i++) {
    const side = events.filter(shot => shot.team_id === teams[i] && !shot.is_own_goal);
    const goals = side.filter(shot => shot.event_type === 'Goal').length + events.filter(shot => shot.team_id === teams[1-i] && shot.is_own_goal).length;
    if (goals !== [fixture.score_home, fixture.score_away][i] || total[i] !== side.length || xg[i] === null || side.some(shot => !Number.isFinite(shot.expected_goals) || shot.expected_goals < 0 || shot.expected_goals > 1)) return null;
    // Shot xG is rounded individually; the team total can differ by rounding.
    if (Math.abs(side.reduce((sum, shot) => sum + shot.expected_goals, 0) - xg[i]) > Math.max(0.1, side.length * 0.005 + 0.02)) return null;
  }
  add('Expected Goals (xG)', ...xg, 2);
  add('Tiri totali', ...total);
  add('Tiri in porta', ...pair('ShotsOnTarget'));
  const possession = pair('BallPossesion');
  if (possession.every(value => value !== null && value <= 100) && Math.abs(possession[0] + possession[1] - 100) <= 1) add('Possesso palla', ...possession, 0, '%');
  if (advanced?.match_id === fixture.id) {
    const sides = teams.map(id => advanced.teams?.find(item => item.team?.id === id));
    if (sides.every(Boolean)) {
      add('Passaggi progressivi', ...sides.map(item => number(item.passing?.progressive_passes)));
      add('Expected Threat (xT)', ...sides.map(item => number(item.possession_value?.xt_total)), 2);
      add('PPDA', ...sides.map(item => number(item.defending?.ppda)), 2);
    }
  }
  return { source: 'PitchAPI', sourceUrl: 'https://pitchapi.dev/', rows };
}

export async function pitchAnalyticsResponse(request, env, loadMatch) {
  const unavailable = () => Response.json({ available: false }, { headers: { 'Cache-Control': 'no-store' } });
  if (!env.PITCHAPI_API_KEY) return unavailable();
  try {
    const match = await loadMatch();
    if (!match || match.status !== 'finished' || !COMPETITIONS[normalize(match.competition)] || !Number.isFinite(Date.parse(match.date))) return unavailable();
    const cache = typeof caches !== 'undefined' ? caches.default : null;
    const key = new Request(new URL('/api/public/match-analytics?cache=' + encodeURIComponent(JSON.stringify([match.match_id, match.date, match.competition, match.home, match.away, match.homeScore, match.awayScore])), request.url));
    if (cache) { try { const hit = await cache.match(key); if (hit) return hit; } catch {} }
    const api = async path => {
      const response = await fetch(BASE + path, { headers: { 'X-API-KEY': env.PITCHAPI_API_KEY }, signal: AbortSignal.timeout(6000) });
      if (!response.ok) return null;
      return (await response.json()).data || null;
    };
    const schedule = await api('date/' + new Date(match.date).toISOString().slice(0, 10));
    const fixture = matchingPitchMatch(match, schedule?.matches || []);
    if (!fixture) return unavailable();
    const prefix = 'matches/' + fixture.id + '/';
    const [stats, shots, advanced] = await Promise.all([api(prefix + 'stats'), api(prefix + 'shots'), api(prefix + 'advanced').catch(() => null)]);
    const data = normalizePitchStats(fixture, stats, shots, advanced);
    if (!data) return unavailable();
    const output = Response.json({ available: true, ...data }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
    if (cache) { try { await cache.put(key, output.clone()); } catch {} }
    return output;
  } catch { return unavailable(); }
}

export function verifiedSeasonFixtures(matches, official) {
  const games = matches.filter(item => item.status === 'finished' && [item.home_team?.id, item.away_team?.id].includes('t_4ZwKDn'));
  if (!games.length || games.length !== official.playedGames || new Set(games.map(game => game.id)).size !== games.length || games.some(game => !/^m_[a-z0-9]+$/i.test(game.id) || ![game.score_home, game.score_away].every(Number.isInteger))) return null;
  const scores = games.map(game => game.home_team.id === 't_4ZwKDn' ? [game.score_home, game.score_away] : [game.score_away, game.score_home]);
  const won = scores.filter(([gf,ga]) => gf > ga).length, draw = scores.filter(([gf,ga]) => gf === ga).length;
  if (won !== official.won || draw !== official.draw || scores.length - won - draw !== official.lost || scores.reduce((s,[gf]) => s+gf,0) !== official.goalsFor || scores.reduce((s,[,ga]) => s+ga,0) !== official.goalsAgainst) return null;
  return games;
}

export async function pitchSeasonResponse(request, env, loadStandings) {
  const unavailable = () => Response.json({ available: false }, { headers: { 'Cache-Control': 'no-store' } });
  const competition = new URL(request.url).searchParams.get('competition');
  const league = { SA: COMPETITIONS['serie a'], EL: COMPETITIONS['europa league'] }[competition];
  if (!league || !env.PITCHAPI_API_KEY) return unavailable();
  try {
    const standings = await loadStandings();
    const official = standings?.table?.find(row => row.isJuventus);
    if (!official?.playedGames || standings.season !== '2026/27') return unavailable();
    const cache = typeof caches !== 'undefined' ? caches.default : null;
    const key = new Request(new URL('/api/public/season-analytics?cache=' + [competition, official.playedGames, official.won, official.draw, official.goalsFor, official.goalsAgainst].join('-'), request.url));
    if (cache) { try { const hit = await cache.match(key); if (hit) return hit; } catch {} }
    const api = async path => {
      const response = await fetch(BASE + path, { headers: { 'X-API-KEY': env.PITCHAPI_API_KEY }, signal: AbortSignal.timeout(6000) });
      return response.ok ? (await response.json()).data : null;
    };
    const season = await api('leagues/' + league + '/matches?season=2026%2F2027');
    const games = verifiedSeasonFixtures(season?.matches || [], official);
    if (!games) return unavailable();
    let xg = 0, xga = 0, covered = 0;
    const details = [];
    for (let i=0; i<games.length; i+=4) {
      const batch = await Promise.all(games.slice(i,i+4).map(async game => {
        const stats = await api('matches/' + game.id + '/stats');
        if (stats?.match_id !== game.id || stats.home_team?.id !== game.home_team.id || stats.away_team?.id !== game.away_team.id) return null;
        const row = stats.periods?.find(period => period.period === 'All')?.groups?.flatMap(group => group.items || []).find(item => item.key === 'expected_goals');
        const home = number(row?.home), away = number(row?.away);
        if (home === null || away === null || home < 0 || away < 0) return null;
        const isHome = game.home_team.id === 't_4ZwKDn';
        return { date: game.time_utc, opponent: isHome ? game.away_team.name : game.home_team.name, home: isHome, xg: isHome ? home : away, xga: isHome ? away : home };
      }));
      for (const item of batch) if (item) { xg += item.xg; xga += item.xga; covered++; details.push(item); }
    }
    if (!covered) return unavailable();
    const output = Response.json({ available: true, source: 'PitchAPI', covered, played: games.length, xg, xga, goalsFor: official.goalsFor, goalsAgainst: official.goalsAgainst, details: details.sort((a,b) => b.date.localeCompare(a.date)) }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
    if (cache) { try { await cache.put(key, output.clone()); } catch {} }
    return output;
  } catch { return unavailable(); }
}
