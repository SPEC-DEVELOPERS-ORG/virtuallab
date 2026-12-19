
function ComponentPalette({
  items = [],
  selectedItemId = null,
  onSelect,
}) {
  return (
    <aside
      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4"
      aria-label="Laboratory component palette"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-800">
          Component Palette
        </h2>

        <p className="text-sm text-slate-500">
          Select an apparatus to add it to your laboratory.
        </p>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
          No components available yet.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {items.map((item) => {
            const isSelected = selectedItemId === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect?.(item)}
                aria-pressed={isSelected}
                className={`rounded-lg border p-3 text-left transition ${isSelected
                  ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                  : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50"
                  }`}
              >
                <span className="block text-sm font-medium text-slate-800">
                  {item.icon} {item.label}
                </span>

                {item.description && (
                  <span className="mt-1 block text-xs text-slate-500">
                    {item.description}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </aside>
  );
}

export default ComponentPalette;
