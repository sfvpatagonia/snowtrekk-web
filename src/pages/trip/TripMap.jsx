import { useLayoutEffect, useRef } from "react";

const side = (label) => label.split(" ").map((s) => `st-side-${s}`).join(" ");

// A name that does not fit goes under its dot, or moves just enough to stay inside the map.
function fit(map) {
  const box = map.getBoundingClientRect();
  for (const li of map.querySelectorAll("li")) {
    const name = li.querySelector("span");
    li.className = li.dataset.look;
    name.style.margin = "";
    let rect = name.getBoundingClientRect();
    if (rect.right > box.right - 4 && li.classList.contains("st-side-r")) {
      li.classList.replace("st-side-r", "st-side-b");
      name.style.marginTop = li.classList.contains("st-day") ? "-9px" : "-5px";
      rect = name.getBoundingClientRect();
    }
    const over = rect.right - box.right + 4;
    const under = box.left + 4 - rect.left;
    if (over > 0) name.style.marginLeft = `${-over}px`;
    else if (under > 0) name.style.marginLeft = `${under}px`;
  }
}

export default function TripMap({ mapRef, src, alt, cities, stops, open, routes, names, onTap }) {
  const inner = useRef(null);

  useLayoutEffect(() => {
    const map = inner.current;
    const run = () => fit(map);
    run();
    // the size of the map and the web font change what fits
    const observer = new ResizeObserver(run);
    observer.observe(map);
    document.fonts.addEventListener("loadingdone", run);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", run);
    };
  });

  const order = new Map(stops.map(({ c }, i) => [c, i + 1]));
  const travelled = routes.flatMap((r) => r.steps);
  return (
    <div ref={mapRef} className="st-map" role="img" aria-label={alt}>
      <img src={src} alt="" width="1000" height="751" />
      <svg viewBox="0 0 1000 751" aria-hidden="true">
        {open.map((step) => <path key={step.to} className={`st-op st-${step.mode}`} d={step.path} />)}
        {travelled.map((step, i) => (
          <g key={i}>
            <path className="st-casing" d={step.path} />
            <path className={`st-road st-${step.mode}`} d={step.path} />
          </g>
        ))}
      </svg>
      {/* a shortcut for the pointer: the same choices are buttons in the list */}
      <ul ref={inner} aria-hidden="true">
        {Object.entries(cities).map(([id, city]) => {
          const n = order.get(id);
          const look = `${side(city.label)} ${n ? "st-day" : "st-free"}`;
          return (
            <li key={id} data-city={id} data-look={look} className={look} style={{ left: `${city.x}%`, top: `${city.y}%` }} onClick={() => onTap(id)}>
              <i>{n}</i>
              <span>{names(id)}{city.offMap ? " ↓" : ""}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
