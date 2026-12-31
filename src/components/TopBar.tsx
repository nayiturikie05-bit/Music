import { useState } from "react";
import { Menu, X } from "lucide-react";
import { NavSection } from "../types";

interface TopBarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onNewSong: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: "create", label: "Create" },
  { id: "lyrics", label: "Lyrics" },
  { id: "studio", label: "Studio" },
  { id: "library", label: "Library" },
  { id: "plans", label: "Plans" },
];

export function TopBar({ activeSection, onSelectSection, onNewSong }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#262A34] bg-[#0D0E11]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-10">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleSelect("create")}
          className="font-display text-lg font-bold tracking-tight text-[#F2F0EC] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4943A]"
        >
          MUSICGENIUS AI
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4943A] ${
                  isActive ? "text-[#F2F0EC]" : "text-[#9B9A96] hover:text-[#F2F0EC]"
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#D4943A]" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onNewSong}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#D4943A] px-4 py-2 text-sm font-semibold text-[#0D0E11] whitespace-nowrap shrink-0 transition-colors hover:bg-[#E2A852] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4943A]"
          >
            New Song
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-[#262A34] p-2 text-[#F2F0EC] hover:bg-[#1B1E25]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav className="md:hidden border-t border-[#262A34] bg-[#14161B] px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  isActive ? "bg-[#1B1E25] text-[#D4943A]" : "text-[#F2F0EC] hover:bg-[#1B1E25]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNewSong();
            }}
            className="mt-2 block w-full rounded-lg bg-[#D4943A] px-3 py-2.5 text-center text-sm font-semibold text-[#0D0E11]"
          >
            New Song
          </button>
        </nav>
      )}
    </header>
  );
}
