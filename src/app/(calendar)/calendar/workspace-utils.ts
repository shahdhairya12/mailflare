import type { CalendarEvent } from "./types";
export function filterCalendarEvents(events: CalendarEvent[], query: string): CalendarEvent[] {
 const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
 if (!terms.length) return events;
 return events.filter(event => terms.every(term => [event.title,event.location,event.description,event.attendees].join(" ").toLocaleLowerCase().includes(term)));
}
/** Allocate lanes per connected overlap group, without mutating the input. */
export function layoutEventLanes<T extends { position: { top: number; height: number } }>(items: readonly T[]) {
 const sorted = [...items].sort((a,b) => a.position.top-b.position.top || b.position.height-a.position.height);
 const result: Array<T & { lane: number; lanes: number }> = [];
 let group: Array<T & { lane: number; lanes: number }> = [], ends: number[] = [], boundary = -Infinity;
 function flush() { for (const item of group) result.push({...item,lanes:ends.length}); group=[]; ends=[]; boundary=-Infinity; }
 for (const item of sorted) {
  const start=item.position.top, end=start+item.position.height;
  if (start>=boundary) flush();
  let lane=ends.findIndex(value=>value<=start);
  if(lane<0) lane=ends.length;
  ends[lane]=end; boundary=Math.max(boundary,end); group.push({...item,lane,lanes:1});
 }
 flush(); return result;
}

/** Date range is half-open; counts and agenda use only matching authorized occurrences. */
export function calendarPeriodOverview<T extends Pick<CalendarEvent,"startsAt"|"endsAt"|"responseStatus"|"inviteMessageId">>(events: readonly T[], start:Date, end:Date, now:number) {
 const agenda=events.filter(event=>new Date(event.startsAt)<end&&new Date(event.endsAt)>start).sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt)||Date.parse(a.endsAt)-Date.parse(b.endsAt));
 return {agenda,total:agenda.length,remaining:agenda.filter(event=>Date.parse(event.endsAt)>now).length,pending:agenda.filter(event=>event.responseStatus==="needs-action"&&Boolean(event.inviteMessageId)).length};
}
