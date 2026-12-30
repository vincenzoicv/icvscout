import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = path => readFile(new URL(path, root), "utf8");

test("Juventus-Parma conserva il 2-0 e i marcatori senza inventare minuti", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("var ICV_MATCH_FALLBACKS ="), html.indexOf("function allMatchHubRows("));
  const { fallbacks, normalize, label } = new Function(source + ";return {fallbacks:ICV_MATCH_FALLBACKS,normalize:normalizeMatchHubRows,label:matchHubEventLabel}")();
  const fallback = fallbacks.find(match => match.matchday === 2);
  assert.equal(fallback.status, "finished");
  assert.equal(fallback.homeScore, 2);
  assert.equal(fallback.awayScore, 0);
  assert.equal(fallback.mvp, "González");
  const [match] = normalize([{match_id:"558619", status:"finished", source_payload:{homeTeam:{name:"Juventus FC"},awayTeam:{name:"Parma Calcio 1913"},score:{fullTime:{home:2,away:0}},goals:[]}}]);
  assert.equal(match.scorers, "González · Koopmeiners");
  assert.equal(match.mvp, "González");
  assert.deepEqual(match.goals.map(label), ["González", "Koopmeiners"]);
  assert.ok(match.goals.every(goal => goal.minute === null));
});

test("Juventus-Milan conserva il pareggio, i marcatori e Gatti MVP", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("var ICV_MATCH_FALLBACKS ="), html.indexOf("function allMatchHubRows("));
  const { fallbacks, normalize, label } = new Function(source + ";return {fallbacks:ICV_MATCH_FALLBACKS,normalize:normalizeMatchHubRows,label:matchHubEventLabel}")();
  const fallback = fallbacks.find(match => match.matchday === 3 && match.competition === "Serie A");
  assert.equal(fallback.status, "finished");
  assert.equal(fallback.homeScore, 1);
  assert.equal(fallback.awayScore, 1);
  assert.equal(fallback.mvp, "Gatti");
  assert.equal(fallback.worst, "Kolo Muani");
  const [match] = normalize([{match_id:"558618", status:"finished", source_payload:{homeTeam:{name:"Juventus FC"},awayTeam:{name:"AC Milan"},score:{fullTime:{home:1,away:1}},goals:[]}}]);
  assert.equal(match.scorers, "Gatti · Cisse");
  assert.equal(match.mvp, "Gatti");
  assert.equal(match.worst, "Kolo Muani");
  assert.deepEqual(match.goals.map(label), ["Gatti", "Cisse"]);
  assert.ok(match.goals.every(goal => goal.minute === null));
});

test("Sassuolo-Juventus conserva il 3-2, la doppietta di Zhegrova e i minuti", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("var ICV_MATCH_FALLBACKS ="), html.indexOf("function allMatchHubRows("));
  const { fallbacks, normalize, label } = new Function(source + ";return {fallbacks:ICV_MATCH_FALLBACKS,normalize:normalizeMatchHubRows,label:matchHubEventLabel}")();
  const fallback = fallbacks.find(match => match.matchday === 4 && match.competition === "Serie A");
  assert.equal(fallback.status, "finished");
  assert.equal(fallback.homeScore, 3);
  assert.equal(fallback.awayScore, 2);
  assert.equal(fallback.mvp, "Zhegrova");
  const [match] = normalize([{match_id:"558608", status:"finished", source_payload:{homeTeam:{name:"US Sassuolo Calcio"},awayTeam:{name:"Juventus FC"},score:{fullTime:{home:3,away:2}},goals:[]}}]);
  assert.equal(match.scorers, "Esposito 65' · Zhegrova 82' · Bowie 89' · Zhegrova 90+1' · Adzic 90+4'");
  assert.equal(match.mvp, "Zhegrova");
  assert.deepEqual(match.goals.map(label), ["65' Esposito", "82' Zhegrova", "89' Bowie", "90+1' Zhegrova", "90+4' Adzic"]);
});

test("Juventus-NEC conserva il 5-0 e tutti i marcatori con i minuti", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("var ICV_MATCH_FALLBACKS ="), html.indexOf("function allMatchHubRows("));
  const { fallbacks } = new Function(source + ";return {fallbacks:ICV_MATCH_FALLBACKS}")();
  const match = fallbacks.find(item => item.matchday === 1 && item.competition === "Europa League");
  assert.equal(match.status, "finished");
  assert.equal(match.homeScore, 5);
  assert.equal(match.awayScore, 0);
  assert.equal(match.scorers, "Nico González 9' · Alajbegovic 24' · Woltemade 35' (rig.) · Celik 75' · Kolo Muani 82'");
  assert.equal(match.mvp, undefined);
});

test("Juventus-Atalanta conserva il 2-0 e i marcatori verificati", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("var ICV_MATCH_FALLBACKS ="), html.indexOf("function allMatchHubRows("));
  const { fallbacks, normalize, label } = new Function(source + ";return {fallbacks:ICV_MATCH_FALLBACKS,normalize:normalizeMatchHubRows,label:matchHubEventLabel}")();
  const fallback = fallbacks.find(match => match.matchday === 5 && match.competition === "Serie A");
  assert.equal(fallback.status, "finished");
  assert.equal(fallback.homeScore, 2);
  assert.equal(fallback.awayScore, 0);
  assert.equal(fallback.scorers, "Conceicao 28' · Bremer 77'");
  assert.equal(fallback.mvp, undefined);
  const [match] = normalize([{match_id:"558595", status:"finished", source_payload:{homeTeam:{name:"Juventus FC"},awayTeam:{name:"Atalanta BC"},score:{fullTime:{home:2,away:0}},goals:[]}}]);
  assert.equal(match.scorers, "Conceicao 28' · Bremer 77'");
  assert.deepEqual(match.goals.map(label), ["28' Conceicao", "77' Bremer"]);
  assert.equal(match.mvp, "");
  assert.equal(match.worst, "");
});

test("i marcatori sono sotto il risultato e spariscono senza dati", async () => {
  const html = await read("index.html");
  assert.match(html, /id="matchHubVersus"[\s\S]*?id="matchHubResultScorers"[\s\S]*?<\/section>/);
  assert.doesNotMatch(html, /Cronaca essenziale|matchHubEventsPanel/);
  const element = {textContent:"", hidden:true};
  const source = html.slice(html.indexOf("function renderMatchHubScorers("), html.indexOf("function renderMatchHubProbable("));
  const render = new Function("document", source + ";return renderMatchHubScorers")({getElementById:() => element});
  render({scorers:"González · Koopmeiners"});
  assert.equal(element.textContent, "González · Koopmeiners");
  assert.equal(element.hidden, false);
  render(null);
  assert.equal(element.textContent, "");
  assert.equal(element.hidden, true);
});

test("dopo il Celta il referto e le prossime tre sono aggiornati", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("function icvEsc("), html.indexOf("function renderMatchHubScorers("));
  const panel = {hidden:true};
  const box = {innerHTML:""};
  class MatchDate extends Date { static now() { return Date.parse("2026-10-15T22:00:00Z"); } }
  const {allRows, render} = new Function("document", "Date", source + ";return {allRows:allMatchHubRows,render:renderMatchHubUpcoming}")({getElementById:id => id === "matchHubUpcomingPanel" ? panel : box}, MatchDate);
  const rows = allRows([]);
  const last = rows.find(match => match.home === "Celta Vigo");
  assert.equal(last.status, "finished");
  assert.equal(last.homeScore, 1);
  assert.equal(last.awayScore, 2);
  assert.equal(last.scorers, "Hugo Alvarez 18' · Woltemade 58' · Kolo Muani 90+2'");
  assert.equal(last.mvp, undefined);
  assert.equal(last.worst, undefined);
  render(rows);
  assert.match(box.innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
  assert.doesNotMatch(box.innerHTML, /Celta Vigo/);
});

test("il finale con la Lazio conserva marcatori verificati e prossime tre senza premi", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("function icvEsc("), html.indexOf("function renderMatchHubScorers("));
  const box = {innerHTML:""};
  class MatchDate extends Date { static now() { return Date.parse("2026-10-18T21:40:00Z"); } }
  const {allRows, normalize, render} = new Function("document", "Date", source + ";return {allRows:allMatchHubRows,normalize:normalizeMatchHubRows,render:renderMatchHubUpcoming}")({getElementById:id => id === "matchHubUpcomingPanel" ? {hidden:true} : box}, MatchDate);
  const match = normalize([{match_id:"558570",match_date:"2026-10-18T18:45:00Z",status:"finished",competition:"Serie A",source_payload:{homeTeam:{name:"Juventus FC"},awayTeam:{name:"SS Lazio"},score:{fullTime:{home:0,away:3}},matchday:7}}])[0];
  assert.equal(match.scorers, "Provstgaard 37' · Isaksen 66' · Dele-Bashiru 89'");
  assert.equal(match.goals.length, 3);
  assert.equal(match.mvp, "");
  assert.equal(match.worst, "");
  const rows = allRows([]);
  const fallback = rows.find(row => row.date === "2026-10-18T20:45:00+02:00");
  assert.equal(fallback.status, "finished");
  assert.equal(fallback.homeScore, 0);
  assert.equal(fallback.awayScore, 3);
  assert.equal(fallback.scorers, match.scorers);
  render(rows);
  assert.match(box.innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
  assert.doesNotMatch(box.innerHTML, /Lazio/);
});

test("il finale col Rennes usa il tabellino ufficiale e deduplica Genoa CFC", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("function icvEsc("), html.indexOf("function renderMatchHubScorers("));
  const box = {innerHTML:""};
  class MatchDate extends Date { static now() { return Date.parse("2026-10-22T19:45:00Z"); } }
  const {allRows, render, phase} = new Function("document", "Date", source + ";return {allRows:allMatchHubRows,render:renderMatchHubUpcoming,phase:matchHubPhase}")({getElementById:id => id === "matchHubUpcomingPanel" ? {hidden:true} : box}, MatchDate);
  const rows = allRows([{match_date:"2026-10-28T19:45:00Z",status:"scheduled",competition:"Serie A",source_payload:{homeTeam:{name:"Genoa CFC"},awayTeam:{name:"Juventus FC"},matchday:9}}]);
  const last = rows.find(match => match.away === "Rennes");
  assert.equal(last.status, "finished");
  assert.equal(last.homeScore, 2);
  assert.equal(last.awayScore, 2);
  assert.equal(last.matchday, 3);
  assert.equal(last.scorers, "Celik 5' · Al-Tamari 15' · Dia 43' (rig.) · Woltemade 67' (rig.)");
  assert.match(last.sourceUrl, /juventus-rennes-il-tabellino$/);
  assert.equal(last.mvp, undefined);
  assert.equal(last.worst, undefined);
  assert.equal(phase(null, last, null), "final");
  assert.equal(rows.filter(match => /genoa/i.test(match.home)).length, 1);
  render(rows);
  assert.match(box.innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
  assert.doesNotMatch(box.innerHTML, /Rennes/);
  assert.equal((box.innerHTML.match(/class="match-hub-upcoming-item"/g) || []).length, 3);
  assert.deepEqual(rows.filter(match => match.status === "finished" && new Date(match.date).getTime() <= MatchDate.now()).slice(-5).map(match => [match.homeScore,match.awayScore]), [[2,0],[1,1],[1,2],[0,3],[2,2]]);
});

