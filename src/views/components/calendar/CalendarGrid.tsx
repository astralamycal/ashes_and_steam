import { useEffect, useRef, type KeyboardEvent } from "react";
import { dayKey, dayLabel, loadLevel, loadLabels, monthDays } from "../../utils/calendar.ts";
import type { EventDto } from "../../../shared/dto/index.ts";

const weekdays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

// Déplacement au clavier : flèches = jour ou semaine, début/fin = bord de la semaine.
const moves: Record<string, (date: Date) => Date> = {
    ArrowLeft: (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1),
    ArrowRight: (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1),
    ArrowUp: (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - 7),
    ArrowDown: (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7),
};

type CalendarGridProps = {
    selected: Date;
    days: Map<string, EventDto[]>;
    // Les flèches déplacent la sélection ; le clic ouvre le jour (par défaut, le sélectionne).
    onSelect: (date: Date) => void;
    onOpen?: (date: Date) => void;
};

export default function CalendarGrid({
    selected,
    days,
    onSelect,
    onOpen = onSelect,
}: CalendarGridProps) {
    const grid = useRef<HTMLDivElement>(null);
    const focusAfterMove = useRef(false);
    const selectedKey = dayKey(selected);
    const todayKey = dayKey(new Date());
    const cells = monthDays(selected.getFullYear(), selected.getMonth());

    // Après une flèche, le focus suit le jour choisi (même s'il change de mois).
    useEffect(() => {
        if (!focusAfterMove.current) return;
        focusAfterMove.current = false;
        grid.current?.querySelector<HTMLElement>(`[data-day="${selectedKey}"]`)?.focus();
    }, [selectedKey]);

    function onKeyDown(event: KeyboardEvent) {
        const move = moves[event.key];
        if (!move) return;
        event.preventDefault();
        focusAfterMove.current = true;
        onSelect(move(selected));
    }

    return (
        <div
            ref={grid}
            className="calendar-grid"
            role="grid"
            aria-label={selected.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
            onKeyDown={onKeyDown}
        >
            <div className="calendar-weekdays" role="row">
                {weekdays.map((name) => (
                    <span key={name} role="columnheader">
                        {name}
                    </span>
                ))}
            </div>
            {Array.from({ length: cells.length / 7 }, (_, week) => (
                <div key={week} className="calendar-week" role="row">
                    {cells.slice(week * 7, week * 7 + 7).map((date) => {
                        const key = dayKey(date);
                        const count = days.get(key)?.length ?? 0;
                        const level = loadLevel(count);
                        const outside = date.getMonth() !== selected.getMonth();
                        return (
                            <div
                                key={key}
                                role="gridcell"
                                aria-selected={key === selectedKey}
                                className={`calendar-day calendar-day-${level}${outside ? " calendar-day-outside" : ""}`}
                            >
                                <button
                                    type="button"
                                    data-day={key}
                                    tabIndex={key === selectedKey ? 0 : -1}
                                    aria-current={key === todayKey ? "date" : undefined}
                                    aria-label={`${dayLabel(date, count)}, ${loadLabels[level].toLowerCase()}`}
                                    onClick={() => onOpen(date)}
                                >
                                    {date.getDate()}
                                    {count > 0 && (
                                        <span className="calendar-dots" aria-hidden="true">
                                            {Array.from(
                                                { length: Math.min(count, 3) },
                                                (_, dot) => (
                                                    <span key={dot} />
                                                ),
                                            )}
                                        </span>
                                    )}
                                </button>
                            </div>
                        );
                    })}
                </div>
            ))}
        </div>
    );
}
