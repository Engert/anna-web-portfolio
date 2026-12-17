import Link from "next/link";
import { supabase } from "@/lib/supabase";

// Fetch fresh data on every visit. Without this, Next.js may build the page
// once at deploy time, and new posts wouldn't appear until the next push.
export const dynamic = "force-dynamic";

// ---------- TEXT: headings shown on the page ----------
const PAGE_TITLE = "Aktuellt";
const UPCOMING_HEADING = "Pågående och kommande";
const PAST_HEADING = "Tidigare";
const EMPTY_TEXT = "Inget att visa just nu.";
// ---------- END OF TEXT ----------

// Turns "2026-01-10" into "10 januari 2026".
// timeZone "UTC" stops the date shifting by one day depending on the server's time zone.
function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString("sv-SE", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

// The date line for an item: a single date, a range, or nothing
function formatDates(start, end) {
  if (!start) return null;
  if (!end || end === start) return formatDate(start);
  return `${formatDate(start)} – ${formatDate(end)}`;
}

// One section of the page (upcoming or past). Hidden entirely if it has no items.
function NewsList({ heading, items }) {
  if (items.length === 0) return null;

  return (
    <section className="mt-10">
      <h2 className="text-2xl font-semibold text-gray-600 mb-4">{heading}</h2>
      <ul className="flex flex-col gap-6">
        {items.map((item) => (
          <li key={item.id}>
            {/* Title, as a link if the item has one */}
            <p className="font-medium text-gray-700">
              {item.link ? (
                <a href={item.link} target="_blank" rel="noopener noreferrer" className="underline hover:text-gray-400">{item.title}</a>
              ) : (
                item.title
              )}
            </p>
            {item.place && <p className="text-gray-500">{item.place}</p>}
            {formatDates(item.start_date, item.end_date) && (
              <p className="text-gray-400 text-sm">
                {formatDates(item.start_date, item.end_date)}
              </p>
            )}
            {/* whitespace-pre-line keeps line breaks written in the text */}
            {item.body && (
              <p className="text-gray-600 mt-2 whitespace-pre-line">{item.body}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function NewsPage() {
  // Sorted by start date, soonest first. Items without a date go last.
  const { data: items, error } = await supabase
    .from("news")
    .select("*")
    .order("start_date", { ascending: true, nullsFirst: false });

  if (error) {
    console.error(error);
    return <p>Failed to load news.</p>;
  }

  // Today as "YYYY-MM-DD". Dates in this format sort correctly as plain text,
  // so they can be compared with < directly.
  const today = new Date().toISOString().slice(0, 10);

  // An item is past once its last day is before today.
  // Last day = end date, or the start date for single-day items.
  // Items with no dates at all count as current.
  function isPast(item) {
    const lastDay = item.end_date || item.start_date;
    return Boolean(lastDay) && lastDay < today;
  }

  const upcoming = items.filter((item) => !isPast(item)); // soonest first
  const past = items.filter(isPast).reverse(); // most recent first

  return (
    <main className="min-h-screen p-8">
      <Link href="/" className="text-gray-400 hover:text-gray-600 text-sm">
        ← Home
      </Link>

      <div className="max-w-3xl mx-auto mt-6">
        <h1 className="text-4xl font-bold text-gray-600 mb-6 text-center">
          {PAGE_TITLE}
        </h1>

        {items.length === 0 && (
          <p className="text-center text-gray-400">{EMPTY_TEXT}</p>
        )}

        <NewsList heading={UPCOMING_HEADING} items={upcoming} />
        <NewsList heading={PAST_HEADING} items={past} />
      </div>
    </main>
  );
}