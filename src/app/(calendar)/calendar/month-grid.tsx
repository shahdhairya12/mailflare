"use client";

import { useMemo } from "react";
import clsx from "clsx";
import { useLanguage } from "@/components/language-provider";
import { normalizeCalendarColor } from "@/lib/calendar/colors";
import { formatUserDate } from "@/lib/time/utils";
import { addDays, dateKey, EVENT_COLOR_CLASSES, formatEventRange, isPendingInvite, monthGridDates, PAST_EVENT_COLOR_CLASSES, PENDING_EVENT_CLASSES } from "./utils";
import type { CalendarEvent } from "./types";

const MAX_VISIBLE = 3;

type MonthGridProps = {
	month: Date;
	today: Date;
	events: CalendarEvent[];
	currentTime: number;
	onSelectDay: (day: Date) => void;
	onOpenDay: (day: Date) => void;
	onEdit: (event: CalendarEvent) => void;
};

export function MonthGrid({ month, today, events, currentTime, onSelectDay, onOpenDay, onEdit }: MonthGridProps) {
	const { t } = useLanguage();
	const dates = useMemo(() => monthGridDates(month), [month]);
	const monthKey = dateKey(month).slice(0, 7);
	const todayKey = dateKey(today);
	const byDay = useMemo(() => {
		const map = new Map<string, CalendarEvent[]>();
		for (const day of dates) {
			const next = addDays(day, 1);
			const list = events
				.filter((event) => new Date(event.startsAt) < next && new Date(event.endsAt) > day)
				.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
			map.set(dateKey(day), list);
		}
		return map;
	}, [dates, events]);

	return (
		<div className="flex min-h-full min-w-[420px] sm:min-w-[640px] flex-col">
			<div className="sticky top-0 z-30 grid grid-cols-7 border-b border-line bg-surface-subtle">
				{([0, 1, 2, 3, 4, 5, 6] as const).map((weekday) => (
					<span key={weekday} className="px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-fg-muted">{t(`calendar.weekdayShort.${weekday}`)}</span>
				))}
			</div>
			<div className="grid flex-1 grid-cols-7 grid-rows-6">
				{dates.map((day) => {
					const key = dateKey(day);
					const list = byDay.get(key) ?? [];
					const outside = key.slice(0, 7) !== monthKey;
					const extra = list.length - MAX_VISIBLE;
					return (
						<div key={key} className={clsx("relative min-h-24 border-b border-l border-line-subtle p-1.5 sm:min-h-32",outside?"bg-surface-subtle/70":key===todayKey?"bg-accent-tint/40":"bg-surface hover:bg-surface-subtle/50")}>
							<button type="button" aria-label={t("calendar.addEventOn", { date: formatUserDate(day, { dateStyle: "short" }) })} onClick={() => onSelectDay(day)} className="absolute inset-0 z-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-focus" />
							<button type="button" onClick={() => onOpenDay(day)} className={clsx("relative z-10 mb-1 ms-auto flex h-7 w-7 items-center justify-center rounded-lg text-sm font-semibold hover:bg-surface-muted",
								key === todayKey ? "bg-primary text-on-fill hover:bg-primary" : outside ? "text-fg-subtle" : "text-fg"")}>
								{formatUserDate(day, { day: "numeric" })}
							</button>
							<div className="relative z-10 space-y-0.5">
								{list.slice(0, MAX_VISIBLE).map((event) => {
									const color = normalizeCalendarColor(event.color);
									const past = new Date(event.endsAt).getTime() <= currentTime;
									return (
										<button key={`${event.id}-${event.startsAt}`} type="button" onClick={() => onEdit(event)} title={`${event.title} · ${formatEventRange(event)}`}
											className={clsx("block w-full truncate rounded-md px-1.5 py-1 text-start text-[11px] font-semibold hover:brightness-95 focus-visible:outline-2 focus-visible:outline-focus", isPendingInvite(event) ? PENDING_EVENT_CLASSES : past ? PAST_EVENT_COLOR_CLASSES[color] : EVENT_COLOR_CLASSES[color])}>
											{event.title}
										</button>
									);
								})}
								{extra > 0 && (
									<button type="button" onClick={() => onOpenDay(day)} className="block w-full rounded px-1.5 text-left text-[11px] font-medium text-fg-secondary hover:bg-surface-muted">
										{t("calendar.moreEvents", { count: extra })}
									</button>
								)}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}
