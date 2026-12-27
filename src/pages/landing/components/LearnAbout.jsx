import { Link } from "react-router-dom";

export default function LearnAbout({ destination }) {
  return (
    <section className="flex flex-col gap-6 py-6 bg-[var(--soft)] rounded-lg">
      <h2 className="text-center text-2xl font-bold uppercase">
        Learn about
      </h2>
      <div className="flex flex-col lg:flex-row w-full h-auto">
        <div className="flex w-full px-4 lg:w-1/2 justify-center items-center ">
          <img
            src={destination.Images?.[0]?.url || ""}
            alt={destination.name}
            className="aspect-video w-3/4 lg:aspect-square bg-center object-cover rounded-2xl border-3 border-green-700"
          />
        </div>
        <div className="flex flex-col w-full px-4 lg:w-1/2 gap-4">
          <h3 className="text-center text-lg font-bold uppercase">
            {destination.name}
          </h3>
          <pre className="text-sm text-left w-3/4 lg:w-full lg:px-8 py-2 mx-auto">
            {destination.description}
          </pre>
          <div className="flex px-8 justify-end">
            <Link to={`/destination/${destination.id}`} className="button">
              Go to {destination.name}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
