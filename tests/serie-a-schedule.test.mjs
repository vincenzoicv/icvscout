import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {onRequest,matchReportFromFootballData} from '../functions/api/[[path]].js';

const fixtures=[
  [6,'Cagliari','Juventus','20261011T184500Z'],
  [7,'Juventus','Lazio','20261018T184500Z'],
  [8,'Lecce','Juventus','20261025T170000Z'],
  [9,'Genoa','Juventus','20261028T194500Z'],
  [10,'Juventus','Napoli','20261101T194500Z'],
  [11,'Fiorentina','Juventus','20261108T194500Z'],
  [12,'Juventus','Venezia','20261122T113000Z'],
  [13,'Como','Juventus','20261129T194500Z'],
  [14,'Juventus','Udinese','20261206T170000Z'],
  [15,'Juventus','Monza','20261214T194500Z'],
  [16,'Roma','Juventus','20261219T194500Z'],
  [17,'Bologna','Juventus','20270103T194500Z'],
  [18,'Juventus','Torino','20270106T113000Z'],
  [19,'Inter','Juventus','20270110T194500Z'],
];

test('Serie A rounds 6-19 use the confirmed dates and Rome kickoffs',async()=>{
  const response=await onRequest({request:new Request('https://example.test/api/juventus/calendar.ics'),env:{}});
  const calendar=(await response.text()).replace(/\r\n /g,'');
  assert.equal(response.status,200);
  for(const [round,home,away,kickoff] of fixtures){
    const event=calendar.split('BEGIN:VEVENT').find(item=>item.includes(`UID:juventus-serie-a-2026-27-g${round}@`));
    assert.ok(event,`manca la ${round}ª giornata`);
    const final = {
      13: ['Como 3-0 Juventus','20261129T214047Z'],
      14: ['Juventus 4-0 Udinese','20261206T200305Z'],
      15: ['Juventus 1-2 Monza','20261214T214244Z'],
      16: ['Roma 0-3 Juventus','20261219T213904Z'],
    }[round];
    assert.match(event,new RegExp(final ? `SUMMARY:Juventus: ${final[0]}` : `SUMMARY:Serie A: ${home} - ${away}`));
    assert.match(event,new RegExp(`DTSTART:${kickoff}`));
    assert.match(event,new RegExp(`LAST-MODIFIED:${final ? final[1] : round >= 12 ? '20260925T000000Z' : '20260903T124600Z'}`));
    if (round === 12) assert.match(event,/Diretta: DAZN/);
    else if (round <= 11) assert.match(event,/quando-si-gioca-anticipi-e-posticipi-fino-alla-12a-giornata/);
    else assert.match(event,/il-calendario-della-juventus-nella-serie-a-2026-27/);
  }
  const cup=calendar.split('BEGIN:VEVENT').find(item=>item.includes('UID:juventus-coppa-italia-2026-27-ottavi@'));
  assert.ok(cup,'manca l’ottavo di Coppa Italia');
  assert.match(cup,/SUMMARY:Juventus: Juventus 2-1 Sassuolo/);
  assert.match(cup,/DTSTART:20261203T200000Z/);
  assert.match(cup,/Ottavi di finale di Coppa Italia 2026\/27/);
});

test('the home fallback carries every newly confirmed kickoff',()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const kickoff of ['2026-10-11T20:45:00+02:00','2026-10-18T20:45:00+02:00','2026-10-25T18:00:00+01:00','2026-10-28T20:45:00+01:00','2026-11-01T20:45:00+01:00','2026-11-08T20:45:00+01:00','2026-11-22T12:30:00+01:00','2026-11-29T20:45:00+01:00','2026-12-06T18:00:00+01:00','2026-12-14T20:45:00+01:00','2026-12-19T20:45:00+01:00','2027-01-03T20:45:00+01:00','2027-01-06T12:30:00+01:00','2027-01-10T20:45:00+01:00','2026-12-03T21:00:00+01:00']) assert.match(html,new RegExp(kickoff.replace(/[+]/g,'\\+')));
  assert.match(html,/broadcaster:"DAZN"/);
  assert.match(html,/previousKickoff:"2026-11-23T20:45:00\+01:00"/);
  assert.doesNotMatch(html,/{date:"2026-11-23T20:45:00\+01:00",status:"scheduled"/);
  assert.match(html,/roundLabel:"Ottavi di finale"/);
});

