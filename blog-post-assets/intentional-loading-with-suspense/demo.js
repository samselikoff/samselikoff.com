import { useEffect, useRef } from "react";

// The demo needs an experimental React build, so it's loaded on the client
// and rendered into its own root, separate from the site's React.
export default function Demo({ name }) {
  let ref = useRef();

  useEffect(() => {
    let unmount;
    let cancelled = false;

    import("./clientside-demo").then(({ mount }) => {
      if (!cancelled) {
        unmount = mount(ref.current, name);
      }
    });

    return () => {
      cancelled = true;
      if (unmount) {
        unmount();
      }
    };
  }, [name]);

  return (
    <div
      ref={ref}
      data-demo={name}
      className="mt-8"
      style={{ minHeight: 280 }}
    />
  );
}
