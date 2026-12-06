'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

interface SubPageHeaderProps {
  activePath?: string;
  rightAction?: ReactNode;
}

const QUICK_LINKS = [
  { href: '/dispatches', label: 'Dispatches' },
  { href: '/sources', label: 'Sources' },
  { href: '/archive', label: 'Archive' },
  { href: '/interests', label: 'My Desk' },
];

export function SubPageHeader({ activePath, rightAction }: SubPageHeaderProps) {
  return (
    <header className="border-b border-[#D4CCC0] bg-[#F7F4EE]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-ui text-xs font-semibold uppercase tracking-[0.12em] text-[#141413] hover:text-[#8B1E24] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Front Page</span>
          </Link>

          <Link
            href="/"
            className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141413]"
          >
            THE MERIDIAN
          </Link>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
            <nav
              aria-label="Global Meridian pages"
              className="flex flex-wrap items-center gap-1 sm:gap-2"
            >
              {QUICK_LINKS.map((item) => {
                const isActive = activePath === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-2 py-1 font-ui text-[11px] uppercase tracking-[0.1em] transition-colors ${
                      isActive
                        ? 'bg-[#141413] text-[#F7F4EE] font-semibold'
                        : 'text-[#5C574F] hover:text-[#141413] hover:bg-[#EFEAE0]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            {rightAction}
          </div>
        </div>
      </div>
    </header>
  );
}
