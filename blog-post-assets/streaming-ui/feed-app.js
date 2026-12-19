/** @jsxRuntime automatic @jsxImportSource react-experimental */
import {
  Suspense,
  createContext,
  startTransition,
  use,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react-experimental";
import { NetworkToggle as Toggle } from "./shared";

// Every component on a page loads its own data, and each query takes a
// different amount of time on the backend.
const QUERIES = {
  lists: {
    time: 100,
    data: ["For you", "Following", "React", "Design"],
  },
  feed: {
    time: 400,
    data: [
      {
        name: "Maya Okafor",
        handle: "@mayabuilds",
        color: "bg-purple-500",
        text: "Shipped the new onboarding flow today. Three screens instead of seven.",
      },
      {
        name: "Leo Brandt",
        handle: "@leob",
        color: "bg-green-500",
        text: "Hot take: the best loading state is the one you never see.",
      },
      {
        name: "Priya Nair",
        handle: "@priyacodes",
        color: "bg-pink-500",
        text: "Finally deleted our last useEffect data fetch. Feels good.",
      },
    ],
  },
  news: {
    time: 550,
    data: [
      { title: "Browsers ship new view transition APIs", meta: "2 hours ago" },
      {
        title: "Typeface designers on the return of serifs",
        meta: "4 hours ago",
      },
      {
        title: "Why everyone is rewriting their build tools",
        meta: "Yesterday",
      },
    ],
  },
  trends: {
    time: 250,
    data: [
      { topic: "#ViewTransitions", posts: "12.4K posts" },
      { topic: "#ReactConf", posts: "8,102 posts" },
      { topic: "#DesignSystems", posts: "5,340 posts" },
      { topic: "#TypeScript", posts: "3,877 posts" },
    ],
  },
  suggestions: {
    time: 500,
    data: [
      { name: "Ana Ruiz", handle: "@anaruiz", color: "bg-orange-500" },
      { name: "Tom Becker", handle: "@tombecker", color: "bg-teal-500" },
      { name: "Jin Park", handle: "@jinpark", color: "bg-indigo-500" },
    ],
  },
  notifications: {
    time: 150,
    data: [
      { name: "Maya Okafor", color: "bg-purple-500", text: "liked your post" },
      { name: "Leo Brandt", color: "bg-green-500", text: "replied to you" },
      { name: "Ana Ruiz", color: "bg-orange-500", text: "followed you" },
      { name: "Priya Nair", color: "bg-pink-500", text: "reposted your post" },
    ],
  },
};

const PAGES = {
  home: { label: "Home", path: "/", queries: ["lists", "feed", "news"] },
  explore: {
    label: "Explore",
    path: "/explore",
    queries: ["trends", "suggestions"],
  },
  notifications: {
    label: "Notifications",
    path: "/notifications",
    queries: ["notifications", "trends"],
  },
};

// Query times on a fast network.
const FAST_TIMES = {
  lists: 50,
  notifications: 60,
  trends: 80,
  feed: 100,
  suggestions: 130,
  news: 150,
};

const NETWORK_OPTIONS = [
  { key: "slow", label: "Slow" },
  { key: "fast", label: "Fast" },
];

const THROTTLE_OPTIONS = [
  { key: "on", label: "On" },
  { key: "off", label: "Off" },
];

// Starts every query for a page. Each one resolves on its own schedule.
function loadPage(page, fast) {
  let data = {};
  for (let key of PAGES[page].queries) {
    let query = QUERIES[key];
    data[key] = new Promise((resolve) =>
      setTimeout(
        () => resolve(query.data),
        fast ? FAST_TIMES[key] : query.time,
      ),
    );
  }
  return data;
}

function initialData(page) {
  let data = {};
  for (let key of PAGES[page].queries) {
    data[key] = QUERIES[key].data;
  }
  return data;
}

// Data is a promise while it's loading. The first page starts with its data.
function read(data) {
  return data instanceof Promise ? use(data) : data;
}

const SuspenseContext = createContext({ suspense: false });

let nextRouteId = 1;

// With `suspense`, every data loading component gets its own Suspense
// boundary. Without it, there are no boundaries at all. `throttle` overrides
// the throttle on each boundary. Leave it out to get React's default.
// `networkToggle` adds a control that switches between the slow and fast
// network, and `throttleToggle` adds one that turns the throttle off.
// `prefetch` loads the data for every link ahead of time on the fast network.
export default function FeedApp({
  suspense = false,
  throttle,
  networkToggle = false,
  throttleToggle = false,
  prefetch = false,
}) {
  let [network, setNetwork] = useState("fast");
  let [throttleSetting, setThrottleSetting] = useState("on");
  let fast = networkToggle && network === "fast";
  if (throttleToggle && throttleSetting === "off") {
    throttle = 0;
  }

  // Prefetched data for each page. An entry is a promise until its query
  // finishes, then it's replaced with the data.
  let prefetched = useRef({});
  let shouldPrefetch = prefetch && fast;
  useEffect(() => {
    let cache = {};
    prefetched.current = cache;

    if (shouldPrefetch) {
      for (let page of Object.keys(PAGES)) {
        let data = loadPage(page, true);
        cache[page] = data;
        for (let key of Object.keys(data)) {
          data[key].then((value) => {
            data[key] = value;
          });
        }
      }
    }
  }, [shouldPrefetch]);

  let [route, setRoute] = useState(() => ({
    id: 0,
    page: "home",
    data: initialData("home"),
  }));

  let [isRefreshing, setIsRefreshing] = useState(false);

  function navigate(page) {
    // Without Suspense boundaries the transition has nothing to fall back
    // to, so the current page stays until every component is ready. With
    // them, the new page shows right away and each component fills in.
    // A prefetched page already has its data, so nothing suspends and it
    // shows right away.
    let cached = prefetched.current[page];
    let data = cached ? { ...cached } : loadPage(page, fast);

    startTransition(() => {
      setRoute({ id: nextRouteId++, page, data });
    });
  }

  function refresh() {
    // Like a browser refresh, there's no current page to keep showing.
    // Without Suspense boundaries the window stays blank until every
    // component is ready.
    setIsRefreshing(!suspense);
    startTransition(() => {
      setRoute({
        id: nextRouteId++,
        page: route.page,
        data: loadPage(route.page, fast),
      });
      setIsRefreshing(false);
    });
  }

  return (
    <SuspenseContext.Provider value={{ suspense, throttle }}>
      <div className="p-4 bg-gray-100 rounded-lg sm:p-6">
        {(networkToggle || throttleToggle) && (
          <div className="flex flex-wrap items-center justify-between mb-2 text-sm font-medium text-gray-700">
            {networkToggle && (
              <div className="flex items-center mb-2">
                <span className="mr-3">Network</span>
                <Toggle
                  value={network}
                  onChange={setNetwork}
                  options={NETWORK_OPTIONS}
                />
              </div>
            )}
            {throttleToggle && (
              <div className="flex items-center mb-2 -mr-2">
                <span className="mr-3">Throttle</span>
                <Toggle
                  label="Throttle"
                  value={throttleSetting}
                  onChange={setThrottleSetting}
                  options={THROTTLE_OPTIONS}
                />
              </div>
            )}
          </div>
        )}

        <div className="overflow-hidden text-sm leading-snug bg-white rounded-lg shadow">
          <div className="flex items-center px-3 py-2 bg-gray-200">
            <button
              aria-label="Refresh"
              title="Refresh"
              className="p-1 text-gray-600 rounded focus:outline-none focus:shadow-outline hover:text-gray-900"
              onClick={refresh}
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                <path d="M21 3v6h-6" />
              </svg>
            </button>
            <p className="flex-1 px-3 py-1 ml-2 text-xs text-gray-600 bg-white rounded-full">
              example.com{PAGES[route.page].path}
            </p>
          </div>

          <div style={{ minHeight: 386 }}>
            {!isRefreshing && (
              <>
                <nav className="flex px-2 border-b border-gray-200">
                  {Object.entries(PAGES).map(([page, { label }]) => (
                    <button
                      key={page}
                      aria-current={route.page === page ? "page" : undefined}
                      className={`px-3 py-3 -mb-px text-sm font-medium border-b-2 focus:outline-none ${
                        route.page === page
                          ? "border-blue-500 text-gray-900"
                          : "border-transparent text-gray-600"
                      }`}
                      onClick={() => navigate(page)}
                    >
                      {label}
                    </button>
                  ))}
                </nav>

                <div
                  key={route.id}
                  className="sm:flex"
                  data-page={route.page}
                  style={{ minHeight: 340 }}
                >
                  {route.page === "home" && <HomePage data={route.data} />}
                  {route.page === "explore" && (
                    <ExplorePage data={route.data} />
                  )}
                  {route.page === "notifications" && (
                    <NotificationsPage data={route.data} />
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </SuspenseContext.Provider>
  );
}

function HomePage({ data }) {
  return (
    <>
      <Main>
        <Section>
          <Lists data={data.lists} />
        </Section>
        <Section>
          <Feed data={data.feed} />
        </Section>
      </Main>
      <Aside>
        <Section>
          <News data={data.news} />
        </Section>
      </Aside>
    </>
  );
}

function ExplorePage({ data }) {
  return (
    <>
      <Main>
        <Section>
          <Trends data={data.trends} />
        </Section>
      </Main>
      <Aside>
        <Section>
          <Suggestions data={data.suggestions} />
        </Section>
      </Aside>
    </>
  );
}

function NotificationsPage({ data }) {
  return (
    <>
      <Main>
        <Section>
          <Notifications data={data.notifications} />
        </Section>
      </Main>
      <Aside>
        <Section>
          <Trends data={data.trends} compact />
        </Section>
      </Aside>
    </>
  );
}

function Section({ children }) {
  let { suspense, throttle } = useContext(SuspenseContext);

  if (!suspense) {
    return children;
  }

  return (
    <Suspense unstable_throttle={throttle} fallback={<Spinner />}>
      {children}
    </Suspense>
  );
}

function Spinner() {
  return (
    <div className="flex justify-center p-3" role="status" aria-label="Loading">
      <svg
        className="w-5 h-5 text-gray-500 animate-spin"
        viewBox="0 0 24 24"
        fill="none"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
        />
      </svg>
    </div>
  );
}

function Main({ children }) {
  return <div className="flex-1 min-w-0">{children}</div>;
}

function Aside({ children }) {
  return (
    <div className="flex-shrink-0 p-3 border-t border-gray-200 sm:w-48 sm:border-t-0 sm:border-l">
      {children}
    </div>
  );
}

function Lists({ data }) {
  let lists = read(data);

  return (
    <div className="flex px-2 overflow-hidden border-b border-gray-200">
      {lists.map((list, i) => (
        <span
          key={list}
          className={`px-2 py-2 whitespace-no-wrap font-medium ${
            i === 0 ? "text-gray-900" : "text-gray-500"
          }`}
        >
          {list}
        </span>
      ))}
    </div>
  );
}

function Feed({ data }) {
  let posts = read(data);

  return (
    <ul>
      {posts.map((post) => (
        <li key={post.handle} className="flex p-3 border-b border-gray-200">
          <Avatar name={post.name} color={post.color} />
          <div className="flex-1 min-w-0 ml-3">
            <p className="truncate">
              <span className="font-semibold text-gray-900">{post.name}</span>{" "}
              <span className="text-gray-500">{post.handle}</span>
            </p>
            <p className="mt-1 text-gray-800">{post.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function News({ data }) {
  let stories = read(data);

  return (
    <Card title="Today's News">
      {stories.map((story) => (
        <li key={story.title} className="mt-3">
          <p className="font-medium text-gray-900">{story.title}</p>
          <p className="mt-1 text-xs text-gray-500">{story.meta}</p>
        </li>
      ))}
    </Card>
  );
}

function Trends({ data, compact = false }) {
  let trends = read(data);
  let items = trends.map((trend) => (
    <li
      key={trend.topic}
      className={compact ? "mt-3" : "p-3 border-b border-gray-200"}
    >
      <p className="font-medium text-gray-900">{trend.topic}</p>
      <p className="mt-1 text-xs text-gray-500">{trend.posts}</p>
    </li>
  ));

  if (compact) {
    return <Card title="Trends for you">{items}</Card>;
  }

  return (
    <>
      <p className="px-3 pt-3 font-semibold text-gray-900">Trending now</p>
      <ul>{items}</ul>
    </>
  );
}

function Suggestions({ data }) {
  let people = read(data);

  return (
    <Card title="Who to follow">
      {people.map((person) => (
        <li key={person.handle} className="flex items-center mt-3">
          <Avatar name={person.name} color={person.color} />
          <div className="min-w-0 ml-2">
            <p className="font-medium text-gray-900 truncate">{person.name}</p>
            <p className="text-xs text-gray-500 truncate">{person.handle}</p>
          </div>
        </li>
      ))}
    </Card>
  );
}

function Notifications({ data }) {
  let notifications = read(data);

  return (
    <ul>
      {notifications.map((notification) => (
        <li
          key={notification.name}
          className="flex items-center p-3 border-b border-gray-200"
        >
          <Avatar name={notification.name} color={notification.color} />
          <p className="ml-3 text-gray-800">
            <span className="font-semibold text-gray-900">
              {notification.name}
            </span>{" "}
            {notification.text}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Card({ title, children }) {
  return (
    <div className="p-3 bg-gray-100 rounded-lg">
      <p className="font-semibold text-gray-900">{title}</p>
      <ul>{children}</ul>
    </div>
  );
}

function Avatar({ name, color }) {
  let initials = name
    .split(" ")
    .map((part) => part[0])
    .join("");

  return (
    <div
      className={`flex items-center justify-center flex-shrink-0 w-8 h-8 text-xs font-semibold text-white rounded-full ${color}`}
    >
      {initials}
    </div>
  );
}
