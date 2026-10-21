"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVerticalIcon, PlusIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { monitorState, StatusDot } from "@/components/monitors/status";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Monitor } from "@/lib/api/types";
import { cn } from "@/lib/utils";

function SortableMonitor({ monitor, onRemove }: { monitor: Monitor; onRemove: () => void }) {
  const t = useTranslations("statusPages.form");
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: monitor.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-2 rounded-md border bg-background py-1.5 pr-1.5 pl-1",
        isDragging && "relative z-10 shadow-md",
      )}
    >
      <button
        type="button"
        className="flex size-7 cursor-grab items-center justify-center rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 active:cursor-grabbing"
        aria-label={t("reorder", { name: monitor.name })}
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="size-4" />
      </button>
      <StatusDot state={monitorState(monitor)} />
      <span className="min-w-0 flex-1 truncate text-sm">{monitor.name}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onRemove}
        aria-label={t("remove", { name: monitor.name })}
      >
        <XIcon />
      </Button>
    </li>
  );
}

/** Chooses and orders the monitors shown on a status page. */
export function MonitorPicker({
  monitors,
  value,
  onChange,
}: {
  monitors: Monitor[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const t = useTranslations("statusPages.form");
  const [open, setOpen] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const byId = new Map(monitors.map((monitor) => [monitor.id, monitor]));
  const selected = value.map((id) => byId.get(id)).filter((monitor): monitor is Monitor => Boolean(monitor));
  const available = monitors.filter((monitor) => !value.includes(monitor.id));

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    onChange(arrayMove(value, value.indexOf(String(active.id)), value.indexOf(String(over.id))));
  }

  return (
    <div className="grid gap-3">
      {selected.length > 0 ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={value} strategy={verticalListSortingStrategy}>
            <ul className="grid gap-1.5">
              {selected.map((monitor) => (
                <SortableMonitor
                  key={monitor.id}
                  monitor={monitor}
                  onRemove={() => onChange(value.filter((id) => id !== monitor.id))}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      ) : (
        <p className="rounded-md border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
          {t("noMonitorsSelected")}
        </p>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="w-fit" disabled={available.length === 0}>
            <PlusIcon />
            {available.length === 0 ? t("noMonitorsLeft") : t("addMonitor")}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 p-0" align="start">
          <Command>
            <CommandInput placeholder={t("searchMonitors")} />
            <CommandList>
              <CommandEmpty>{t("noMonitorsFound")}</CommandEmpty>
              <CommandGroup>
                {available.map((monitor) => (
                  <CommandItem
                    key={monitor.id}
                    value={`${monitor.name} ${monitor.id}`}
                    onSelect={() => {
                      onChange([...value, monitor.id]);
                      setOpen(false);
                    }}
                  >
                    <StatusDot state={monitorState(monitor)} />
                    <span className="truncate">{monitor.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