test("il finale di Lecce resiste a un provider obsoleto e aggiorna forma e prossime tre", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("function icvEsc("), html.indexOf("function renderMatchHubScorers("));
  const box = {innerHTML:""};
  class MatchDate extends Date { static now() { return Date.parse("2026-10-25T19:55:00Z"); } }
  const {allRows, render, outcome} = new Function("document", "Date", source + ";return {allRows:allMatchHubRows,render:renderMatchHubUpcoming,outcome:matchHubOutcome}")({getElementById:id => id === "matchHubUpcomingPanel" ? {hidden:true} : box}, MatchDate);
  const rows = allRows([
    {match_date:"2026-10-25T17:00:00Z",status:"scheduled",competition:"Serie A",source_payload:{homeTeam:{name:"US Lecce"},awayTeam:{name:"Juventus FC"},matchday:8}},
    {match_date:"2026-11-01T19:45:00Z",status:"scheduled",competition:"Serie A",source_payload:{homeTeam:{name:"Juventus FC"},awayTeam:{name:"SSC Napoli"},matchday:10}}
  ]);
  assert.equal(rows.filter(match => /napoli/i.test(match.away)).length, 1);
  const last = rows.filter(match => match.status === "finished" && new Date(match.date).getTime() <= MatchDate.now()).at(-1);
  assert.equal(last.home, "Lecce");
  assert.equal(last.homeScore, 0);
  assert.equal(last.awayScore, 2);
  assert.equal(last.matchday, 8);
  assert.equal(last.scorers, "McKennie 29' · Douglas Luiz 41'");
  assert.match(last.sourceUrl, /lecce-juventus-il-tabellino-x3027$/);
  assert.equal(last.mvp, undefined);
  assert.equal(last.worst, undefined);
  assert.equal(outcome(last), "win");
  assert.deepEqual(rows.filter(match => match.status === "finished" && new Date(match.date).getTime() <= MatchDate.now()).slice(-5).map(outcome), ["draw", "win", "loss", "draw", "win"]);
  render(rows);
  assert.match(box.innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
  assert.doesNotMatch(box.innerHTML, /Lecce/);
  const monitor = JSON.parse(await read("data/match-monitor.json"));
  if (monitor.formation) {
    assert.ok(["Probabile", "Ufficiale"].includes(monitor.formation.status));
    assert.equal(new Set(monitor.formation.players.map(player => player.name)).size, 11);
    assert.equal(monitor.formation.players.length, 11);
  }
  assert.ok(monitor.updates.length <= 6);
});

test("il finale di Genoa conserva marcatori, forma e prossime tre senza premi", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("function icvEsc("), html.indexOf("function renderMatchHubScorers("));
  const box = {innerHTML:""};
  class MatchDate extends Date { static now() { return Date.parse("2026-10-28T21:50:00Z"); } }
  const {allRows, normalize, render, outcome} = new Function("document", "Date", source + ";return {allRows:allMatchHubRows,normalize:normalizeMatchHubRows,render:renderMatchHubUpcoming,outcome:matchHubOutcome}")({getElementById:id => id === "matchHubUpcomingPanel" ? {hidden:true} : box}, MatchDate);
  const provider = {match_id:"558552",match_date:"2026-10-28T19:45:00Z",status:"finished",competition:"Serie A",source_payload:{homeTeam:{name:"Genoa CFC"},awayTeam:{name:"Juventus FC"},score:{fullTime:{home:2,away:0}},matchday:9,goals:[]}};
  const match = normalize([provider])[0];
  assert.equal(match.scorers, "Ehizibue 12' · Baldanzi 28'");
  assert.deepEqual(match.goals.map(goal => goal.minute), [12,28]);
  assert.equal(match.mvp, "");
  assert.equal(match.worst, "");
  const rows = allRows([provider]);
  const last = rows.filter(row => row.status === "finished" && new Date(row.date).getTime() <= MatchDate.now()).at(-1);
  assert.equal(last.homeScore, 2);
  assert.equal(last.awayScore, 0);
  assert.equal(last.matchday, 9);
  assert.equal(rows.filter(row => /genoa/i.test(row.home)).length, 1);
  assert.equal(outcome(last), "loss");
  assert.deepEqual(rows.filter(row => row.status === "finished" && new Date(row.date).getTime() <= MatchDate.now()).slice(-5).map(outcome), ["win","loss","draw","win","loss"]);
  const fallback = allRows([]).filter(row => row.status === "finished" && new Date(row.date).getTime() <= MatchDate.now()).at(-1);
  assert.equal(fallback.scorers, match.scorers);
  assert.match(fallback.sourceUrl, /genoa-juventus-il-tabellino$/);
  assert.equal(fallback.mvp, undefined);
  assert.equal(fallback.worst, undefined);
  render(rows);
  assert.match(box.innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
  assert.doesNotMatch(box.innerHTML, /Genoa/);
});

test("il finale col Napoli prevale sul live obsoleto e conserva marcatori e forma", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("function icvEsc("), html.indexOf("function renderMatchHubScorers("));
  const box = {innerHTML:""};
  class MatchDate extends Date { static now() { return Date.parse("2026-11-01T21:45:00Z"); } }
  const {allRows, normalize, render, outcome} = new Function("document", "Date", source + ";return {allRows:allMatchHubRows,normalize:normalizeMatchHubRows,render:renderMatchHubUpcoming,outcome:matchHubOutcome}")({getElementById:id => id === "matchHubUpcomingPanel" ? {hidden:true} : box}, MatchDate);
  const provider = {match_id:"558547",match_date:"2026-11-01T19:45:00Z",status:"in_play",competition:"Serie A",source_payload:{homeTeam:{name:"Juventus FC"},awayTeam:{name:"SSC Napoli"},score:{fullTime:{home:2,away:0}},matchday:10,goals:[]}};
  const match = normalize([provider])[0];
  assert.equal(match.scorers, "Alajbegovic 70' · Boga 87'");
  assert.deepEqual(match.goals.map(goal => goal.minute), [70,87]);
  assert.equal(match.mvp, "");
  assert.equal(match.worst, "");
  const rows = allRows([provider]);
  const last = rows.filter(row => row.status === "finished" && new Date(row.date).getTime() <= MatchDate.now()).at(-1);
  assert.equal(last.away, "Napoli");
  assert.equal(last.homeScore, 2);
  assert.equal(last.awayScore, 0);
  assert.equal(last.matchday, 10);
  assert.equal(last.scorers, match.scorers);
  assert.match(last.sourceUrl, /juventus-napoli-il-tabellino-x1174$/);
  assert.equal(last.mvp, undefined);
  assert.equal(last.worst, undefined);
  assert.equal(rows.filter(row => /napoli/i.test(row.away)).length, 1);
  assert.deepEqual(rows.filter(row => row.status === "finished" && new Date(row.date).getTime() <= MatchDate.now()).slice(-5).map(outcome), ["loss","draw","win","loss","win"]);
  render(rows);
  assert.match(box.innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
  assert.doesNotMatch(box.innerHTML, /Napoli/);
});

test("il referto AZ verificato aggiorna forma e calendario senza premi editoriali", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("function icvEsc("), html.indexOf("function renderMatchHubScorers("));
  const box = {innerHTML:""};
  class MatchDate extends Date { static now() { return Date.parse("2026-11-05T22:55:00Z"); } }
  const {allRows, render, outcome} = new Function("document", "Date", source + ";return {allRows:allMatchHubRows,render:renderMatchHubUpcoming,outcome:matchHubOutcome}")({getElementById:id => id === "matchHubUpcomingPanel" ? {hidden:true} : box}, MatchDate);
  const rows = allRows([]);
  const last = rows.filter(row => row.status === "finished" && new Date(row.date).getTime() <= MatchDate.now()).at(-1);
  assert.equal(last.home, "AZ Alkmaar");
  assert.equal(last.homeScore, 1);
  assert.equal(last.awayScore, 2);
  assert.equal(last.matchday, 4);
  assert.equal(last.scorers, "Koopmeiners 19' · Kolo Muani 37' · Meerdink 88'");
  assert.equal(last.mvp, undefined);
  assert.equal(last.worst, undefined);
  assert.deepEqual(rows.filter(row => row.status === "finished" && new Date(row.date).getTime() <= MatchDate.now()).slice(-5).map(outcome), ["draw","win","loss","win","win"]);
  render(rows);
  assert.match(box.innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
  assert.doesNotMatch(box.innerHTML, /AZ Alkmaar/);
});

test("il calendario deduplica le gare e conserva il referto di Cagliari", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("function icvEsc("), html.indexOf("function renderMatchHubScorers("));
  const panel = {hidden:true};
  const box = {innerHTML:""};
  class MatchDate extends Date { static now() { return Date.parse("2026-10-11T20:50:00Z"); } }
  const {allRows, render} = new Function("document", "Date", source + ";return {allRows:allMatchHubRows,render:renderMatchHubUpcoming}")({
    getElementById:id => id === "matchHubUpcomingPanel" ? panel : box,
  }, MatchDate);
  const merged = allRows([{match_id:'uel-nec',match_date:'2026-09-17T19:00:00Z',status:'scheduled',competition:'Europa League',source_payload:{homeTeam:{name:'Juventus FC'},awayTeam:{name:'N.E.C.'},matchday:1}}]);
  assert.equal(merged.filter(match => match.date === '2026-09-17T19:00:00Z').length, 1);
  assert.equal(merged.find(match => match.date === '2026-09-17T19:00:00Z').status, 'finished');
  const upcomingRows = allRows([{match_id:'lazio',match_date:'2026-10-18T18:45:00Z',status:'scheduled',competition:'Serie A',source_payload:{homeTeam:{name:'Juventus FC'},awayTeam:{name:'SS Lazio'},matchday:7}}]);
  assert.equal(upcomingRows.filter(match => match.matchday === 7 && match.competition === 'Serie A').length, 1);
  render(upcomingRows);
  assert.equal(panel.hidden, false);
  assert.equal((box.innerHTML.match(/class="match-hub-upcoming-item"/g) || []).length, 3);
  assert.match(box.innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
  assert.doesNotMatch(box.innerHTML, /Cagliari/);
  const last = allRows([]).find(match => match.matchday === 6 && match.competition === 'Serie A');
  assert.equal(last.status, 'finished');
  assert.equal(last.scorers, "Maldini 20' · Kolo Muani 81'");
  assert.doesNotMatch(box.innerHTML, /Atalanta/);
  assert.doesNotMatch(box.innerHTML, /Milan/);
  assert.doesNotMatch(box.innerHTML, /Parma/);
  const api = await read("functions/api/[[path]].js");
  assert.match(api, /dateTo = isoDateOffset\(now, 60\)/);
});

test("il Match Hub mostra Inter una sola volta e lascia spazio alla gara successiva", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("function icvEsc("), html.indexOf("function renderMatchHubScorers("));
  const box = {innerHTML:""};
  class MatchDate extends Date { static now() { return Date.parse("2026-12-30T15:00:00Z"); } }
  const {allRows, render} = new Function("document", "Date", source + ";return {allRows:allMatchHubRows,render:renderMatchHubUpcoming}")({
    getElementById:id => id === "matchHubUpcomingPanel" ? {hidden:true} : box,
  }, MatchDate);
  const rows = allRows([
    {match_id:"inter-api",match_date:"2027-01-10T19:45:00Z",status:"scheduled",competition:"Serie A",source_payload:{homeTeam:{name:"FC Internazionale Milano"},awayTeam:{name:"Juventus FC"},matchday:19}},
    {match_id:"next-api",match_date:"2027-01-17T19:45:00Z",status:"scheduled",competition:"Serie A",source_payload:{homeTeam:{name:"Juventus FC"},awayTeam:{name:"Lazio"},matchday:20}}
  ]);
  const derby = rows.filter(match => match.matchday === 19 && match.competition === "Serie A");
  assert.equal(derby.length, 1);
  assert.equal(derby[0].matchId, "inter-api");
  render(rows, rows.find(match => match.matchday === 17 && match.competition === "Serie A"));
  assert.equal((box.innerHTML.match(/Inter/g) || []).length, 1);
  assert.match(box.innerHTML, /Torino[\s\S]*Inter <em>vs<\/em> Juventus[\s\S]*Lazio/);
});

