"use client";

import { useState } from "react";
import { OTHER } from "@/lib/join-labels";

type Props = Readonly<{ name: string; label: string; choices: string[]; taken?: string[]; otherLabel: string }>;

// List of choices, with a text field for "Other".
export function ChoiceField({ name, label, choices, taken = [], otherLabel }: Props) {
  const [value, setValue] = useState("");
  return (
    <>
      <div>
        <label htmlFor={name} className="text-sm font-bold">{label}</label>
        <select id={name} name={name} required value={value} onChange={(e) => setValue(e.target.value)} className="field mt-1">
          <option value="" disabled>Choose…</option>
          {choices.map((c) => (
            <option key={c} value={c} disabled={taken.includes(c)}>{c}{taken.includes(c) && " (already taken)"}</option>
          ))}
          <option value={OTHER}>Other</option>
        </select>
      </div>
      {value === OTHER && (
        <label className="block">
          <span className="text-sm font-bold">{otherLabel}</span>
          <input name={`${name}_other`} required maxLength={40} className="field mt-1" />
        </label>
      )}
    </>
  );
}
