/** @jsxRuntime automatic @jsxImportSource react-experimental */
import { createRoot } from "react-dom-experimental/client";
import FeedApp from "./feed-app";
import Playground from "./playground";

const DEMOS = {
  "blocking-nav": () => <FeedApp />,
  "suspense-nav": () => <FeedApp suspense throttle={0} />,
  // Everything in these demos runs at half speed so it's easier to follow,
  // so React's default 300ms throttle is doubled here too.
  "throttled-nav": () => <FeedApp suspense throttle={600} />,
  "fast-nav": () => (
    <FeedApp suspense throttle={600} networkToggle throttleToggle />
  ),
  "prefetch-nav": () => (
    <FeedApp suspense throttle={600} networkToggle prefetch />
  ),
  playground: Playground,
};

export function mount(el, name) {
  let Demo = DEMOS[name];
  let root = createRoot(el);
  root.render(<Demo />);

  return () => root.unmount();
}
