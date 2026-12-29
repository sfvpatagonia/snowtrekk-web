import { HeadActions, HeadMeta } from "./GuideSections";

// Head of a page with a video: beside a vertical one on wide screens, above it on mobile.
export default function VideoHead({ className, crumb, name, meta, first, firstLang, actions, hasStay, children }) {
  const word = Math.max(...name.split(/[\s-]+/).map((part) => part.length));
  return (
    <div className={className} style={{ "--word": word }}>
      <div>
        {crumb && <p className="st-crumb">{crumb}</p>}
        <h1 className="st-t">{name}</h1>
        <HeadMeta {...meta} />
        {first && <p className="st-first" lang={firstLang}>{first}</p>}
      </div>
      <HeadActions actions={actions} hasStay={hasStay}>
        {children}
      </HeadActions>
    </div>
  );
}
