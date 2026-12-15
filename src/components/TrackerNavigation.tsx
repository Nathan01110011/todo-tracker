import { MapPin, LocateFixed, Route, BookOpen, Bookmark, Settings, Moon, Sun, LogIn, LogOut, Sparkles, RotateCcw, CalendarDays } from 'lucide-react';

export type TrackerSection = 'Places' | 'Would Return' | 'Nearby' | 'Trips' | 'Diary' | 'Experiences' | 'Scheduled' | 'Pins';

const sections = [
  { name: 'Places', icon: MapPin },
  { name: 'Would Return', icon: RotateCcw },
  { name: 'Nearby', icon: LocateFixed },
  { name: 'Trips', icon: Route },
  { name: 'Scheduled', icon: CalendarDays },
  { name: 'Diary', icon: BookOpen },
  { name: 'Experiences', icon: Sparkles },
  { name: 'Pins', icon: Bookmark },
] as const;

interface Props {
  activeSection: TrackerSection;
  onNavigate: (section: TrackerSection) => void;
  counts: Partial<Record<TrackerSection, number>>;
  isOwner: boolean;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onSettings: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export default function TrackerNavigation(props: Props) {
  return (
    <aside className="tracker-navigation">
      <div className="tracker-brand"><span className="brand-symbol"><MapPin size={24} strokeWidth={2} /></span><span>ToDo<span className="brand-secondary">Tracker</span></span></div>
      <nav className="section-navigation" aria-label="Main navigation">
        {sections.map(({ name, icon: Icon }) => (
          <button key={name} type="button" aria-label={name === 'Experiences' ? 'Experiences · Explore' : name} onClick={() => props.onNavigate(name)} className={`section-link ${props.activeSection === name ? 'is-active' : ''}`} aria-current={props.activeSection === name ? 'page' : undefined}>
            <Icon size={20} strokeWidth={props.activeSection === name ? 2.3 : 1.8} />
            <span className={name === 'Experiences' || name === 'Would Return' ? 'section-label-desktop' : undefined}>{name}</span>{name === 'Experiences' && <span className="section-label-mobile">Explore</span>}{name === 'Would Return' && <span className="section-label-mobile">Return</span>}
            {props.counts[name] !== undefined && <span className="section-count">{props.counts[name]}</span>}
          </button>
        ))}
      </nav>
      <div className="navigation-footer">
        <button type="button" className="utility-link" onClick={props.onToggleTheme}>{props.isDarkMode ? <Sun size={18} /> : <Moon size={18} />} {props.isDarkMode ? 'Light mode' : 'Dark mode'}</button>
        {props.isOwner && <button type="button" className="utility-link" onClick={props.onSettings}><Settings size={18} /> Settings</button>}
        <div className="account-status"><span className="account-avatar">{props.isOwner ? <MapPin size={18} /> : <LogIn size={18} />}</span><div><strong>{props.isOwner ? 'Your tracker' : 'View only'}</strong><button type="button" onClick={props.isOwner ? props.onSignOut : props.onSignIn}>{props.isOwner ? 'Sign out' : 'Owner sign in'} {props.isOwner && <LogOut size={12} />}</button></div></div>
      </div>
    </aside>
  );
}
