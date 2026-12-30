import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import Photo from "@/components/Photo";
import en from "@/i18n/locales/en.json";
import skiPasses from "@/skiPasses.json";
import placeKinds from "@/placeKinds.json";
import { buildIndex, search, townRuns } from "./search";
import "./search.css";

const PAGE = 24;
// a long area of a grouped result shows its first places and a button for the rest
const AREA_MAX = 12;
const AREA_FIRST = 8;
const KINDS = new Map(placeKinds.destinations.map((d) => [d.id, d.label]));
// some "towns" are catch-all records ("Places in La Rioja"): nothing is "in" them
const CATCH_ALL = /^\s*(other )?places in /i;
// Spanish and English are searchable whatever the page shows, plus the visitor's language.
// The Spanish names are here so its whole dictionary is not loaded for them.
const SPANISH = {
  Andorra: "Andorra", Argentina: "Argentina", Austria: "Austria", Canada: "Canadá", Chile: "Chile",
  France: "Francia", Italy: "Italia", Spain: "España", Switzerland: "Suiza", "United States": "Estados Unidos",
};

const marked = () => Boolean(window.history.state?.stSearch);
const announceSearch = (open) => window.dispatchEvent(new CustomEvent("st-search", { detail: open }));

// The first 24 results, across the groups.
const firstOf = (blocks, limit) => {
  let left = limit;
  return blocks
    .map((b) => {
      const items = b.items.slice(0, left);
      left -= items.length;
      return { ...b, items };
    })
    .filter((b) => b.items.length);
};