test('a later provider rescheduling remains authoritative',()=>{
  const match={id:1,matchday:6,status:'TIMED',utcDate:'2026-10-12T18:45:00Z',lastUpdated:'2026-09-04T08:00:00Z',competition:{code:'SA',name:'Serie A'},homeTeam:{id:104,name:'Cagliari'},awayTeam:{id:109,name:'Juventus'},score:{fullTime:{home:null,away:null}}};
  assert.equal(matchReportFromFootballData(match).match_date,'2026-10-12T18:45:00Z');
});

test('the later official matchday 12 notice replaces the earlier Monday slot',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({matches:[{id:12,matchday:12,status:'TIMED',utcDate:'2026-11-23T19:45:00Z',lastUpdated:'2026-09-26T08:00:00Z',competition:{code:'SA'},homeTeam:{name:'Juventus'},awayTeam:{name:'Venezia'}}]}));
  const response=await onRequest({request:new Request('https://example.test/api/juventus/calendar.ics'),env:{FOOTBALL_DATA_KEY:'test'}});
  const calendar=(await response.text()).replace(/\r\n /g,'');
  const event=calendar.split('BEGIN:VEVENT').find(item=>item.includes('UID:juventus-serie-a-2026-27-g12@'));
  assert.match(event,/DTSTART:20261122T113000Z/);
  assert.match(event,/Diretta: DAZN/);
});

test('the revised 15th-round Monday kickoff replaces a stale Sunday provider slot',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({matches:[{id:15,matchday:15,status:'TIMED',utcDate:'2026-12-13T19:45:00Z',lastUpdated:'2026-09-26T08:00:00Z',competition:{code:'SA'},homeTeam:{name:'Juventus'},awayTeam:{name:'Monza'}}]}));
  const response=await onRequest({request:new Request('https://example.test/api/juventus/calendar.ics'),env:{FOOTBALL_DATA_KEY:'test'}});
  const calendar=(await response.text()).replace(/\r\n /g,'');
  const event=calendar.split('BEGIN:VEVENT').find(item=>item.includes('UID:juventus-serie-a-2026-27-g15@'));
  assert.match(event,/DTSTART:20261214T194500Z/);
});

test('the public match detail corrects an archived stale 15th-round date',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json([{match_id:'g15',match_date:'2026-12-13T19:45:00Z',status:'SCHEDULED',competition:'Serie A',source_payload:{utcDate:'2026-12-13T19:45:00Z',status:'TIMED',matchday:15,competition:{name:'Serie A'},homeTeam:{name:'Juventus'},awayTeam:{name:'Monza'}}}]));
  const response=await onRequest({request:new Request('https://example.test/api/public/match?match_id=g15'),env:{SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'test'}});
  const body=await response.json();
  assert.equal(response.status,200);
  assert.equal(body.date,'2026-12-14T19:45:00Z');
});

test('the match page exposes the verified Juventus-Udinese final by fixture',async ()=>{
  const response=await onRequest({request:new Request('https://example.test/api/public/match?date=2026-12-06T17%3A00%3A00.000Z&home=Juventus&away=Udinese'),env:{}});
  const body=await response.json();
  assert.equal(response.status,200);
  assert.equal(body.date,'2026-12-06T17:00:00Z');
  assert.deepEqual([body.status,body.homeScore,body.awayScore,body.matchday],['finished',4,0,14]);
  assert.deepEqual(body.goals.map(goal=>[goal.minute,goal.player,goal.type]),[
    [17,'Kabasele','OWN_GOAL'],[51,'Woltemade','REGULAR'],[77,'Alajbegović','REGULAR'],[80,'Boga','REGULAR'],
  ]);
});

test('verified Europa League final preserves both braces in chronological order',async()=>{
  const response=await onRequest({request:new Request('https://example.test/api/public/match?date=2026-12-10T17%3A45%3A00Z&home=Hapoel%20Beer-Sheva&away=Juventus'),env:{}});
  const body=await response.json();
  assert.equal(response.status,200);
  assert.deepEqual([body.status,body.homeScore,body.awayScore,body.matchday],['finished',1,5,6]);
  assert.deepEqual(body.goals.map(goal=>[goal.minute,goal.player]),[
    [1,'Ekhator'],[7,'Nico González'],[32,'Kolo Muani'],[53,'Ekhator'],[80,'Kolo Muani'],[87,'João Victor'],
  ]);
});

