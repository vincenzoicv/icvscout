import test from 'node:test';
import assert from 'node:assert/strict';
import { matchingPitchMatch, normalizePitchStats, pitchAnalyticsResponse, pitchPlayerSeasonResponse, verifiedSeasonFixtures, normalizeShotMap, normalizePlayers, aggregatePlayers } from '../functions/lib/pitch-analytics.js';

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

test('Shot maps preserve actual attack coordinates and omit own goals and missing positions', () => {
  const event={id:'s_1',player:{name:'Juventus Player',id:'p_1'},team_id:home.id,x:91,y:43,expected_goals:0.2,event_type:'Goal',minute:45,minute_added:2};
  const result=normalizeShotMap(fixture,{match_id:fixture.id,periods:[{shots:[event,{...event,id:'s_2',is_own_goal:true},{...event,id:'s_3',x:null},{...event,id:'s_4',x:110},{...event,id:'s_5',team_id:away.id,event_type:'AttemptSaved',is_blocked:true}]}]});
  assert.equal(result.length,2);assert.equal(result[0].x,91);assert.equal(result[0].added,2);assert.equal(result[0].xgot,null);
  assert.equal(result[1].side,'away');assert.equal(result[1].outcome,'blocked');
});

test('Individual metrics identify Juventus appearances and do not invent missing xA', () => {
  const make=(id,team=home.id,minutes=90)=>({player:{id,name:id},team_id:team,stats:[{key:'top_stats',stats:{minutes:{key:'minutes_played',stat:{value:minutes}},Goals:{key:'goals',stat:{value:0}},Shotmap:{key:'',stat:{type:'boolean',value:0}},passes:{key:'accurate_passes',stat:{value:0,total:0}}}}]});
  const basic=[...Array.from({length:11},(_,i)=>make('p_'+i)),make('p_bench',home.id,0),make('p_opponent',away.id)];
  const rows=normalizePlayers(fixture,basic,{match_id:fixture.id,players:[{player:{id:'p_0'},team_id:home.id,passing:{progressive_passes:2}}]});
  assert.equal(rows.length,11);assert.equal(rows[0].xg,0);assert.equal(rows[0].xa,null);assert.equal(rows[0].progressivePasses,2);assert.equal(rows[0].passTotal,0);
  const result=aggregatePlayers([rows,[{...rows[0],xa:0.5}]]).find(row=>row.id==='p_0');
  assert.equal(result.appearances,2);assert.equal(result.minutes,180);assert.equal(result.totals.xa,0.5);assert.equal(result.coverage.xa,1);
  assert.equal(normalizePlayers(fixture,[...basic,make('p_0')]).length,0);
});

test('Season player metrics are isolated, validate league and only use confirmed Juventus fixtures', async t => {
  const official={isJuventus:true,playedGames:1,won:1,draw:0,lost:0,goalsFor:1,goalsAgainst:0};
  const players=Array.from({length:11},(_,i)=>({player:{id:'p_'+i,name:'Player '+i},team_id:home.id,stats:[{stats:{minutes:{key:'minutes_played',stat:{value:90}},goals:{key:'goals',stat:{value:i===0?1:0}}}}]}));
  let requests=[];
  t.mock.method(globalThis,'fetch',async url=>{requests.push(String(url));return Response.json({data:String(url).includes('/leagues/')?{league:{id:'l_0ALvwF'},matches:[fixture]}:players});});
  const req=new Request('https://example.test/api/public/player-season-analytics?competition=SA');
  const response=await pitchPlayerSeasonResponse(req,{PITCHAPI_API_KEY:'test'},async()=>({season:'2026/27',table:[official]}));
  const data=await response.json();assert.equal(data.available,true);assert.equal(data.covered,1);assert.equal(data.players.length,11);assert.equal(requests.length,2);
  const missing=await pitchPlayerSeasonResponse(req,{},()=>{throw Error('must not fetch')});assert.deepEqual(await missing.json(),{available:false});
});
