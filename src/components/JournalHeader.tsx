import { Search, Calendar, Camera, Music, Settings, X, PenLine, UserRound } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Logo } from "@/components/Logo";

interface JournalHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAddEntry: () => void;
  onFilterToday?: () => void;
  onFilterPhotos?: () => void;
  onFilterMusic?: () => void;
  activeFilter?: 'all' | 'today' | 'photos' | 'music';
  onClearFilters?: () => void;
}

export function JournalHeader({ searchQuery, onSearchChange, onAddEntry, onFilterToday, onFilterPhotos, onFilterMusic, activeFilter = 'all', onClearFilters }: JournalHeaderProps) {
  const navigate = useNavigate();
  
  return (
    <header className="relative overflow-hidden border-b border-journal-accent/30 bg-gradient-hero">
      <div className="pointer-events-none absolute inset-0 paper-texture opacity-20" />

      <div className="relative mx-auto max-w-5xl px-4 pb-6 pt-5 sm:px-6 sm:pb-8 sm:pt-7">
        <div className="mb-7 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Logo size="sm" className="shrink-0" />
            <div className="border-l border-journal-accent/50 pl-3">
              <p className="text-xs font-medium uppercase text-primary">A personal journal</p>
              <p className="text-sm text-muted-foreground">Moments, kept close</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate("/profile")}
              className="border-journal-accent/40 bg-card/70"
              aria-label="Profile"
              title="Profile"
            >
              <UserRound className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate("/settings")}
              className="border-journal-accent/40 bg-card/70"
              aria-label="Settings"
              title="Settings"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="mb-6 max-w-3xl">
          <h1 className="font-display text-4xl font-medium leading-tight text-foreground sm:text-5xl">
            Whispers of Time
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-journal-text-soft sm:text-base">
            A quiet place to gather the days, people, and little moments you want to remember.
          </p>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search your memories..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="h-11 border-journal-accent/40 bg-card/80 pl-10 shadow-paper"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeFilter !== 'all' && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={onClearFilters}
                className="border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15"
                title="Clear filters"
              >
                <X className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Clear</span>
              </Button>
            )}
            <Button 
              variant="outline" 
              size="sm"
              onClick={onFilterToday}
              className={activeFilter === 'today' ? 'border-primary/40 bg-primary/10 text-primary' : 'border-journal-accent/40'}
              aria-pressed={activeFilter === 'today'}
              title="Today"
            >
              <Calendar className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Today</span>
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={onFilterPhotos}
              className={activeFilter === 'photos' ? 'border-primary/40 bg-primary/10 text-primary' : 'border-journal-accent/40'}
              aria-pressed={activeFilter === 'photos'}
              title="Photos"
            >
              <Camera className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Photos</span>
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={onFilterMusic}
              className={activeFilter === 'music' ? 'border-primary/40 bg-primary/10 text-primary' : 'border-journal-accent/40'}
              aria-pressed={activeFilter === 'music'}
              title="Music"
            >
              <Music className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Music</span>
            </Button>
            <Button
              onClick={onAddEntry}
              size="sm"
              className="ml-auto shrink-0 shadow-soft"
              title="Write a new entry"
            >
              <PenLine className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Write</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}