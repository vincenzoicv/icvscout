import test from 'node:test';
import assert from 'node:assert/strict';
import { matchingPitchMatch, normalizePitchStats, pitchAnalyticsResponse, verifiedSeasonFixtures } from '../functions/lib/pitch-analytics.js';

const home = { id: 't_4ZwKDn', name: 'Juventus' }, away = { id: 't_a', name: 'Roma' };
const match = { match_id: '1', status: 'finished', competition: 'Serie A', date: '2026-12-19T19:45:00Z', home: 'Juventus FC', away: 'AS Roma', homeScore: 1, awayScore: 0 };
const fixture = { id: 'm_abc', status: 'finished', league: { id: 'l_0ALvwF' }, time_utc: match.date, home_team: home, away_team: away, score_home: 1, score_away: 0 };
const stats = { match_id: fixture.id, home_team: home, away_team: away, periods: [{ period: 'All', groups: [{ items: [
  { key: 'expected_goals', home: '0.3', away: '0' }, { key: 'total_shots', home: '1', away: '0' }, { key: 'ShotsOnTarget', home: '1', away: '0' }, { key: 'BallPossesion', home: '60', away: '40' },
] }] }] };
const shots = { match_id: fixture.id, periods: [{ shots: [{ id: 's_a', team_id: home.id, expected_goals: 0.3, event_type: 'Goal' }] }] };

test('PitchAPI fixture must agree with the authoritative ICV fixture', () => {
  assert.equal(matchingPitchMatch(match,[fixture]),fixture);
  for (const mismatch of [{score_home:0,score_away:1},{time_utc:'2026-12-20T19:45:00Z'},{league:{id:'l_other'}},{home_team:away,away_team:home}]) assert.equal(matchingPitchMatch(match,[{...fixture,...mismatch}]),null);
  assert.equal(matchingPitchMatch(match,[fixture,fixture]),null);
  assert.equal(matchingPitchMatch({...match,competition:'Coppa Italia'},[fixture]),null);
});

test('Only coherent stats are published, including valid zero values', () => {
  const result = normalizePitchStats(fixture,stats,shots,null);
  assert.deepEqual(result.rows[0],{label:'Expected Goals (xG)',home:0.3,away:0,decimals:2,unit:''});
  assert.equal(normalizePitchStats(fixture,stats,{...shots,periods:[{shots:[{...shots.periods[0].shots[0],expected_goals:null}]}]},null),null);
  assert.equal(normalizePitchStats(fixture,stats,{...shots,periods:[{shots:[{...shots.periods[0].shots[0],expected_goals:0.9}]}]},null),null);
});

test('No key leaves the existing match untouched', async () => {
  const response = await pitchAnalyticsResponse(new Request('https://example.test/api/public/match-analytics'),{},()=>{throw Error('must not fetch')});
  assert.deepEqual(await response.json(),{available:false});
});

test('Season stats must agree with official standings totals', () => {
  const official = { playedGames:1, won:1, draw:0, lost:0, goalsFor:1, goalsAgainst:0 };
  assert.deepEqual(verifiedSeasonFixtures([fixture],official),[fixture]);
  assert.equal(verifiedSeasonFixtures([fixture],{...official,goalsFor:2}),null);
  assert.equal(verifiedSeasonFixtures([fixture,fixture],official),null);
});