test("il finale Venezia prevale sul prepartita del provider", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("function icvEsc("), html.indexOf("function renderMatchHubScorers("));
  const {allRows, outcome} = new Function(source + ";return {allRows:allMatchHubRows,outcome:matchHubOutcome}")();
  const rows = allRows([
    {match_id:"558521",match_date:"2026-11-22T11:30:00Z",status:"pre_match",competition:"Serie A",source_payload:{homeTeam:{name:"Juventus FC"},awayTeam:{name:"Venezia FC"},matchday:12}},
    {match_id:"558511",match_date:"2026-11-29T19:45:00Z",status:"pre_match",competition:"Serie A",source_payload:{homeTeam:{name:"Como 1907"},awayTeam:{name:"Juventus FC"},matchday:13}}
  ]);
  assert.equal(rows.filter(row => /^Como/.test(row.home)).length, 1);
  const venezia = rows.filter(row => /venezia/i.test(row.away));
  assert.equal(venezia.length, 1);
  const [match] = venezia;
  assert.equal(match.status, "finished");
  assert.deepEqual([match.homeScore,match.awayScore,match.matchday], [4,0,12]);
  assert.equal(match.scorers, "Woltemade 53' · Koopmeiners 59' · Cabal 65' · Kolo Muani 71' (rig.)");
  assert.equal(outcome(match), "win");
  assert.equal(match.mvp, undefined);
  assert.equal(match.worst, undefined);
});

test("il finale Omonia aggiorna referto, forma e prossime tre", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("function icvEsc("), html.indexOf("function renderMatchHubScorers("));
  const box = {innerHTML:""};
  class MatchDate extends Date { static now() { return Date.parse("2026-11-26T22:00:18Z"); } }
  const {allRows, outcome, render} = new Function("document", "Date", source + ";return {allRows:allMatchHubRows,outcome:matchHubOutcome,render:renderMatchHubUpcoming}")({getElementById:id => id === "matchHubUpcomingPanel" ? {hidden:true} : box}, MatchDate);
  const rows = allRows([]);
  const played = rows.filter(match => match.status === "finished" && Date.parse(match.date) <= MatchDate.now()).slice(-5);
  const last = played.at(-1);
  assert.equal(last.away, "Omonia Nicosia");
  assert.deepEqual([last.homeScore, last.awayScore, last.matchday], [4, 1, 5]);
  assert.equal(last.scorers, "Šatka 15' · Cambiaso 37' · Ekhator 43' · Conceição 68' · Boga 73'");
  assert.deepEqual(played.map(outcome), ["win", "win", "draw", "win", "win"]);
  assert.equal(last.mvp, undefined);
  assert.equal(last.worst, undefined);
  render(rows);
  assert.match(box.innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
  assert.doesNotMatch(box.innerHTML, /Omonia/);
});

