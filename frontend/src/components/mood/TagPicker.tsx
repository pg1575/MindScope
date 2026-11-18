"use client";

export function TagPicker({
  tags,
  selected,
  onChange,
  max = 5,
}: {
  tags: { id: string; label: string }[];
  selected: string[];
  onChange: (next: string[]) => void;
  max?: number;
}) {
  const toggle = (id: string) => {
    if (selected.includes(id)) onChange(selected.filter((t) => t !== id));
    else if (selected.length < max) onChange([...selected, id]);
  };
  return (
    <div className="chips" role="group" aria-label={`Tags (up to ${max})`}>
      {tags.map((tag) => (
        <button
          key={tag.id}
          type="button"
          className="chip"
          aria-pressed={selected.includes(tag.id)}
          disabled={!selected.includes(tag.id) && selected.length >= max}
          onClick={() => toggle(tag.id)}
        >
          {tag.label}
        </button>
      ))}
    </div>
  );
}
