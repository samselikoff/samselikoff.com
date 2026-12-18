/** @jsxRuntime automatic @jsxImportSource react-experimental */
import { Suspense, use, useLayoutEffect, useState } from "react-experimental";
import { NETWORKS, NetworkToggle } from "./shared";

let nextId = 0;

function createRequest(delay) {
  return {
    id: nextId++,
    startedAt: performance.now(),
    promise: new Promise((resolve) => setTimeout(resolve, delay)),
  };
}

export default function ThrottleDemo() {
  let [query, setQuery] = useState(50);
  let [network, setNetwork] = useState("fast");
  let latency = query + NETWORKS[network].latency;
  let [request, setRequest] = useState(() => createRequest(latency));

  return (
    <div className="p-4 bg-gray-100 rounded-lg sm:p-6">
      <div className="text-sm font-medium text-gray-700">
        <label className="flex items-center">
          <span className="w-24">Data query</span>
          <input
            type="range"
            className="flex-1 min-w-0 mx-3"
            min={0}
            max={600}
            step={50}
            value={query}
            onChange={(e) => setQuery(Number(e.target.value))}
          />
          <span className="w-12 text-right tabular-nums">{query}ms</span>
        </label>

        <div className="flex items-center mt-3">
          <span className="w-24">Network</span>
          <div className="flex-1 mx-3">
            <NetworkToggle value={network} onChange={setNetwork} />
          </div>
          <span className="w-12 text-right tabular-nums">
            {NETWORKS[network].latency}ms
          </span>
        </div>

        <div className="flex items-center pt-3 mt-3 border-t border-gray-300">
          <span className="w-24">Total latency</span>
          <div className="flex-1 mx-3">
            <button
              className="px-3 py-1 text-white bg-blue-500 rounded focus:outline-none focus:shadow-outline"
              onClick={() => setRequest(createRequest(latency))}
            >
              Reload
            </button>
          </div>
          <span className="w-12 font-semibold text-right text-gray-900 tabular-nums">
            {latency}ms
          </span>
        </div>
      </div>

      <div className="grid gap-4 mt-4 sm:grid-cols-2">
        <Card label="<Suspense>" request={request} />
        <Card
          label="<Suspense unstable_throttle={0}>"
          throttle={0}
          request={request}
        />
      </div>
    </div>
  );
}

function Card({ label, throttle, request }) {
  let [reveal, setReveal] = useState(null);
  let revealedAfter = reveal && reveal.id === request.id ? reveal.ms : null;

  return (
    <div className="p-4 bg-white rounded-lg shadow">
      <p className="font-mono text-xs text-gray-600">{label}</p>

      <div className="mt-4">
        <Suspense
          key={request.id}
          unstable_throttle={throttle}
          fallback={<Skeleton />}
        >
          <Profile request={request} onReveal={setReveal} />
        </Suspense>
      </div>

      <p className="mt-4 text-sm text-gray-600 tabular-nums">
        {revealedAfter === null ? (
          "Loading…"
        ) : (
          <>
            Revealed after{" "}
            <span className="font-semibold text-gray-900">
              {revealedAfter}ms
            </span>
          </>
        )}
      </p>
    </div>
  );
}

function Profile({ request, onReveal }) {
  use(request.promise);

  useLayoutEffect(() => {
    onReveal({
      id: request.id,
      ms: Math.round(performance.now() - request.startedAt),
    });
  }, []);

  return (
    <div className="flex items-center">
      <div className="flex items-center justify-center w-10 h-10 text-sm font-semibold text-white bg-blue-500 rounded-full">
        SS
      </div>
      <div className="ml-3 leading-tight">
        <p className="text-sm font-semibold text-gray-900">Sam Selikoff</p>
        <p className="text-sm text-gray-600">Loaded with Suspense</p>
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="flex items-center animate-pulse">
      <div className="w-10 h-10 bg-gray-300 rounded-full" />
      <div className="ml-3">
        <div className="w-24 h-3 bg-gray-300 rounded" />
        <div className="w-32 h-3 mt-2 bg-gray-300 rounded" />
      </div>
    </div>
  );
}
