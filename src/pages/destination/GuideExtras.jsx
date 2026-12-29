import useText from "./guideText";
import { ExternalLink, Head } from "./GuideSections";

// The extra blocks of a destination, one component per `type` of guiaDestino.json.

const fold = (value) => value.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Grouped places with links (a wine route).
function Zones({ block }) {
  const text = useText();
  return (
    <div className="st-wine">
      <section id={block.id} className="st-w st-sec st-guide" aria-labelledby={`${block.id}-title`}>
        <Head id={block.id} title={text(block.title)} sub={text(block.subtitle)} />
        <ul className="st-zones">
          {block.zones.map((zone) => (
            <li key={zone.id}>
              <h3>
                {zone.name} <span>{text(zone.driveTime)}</span>
              </h3>
              <ul>
                {zone.wineries.map((winery) => (
                  <li key={winery.name}>
                    <ExternalLink href={winery.url}>
                      <b>{winery.name}</b> <span>{text(winery.offers)}</span>
                    </ExternalLink>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        {block.note && <p className="st-note">{text(block.note)}</p>}
      </section>
    </div>
  );
}

// An organizer is a link only when the destination has a business with exactly that name.
function Organizer({ organizer, businesses }) {
  const text = useText();
  const listed =
    organizer.businessName && businesses.some((b) => fold(b.companyName ?? "") === fold(organizer.businessName));
  const content = (
    <>
      <b>{organizer.name}</b> <span>{text(organizer.text)}</span>
    </>
  );
  return listed ? <a href="#providers">{content}</a> : <div>{content}</div>;
}

// Facts, who runs it and the stops in order.
function Journey({ block, businesses }) {
  const text = useText();
  return (
    <section id={block.id} className="st-journey" aria-labelledby={`${block.id}-title`}>
      <div className="st-w">
        <div>
          <Head id={block.id} title={text(block.title)} sub={text(block.subtitle)} />
          {block.facts?.length > 0 && (
            <dl>
              {block.facts.map((fact) => (
                <div key={fact.label.en}>
                  <dt>{text(fact.label)}</dt>
                  <dd>{text(fact.value)}</dd>
                </div>
              ))}
            </dl>
          )}
          {block.organizers?.length > 0 && (
            <div className="st-organizers">
              <h3>{text(block.organizersTitle)}</h3>
              <ul>
                {block.organizers.map((organizer) => (
                  <li key={organizer.name}>
                    <Organizer organizer={organizer} businesses={businesses} />
                  </li>
                ))}
              </ul>
              {block.note && <p className="st-note">{text(block.note)}</p>}
            </div>
          )}
        </div>
        {block.stops?.length > 0 && (
          <ol className="st-stops">
            {block.stops.map((stop) => (
              <li key={stop.name}>
                <b>{stop.name}</b> <span>{text(stop.text)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

// Places in chronological order.
function Timeline({ block }) {
  const text = useText();
  return (
    <section id={block.id} className="st-w st-sec st-timeline" aria-labelledby={`${block.id}-title`}>
      <div className="st-intro">
        <Head id={block.id} title={text(block.title)} />
        <div>
          {block.paragraphs?.map((paragraph) => (
            <p key={paragraph.en}>{text(paragraph)}</p>
          ))}
        </div>
      </div>
      <ol>
        {block.items.map((item) => (
          <li key={item.name.en}>
            <p>{text(item.when)}</p>
            <h3>{text(item.name)}</h3>
            <span>{text(item.text)}</span>
            <strong>{text(item.today)}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

// Photo cards.
function Places({ block }) {
  const text = useText();
  return (
    <section id={block.id} className="st-w st-sec st-cardsline" aria-labelledby={`${block.id}-title`}>
      <Head id={block.id} title={text(block.title)} sub={text(block.subtitle)} />
      <ul>
        {block.items.map((item) => (
          <li key={item.name.en}>
            <img src={item.photo} alt={text(item.name)} loading="lazy" />
            <h3>{text(item.name)}</h3>
            <span>{text(item.text)}</span>
            <strong>{text(item.detail)}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

const TYPES = { zones: Zones, journey: Journey, timeline: Timeline, places: Places };

export default function GuideExtras({ extras, businesses }) {
  return extras.map((block) => {
    const Block = TYPES[block.type];
    return <Block key={block.id} block={block} businesses={businesses} />;
  });
}
