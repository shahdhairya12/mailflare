"use client";
import { useMemo } from "react";
import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { formatUserDate } from "@/lib/time/utils";
import { addDays, addMonths, dateKey, monthGridDates } from "./utils";
import type { CalendarEvent } from "./types";

export function MiniCalendar({date,today,events,onChange}:{date:Date;today:Date;events:CalendarEvent[];onChange:(date:Date)=>void}) {
 const {t}=useLanguage();
 const days=useMemo(()=>monthGridDates(date),[date]);
 const month=dateKey(date).slice(0,7);
 const marked=useMemo(()=>new Set(days.filter(day=>events.some(event=>new Date(event.startsAt)<addDays(day,1)&&new Date(event.endsAt)>day)).map(dateKey)),[days,events]);
 return <section className="rounded-2xl border border-line bg-surface p-3" aria-label={t("calendar.chooseDate")}>
  <div className="mb-3 flex items-center justify-between gap-1">
   <button type="button" aria-label={t("calendar.previousMonth")} onClick={()=>onChange(addMonths(date,-1))} className="grid h-8 w-8 place-items-center rounded-lg text-fg-secondary hover:bg-surface-muted"><ChevronLeft className="h-4 w-4"/></button>
   <h2 className="text-center text-sm font-semibold text-fg">{formatUserDate(date,{month:"long",year:"numeric"})}</h2>
   <button type="button" aria-label={t("calendar.nextMonth")} onClick={()=>onChange(addMonths(date,1))} className="grid h-8 w-8 place-items-center rounded-lg text-fg-secondary hover:bg-surface-muted"><ChevronRight className="h-4 w-4"/></button>
  </div>
  <div className="grid grid-cols-7 gap-y-1 text-center">
   {([0,1,2,3,4,5,6] as const).map(day=><span key={day} className="py-1 text-[10px] font-semibold text-fg-muted">{t(`calendar.weekdayShort.${day}`)}</span>)}
   {days.map(day=>{const key=dateKey(day),selected=key===dateKey(date),isToday=key===dateKey(today);return <button type="button" key={key} aria-pressed={selected} aria-current={isToday?"date":undefined} aria-label={formatUserDate(day,{dateStyle:"full"})} onClick={()=>onChange(day)} className={clsx("relative mx-auto flex aspect-square w-full max-w-9 items-center justify-center rounded-xl text-xs font-medium focus-visible:outline-2 focus-visible:outline-focus",selected?"bg-primary text-on-fill shadow-sm":isToday?"bg-accent-tint text-accent-strong":key.slice(0,7)!==month?"text-fg-subtle hover:bg-surface-muted":"text-fg-body hover:bg-surface-muted")}>{formatUserDate(day,{day:"numeric"})}{marked.has(key)&&<span aria-hidden="true" className={clsx("absolute bottom-0.5 h-1 w-1 rounded-full",selected?"bg-on-fill":"bg-accent")}/>}</button>})}
  </div>
 </section>;
}