test("il Match Hub separa l'ultimo risultato, il prossimo incontro e il calendario", async () => {
  const html = await read("index.html");
  const source = html.slice(html.indexOf("function icvEsc("), html.indexOf("function liveDeskTime("));
  let now = Date.parse("2026-11-27T14:10:00Z");
  class MatchDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const fields = new Map();
  const document = {querySelectorAll:() => [], getElementById(id) {
    if (!fields.has(id)) fields.set(id, {dataset:{}, setAttribute(){}, classList:{toggle(){}}});
    return fields.get(id);
  }};
  const stubs = "\nrenderSeasonInsights = function() {}; animateMatchHub = function() {};";
  const {render, venue, como} = new Function("document", "Date", source + stubs + "\nreturn {render:renderMatchHub,venue:matchHubVenue,como:ICV_MATCH_FALLBACKS.find(match => match.matchId === '558511')};")(document, MatchDate);
  const get = id => fields.get(id);
  const fixture = {match_id:"558511",match_date:"2026-11-29T19:45:00Z",status:"pre_match",competition:"Serie A",source_payload:{homeTeam:{name:"Como 1907"},awayTeam:{name:"Juventus FC"},matchday:13}};
  const finalStatus = como.status;
  como.status = "scheduled";
  render([fixture]);
  assert.equal(get("matchHubPrevious").hidden, false);
  assert.equal(get("matchHubPreviousScore").textContent, "Juventus 4-1 Omonia Nicosia");
  assert.equal(get("matchHubNextHome").textContent, "Como 1907");
  assert.equal(get("matchHubCompetition").textContent, "Serie A · 13ª giornata");
  assert.equal(get("matchHubVenue").textContent, "Stadio Giuseppe Sinigaglia · Como");
  assert.equal(venue({home:"Roma"}), "");
  assert.equal(get("matchHubUpcomingTitle").textContent, "A seguire");
  assert.match(get("matchHubUpcoming").innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
  assert.doesNotMatch(get("matchHubUpcoming").innerHTML, /Como/);

  now = Date.parse("2026-11-27T08:00:00Z");
  render([fixture]);
  assert.equal(get("matchHubPrevious").hidden, true);
  assert.equal(get("matchHubVersus").textContent, "4-1");
  assert.equal(get("matchHubUpcomingTitle").textContent, "Prossime partite");
  assert.match(get("matchHubUpcoming").innerHTML, /Como[\s\S]*Bologna[\s\S]*Torino/);

  now = Date.parse("2026-11-29T21:49:42Z");
  como.status = finalStatus;
  render([fixture]);
  assert.equal(get("homeMatchHub").dataset.state, "final");
  assert.equal(get("matchHubVersus").textContent, "3-0");
  assert.equal(get("matchHubResultScorers").textContent, "Nico Paz 45+1' · Douvikas 63' · Douvikas 80'");
  assert.match(get("matchHubUpcoming").innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
  assert.doesNotMatch(get("matchHubUpcoming").innerHTML, /Como/);

  now = Date.parse("2026-12-04T00:04:31Z");
  render([]);
  assert.equal(get("homeMatchHub").dataset.state, "final");
  assert.equal(get("matchHubVersus").textContent, "2-1");
  assert.equal(get("matchHubCompetition").textContent, "Coppa Italia · Ottavi di finale");
  assert.equal(get("matchHubResultScorers").textContent, "Douglas Luiz 11' · Cabal 21' (aut.) · Kolo Muani 43' (rig.)");
  assert.match(get("matchHubUpcoming").innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);

  now = Date.parse("2026-12-06T20:03:05Z");
  render([{match_id:"558500",match_date:"2026-12-06T17:00:00Z",status:"finished",competition:"Serie A",source_payload:{homeTeam:{name:"Juventus FC"},awayTeam:{name:"Udinese Calcio"},matchday:14}}]);
  assert.equal(get("homeMatchHub").dataset.state, "final");
  assert.equal(get("matchHubVersus").textContent, "4-0");
  assert.equal(get("matchHubResultScorers").textContent, "Kabasele 17' (aut.) · Woltemade 51' · Alajbegović 77' · Boga 80'");
  assert.match(get("matchHubUpcoming").innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);

  now = Date.parse("2026-12-14T21:47:33Z");
  render([
    {match_date:"2026-12-19T19:45:00Z",status:"scheduled",competition:"Serie A",source_payload:{homeTeam:{name:"AS Roma"},awayTeam:{name:"Juventus FC"},matchday:16}},
    {match_date:"2027-01-03T19:45:00Z",status:"scheduled",competition:"Serie A",source_payload:{homeTeam:{name:"Bologna FC 1909"},awayTeam:{name:"Juventus FC"},matchday:17}}
  ]);
  assert.equal(get("matchHubVersus").textContent, "1-2");
  assert.equal(get("matchHubResultScorers").textContent, "Woltemade 35' · Touré 77' · Gatti 87' (aut.)");
  assert.match(get("matchHubUpcoming").innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
  assert.equal((get("matchHubUpcoming").innerHTML.match(/Roma/g) || []).length, 0);
  assert.equal((get("matchHubUpcoming").innerHTML.match(/Bologna/g) || []).length, 1);

  now = Date.parse("2026-12-19T21:47:09Z");
  render([{match_id:"558481",match_date:"2026-12-19T19:45:00Z",status:"finished",competition:"Serie A",source_payload:{homeTeam:{name:"AS Roma"},awayTeam:{name:"Juventus FC"},matchday:16,score:{fullTime:{home:0,away:3}}}}]);
  assert.equal(get("homeMatchHub").dataset.state, "final");
  assert.equal(get("matchHubVersus").textContent, "0-3");
  assert.equal(get("matchHubResultScorers").textContent, "Kolo Muani 18' · Woltemade 42' (rig.) · Conceição 79'");
  assert.match(get("matchHubUpcoming").innerHTML, /Bologna[\s\S]*Torino[\s\S]*Inter/);
});

test("la home lascia le amichevoli al calendario ufficiale", async () => {
  const html = await read("index.html");
  assert.match(html, /class="hero-season-link vb-beam" href="\/calendario-juventus" id="heroCalendarLink">Calendario ufficiale 2026\/27/);
  assert.doesNotMatch(html, /<div class="friendly-strip"/);
  assert.doesNotMatch(html, /Risultati e prossime/);
});

test("Anime.js anima la home rispettando Riduci movimento", async () => {
  const html = await read("index.html");
  assert.match(html, /<script defer src="\/assets\/anime\.umd\.min\.js\?v=4\.5\.0" onload="setupIcvAnimations\(\)"><\/script>/);
  assert.match(html, /function setupIcvAnimations\(\)/);
  assert.match(html, /function animateLiveDeskRows\(\)/);
  assert.match(html, /prefers-reduced-motion: reduce/);
  assert.match(html, /setupIcvAnimations\(\);[\s\S]*?setupHomeMotion\(\);/);
  assert.match(html, /box\.innerHTML = rows\.map[\s\S]*?animateLiveDeskRows\(\);/);
  assert.doesNotMatch(html, /https:\/\/cdn[^"']*anime/i);
});

test("la modalita chiara usa una palette leggibile in tutta la home", async () => {
  const html = await read("index.html");
  assert.match(html, /body\.light\{[^}]*--gold-l:#765100[^}]*--t3:rgba\(24,23,19,\.66\)/);
  assert.match(html, /body\.light \.hero h1 span,[^{]+\{color:#efbd52;\}/);
  assert.match(html, /body\.light \.stat-val\{background:linear-gradient\(135deg,#8a6100,#4f3500\)/);
  assert.match(html, /body\.light \.mob-btn\{color:var\(--t3\);\}/);
  assert.match(html, /body\.light \.live-desk-tag\[data-kind="official"\][^{]+\{color:#176b3a/);
});

test("la home apre con fotografie reali dello Stadium su desktop e mobile", async () => {
  const [html, worker] = await Promise.all([read("index.html"), read("sw.js")]);
  for (const marker of [
    "/assets/hero-allianz-user-2026.webp",
    "/assets/hero-allianz-user-mobile-2026.jpg",
    'class="vince-wordmark" aria-label="Il Calcio di Vince"',
    'id="heroAtmosphere"',
    "function setupImmersiveHero()",
    "setupImmersiveHero();",
    "pointer:fine",
  ]) assert.ok(html.includes(marker), `manca ${marker}`);
  assert.match(html, /prefers-reduced-motion: reduce/);
  assert.match(worker, /Cache requested static assets/);
  assert.match(html, /hero-allianz-user-mobile-20261025\.webp/);
  assert.doesNotMatch(html, /hero h1[^}]*background:linear-gradient/);
});

test("la home propone l'installazione PWA senza essere invadente", async () => {
  const [html, manifest, worker] = await Promise.all([
    read("index.html"),
    read("manifest.json"),
    read("sw.js"),
  ]);
  for (const marker of [
    "Porta ICV Scout nella Home",
    "Senza store · sempre con te",
    "function scheduleInstallCard()",
    'matchMedia("(max-width: 768px)").matches',
    "icv_install_prompt_dismissed_v1",
    "installPromptDelay = 7000",
    "installPromptCooldown = 14 * 24 * 60 * 60 * 1000",
    "beforeinstallprompt",
    "display-mode: standalone",
  ]) assert.ok(html.includes(marker), `manca ${marker}`);
  assert.match(html, /onclick="closeInstallCard\(true\)"/);
  assert.match(html, /window\.addEventListener\("load", scheduleInstallCard\)/);
  assert.match(manifest, /"display": "standalone"/);
  for (const asset of ['home-20261025.min.css', 'vince-hero.js']) {
    const url = html.match(/(?:href|src)="(\/assets\/[^"]+\?v=[^"]+)"/g)
      ?.find(attribute => attribute.includes(asset))?.split('"')[1];
    assert.ok(url, `manca la versione di ${asset}`);
    assert.ok(worker.includes("'" + url + "'"), `manca ${url} nella cache`);
  }
});

test("ICV Match Hub gestisce avvicinamento, live e finale senza stampante referto", async () => {
  const [html, api, admin, cron, cronConfig] = await Promise.all([
    read("index.html"),
    read("functions/api/[[path]].js"),
    read("icv_admin.html"),
    read("workers/icv-cron.js"),
    read("wrangler.cron.toml"),
  ]);
  for (const marker of [
    'id="homeMatchHub"',
    '<div class="match-hub-head">',
    "ICV Match Hub",
    "Prossimo incontro",
    "function matchHubPhase",
    "function homeDashboardInterval",
    "cache:\"no-store\"",
    "Forma recente",
    "function renderMatchHub",
    "function normalizeMatchHubRows",
    "function matchHubIsSerieA",
    "var upcoming = live || matches.find",
    'previous.status === "finished" && match.status !== "finished"',
    "function matchHubRecordLabel",
    "function matchHubRomeDayNumber",
    "function renderMatchHubProbable",
    "function renderMatchHubUpcoming",
    "function animateMatchHub",
    "ICV_VERIFIED_MATCH_DATA",
  ]) assert.ok(html.includes(marker), `manca ${marker}`);
  assert.doesNotMatch(html, /Verificato ora|matchHubUpdated/);
  assert.match(html, /id="homeMatchHub"[^>]*data-state="loading"[^>]*aria-busy="true"/);
  assert.match(html, /id="matchHubPrevious" hidden>/);
  assert.match(html, /id="matchHubNextDate">Aggiornamento in corso/);
  assert.match(html, /id="matchHubNextHome">Juventus FC/);
  assert.match(html, /id="matchHubNextAway">Avversario/);
  assert.match(html, /id="matchHubCompetition">Calendario ufficiale/);
  assert.match(html, /id="matchHubVenue"><\/span>/);
  assert.match(html, /id="matchHubCountdown">Attendi/);
  assert.match(html, /id="matchHubCountdownWrap"/);
  assert.match(html, /id="matchHubUpcomingPanel"/);
  assert.match(html, /id="matchHubUpcoming"/);
  assert.match(html, /<h3 id="matchHubUpcomingTitle">Prossime partite<\/h3>/);
  assert.match(html, /Allianz Stadium · Torino/);
  assert.match(html, /Juventus FC",away:"Parma Calcio 1913"/);
  assert.match(html, /Juventus FC",away:"AC Milan"/);
  assert.match(html, /US Sassuolo Calcio",away:"Juventus FC"/);
  assert.match(html, /<h4>Probabile formazione<\/h4>/);
  assert.match(html, /id="matchHubProbableModule">Modulo da confermare/);
  assert.match(html, /id="matchHubLineupCanvas"/);
  assert.match(html, /id="matchHubLineup2d"/);
  assert.match(html, /id="matchHubLineupText"/);
  assert.match(html, /function renderMatchHubProbable\(data, active\)/);
  assert.match(html, /window\.ICV_LINEUP_DATA = safeFormation/);
  assert.match(html, /calendarDays === 1\) return "Domani"/);
  assert.match(html, /timeZone: "Europe\/Rome"/);
  assert.match(html, /\.match-hub-next\{[^}]*align-items:center[^}]*text-align:center/);
  assert.match(html, /\.match-hub-phase\{[^}]*justify-content:center[^}]*text-align:center/);
  assert.match(html, /\.match-hub-meta\{[^}]*justify-content:center/);
  assert.match(html, /data-state="final"\] \.match-hub-vs[^}]*font-size:72px/);
  assert.match(html, /Bremer 22'/);
  assert.doesNotMatch(html, /matchReceipt|receipt-printer|receipt-paper|receiptFeed|replayMatchReceipt|downloadMatchReceipt|shareMatchReceipt/);
  assert.match(html, /function renderMatchHubScorers/);
  assert.doesNotMatch(html, /match\.lineupsText/);
  assert.doesNotMatch(html, /FORMAZIONI UFFICIALI/);
  assert.match(html, /countdownWrap\.hidden = phase === "final" \|\| phase === "post"/);
  assert.doesNotMatch(html, /id="receiptPrinterSource"/);
  assert.doesNotMatch(html, /Marcatori non disponibili dalla fonte/);
  assert.doesNotMatch(html, /Formazioni non pubblicate dalla fonte/);
  assert.match(html, /function matchHubVenue/);
  assert.doesNotMatch(html, /Orario e sede verificati/);
  assert.doesNotMatch(html, /Informazioni verificate/);
  assert.doesNotMatch(html, /matchHubFact/);
  assert.doesNotMatch(html, /var nextSerieA/);
  assert.doesNotMatch(html, /Focus ICV|buildEditorialFocus|homeFocusTitle/);
  assert.match(html, /renderLiveDesk\(data\.live_desk\);[\s\S]*?renderMatchHub\(matches\);/);
  assert.match(html, /icvReducedMotion\(\)[\s\S]*?#homeMatchHub/);
  assert.match(api, /match_reports\?order=match_date\.asc&limit=80/);
  assert.match(api, /matches\?dateFrom=/);
  for (const header of ["X-Unfold-Lineups", "X-Unfold-Bookings", "X-Unfold-Subs", "X-Unfold-Goals"]) {
    assert.ok(api.includes(header), `manca ${header}`);
  }
  assert.match(api, /function matchReportFromFootballData/);
  assert.match(api, /function upsertMatchReport/);
  assert.match(api, /body\.type === "match_override"/);
  assert.match(api, /icv_manual/);
  assert.match(admin, /Salva correzione/);
  assert.match(admin, /id="matchOverrideWorst"/);
  assert.match(admin, /Ripristina fonte/);
  assert.match(cron, /const MATCH_CRON = "\* \* \* \* \*"/);
  assert.match(cron, /\["home", "market", "match", "all"\]\.includes\(job\)/);
  assert.match(cronConfig, /"\* \* \* \* \*"/);

  const { footballDataMatchStatus, matchReportFromFootballData } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  assert.equal(footballDataMatchStatus("TIMED"), "pre_match");
  assert.equal(footballDataMatchStatus("IN_PLAY"), "in_play");
  assert.equal(footballDataMatchStatus("PAUSED"), "halftime");
  assert.equal(footballDataMatchStatus("FINISHED"), "finished");
  const report = matchReportFromFootballData({
    id: 558635,
    utcDate: "2026-08-23T16:30:00Z",
    status: "IN_PLAY",
    matchday: 1,
    competition: { name: "Serie A" },
    homeTeam: { id: 470, name: "Frosinone Calcio" },
    awayTeam: { id: 109, name: "Juventus FC" },
    score: { fullTime: { home: 0, away: 1 } },
    goals: [{ minute: 34, team: { name: "Juventus FC" }, scorer: { name: "Kenan Yildiz" } }],
  }, { sourceUrl: "https://api.football-data.org/v4/teams/109/matches" });
  assert.equal(report.status, "in_play");
  assert.equal(report.title, "Frosinone Calcio 0-1 Juventus FC");
  assert.match(report.summary, /Kenan Yildiz 34'/);
  assert.equal(report.source_payload.icv_meta.provider, "football-data.org");
});

test("Community e API mostrano la prossima partita, non una gara successiva", async () => {
  const [community, api] = await Promise.all([
    read("community.html"),
    read("functions/api/[[path]].js"),
  ]);
  assert.match(community, /function selectCommunityMatch\(rows\)/);
  assert.match(community, /:selectCommunityMatch\(data\.matches\)/);
  assert.match(community, /id:data\.community_key/);
  assert.doesNotMatch(community, /var match=data\.matches&&data\.matches\[0\]/);
  assert.match(api, /const orderedMatches = orderPublicMatches\(matches\)\.slice\(0, 12\)/);

  const { orderPublicMatches } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  const matches = [
    { match_id: "milan", match_date: "2026-09-06T18:45:00Z", status: "pre_match", title: "Verso Juventus-AC Milan" },
    { match_id: "parma", match_date: "2026-08-29T18:45:00Z", status: "pre_match", title: "Verso Juventus-Parma" },
    { match_id: "frosinone", match_date: "2026-08-23T16:30:00Z", status: "pre_match", title: "Verso Frosinone-Juventus" },
    { match_id: "palermo", match_date: "2026-08-11T12:00:00Z", status: "pre_match", title: "Verso Juventus-Palermo" },
  ];
  const ordered = orderPublicMatches(matches, { now: "2026-08-13T12:00:00Z" });
  assert.equal(ordered[0].match_id, "frosinone");
  assert.equal(ordered[1].match_id, "parma");
  assert.equal(ordered[2].match_id, "milan");
  assert.equal(ordered[3].match_id, "palermo");

  const live = orderPublicMatches([
    ...matches,
    { match_id: "live", match_date: "2026-08-13T11:45:00Z", status: "in_play", title: "Juventus in campo" },
  ], { now: "2026-08-13T12:00:00Z" });
  assert.equal(live[0].match_id, "live");
});

test("News e Statistiche scorrono alla sezione richiesta", async () => {
  const html = await read("index.html");
  assert.match(html, /function scrollSectionIntoView\(section, behavior\)/);
  assert.match(html, /scrollSectionIntoView\(el, scrollBehavior \|\| "smooth"\)/);
  assert.match(html, /showSection\(id, button \|\| null, "auto"\)/);
  assert.match(html, /renderHomeLinks\("homeInstagramList"[\s\S]*?alignHashedSection\(\)/);
  assert.doesNotMatch(html, /function showSec\(id,btn\)\{[\s\S]*?window\.scrollTo\(\{top:0/);
});

test("le statistiche mostrano esclusivamente la stagione 2026/27", async () => {
  const html = await read("index.html");
  const section = html.match(/<section class="section" id="statistiche">([\s\S]*?)<\/section>/)?.[1] || "";
  assert.match(section, /Stagione 2026\/27/);
  assert.doesNotMatch(section, /Classifica Serie A|standingsTable/);
  assert.match(section, /Frosinone Calcio vs Juventus/);
  assert.match(section, /0 - 1/);
  assert.doesNotMatch(section, /2025\/26/);
  assert.match(html, /season=" \+ CURRENT_SEASON/);
  assert.match(html, /function isCurrentStandings\(table\)/);
  assert.match(html, /function renderStandingsUnavailable\(\)/);
  assert.doesNotMatch(html, /renderStandings\(ICV_STANDINGS_FALLBACK/);
});

test("gli script delle pagine principali hanno sintassi valida", async () => {
  for (const file of ["index.html", "community.html", "icv_admin.html", "mercato.html", "giocatore.html", "calendario-juventus.html"]) {
    const html = await read(file);
    const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(match => match[1]).filter(Boolean);
    assert.ok(scripts.length, `${file} deve contenere JavaScript inline`);
    for (const script of scripts) new Function(script);
  }
});

test("il calendario Juventus si aggiorna su Apple e Google con i risultati", async () => {
  const [home, page, api, redirects, sitemap, worker] = await Promise.all([
    read("index.html"),
    read("calendario-juventus.html"),
    read("functions/api/[[path]].js"),
    read("_redirects"),
    read("sitemap.xml"),
    read("sw.js"),
  ]);
  assert.match(home, /href=["']\/calendario-juventus["']/);
  assert.match(home, /class="match-hub-calendar-link" href="\/calendario-juventus">Calendario/);
  assert.doesNotMatch(home, /class="match-banner"/);
  assert.doesNotMatch(home, /Aggiungi al calendario/);
  for (const marker of ["Apple Calendar", "Google Calendar", "/api/juventus/calendar.ics", ">38<", "Europa League", "europaPreview", "Calendario ufficiale", "Europe/Rome"]) {
    assert.ok(page.includes(marker), `manca ${marker}`);
  }
  for (const removed of ["Come funziona", "Orari aggiornati", "Risultati automatici", "Promemoria incluso"]) {
    assert.ok(!page.includes(removed), `va rimosso ${removed}`);
  }
  assert.match(page, /data-calendar-filter="europa"/);
  assert.match(page, /body\.light\{--bg:#f5f5f2/);
  assert.match(page, /localStorage\.getItem\('icv-theme'\)/);
  assert.match(page, /section-pages\.js\?v=20261004-2/);
  assert.match(page, /id="pageTheme"/);
  assert.match(page, /aria-label="Cambia tema"/);
  assert.match(page, /body\.light h1\{background:linear-gradient\(135deg,#181713/);
  assert.doesNotMatch(page, /orari in attesa UEFA|non sono ancora abbinate|Finestre della fase campionato/);
  for (const marker of ['path === "juventus/calendar.ics"', "JUVENTUS_SERIE_A_2026_27", "Risultato finale:", "LAST-MODIFIED", "SEQUENCE:"]) {
    assert.ok(api.includes(marker), `manca ${marker}`);
  }
  assert.doesNotMatch(page, /api\/football-data\/teams\/109\/matches/);
  assert.match(redirects, /^\/calendario-juventus\.html \/calendario-juventus 301$/m);
  assert.doesNotMatch(redirects, /^\/mercato \/calendario-juventus 301$/m);
  assert.match(redirects, /^\/mercato\.html \/mercato 301$/m);
  assert.match(sitemap, /https:\/\/ilcalciodivince\.com\/calendario-juventus/);
  assert.match(sitemap, /https:\/\/ilcalciodivince\.com\/mercato/);
  assert.match(worker, /\/calendario-juventus\.html/);
  assert.doesNotMatch(worker, /\/mercato\.html/);
  assert.doesNotMatch(home, /location\.href=["']\/mercato|>Mercato<\/button>/);
  assert.match(home, /location\.href='\/calendario-juventus'">Calendario/);

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ matches: [
    {
      id: 2601,
      utcDate: "2026-08-23T16:30:00Z",
      lastUpdated: "2026-08-24T08:00:00Z",
      status: "FINISHED",
      matchday: 1,
      homeTeam: { name: "Frosinone Calcio" },
      awayTeam: { name: "Juventus FC" },
      score: { fullTime: { home: 0, away: 2 } },
    },
    {
      id: 2602,
      utcDate: "2026-08-29T18:45:00Z",
      lastUpdated: "2026-06-24T08:00:00Z",
      status: "SCHEDULED",
      matchday: 2,
      homeTeam: { name: "Inter" },
      awayTeam: { name: "Juventus" },
      score: { fullTime: { home: null, away: null } },
    },
    {
      id: 2701, utcDate:'2026-09-17T19:00:00Z', lastUpdated:'2026-08-29T19:00:00Z',
      status:'SCHEDULED', matchday:1, competition:{code:'EL'},
      homeTeam:{name:'Juventus FC'}, awayTeam:{name:'N.E.C.'},
      score:{fullTime:{home:null,away:null}},
    },
  ] }), { status: 200, headers: { "Content-Type": "application/json" } });
  try {
    const { onRequest } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
    const response = await onRequest({
      request: new Request("https://ilcalciodivince.com/api/juventus/calendar.ics"),
      env: { FOOTBALL_DATA_KEY: "test" },
    });
    const calendar = await response.text();
    const unfoldedCalendar = calendar.replace(/\r\n /g, "");
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/calendar/);
    assert.equal((unfoldedCalendar.match(/BEGIN:VEVENT/g) || []).length, 47);
    assert.match(unfoldedCalendar, /UID:juventus-coppa-italia-2026-27-ottavi@ilcalciodivince\.com/);
    assert.match(unfoldedCalendar, /UID:juventus-serie-a-2026-27-g1@ilcalciodivince\.com/);
    assert.match(unfoldedCalendar, /SUMMARY:Juventus: Frosinone 0-2 Juventus/);
    assert.match(unfoldedCalendar, /Risultato finale: Frosinone 0-2 Juventus/);
    assert.match(unfoldedCalendar, /SUMMARY:Serie A: Juventus - Parma/);
    const secondRound = unfoldedCalendar.match(/UID:juventus-serie-a-2026-27-g2@[\s\S]*?END:VEVENT/)[0];
    assert.doesNotMatch(secondRound, /Inter - Juventus/);
    assert.match(unfoldedCalendar, /SUMMARY:Serie A: Juventus - Frosinone/);
    const europeanFirstRound = unfoldedCalendar.match(/UID:juventus-europa-league-2026-27-g1@[\s\S]*?END:VEVENT/)[0];
    assert.match(europeanFirstRound, /LAST-MODIFIED:20260829T190000Z/);

    const fallbackResponse = await onRequest({
      request: new Request("https://ilcalciodivince.com/api/juventus/calendar.ics"),
      env: {},
    });
    const fallbackCalendar = (await fallbackResponse.text()).replace(/\r\n /g, "");
    assert.equal(fallbackResponse.status, 200);
    assert.equal((fallbackCalendar.match(/BEGIN:VEVENT/g) || []).length, 47);
    const europeanEvents = [...fallbackCalendar.matchAll(/BEGIN:VEVENT\r\n([\s\S]*?)END:VEVENT/g)]
      .map(match => match[1]).filter(event => event.includes('CATEGORIES:Europa League,Juventus'));
    assert.equal(europeanEvents.length, 8);
    const expected = [
      ['20260917T190000Z', '17/09/2026, 21:00', 'Juventus - NEC Nijmegen'],
      ['20261015T190000Z', '15/10/2026, 21:00', 'Celta Vigo - Juventus'],
      ['20261022T164500Z', '22/10/2026, 18:45', 'Juventus - Rennes'],
      ['20261105T200000Z', '05/11/2026, 21:00', 'AZ Alkmaar - Juventus'],
      ['20261126T200000Z', '26/11/2026, 21:00', 'Juventus - Omonia Nicosia'],
      ['20261210T174500Z', '10/12/2026, 18:45', 'Hapoel Beer-Sheva - Juventus'],
      ['20270121T174500Z', '21/01/2027, 18:45', 'Ferencvárosi - Juventus'],
      ['20270128T200000Z', '28/01/2027, 21:00', 'Juventus - Real Sociedad'],
    ];
    const homeSource = home.slice(home.indexOf('var ICV_MATCH_FALLBACKS ='), home.indexOf('var ICV_VERIFIED_MATCH_DATA ='));
    const homeEurope = new Function(homeSource + ';return ICV_MATCH_FALLBACKS.filter(match => match.competition === "Europa League")')();
    assert.equal(homeEurope.length, 8);
    europeanEvents.forEach((event, index) => {
      const [utc, local, teams] = expected[index];
      assert.ok(event.includes('DTSTART:' + utc));
      const final = {4:'Juventus 4-1 Omonia Nicosia',5:'Hapoel Beer-Sheva 1-5 Juventus'}[index];
      assert.ok(event.includes(final ? 'SUMMARY:Juventus: ' + final : 'SUMMARY:Europa League: ' + teams));
      assert.ok(event.includes(`UID:juventus-europa-league-2026-27-g${index + 1}@`));
      assert.ok(event.includes('TRIGGER:-PT30M'));
      assert.ok(!event.includes('VALUE=DATE'));
      assert.equal(new Intl.DateTimeFormat('it-IT', {timeZone:'Europe/Rome', day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'}).format(new Date(homeEurope[index].date)), local);
      assert.equal(homeEurope[index].home + ' - ' + homeEurope[index].away, teams);
    });
    const nextTitle = {textContent:''};
    const nextCopy = {detail:null,appendChild(detail){this.detail=detail}};
    const nextMatch = {busy:'true',querySelector(selector){return selector==='strong'?nextTitle:selector==='.next-match-copy'?nextCopy:selector==='.next-match-actions'?{prepend(){}}:null},setAttribute(name,value){if(name==='aria-busy')this.busy=value}};
    const previews = {matchPreview:{innerHTML:''}, europaPreview:{innerHTML:''}, allPreview:{innerHTML:''},coppaPreview:{innerHTML:''},calendarPeriod:{value:'all'},calendarVenue:{value:'all'},calendarOpponent:{value:''},calendarRetry:{hidden:true},calendarResults:{textContent:''},nextMatch};
    const renderSource = page.slice(page.indexOf('let calendarEvents ='), page.indexOf("['calendarPeriod','calendarVenue']"));
    const previewSource = renderSource + page.slice(page.indexOf('function escapeHtml('), page.lastIndexOf('loadPreview();'));
    class PreviewDate extends Date {
      constructor(value) { super(arguments.length ? value : '2026-09-18T12:00:00Z'); }
      static now() { return Date.parse('2026-09-18T12:00:00Z'); }
    }
    await new Function('document', 'fetch', 'calendarPath', 'Date', previewSource + '; return loadPreview();')(
      {getElementById:id => previews[id],createElement:()=>({className:'',textContent:'',remove(){}})},
      async () => new Response(fallbackCalendar),
      '/api/juventus/calendar.ics',
      PreviewDate,
    );
    assert.equal((previews.europaPreview.innerHTML.match(/<article/g) || []).length, 8);
    assert.equal(nextTitle.textContent, 'Juventus - Atalanta');
    assert.match(nextCopy.detail.textContent, /Serie A · domenica 20 settembre/);
    assert.equal(nextMatch.busy, 'false');
    assert.match(previews.europaPreview.innerHTML, /1ª giornata[\s\S]*8ª giornata/);
    assert.doesNotMatch(previews.europaPreview.innerHTML, /Serie A|orario da confermare/);
    assert.doesNotMatch(previews.matchPreview.innerHTML, /NEC Nijmegen|Rennes/);
    assert.match(previews.allPreview.innerHTML, /Sassuolo - Juventus[\s\S]*Juventus - NEC Nijmegen[\s\S]*Juventus - Atalanta/);
    assert.match(previews.allPreview.innerHTML, /Prossima partita/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("i collegamenti intelligenti uniscono giocatori, news, mercato e Community", async () => {
  const [page, market, community, home, redirects] = await Promise.all([
    read("giocatore.html"),
    read("mercato.html"),
    read("community.html"),
    read("index.html"),
    read("_redirects"),
  ]);
  for (const marker of ["ICV Player Hub", "Ultime notizie", "Mercato Board", "Discussioni"]) {
    assert.ok(page.includes(marker), `manca ${marker}`);
  }
  assert.ok(market.includes("/giocatore?slug="));
  assert.ok(community.includes("loadPlayerEntities"));
  assert.ok(community.includes("player-mention"));
  assert.ok(home.includes("related_players"));
  assert.ok(!redirects.includes("/giocatori/*"));

  const { playerEntitySlug, playerEntityMatches, buildPlayerIndex } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  assert.equal(playerEntitySlug("Dušan Vlahović"), "dusan-vlahovic");
  const index = buildPlayerIndex([{ player_name: "Kolo Muani", updated_at: "2026-07-20T12:00:00Z" }], [
    { title: "La Juventus torna su Randal Kolo Muani", body: "" },
  ]);
  assert.equal(index[0].news_count, 1);
  assert.equal(playerEntityMatches("Discussione su Muani", index[0]), true);
});

test("Mercato Radar seleziona e divide le trattative raccolte", async () => {
  const [page, api] = await Promise.all([
    read("mercato.html"),
    read("functions/api/[[path]].js"),
  ]);
  for (const marker of ["Mercato Radar", "Operazioni chiuse", "Radar acquisti", "Radar cessioni", "marketSectionHtml", "deal-card", "Fase avanzata"]) {
    assert.ok(page.includes(marker), `manca ${marker}`);
  }
  assert.ok(!page.includes("Selezione automatica controllata"));
  assert.ok(!page.includes("Mostriamo solo operazioni recenti"));
  for (const marker of ["marketDealMetadata", "deal_stage", "confidence", "marketStageRank"]) {
    assert.ok(api.includes(marker), `manca ${marker}`);
  }

  const { marketDealMetadata } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  assert.deepEqual(marketDealMetadata({
    player_name: "Vicario",
    note: "Juventus, per la porta risalgono le quotazioni di Vicario",
    reliability: "trusted",
    source_name: "Gianluca Di Marzio",
  }), { direction: "incoming", deal_stage: "interest", confidence: "medium", source_count: 1 });
  assert.equal(marketDealMetadata({
    player_name: "Muharemovic",
    note: "Muharemovic va al Leeds e porta una plusvalenza",
    reliability: "trusted",
    source_name: "La Gazzetta dello Sport",
  }).direction, "outgoing");
  assert.equal(marketDealMetadata({
    player_name: "Openda",
    note: "Juventus, Loïs Openda verso il Lione: da definire gli ultimi dettagli economici",
    reliability: "trusted",
    source_name: "Google News mercato",
  }).direction, "outgoing");
  assert.equal(marketDealMetadata({
    player_name: "Joao Mario",
    note: "Di Marzio: Joao Mario, offerta presentata alla Juve. Ecco quando si chiude",
    reliability: "trusted",
    source_name: "Di Marzio Juventus",
  }).direction, "outgoing");
  assert.equal(marketDealMetadata({
    player_name: "Kolo Muani",
    note: "La Juventus presenta una nuova offerta al PSG per Kolo Muani",
    reliability: "trusted",
    source_name: "Sky Sport",
  }).direction, "incoming");
  assert.equal(marketDealMetadata({
    player_name: "Kolo Muani",
    note: "Tre possibili alternative a Kolo Muani",
    reliability: "trusted",
    source_name: "Sky Sport, Gianluca Di Marzio",
  }).direction, "scenario");

  const { marketTopicName, isIgnoredMarketSignal } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  assert.equal(marketTopicName({
    player_name: "Fiorentina",
    note: "La Fiorentina insiste per Joao Mario: ecco quanto chiede la Juventus",
  }), "Joao Mario");
  assert.equal(marketTopicName({
    player_name: "Romano",
    note: "Romano: Per Alajbegovic si è mosso il Chelsea, ma Napoli e Juve hanno telefonato",
  }), "Alajbegovic");
  assert.equal(isIgnoredMarketSignal({ player_name: "Pagina", note: "Pagina 1 articolo" }), true);
  assert.equal(isIgnoredMarketSignal({ player_name: "Punto mercato", note: "Riepilogo generico" }), true);
  for (const row of [
    { player_name: "L'ultima", note: "L'ultima gara ufficiale fra Juventus e Palermo", reliability: "official" },
    { player_name: "Domenica", note: "Di Marzio: Domenica le visite mediche di Lucumi con la Juventus" },
    { player_name: "Nodo", note: "Nodo Di Gregorio, oltre i sondaggi il nulla" },
    { player_name: "Colpo Juve", note: "Colpo Juve, preso Lucumi dal Bologna" },
    { player_name: "Real Madrid", note: "La Juve cerca un portiere: spunta un nome dal Real Madrid" },
  ]) assert.notEqual(marketTopicName(row), row.player_name);
});

test("mercato: i titoli introduttivi non diventano nomi di giocatori", async () => {
  const { marketTopicName, aggregateMarketItems } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  const headline = "Quanto guadagna Donnarumma al Manchester City: ingaggio e dettagli del contratto, Juventus e Inter alla finestra";
  assert.equal(marketTopicName({ player_name: "Quanto Quanto", note: headline }), "Donnarumma");
  assert.equal(marketTopicName({ player_name: "Quanto", note: headline }), "Donnarumma");
  assert.equal(marketTopicName({ player_name: "Quanto Quanto", note: "Dettagli del contratto" }), "Mercato Juve");
  assert.equal(marketTopicName({ player_name: "Ecco", note: "La Juventus ci proverà per Kayode, obiettivo per il 2027" }), "Kayode");
  assert.equal(marketTopicName({ player_name: "Ufficiale", note: "Neto è un nuovo giocatore della Juventus" }), "Neto");
  const corrected = aggregateMarketItems([{ player_name: "Quanto Quanto", note: headline, updated_at: new Date().toISOString(), source_name: "Sky Sport", reliability: "trusted" }]);
  assert.equal(corrected[0].player_name, "Donnarumma");
  assert.equal(corrected[0].player_slug, "donnarumma");
});

test("la Community espone le funzioni finali di lancio", async () => {
  const html = await read("community.html");
  for (const marker of [
    "openNotification(",
    "handleMentionInput",
    "deleteAccountForm",
    "/regolamento-community",
    "/privacy",
    "prefers-reduced-motion",
    "aria-live=\"polite\"",
  ]) assert.ok(html.includes(marker), `manca ${marker}`);
});

test("la Community espone discovery, sondaggi e conversazioni evolute", async () => {
  const html = await read("community.html");
  for (const marker of [
    'data-category="following"',
    "togglePollEditor",
    "toggleRepost",
    "startQuote",
    "openTopic",
    "function timeUntil",
    "openPostPermalink",
    "openCommunitySettings",
    "Nota ICV",
  ]) assert.ok(html.includes(marker), `manca ${marker}`);
});

test("l'API supporta feed seguiti, sondaggi, repost e preferenze", async () => {
  const api = await read("functions/api/[[path]].js");
  for (const marker of [
    'scope === "following"',
    "normalizeCommunityPoll",
    "communityPollSummary",
    'route === "preferences"',
    'route === "muted-words"',
    "/community_reposts",
    "/community_context_notes",
    "newsNotes",
  ]) assert.ok(api.includes(marker), `manca ${marker}`);
});

test("la migrazione social crea tabelle e colonne necessarie", async () => {
  const sql = await read("supabase/migrations/20260713170000_community_social_features.sql");
  for (const marker of [
    "quote_post_id",
    "community_poll_votes",
    "community_reposts",
    "community_notification_preferences",
    "community_muted_words",
    "community_context_notes",
  ]) assert.ok(sql.includes(marker), `manca ${marker}`);
});

test("l'API protegge cancellazione account e deep link", async () => {
  const api = await read("functions/api/[[path]].js");
  assert.match(api, /route === "me" && method === "DELETE"/);
  assert.match(api, /confirmation \|\| ""\)\.toUpperCase\(\) !== "ELIMINA"/);
  assert.match(api, /\/auth\/v1\/admin\/users\//);
  assert.match(api, /async function communitySinglePost/);
  assert.match(api, /async function communitySingleNews/);
  assert.match(api, /COMMUNITY_BLOCKED_LANGUAGE/);
});

test("il feed Community espone gli errori principali e conferma le pubblicazioni", async () => {
  const [api, html] = await Promise.all([
    read("functions/api/[[path]].js"),
    read("community.html"),
  ]);
  assert.match(api, /let posts = await sb\(env, "\/community_posts\?status=eq\.published"/);
  assert.match(api, /const rows = await sb\(env, "\/community_posts\?id=eq\." \+ encodeURIComponent\(postId\)/);
  assert.doesNotMatch(api, /let posts = await safeAdminRead\([\s\S]{0,160}community_posts\?status=eq\.published/);
  assert.match(html, /Post pubblicato\. Ricarica la pagina per vederlo nel feed\./);
  assert.match(html, /onclick='loadFeed\(\)'>Riprova/);
  assert.match(html, /raw=await response\.text\(\)/);
});

test("privacy, regolamento e sitemap sono pubblicabili", async () => {
  const [privacy, cookies, rules, sitemap, redirects] = await Promise.all([
    read("privacy.html"), read("cookie-policy.html"), read("regolamento-community.html"), read("sitemap.xml"), read("_redirects"),
  ]);
  assert.match(privacy, /cancellare definitivamente account e dati/i);
  assert.match(privacy, /Supabase/);
  assert.match(cookies, /Statistiche ICV/);
  assert.match(cookies, /data-privacy-settings/);
  assert.match(rules, /Moderazione/);
  assert.match(sitemap, /<loc>https:\/\/ilcalciodivince\.com\/privacy<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/ilcalciodivince\.com\/cookie-policy<\/loc>/);
  assert.match(redirects, /\/cookie-policy\.html \/cookie-policy 301/);
  assert.match(redirects, /\/regolamento-community\.html \/regolamento-community 301/);
});

test("la cancellazione rimuove file Storage e utente Auth", async () => {
  const api = await read("functions/api/[[path]].js");
  assert.match(api, /communityStoragePath/);
  assert.match(api, /storage\/v1\/object\/" \+ COMMUNITY_BUCKET/);
  assert.match(api, /prefixes: \[\.\.\.new Set\(storagePaths\)\]/);
});

test("le librerie Community sono locali e non bloccano il parsing", async () => {
  const html = await read("community.html");
  assert.match(html, /<script defer src="\/assets\/supabase\.min\.js/);
  assert.match(html, /<script defer src="\/assets\/lucide\.min\.js/);
  assert.doesNotMatch(html, /cdn\.jsdelivr|unpkg\.com/);
  assert.match(html, /window\.addEventListener\("DOMContentLoaded",init\)/);
});

test("l'autenticazione torna sempre alla Community pubblica", async () => {
  const html = await read("community.html");
  assert.match(html, /function authRedirectUrl\(\)/);
  assert.match(html, /https:\/\/ilcalciodivince\.com\/community/);
  assert.match(html, /emailRedirectTo:authRedirectUrl\(\)/);
  assert.match(html, /redirectTo:authRedirectUrl\(\)/);
  assert.doesNotMatch(html, /redirectTo:location\.origin\+"\/community"/);
});

test("la Community completa feed, profili, notifiche e Match Room", async () => {
  const [html, api, admin, migration, redirects] = await Promise.all([
    read("community.html"),
    read("functions/api/[[path]].js"),
    read("icv_admin.html"),
    read("supabase/migrations/20260713210000_community_completion.sql"),
    read("_redirects"),
  ]);
  for (const marker of ["feedPostHtml", "renderProfileTab", "loadNotifications", "openPostDetail", "openMatchRoom"]) assert.ok(html.includes(marker), `manca ${marker}`);
  for (const marker of ["reposted_by", "assertCommunityUniqueContent", 'route === "match-room"', "notificationReadMatch"]) assert.ok(api.includes(marker), `manca ${marker}`);
  assert.match(admin, /Pubblica Nota ICV/);
  assert.match(migration, /community_match_messages/);
  assert.match(redirects, /\/community\/post\/\* \/community 200/);
});

test("il feed Community non dipende dalla relazione self-reference dei post citati", async () => {
  const api = await read("functions/api/[[path]].js");
  assert.match(api, /function communityPostSelect\(\)/);
  assert.match(api, /async function attachQuotedCommunityPosts\(env, posts\)/);
  assert.doesNotMatch(api, /quoted_post:community_posts!community_posts_quote_post_id_fkey/);
});

test("Turnstile protegge tutti i flussi pubblici di scrittura", async () => {
  const [community, quiz, agenda, helper] = await Promise.all([
    read("community.html"), read("quiz.html"), read("agenda.html"), read("assets/turnstile.js"),
  ]);
  for (const action of ["community_post", "community_comment", "match_room", "community_report"]) {
    assert.ok(community.includes(`ICVTurnstile.verify("${action}")`), `manca ${action}`);
  }
  assert.match(quiz, /ICVTurnstile\.verify\("quiz_result"\)/);
  assert.match(agenda, /ICVTurnstile\.verify\('newsletter_subscribe'\)/);
  assert.match(helper, /data-action="turnstile-spin-v1"/);
  assert.match(helper, /result\.success !== true/);
});


test("i segnalibri includono post e notizie ufficiali", async () => {
  const [html, api, migration] = await Promise.all([
    read("community.html"),
    read("functions/api/[[path]].js"),
    read("supabase/migrations/20260714190000_community_news_bookmarks.sql"),
  ]);
  assert.match(html, /aria-label='Salva notizia'/);
  assert.match(html, /openSavedNews/);
  assert.match(api, /newsSaveMatch/);
  assert.match(api, /news:news!community_saves_news_id_fkey/);
  assert.match(migration, /community_saves_news_user_unique/);
});

test("ICV Analytics raccoglie dati anonimi e li mostra nell'admin", async () => {
  const [tracker, api, admin, migration] = await Promise.all([
    read("assets/analytics.js"),
    read("functions/api/[[path]].js"),
    read("icv_admin.html"),
    read("supabase/migrations/20260715150000_icv_analytics.sql"),
  ]);
  assert.match(tracker, /sessionStorage/);
  assert.match(tracker, /icv_privacy_preferences/);
  assert.match(tracker, /isAnalyticsEnabled/);
  assert.match(tracker, /navigator\.doNotTrack/);
  assert.match(tracker, /icv_internal_traffic/);
  assert.match(tracker, /isInternalTraffic\(\)/);
  assert.match(admin, /markInternalTraffic/);
  assert.match(api, /path === "analytics"/);
  assert.match(api, /path === "admin\/analytics"/);
  assert.match(api, /analyticsSummary/);
  assert.match(admin, /ICV Analytics/);
  assert.match(admin, /loadAnalytics/);
  assert.match(migration, /create table if not exists public\.analytics_events/);
  assert.match(migration, /enable row level security/);
});

test("le notifiche sono paginate e i rate limit spiegano quando riprovare", async () => {
  const [html, api] = await Promise.all([
    read("community.html"),
    read("functions/api/[[path]].js"),
  ]);
  for (const marker of ["notificationCursor", "loadMoreNotifications", "maybeLoadMoreNotifications", "notificationGroupLabel", "notificationBadgeMobile"]) {
    assert.ok(html.includes(marker), `manca ${marker}`);
  }
  assert.match(api, /url\.searchParams\.get\("before"\)/);
  assert.match(api, /next_cursor/);
  assert.match(api, /retry_after_seconds/);
  assert.match(api, /"Retry-After"/);
  assert.match(api, /code: "RATE_LIMIT"/);
  assert.match(html, /registerRateLimit/);
  assert.match(html, /rateLimitNotice/);
});

test("le notizie ufficiali Juventus usano anche una fonte diretta", async () => {
  const api = await read("functions/api/[[path]].js");
  assert.match(api, /name: "Juventus\.com diretto"/);
  assert.match(api, /url: "https:\/\/www\.juventus\.com\/it\/"/);
  assert.match(api, /isJuventusOfficialHomepage/);
  assert.match(api, /parseJuventusOfficialPage/);
  assert.match(api, /normalizeJuventusArticleUrl/);
  assert.match(api, /shouldAutoPublishCandidate/);

  const { parseJuventusOfficialPage } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  const fixture = `<script type="application/ld&#x2B;json">{"@type":"ItemList","itemListElement":[{"url":"https://www.juventus.com/it/it/news/articoli/amichevole-basilea-juventus","name":"Basilea-Juventus | Le scelte degli allenatori"},{"url":"https://www.juventus.com/it/it/biglietti/partita","name":"Biglietti"}]}</script>`;
  assert.deepEqual(parseJuventusOfficialPage(fixture), [{
    title: "Basilea-Juventus | Le scelte degli allenatori",
    link: "https://www.juventus.com/it/news/articoli/amichevole-basilea-juventus",
    description: "Basilea-Juventus | Le scelte degli allenatori",
    pubDate: "",
    source: "Juventus.com",
  }]);
});

test("gli aggiornamenti news ripiegano sulle priorita compatibili", async () => {
  const api = await read("functions/api/[[path]].js");
  assert.match(api, /async function patchNewsRow/);
  assert.match(api, /compatNewsUpdatePayload\(patch\)/);
  assert.match(api, /compatible\.urgency === "breaking" \|\| compatible\.urgency === "rumor"/);
});

test("la sezione News viene popolata anche aprendo direttamente il deep link", async () => {
  const html = await read("index.html");
  assert.match(html, /fetch\("\/api\/public\/news\?limit=10"\)/);
  assert.match(html, /loadHomeGraphics\(\);\s*loadAndRenderNews\(\);/);
  assert.match(html, /grid\.dataset\.loading === "true"/);
});

test("il Live Desk unifica automaticamente news, mercato e Match Center", async () => {
  const [home, admin, api] = await Promise.all([
    read("index.html"), read("icv_admin.html"), read("functions/api/[[path]].js"),
  ]);
  assert.match(home, /id="homeLiveDesk"/);
  assert.match(home, /function renderLiveDesk/);
  assert.match(admin, /data-tab="live"/);
  assert.match(admin, /function renderLiveDesk/);
  assert.match(api, /live_desk: buildLiveDeskEntries/);

  const { buildLiveDeskEntries } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  const now = new Date().toISOString();
  const rows = buildLiveDeskEntries({
    news: [{ id: 1, title: "Ufficiale | Nuovo giocatore della Juventus", source: "Juventus.com", reliability: "official", visible: true, created_at: now }],
    market: [{ id: 2, player_name: "Mario Rossi", note: "Contatti avviati per Mario Rossi", source_name: "Sky Sport", reliability: "trusted", updated_at: now }],
    matches: [{ id: 3, title: "Basilea-Juventus 0-0", status: "finished", summary: "Finale", competition: "Amichevole", updated_at: now }],
  });
  assert.deepEqual(rows.map(row => row.kind).sort(), ["market", "match", "official"]);
  assert.equal(rows.find(row => row.kind === "official").label, "Ufficiale");

  const officialNames = ["Celik", "Rossi", "Bianchi", "Verdi", "Neri"];
  const marketNames = ["Obiettivo Alfa", "Obiettivo Beta"];
  const matchNames = ["Basilea", "Liegi", "Nizza"];
  const balancedRows = buildLiveDeskEntries({
    news: officialNames.map((name, index) => ({
      id: `official-${index}`,
      title: `Ufficiale | ${name} firma con la Juventus`,
      source: "Juventus.com",
      reliability: "official",
      visible: true,
      created_at: new Date(Date.now() - index * 1000).toISOString(),
    })),
    market: marketNames.map((name, index) => ({
      id: `market-${index}`,
      player_name: name,
      note: `Contatti avviati per ${name}`,
      source_name: "Sky Sport",
      reliability: "trusted",
      updated_at: new Date(Date.now() - (index + 10) * 1000).toISOString(),
    })),
    matches: matchNames.map((name, index) => ({
      id: `match-${index}`,
      title: `Juventus-${name}`,
      status: "finished",
      summary: "Finale",
      competition: "Amichevole",
      updated_at: new Date(Date.now() - (index + 5) * 1000).toISOString(),
    })),
  }, 6);
  const kindCounts = balancedRows.reduce((counts, row) => ({
    ...counts,
    [row.kind]: (counts[row.kind] || 0) + 1,
  }), {});
  assert.equal(balancedRows.length, 6);
  assert.ok(kindCounts.official <= 2);
  assert.ok(kindCounts.match <= 2);
  assert.ok(kindCounts.market >= 1);
});

test("Fetch News mostra cosa ha trovato e usa una fonte Juventus aggiornata", async () => {
  const [admin, api] = await Promise.all([
    read("icv_admin.html"),
    read("functions/api/[[path]].js"),
  ]);
  assert.match(api, /name: "JuventusNews24"/);
  assert.match(api, /url: "https:\/\/www\.juventusnews24\.com\/feed\/"/);
  assert.match(api, /reliability: "aggregator"/);
  assert.match(api, /discoveries/);
  assert.match(api, /addFetchDiscovery/);
  assert.match(admin, /id="fetchResults"/);
  assert.match(admin, /function renderFetchResults/);
  assert.match(admin, /Gia pubblicata/);
  assert.match(admin, /state\.latestFetch = res/);
});

test("le fonti Google News recuperano dai 503 con retry e fallback RSS", async () => {
  const { fetchSourceItems, fetchHeadersForUrl, googleNewsFallbackUrl } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  const googleUrl = "https://news.google.com/rss/search?q=Juventus%20calciomercato&hl=it&gl=IT&ceid=IT:it";
  const fallbackUrl = googleNewsFallbackUrl(googleUrl);
  assert.match(fallbackUrl, /^https:\/\/www\.bing\.com\/news\/search\?/);
  assert.equal(new URL(fallbackUrl).searchParams.get("q"), "Juventus calciomercato");
  assert.equal(new URL(fallbackUrl).searchParams.get("format"), "rss");
  assert.match(fetchHeadersForUrl(googleUrl).Accept, /application\/rss\+xml/);

  const originalFetch = globalThis.fetch;
  const requested = [];
  globalThis.fetch = async url => {
    requested.push(String(url));
    if (String(url).startsWith("https://news.google.com/")) return new Response("", { status: 503 });
    return new Response(`<?xml version="1.0"?><rss><channel><item><title>Juventus, nuova offerta per il mercato</title><link>https://example.com/news</link><description>Ultime sul calciomercato Juventus</description></item></channel></rss>`, { status: 200 });
  };
  try {
    const items = await fetchSourceItems({ name: "Google News mercato", url: googleUrl, category: "calciomercato" });
    assert.equal(requested.filter(url => url.startsWith("https://news.google.com/")).length, 3);
    assert.ok(requested.some(url => url.startsWith("https://www.bing.com/news/search")));
    assert.equal(items[0].title, "Juventus, nuova offerta per il mercato");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("la sezione Mondiali conclusa non compare piu nel sito pubblico", async () => {
  const [home, mercato, grafiche, quiz, sitemap, redirects, worker] = await Promise.all([
    read("index.html"),
    read("mercato.html"),
    read("grafiche.html"),
    read("quiz.html"),
    read("sitemap.xml"),
    read("_redirects"),
    read("sw.js"),
  ]);
  for (const page of [home, mercato, grafiche, quiz]) {
    assert.doesNotMatch(page, /href=["']\/mondiali|location\.href=["']\/mondiali/);
  }
  assert.doesNotMatch(sitemap, /\/mondiali|\/agenda/);
  assert.match(redirects, /^\/mondiali \/ 301$/m);
  assert.match(redirects, /^\/agenda \/ 301$/m);
  assert.doesNotMatch(worker, /mondiali\.html|mondiali\.js|agenda\.html/);
});

test("la rifinitura segmenta notifiche, spiega le fonti e monitora le automazioni", async () => {
  const [community, admin, api] = await Promise.all([
    read("community.html"),
    read("icv_admin.html"),
    read("functions/api/[[path]].js"),
  ]);
  for (const marker of ["Interazioni", "Aggiornamenti ICV", "icv_notification_filter", "notificationTypeMeta"]) {
    assert.ok(community.includes(marker), `manca ${marker}`);
  }
  for (const marker of ["Salute Automazioni", "reliability-guide", "updateContentFilters", "renderAutomationMonitor"]) {
    assert.ok(admin.includes(marker), `manca ${marker}`);
  }
  assert.match(api, /type=in\.\(comment,reply,like,repost,quote,follow\)/);
  assert.match(api, /automation_monitor: buildAutomationMonitor/);

  const { buildAutomationMonitor } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  const monitor = buildAutomationMonitor([
    { id: 1, type: "news", status: "ok", created_at: "2026-07-20T11:00:00Z", payload: { sources_report: [{ source: "Juventus.com", scanned: 5, relevant: 3, warning: "Risposta lenta" }] } },
    { id: 2, type: "market", status: "error", created_at: "2026-07-20T10:30:00Z", payload: { ok: false, error: "Fonte non disponibile" } },
    { id: 3, type: "home_autopilot", status: "ok", created_at: "2026-07-20T02:00:00Z", payload: { ok: true } },
  ], { now: "2026-07-20T12:00:00Z", cadences: { home_autopilot: 2 } });
  assert.equal(monitor.jobs.find(job => job.key === "news").status, "degraded");
  assert.equal(monitor.jobs.find(job => job.key === "market").status, "error");
  assert.equal(monitor.jobs.find(job => job.key === "home_autopilot").status, "delayed");
  assert.equal(monitor.sources[0].status, "degraded");
});

test("l'import Instagram spiega gli errori Meta e registra i fallimenti", async () => {
  const [admin, api] = await Promise.all([
    read("icv_admin.html"),
    read("functions/api/[[path]].js"),
  ]);
  const { instagramFailureDetails } = await import(new URL("../functions/api/[[path]].js", import.meta.url));

  const expired = instagramFailureDetails(400, {
    error: { message: "Error validating access token: Session has expired", type: "OAuthException", code: 190, error_subcode: 463 },
  });
  assert.equal(expired.details.action, "refresh_token");
  assert.match(expired.message, /Token Instagram scaduto o revocato/);
  assert.equal(expired.details.provider_code, 190);
  assert.doesNotMatch(expired.message, /EA[A-Za-z0-9]+/);

  const rateLimited = instagramFailureDetails(429, { error: { message: "Application request limit reached", code: 4 } });
  assert.equal(rateLimited.details.action, "retry_later");
  assert.match(rateLimited.message, /temporaneamente limitato/);

  assert.match(api, /logRun\(env, "instagram_import", automationFailure/);
  assert.match(api, /social_drafts\?platform=eq\.instagram&visible=eq\.true&post_url=not\.is\.null&order=published_at\.desc\.nullslast,created_at\.desc&limit=12/);
  assert.match(admin, /Token Instagram scaduto o revocato/);
  assert.match(admin, /contenuti controllati/);
});

test("il router traduce gli errori asincroni delle automazioni in risposte JSON", async () => {
  const api = await read("functions/api/[[path]].js");
  assert.match(api, /path === "admin\/automate"\) return await adminAutomate\(request, env\)/);
});

test("Mercato Board distingue entrate e uscite senza inventare giocatori dai titoli rassegna", async () => {
  const {
    isMarketRelevantNewsRow,
    marketDealMetadata,
    marketTopicName,
  } = await import(new URL("../functions/api/[[path]].js", import.meta.url));

  assert.equal(marketDealMetadata({
    player_name: "Openda",
    note: "Openda saluta la Juventus, ufficiale al Lione: i dettagli",
    reliability: "trusted",
  }).direction, "outgoing");
  assert.equal(marketDealMetadata({
    player_name: "Gatti",
    note: "Il Napoli avanza per Gatti, si lavora ad un prestito",
    reliability: "trusted",
  }).direction, "outgoing");
  assert.equal(marketDealMetadata({
    player_name: "Joao Mario",
    note: "Juventus, Joao Mario ai saluti: accordo con la Fiorentina",
    reliability: "trusted",
  }).deal_stage, "advanced");

  assert.equal(marketTopicName({
    player_name: "Lindstrom",
    note: "Lindstrom resta a Napoli, Juve c'e Vicario. Roma su Read",
  }), "Vicario");
  assert.equal(isMarketRelevantNewsRow({
    title: "Lindstrom resta a Napoli",
    source: "Napoli News",
  }), false);
});

test("Mercato Board conserva le ufficialita Juventus anche davanti a rumor piu recenti", async () => {
  const { aggregateMarketItems, publicMarketFromNews } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  const now = Date.now();
  const hoursAgo = hours => new Date(now - hours * 3600000).toISOString();
  const officialRows = publicMarketFromNews([
    {
      title: "Ufficiale | Kolo Muani e un nuovo giocatore della Juventus",
      source: "Juventus.com",
      source_url: "https://www.juventus.com/it/news/articoli/ufficiale-kolo-muani",
      reliability: "official",
      editorial_status: "Ufficiale",
      created_at: hoursAgo(2),
    },
    {
      title: "Ufficiale | Alajbegovic e un nuovo giocatore della Juventus",
      source: "Juventus.com",
      source_url: "https://www.juventus.com/it/news/articoli/ufficiale-alajbegovic",
      reliability: "official",
      editorial_status: "Ufficiale",
      created_at: hoursAgo(3),
    },
  ]);
  const rows = aggregateMarketItems([
    ...officialRows,
    {
      player_name: "Kolo Muani",
      note: "La Juventus valuta ancora il ritorno di Kolo Muani",
      source_name: "Google News mercato",
      reliability: "aggregator",
      status: "Da verificare",
      updated_at: hoursAgo(1),
    },
  ]);

  const kolo = rows.find(row => row.player_name === "Kolo Muani");
  const alajbegovic = rows.find(row => row.player_name === "Alajbegovic");
  assert.equal(kolo.deal_stage, "official");
  assert.equal(kolo.reliability, "official");
  assert.match(kolo.note, /Ufficiale/);
  assert.equal(alajbegovic.deal_stage, "official");
});

test("Mercato Board scarta interviste e smentite e normalizza le ufficialita", async () => {
  const {
    aggregateMarketItems,
    isMarketRelevantNewsRow,
    marketDealMetadata,
    marketTopicName,
  } = await import(new URL("../functions/api/[[path]].js", import.meta.url));

  assert.equal(isMarketRelevantNewsRow({
    title: 'Juventus-Nizza, Spalletti: "Mi e piaciuto tutto. Mercato? I direttori sono perfetti"',
    source: "Sky Sport Juventus",
  }), false);
  assert.equal(isMarketRelevantNewsRow({
    title: "Juve: Carnevali, 'Vlahovic? Mai incontrato, non rincorro nessuno'",
    source: "Google News mercato",
  }), false);
  assert.equal(marketTopicName({
    player_name: "Ufficiale",
    note: "Ufficiale | Kerim Alajbegović e un nuovo giocatore della Juventus",
  }), "Alajbegovic");
  assert.equal(marketTopicName({
    player_name: "Ufficiale",
    note: "Next Gen | Lorenzo Villa ceduto a titolo definitivo al Sion",
  }), "Lorenzo Villa");
  assert.equal(marketDealMetadata({
    player_name: "Adzic",
    note: "Sassuolo-Adzic, c'e l'accordo: mancano solo le firme",
    reliability: "trusted",
  }).direction, "outgoing");

  const alajbegovicRows = aggregateMarketItems([
    {
      player_name: "Ufficiale",
      note: "Ufficiale | Kerim Alajbegović e un nuovo giocatore della Juventus",
      reliability: "official",
      status: "Ufficiale",
      source_name: "Juventus.com",
      updated_at: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      player_name: "Alajbegovic",
      note: "Chi e Kerim Alajbegovic, il 18enne preso dalla Juve",
      reliability: "aggregator",
      source_name: "Google News mercato",
      updated_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    },
  ]);
  assert.equal(alajbegovicRows.length, 1);
  assert.equal(alajbegovicRows[0].player_name, "Alajbegovic");
  assert.equal(alajbegovicRows[0].deal_stage, "official");
});

test("Mercato Radar riconosce il calciatore reale e rimuove le schede generiche", async () => {
  const { aggregateMarketItems } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  const updatedAt = new Date().toISOString();
  const rows = aggregateMarketItems([
    {
      player_name: "Next Gen",
      note: "Next Gen | Tommaso Mancini rinnova fino al 2029 e passa in prestito al Livorno",
      reliability: "official",
      status: "Ufficiale",
      source_name: "Juventus.com",
      updated_at: updatedAt,
    },
    {
      player_name: "Domenica",
      note: "Di Marzio: Domenica le visite mediche di Lucumi con la Juventus",
      reliability: "trusted",
      status: "Confermato",
      source_name: "Di Marzio Juventus",
      updated_at: updatedAt,
    },
    {
      player_name: "Nodo",
      note: "Nodo Di Gregorio, oltre i sondaggi il nulla: la Juve non riceve nessuna offerta",
      reliability: "trusted",
      status: "Confermato",
      source_name: "Tuttosport",
      updated_at: updatedAt,
    },
    {
      player_name: "L'ultima",
      note: "L'ultima gara ufficiale fra Juventus e Palermo",
      reliability: "official",
      status: "Ufficiale",
      source_name: "Juventus.com",
      updated_at: updatedAt,
    },
    {
      player_name: "Real Madrid",
      note: "La Juve cerca un portiere: spunta un nome dal Real Madrid",
      reliability: "trusted",
      status: "Confermato",
      source_name: "Sportmediaset",
      updated_at: updatedAt,
    },
    {
      player_name: "Del Piero",
      note: "Del Piero, la figlia Dorotea lascia la Juve: andra in prestito",
      reliability: "aggregator",
      status: "Da verificare",
      source_name: "Google News mercato",
      updated_at: updatedAt,
    },
  ]);

  assert.deepEqual(rows.map(row => row.player_name).sort(), ["Di Gregorio", "Lucumi", "Tommaso Mancini"]);
  assert.equal(rows.find(row => row.player_name === "Tommaso Mancini").direction, "outgoing");
  assert.equal(rows.find(row => row.player_name === "Tommaso Mancini").deal_stage, "official");
  assert.equal(rows.find(row => row.player_name === "Di Gregorio").direction, "outgoing");
});

test("le bozze duplicate sono ignorate atomicamente senza degradare Mercato", async () => {
  const api = await read("functions/api/[[path]].js");
  assert.match(api, /news_drafts\?on_conflict=content_hash/);
  assert.match(api, /resolution=ignore-duplicates,return=representation/);
  assert.match(api, /isSupabaseUniqueViolation\(err\)/);
  assert.match(api, /23505\|duplicate key value violates unique constraint/);
});

test("la raccolta scarta rassegne miste, pagine interne e articoli vecchi", async () => {
  const { newsItemRejectionReason } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  const now = Date.parse("2026-08-11T13:00:00Z");
  const marketSource = { name: "Google News mercato", category: "calciomercato", reliability: "aggregator" };

  assert.equal(newsItemRejectionReason(
    { pubDate: "2026-08-11T12:30:00Z" },
    "Le notizie di calciomercato del 6 agosto: Milan, Juve, Roma e Napoli",
    "Tutte le trattative di Serie A",
    marketSource,
    marketSource.name,
    now
  ), "noise");
  assert.equal(newsItemRejectionReason(
    { pubDate: "2026-08-11T12:30:00Z" },
    "Pagina 3 | Calciomercato Juve: Suzuki, Lucumi e Zirkzee",
    "Le ultime operazioni bianconere",
    marketSource,
    marketSource.name,
    now
  ), "noise");
  assert.equal(newsItemRejectionReason(
    { pubDate: "2026-08-06T12:30:00Z" },
    "Juve vicina a Zirkzee",
    "La Juventus lavora all'attaccante",
    marketSource,
    marketSource.name,
    now
  ), "stale");
  assert.equal(newsItemRejectionReason(
    { pubDate: "2026-08-11T12:30:00Z" },
    "Juventus-Palermo 2-0: Yildiz e Milik decidono l'amichevole",
    "La squadra bianconera vince a Perth",
    marketSource,
    marketSource.name,
    now
  ), "");
});

test("la pulizia della coda conserva la bozza migliore e scarta i doppioni", async () => {
  const { planNewsDraftCleanup } = await import(new URL("../functions/api/[[path]].js", import.meta.url));
  const now = Date.parse("2026-08-11T13:00:00Z");
  const base = {
    title: "Amichevole Juventus-Palermo 2-0: Yildiz prima e Milik poi",
    body: "La Juventus batte il Palermo con i gol di Yildiz e Milik.",
    category: "juventus",
    source_url: "https://example.com/juventus-palermo",
    raw_payload: { pubDate: "2026-08-11T12:30:00Z" },
    created_at: "2026-08-11T12:45:00Z",
  };
  const result = planNewsDraftCleanup([
    { ...base, id: "trusted", source_name: "Sky Sport Juventus", reliability: "trusted", review_status: "ready" },
    { ...base, id: "copy", source_name: "Google News mercato", reliability: "aggregator", review_status: "needs_review" },
    { ...base, id: "published", source_name: "Google News mercato", reliability: "aggregator", review_status: "approved" },
  ], now);
  assert.deepEqual(result.ids, ["copy"]);
  assert.equal(result.reasons.duplicate, 1);
});

test("il login admin riceve errori JSON gestiti invece del Cloudflare 1101", async () => {
  const [admin, apiModule] = await Promise.all([
    read("icv_admin.html"),
    import(new URL("../functions/api/[[path]].js", import.meta.url)),
  ]);
  const response = await apiModule.onRequest({
    request: new Request("https://ilcalciodivince.com/api/admin/news"),
    env: { ADMIN_TOKEN: "segreto" },
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Token admin non valido" });
  assert.match(admin, /normalizeAdminToken/);
  assert.match(admin, /API admin non disponibile/);
  assert.match(admin, /return r\.text\(\)/);
});