// With onClose it is the "Buscar" overlay of the other pages: closing removes it.
export default function SearchBox({ autoFocus = false, onClose }) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  const id = useId();
  const root = useRef(null);
  const input = useRef(null);
  const panel = useRef(null);
  const darkMode = useSelector((state) => state.theme.darkMode);
  const { destinations, status } = useSelector((state) => state.destinations);
  const index = useMemo(() => {
    const local = i18n.getFixedT(language);
    const names = Object.entries(SPANISH).map(([key, name]) => [
      key,
      [key, en.countries?.[key], name, local(`countries.${key}`, { defaultValue: key })].filter(Boolean),
    ]);
    return buildIndex(destinations, skiPasses, Object.fromEntries(names), placeKinds);
  }, [destinations, i18n, language]);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [active, setActive] = useState(-1);
  const [expanded, setExpanded] = useState([]);
  const result = useMemo(() => search(index, skiPasses, query), [index, query]);
  const open = shown && result !== null;
  const ready = index.length > 0;

  const grouped = Boolean(result?.grouped);
  const blocks = open && ready ? (grouped ? result.blocks : firstOf(result.blocks, limit)) : [];
  const single = open && ready ? result.single : null;
  const hidden = open && ready && !grouped ? result.blocks.reduce((n, b) => n + b.items.length, 0) - blocks.reduce((n, b) => n + b.items.length, 0) : 0;
  // what each block shows, in the order it is seen: the keyboard follows it
  const views = blocks.map((block, i) => {
    const long = grouped && block.area !== undefined && block.items.length > AREA_MAX && !expanded.includes(block.area);
    // the general "show more" still cuts a single area; its towns are laid out from all of it
    const all = block.towns && !grouped ? result.blocks[i].items : block.items;
    const runs = block.towns
      ? townRuns(all, long ? AREA_FIRST : block.items.length, long)
      : [{ big: false, cells: block.items.map((item) => ({ item })) }];
    const cut = long && runs.reduce((n, r) => n + r.cells.length, 0) < block.items.length;
    return { block, runs, cut };
  });
  const options = (single ? 1 : 0) + views.reduce((n, v) => n + v.runs.reduce((m, r) => m + r.cells.length, 0) + (v.cut ? 1 : 0), 0);

  const hide = () => {
    setShown(false);
    setActive(-1);
    if (marked()) window.history.back();
    onClose?.();
  };
  const hideRef = useRef(hide);
  hideRef.current = hide;

  // the phone's back button closes the results
  useEffect(() => {
    const onPop = () => {
      if (marked()) return;
      window.history.scrollRestoration = "auto";
      setShown(false);
      setActive(-1);
      input.current?.blur();
      onClose?.();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [onClose]);

  useEffect(() => {
    if (!open || marked()) return;
    // the page stays where it is when the entry is popped
    window.history.scrollRestoration = "manual";
    window.history.pushState({ ...window.history.state, stSearch: true }, "");
  }, [open]);

  // the video waits while the results are open
  useEffect(() => {
    if (!open) return;
    announceSearch(true);
    return () => announceSearch(false);
  }, [open]);

  // a click outside; added late so the click that opened the overlay is not one
  useEffect(() => {
    if (!open && !onClose) return;
    const onClick = (e) => {
      if (!e.composedPath().includes(root.current)) hideRef.current();
    };
    const timer = setTimeout(() => document.addEventListener("click", onClick));
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", onClick);
    };
  }, [open, onClose]);

  // the results fill the screen from the box down, wherever the box is
  useEffect(() => {
    if (!open) return;
    const place = () => root.current?.style.setProperty("--top", `${root.current.getBoundingClientRect().bottom}px`);
    place();
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  // the menu that opened it lets go of the focus a moment later
  useEffect(() => {
    if (!autoFocus) return;
    const timer = setTimeout(() => input.current?.focus(), 50);
    return () => clearTimeout(timer);
  }, [autoFocus]);

  useEffect(() => {
    if (active >= 0) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, id]);

  const change = (value) => {
    setQuery(value);
    setShown(true);
    setLimit(PAGE);
    setActive(-1);
    setExpanded([]);
    panel.current?.scrollTo(0, 0);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      input.current.focus();
      hide();
    } else if (e.target !== input.current) return;
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setShown(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      if (options) setActive((a) => (a < 0 && step < 0 ? options - 1 : (a + step + options) % options));
    } else if (e.key === "Enter") {
      const target = active >= 0 ? active : options === 1 ? 0 : -1;
      if (target >= 0) document.getElementById(`${id}-${target}`)?.click();
    }
  };

  const country = (name) => (name ? t(`countries.${name}`, { defaultValue: name }) : "");
  const number = (n) => t(`search.number.${n}`, { defaultValue: String(n) });
  const count = (n) => t("search.count", { count: n });

  const title = (tt) => {
    if (tt.key === "pass")
      return (
        <>
          {tt.names.join(", ")} <small>{t("search.season", { season: tt.season })}</small>
        </>
      );
    if (tt.areas) {
      const places = t("search.places", { count: tt.count });
      const summary = t(tt.country === "Argentina" ? "search.inProvinces" : "search.inZones", { places, n: tt.areas });
      return (
        <>
          {[tt.name, country(tt.country)].filter(Boolean).join(", ")} <small>{summary}</small>
        </>
      );
    }
    if (!tt.name) return `${country(tt.country)}, ${count(tt.count)}`;
    return (
      <>
        {tt.name}, {country(tt.country)} <small>{count(tt.count)}</small>
      </>
    );
  };
  const heading = (h) => {
    if (h.key === "with") return t("search.with", { pass: skiPasses.passes[h.pass].name });
    if (h.key === "also") return t("search.also", { name: h.name });
    if (h.key === "zone") return h.name;
    if (h.key === "area") return `${h.name}, ${country(h.country)}`;
    return t(`search.${h.key}`);
  };
  const note = (n) => (n.key === "same" ? t("search.samePass", { n: number(n.count) }) : t("search.noPass", { count: n.count }));
  const lines = (item, block) => {
    let days = item.maxDays && t("search.upTo", { count: item.maxDays });
    // after a country it goes in lower case: "Suiza, hasta 5 días"
    if (days && block.showCountry) days = days[0].toLowerCase() + days.slice(1);
    // grouped by pass: the days; anywhere else: the pass, in one line
    if (block.days) {
      const text = [block.showCountry && country(item.country), days].filter(Boolean).join(", ");
      return text && <small>{text}</small>;
    }
    return (
      <>
        {block.showArea && item.area && <small className="st-in">{item.area}</small>}
        {block.showCountry && <small>{country(item.country)}</small>}
        {item.pass && !block.note && <small className="st-pass">{skiPasses.passes[item.pass].name}</small>}
      </>
    );
  };

  let position = 0;
  const kind = (item) => {
    const label = KINDS.get(item.id);
    return label && <small>{t(`search.kind.${label}`)}</small>;
  };
  const option = (item, block, extra, town, className) => {
    const at = position++;
    return (
      // eslint-disable-next-line react/jsx-no-target-blank -- internal page: noopener is enough
      <a key={item.id} className={className} id={`${id}-${at}`} role="option" aria-selected={at === active} href={`/destination/${item.id}`} target="_blank" rel="noopener">
        <Photo src={item.photo} />
        <span>
          <b>{item.name}</b>
          {kind(item)}
          {extra ?? lines(item, block)}
          {town && !CATCH_ALL.test(town.name) && <small className="st-in st-in-town">{t("search.inTown", { town: town.name })}</small>}
        </span>
      </a>
    );
  };

  const run = ({ big, cells }, block, key) => {
    if (!big)
      return (
        <div key={key} role="presentation" className="st-search-grid">
          {cells.map(({ item, town }) => option(item, block, undefined, town, town && "st-kid"))}
        </div>
      );
    const [head, ...places] = cells;
    return (
      <div key={key} role="presentation" className="st-search-town">
        {option(head.item, block)}
        <div role="presentation" className="st-search-grid">
          {places.map(({ item }) => option(item, block, undefined, undefined, "st-kid"))}
        </div>
      </div>
    );
  };

  const more = (block) => {
    const at = position++;
    return (
      <button
        type="button"
        id={`${id}-${at}`}
        role="option"
        aria-selected={at === active}
        className="st-search-more"
        onClick={() => {
          setExpanded((list) => [...list, block.area]);
          // the button goes away: the focus goes to the first place it brought
          requestAnimationFrame(() => document.getElementById(`${id}-${at}`)?.focus({ preventScroll: true }));
        }}
      >
        {t("search.seeAll", { n: block.items.length, area: block.area || t("search.elsewhere") })}
      </button>
    );
  };

  let status_ = "";
  if (open && !ready) status_ = status === "failed" ? t("search.failed") : t("search.loading");
  else if (open) status_ = result.total ? count(result.total) : t("search.empty");

  return (
    <div className="st-search" ref={root} data-tema={darkMode ? "noche" : "nieve"} onKeyDown={onKeyDown}>
      {/* the pages that open it from "Buscar" do not load the type */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap" />
      <div className="st-search-field">
        <SearchIcon aria-hidden="true" />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label={t("search.label")}
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          placeholder={t("search.label")}
          value={query}
          autoFocus={autoFocus}
          autoComplete="off"
          autoCorrect="off"
          spellCheck="false"
          enterKeyHint="search"
          onChange={(e) => change(e.target.value)}
          onFocus={() => setShown(true)}
          onClick={() => setShown(true)}
        />
        {(query || onClose) && (
          <button
            type="button"
            aria-label={t("search.close")}
            onClick={() => {
              change("");
              hide();
              input.current.focus();
            }}
          >
            <CloseIcon />
          </button>
        )}
      </div>
      <p className="st-search-sr" role="status">
        {status_}
      </p>
      {open && (
        <div className="st-search-shade">
          <div className="st-search-panel" ref={panel}>
            <div className="st-search-wrap">
              {(!ready || !result.total) && <p className="st-search-none">{status_}</p>}
              {ready && result.title && result.total > 0 && <h2 className="st-search-title">{title(result.title)}</h2>}
              <div id={`${id}-list`} role="listbox" aria-label={t("search.results")}>
                {single && (
                  <div className="st-search-one" role="group" aria-label={single.name}>
                    {option(single, null, (
                      <>
                        <small>{[single.area, country(single.country)].filter(Boolean).join(", ")}</small>
                        {single.pass && <small className="st-pass">{skiPasses.passes[single.pass].name}</small>}
                      </>
                    ))}
                  </div>
                )}
                {views.map(({ block, runs, cut }, i) => (
                  <div key={i} role="group" aria-labelledby={block.heading ? `${id}-h${i}` : undefined} className={grouped ? "st-search-group st-search-area" : "st-search-group"}>
                    {block.heading && (
                      <div id={`${id}-h${i}`} role="presentation" className="st-search-heading">
                        <b>
                          {heading(block.heading)}
                          {block.count && <small>{grouped ? t("search.places", { count: block.count }) : count(block.count)}</small>}
                        </b>
                        {block.note && <span>{note(block.note)}</span>}
                      </div>
                    )}
                    {runs.map((r, j) => run(r, block, j))}
                    {cut && more(block)}
                  </div>
                ))}
              </div>
              {hidden > 0 && (
                <button type="button" className="st-search-more" onClick={() => setLimit((n) => n + PAGE)}>
                  {t("search.more")}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
