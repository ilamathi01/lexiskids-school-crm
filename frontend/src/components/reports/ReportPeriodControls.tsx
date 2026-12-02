import { useState } from "react";
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { inputCls } from "@/components/shell/ui";
import {
  isoDate,
  moveDay,
  periodLabel,
  reportMonths,
  type ReportPeriod,
} from "@/lib/report-period";

export function ReportPeriodControls({
  period,
  today,
  onChange,
}: {
  period: ReportPeriod;
  today: string;
  onChange: (value: ReportPeriod) => void;
}) {
  const [open, setOpen] = useState(false);
  const currentYear = Number(today.slice(0, 4));
  const years = Array.from(
    { length: Math.max(currentYear + 1, 2027) - 2023 + 1 },
    (_, index) => 2023 + index,
  );
  const selectDay = (date: string) =>
    onChange({
      ...period,
      date,
      month: Number(date.slice(5, 7)) - 1,
      year: Number(date.slice(0, 4)),
    });
  return (
    <section aria-label="Report period" className="space-y-3 border-b border-border pb-3">
      <div className="flex flex-wrap items-end gap-3">
        <div
          className="grid w-full grid-cols-3 rounded-[12px] bg-muted p-1 sm:w-auto"
          role="group"
          aria-label="Report mode"
        >
          {(
            [
              ["day", "Day-wise"],
              ["month", "Month-wise"],
              ["year", "Year-wise"],
            ] as const
          ).map(([mode, label]) => (
            <Button
              key={mode}
              aria-pressed={period.mode === mode}
              variant="ghost"
              className={`h-11 px-3 text-xs font-bold ${period.mode === mode ? "bg-card text-primary shadow-card" : "text-muted-foreground"}`}
              onClick={() => onChange({ ...period, mode })}
            >
              {label}
            </Button>
          ))}
        </div>
        {period.mode === "day" ? (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11"
              aria-label="Previous Day"
              title="Previous Day"
              onClick={() => selectDay(moveDay(period.date, -1))}
            >
              <ChevronLeft />
            </Button>
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  aria-label="Select report date"
                  className="h-11 gap-2 text-xs"
                >
                  <CalendarIcon />
                  {periodLabel(period)}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-auto border-border bg-card p-0 text-ink shadow-card"
                align="start"
              >
                <Calendar
                  mode="single"
                  captionLayout="dropdown"
                  startMonth={new Date(1900, 0)}
                  endMonth={new Date(2100, 11)}
                  selected={new Date(`${period.date}T00:00:00`)}
                  defaultMonth={new Date(`${period.date}T00:00:00`)}
                  onSelect={(date) => {
                    if (date) {
                      selectDay(isoDate(date));
                      setOpen(false);
                    }
                  }}
                  className="pointer-events-auto bg-card p-3"
                />
              </PopoverContent>
            </Popover>
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11"
              aria-label="Next Day"
              title="Next Day"
              onClick={() => selectDay(moveDay(period.date, 1))}
            >
              <ChevronRight />
            </Button>
            <Button variant="outline" className="h-11" onClick={() => selectDay(today)}>
              Today
            </Button>
          </div>
        ) : (
          <div className="flex min-w-0 flex-wrap gap-3">
            {period.mode === "month" && (
              <label className="min-w-0">
                <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                  Month
                </span>
                <select
                  aria-label="Report month"
                  value={period.month}
                  className={inputCls}
                  onChange={(event) => onChange({ ...period, month: Number(event.target.value) })}
                >
                  {reportMonths.map((name, index) => (
                    <option key={name} value={index}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                Year
              </span>
              <select
                aria-label="Report year"
                value={period.year}
                className={inputCls}
                onChange={(event) => onChange({ ...period, year: Number(event.target.value) })}
              >
                {years.map((year) => (
                  <option key={year}>{year}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>
      <p
        className="text-[13px] font-semibold text-ink"
        aria-live="polite"
        data-testid="report-period"
      >
        {periodLabel(period)}{" "}
        <span className="font-normal text-muted-foreground">· India time</span>
      </p>
    </section>
  );
}
