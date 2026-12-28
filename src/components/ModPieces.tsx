"use client";

import { useState } from "react";
import type { Mod, PieceStatus } from "@/content/mods";

const STATUS: Record<PieceStatus, { label: string; marker: string }> = {
  done: { label: "Works in game", marker: "border-[var(--gold-bright)] bg-[var(--gold-bright)]" },
  testing: { label: "In the mod, to be tested", marker: "border-[#d0675c] bg-[#6d2620]" },
  writing: { label: "Still being written", marker: "border-muted" },
};

function Marker({ status }: { status: PieceStatus }) {
  return <span aria-hidden className={`size-[11px] shrink-0 rotate-45 border ${STATUS[status].marker}`} />;
}

function Group({ group, open }: { group: Mod["groups"][number]; open: boolean }) {
  return (
    <div>
      <h3 className="border-b border-[var(--gold)]/40 pb-2.5 text-lg font-bold">{group.name}</h3>
      <ul>
        {group.pieces.map((p) => {
          const hidden = !open && p.spoilerFree;
          return (
            <li key={p.title} className="flex min-h-11 items-center gap-3.5 border-b border-border/60 pl-1">
              <Marker status={p.status} />
              <span className={`py-2 leading-snug ${hidden ? "text-muted" : ""}`}>
                {hidden || p.title}
                <span className="sr-only"> ({STATUS[p.status].label})</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Every scene, quest and extra with its status. Spoilers stay hidden until asked for.
export function ModPieces({ groups }: { groups: Mod["groups"] }) {
  const [open, setOpen] = useState(false);
  const hasSpoilers = groups.some((g) => g.pieces.some((p) => p.spoilerFree));
  // The longest list goes last, in its own column.
  const last = groups.length > 1 ? groups[groups.length - 1] : null;
  const first = last ? groups.slice(0, -1) : groups;

  return (
    <section className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[var(--gold-bright)] sm:text-3xl">Piece by piece</h2>
          {hasSpoilers && (
            <p className="mt-1 text-muted">{open ? "Everything is named. You asked for it." : "Story spoilers are hidden."}</p>
          )}
        </div>
        {hasSpoilers && (
          <button type="button" onClick={() => setOpen(!open)} className="btn min-w-40">
            {open ? "Hide spoilers" : "Show spoilers"}
          </button>
        )}
      </div>
      <ul className="flex flex-wrap gap-x-7 gap-y-2 text-muted">
        {(Object.keys(STATUS) as PieceStatus[]).filter((s) => groups.some((g) => g.pieces.some((p) => p.status === s))).map((s) => (
          <li key={s} className="flex items-center gap-2.5"><Marker status={s} />{STATUS[s].label}</li>
        ))}
      </ul>
      <div className="grid items-start gap-x-12 gap-y-9 md:grid-cols-2">
        <div className="space-y-9">{first.map((g) => <Group key={g.name} group={g} open={open} />)}</div>
        {last && <Group group={last} open={open} />}
      </div>
    </section>
  );
}
