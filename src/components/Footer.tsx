import Link from 'next/link';

const REPUTABLE_SOURCE_LIST = [
  'BBC News',
  'The Guardian',
  'Sky News',
  'Sky Sports',
  'The Independent',
  'The Irish Times',
  'RTÉ News',
  'Associated Press',
  'Reuters',
  'Politico',
  'Euronews',
  'Deutsche Welle',
  'France 24',
  'Al Jazeera',
  'CNA',
  'CBC News',
  'NPR',
  'PBS NewsHour',
  'ABC News (AU)',
  'Ars Technica',
  'ScienceDaily',
  'CNBC',
  'ESPN',
];

export function Footer() {
  return (
    <footer className="mt-10 border-t-[3px] border-double border-[#2C2925] bg-[#EFEAE0]/60 py-8">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <p className="font-display text-2xl font-bold tracking-tight text-[#141413]">
              THE MERIDIAN
            </p>
            <p className="mt-2 font-editorial text-sm leading-relaxed text-[#5C574F]">
              An independent, non-partisan broadsheet news reader. Front-page
              summaries are distilled directly from free, publicly accessible
              news feeds. Opening any headline triggers a second live internet
              search across reputable outlets to assemble an expanded news
              report.
            </p>
            <nav
              aria-label="Footer navigation"
              className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 font-ui text-[11px] font-semibold uppercase tracking-[0.1em]"
            >
              <Link href="/" className="text-[#141413] hover:text-[#8B1E24]">
                Front Page
              </Link>
              <Link
                href="/dispatches"
                className="text-[#141413] hover:text-[#8B1E24]"
              >
                Latest Dispatches
              </Link>
              <Link
                href="/sources"
                className="text-[#141413] hover:text-[#8B1E24]"
              >
                Press Directory
              </Link>
              <Link
                href="/archive"
                className="text-[#141413] hover:text-[#8B1E24]"
              >
                14-Day Archive
              </Link>
              <Link
                href="/interests"
                className="text-[#8B1E24] hover:underline"
              >
                My Curated Desk
              </Link>
            </nav>
          </div>

          <div className="md:col-span-4">
            <h2 className="font-ui text-[11px] font-semibold uppercase tracking-[0.14em] text-[#141413]">
              Active Reputable Sources
            </h2>
            <p className="mt-2 font-ui text-xs leading-relaxed text-[#5C574F]">
              {REPUTABLE_SOURCE_LIST.join(' · ')}
            </p>
          </div>

          <div className="md:col-span-3">
            <h2 className="font-ui text-[11px] font-semibold uppercase tracking-[0.14em] text-[#141413]">
              Editorial Standard
            </h2>
            <p className="mt-2 font-ui text-xs leading-relaxed text-[#5C574F]">
              Opinion columns, commentary blogs, and paywalled tabloids are
              excluded automatically. Every expanded report references and links
              to its original reporting outlets below the article.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