test('verified Roma final exposes all three Juventus goals including the penalty',async()=>{
  const response=await onRequest({request:new Request('https://example.test/api/public/match?match_id=558481'),env:{}});
  const body=await response.json();
  assert.equal(response.status,200);
  assert.deepEqual([body.status,body.homeScore,body.awayScore,body.matchday],['finished',0,3,16]);
  assert.equal(body.scorers,"Kolo Muani 18' · Woltemade 42' (rig.) · Conceição 79'");
  assert.deepEqual(body.goals.map(goal=>[goal.minute,goal.player,goal.type,goal.team]),[
    [18,'Kolo Muani','REGULAR','Juventus FC'],[42,'Woltemade','PENALTY','Juventus FC'],[79,'Conceição','REGULAR','Juventus FC'],
  ]);
});

test('verified Monza final credits the own goal to the away score',async()=>{
  const response=await onRequest({request:new Request('https://example.test/api/public/match?match_id=558496'),env:{}});
  const body=await response.json();
  assert.equal(response.status,200);
  assert.deepEqual([body.status,body.homeScore,body.awayScore,body.matchday],['finished',1,2,15]);
  assert.equal(body.scorers,"Woltemade 35' · Touré 77' · Gatti 87' (aut.)");
  assert.deepEqual(body.goals.map(goal=>[goal.minute,goal.player,goal.type,goal.team]),[
    [35,'Woltemade','REGULAR','Juventus FC'],[77,'Touré','REGULAR','AC Monza'],[87,'Gatti','OWN_GOAL','AC Monza'],
  ]);
});

test('verified Como final preserves stoppage time and both goals by Douvikas',async()=>{
  const response=await onRequest({request:new Request('https://example.test/api/public/match?match_id=558511'),env:{}});
  const body=await response.json();
  assert.equal(response.status,200);
  assert.deepEqual([body.status,body.homeScore,body.awayScore],['finished',3,0]);
  assert.deepEqual(body.goals.map(goal=>[goal.minute,goal.injuryTime,goal.player]),[
    [45,1,'Nico Paz'],[63,null,'Douvikas'],[80,null,'Douvikas'],
  ]);
});

test('Coppa Italia match page exposes the verified final and goal types',async ()=>{
  const response=await onRequest({request:new Request('https://example.test/api/public/match?date=2026-12-03T20%3A00%3A00.000Z&home=Juventus&away=Sassuolo'),env:{}});
  const body=await response.json();
  assert.equal(response.status,200);
  assert.equal(body.date,'2026-12-03T20:00:00Z');
  assert.equal(body.competition,'Coppa Italia');
  assert.equal(body.roundLabel,'Ottavi di finale');
  assert.deepEqual([body.status,body.homeScore,body.awayScore],['finished',2,1]);
  assert.deepEqual(body.goals.map(goal=>[goal.minute,goal.player,goal.type]),[
    [11,'Douglas Luiz','REGULAR'],[21,'Cabal','OWN_GOAL'],[43,'Kolo Muani','PENALTY'],
  ]);
  assert.equal(body.source,'Sky Sport');
});

test('calendar revision stays stable when the provider omits lastUpdated',async(t)=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({matches:[{id:1,matchday:6,status:'SCHEDULED',utcDate:'2026-10-11T00:00:00Z',competition:{code:'SA'},homeTeam:{name:'Cagliari'},awayTeam:{name:'Juventus'}}]}));
  const response=await onRequest({request:new Request('https://example.test/api/juventus/calendar.ics'),env:{FOOTBALL_DATA_KEY:'test'}});
  const calendar=(await response.text()).replace(/\r\n /g,'');
  const event=calendar.split('BEGIN:VEVENT').find(item=>item.includes('UID:juventus-serie-a-2026-27-g6@'));
  assert.match(event,/LAST-MODIFIED:20260903T124600Z/);
  assert.match(event,/SEQUENCE:1788439560/);
});
