import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
const {outputFiles}=await build({entryPoints:["src/app/(calendar)/calendar/workspace-utils.ts"],bundle:true,format:"esm",platform:"node",write:false});
const {calendarPeriodOverview,filterCalendarEvents,layoutEventLanes}=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
const item=(id,top,height)=>({id,position:{top,height}});
test("overlapping meetings get separate lanes and adjacent meetings regain full width",()=>{
 const input=[item("c",30,10),item("a",0,20),item("b",5,20),item("d",40,5)];
 assert.deepEqual(layoutEventLanes(input).map(x=>[x.id,x.lane,x.lanes]),[["a",0,2],["b",1,2],["c",0,1],["d",0,1]]);
 assert.deepEqual(input.map(x=>x.id),["c","a","b","d"]);
});
test("chained overlaps share group width",()=>assert.deepEqual(layoutEventLanes([item("a",0,10),item("b",5,10),item("c",10,10)]).map(x=>[x.lane,x.lanes]),[[0,2],[1,2],[0,2]]));
test("search matches title, guest and location without modifying source",()=>{
 const events=[{title:"Project Review",location:"Room 4",attendees:"a@example.com",description:"Weekly sync"},{title:"Lunch",location:"Cafe",attendees:"",description:""}];
 assert.deepEqual(filterCalendarEvents(events,"review room"),[events[0]]);
 assert.deepEqual(filterCalendarEvents(events,"EXAMPLE.COM"),[events[0]]);
 assert.deepEqual(filterCalendarEvents(events,"missing"),[]);
 assert.equal(filterCalendarEvents(events,"  "),events);
});

test("period agenda is chronological, excludes adjacent dates and counts pending invites",()=>{
 const events=[{id:"b",startsAt:"2026-12-14T12:00:00Z",endsAt:"2026-12-14T13:00:00Z",responseStatus:"needs-action",inviteMessageId:"invite"},{id:"a",startsAt:"2026-12-14T08:00:00Z",endsAt:"2026-12-14T09:00:00Z"},{id:"c",startsAt:"2026-12-15T00:00:00Z",endsAt:"2026-12-15T01:00:00Z"},{id:"d",startsAt:"2026-12-13T22:00:00Z",endsAt:"2026-12-14T00:00:00Z"}];
 const result=calendarPeriodOverview(events,new Date("2026-12-14T00:00:00Z"),new Date("2026-12-15T00:00:00Z"),Date.parse("2026-12-14T10:00:00Z"));
 assert.deepEqual(result.agenda.map(e=>e.id),["a","b"]);assert.equal(result.total,2);assert.equal(result.remaining,1);assert.equal(result.pending,1);assert.equal(events[0].id,"b");
});
