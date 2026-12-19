/** @jsxRuntime automatic @jsxImportSource react-experimental */

export const NETWORKS = {
  fast: { label: "Fast", latency: 100 },
  slow: { label: "Slow", latency: 400 },
};

const NETWORK_OPTIONS = Object.entries(NETWORKS).map(([key, { label }]) => ({
  key,
  label,
}));

export function NetworkToggle({
  value,
  onChange,
  options = NETWORK_OPTIONS,
  label = "Network",
}) {
  return (
    <div className="flex" role="group" aria-label={label}>
      {options.map(({ key, label }) => (
        <button
          key={key}
          aria-pressed={value === key}
          className={`px-3 py-1 mr-2 text-sm font-medium rounded focus:outline-none focus:shadow-outline ${
            value === key
              ? "bg-gray-800 text-white"
              : "bg-white text-gray-700 shadow"
          }`}
          onClick={() => onChange(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
