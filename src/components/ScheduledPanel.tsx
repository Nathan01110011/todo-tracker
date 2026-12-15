import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, Plus } from 'lucide-react';
import { addDays, addMonths, format, isValid, parseISO, startOfMonth, startOfWeek } from 'date-fns';
import { SiteSelect } from './SiteControls';
import type { Place } from '../types';

const statuses = ['Interested', 'Planned', 'Booked', 'Attended', 'Cancelled'] as const;
type Status = typeof statuses[number];
const statusOf = (p: Place): Status => {
  if (p.status === 'Visited') return 'Attended';
  const match = (p.notes || '').match(/^(Interested|Planned|Booked|Attended|Cancelled)(?=\b)/i);
  return statuses.find(s => s.toLowerCase() === match?.[1].toLowerCase()) || 'Interested';
};
const validDate = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d) && isValid(parseISO(d));
export const scheduledPlaces = (places: Place[]) => places.filter(p => validDate(p.eventStartDate)).sort((a,b) => a.eventStartDate!.localeCompare(b.eventStartDate!) || a.name.localeCompare(b.name));
const dayLabel = (d: string) => format(parseISO(d), 'EEE, d MMM yyyy');
const endOf = (p: Place) => validDate(p.eventEndDate) && p.eventEndDate! >= p.eventStartDate! ? p.eventEndDate! : p.eventStartDate!;
export default function ScheduledPanel({places, loading, isOwner, onOpen, onAdd, onUpdate}: {
  places: Place[]; loading: boolean; isOwner: boolean; onOpen: (p: Place) => void; onAdd: () => void; onUpdate: (p: Place, updates: Partial<Place>) => Promise<void>;
}) {
  const [view, setView] = useState<'timeline'|'calendar'>('timeline');
  const [filter, setFilter] = useState('Upcoming');
  const [region, setRegion] = useState('All');
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [saving, setSaving] = useState(false);
  const today = format(new Date(), 'yyyy-MM-dd');
  const all = scheduledPlaces(places);
  const upcoming = all.filter(p => endOf(p) >= today && !['Attended','Cancelled'].includes(statusOf(p)));
  const items = all.filter(p => (region === 'All' || p.scope === region) && (p.name+' '+p.address+' '+p.notes).toLowerCase().includes(query.trim().toLowerCase()) && (filter === 'All' || (filter === 'Upcoming' ? upcoming.includes(p) : statusOf(p) === filter)));
  const groups = [...new Set(items.map(p => p.eventStartDate!.slice(0,7)))];
  const first = startOfWeek(startOfMonth(month), {weekStartsOn:1});
  async function changeStatus(p: Place, status: Status) {
    setSaving(true);
    try {
      const notes = (p.notes || '').replace(/^\[(Interested|Planned|Booked|Attended|Cancelled)\]\s*/i,'').replace(/^(Interested|Planned|Booked|Attended|Cancelled)(?:\s*\([^)]*\))?[;.]?\s*/i,'');
      await onUpdate(p, {notes: status + (notes ? '; ' + notes : ''), status: status === 'Attended' ? 'Visited' : 'To Do'});
    } finally { setSaving(false); }
  }
  return <section className="collection-panel w-full overflow-auto" aria-label="Scheduled activities">
    <div className="max-w-5xl mx-auto p-3 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-bold">Your upcoming plans</h2><p className="collection-caption">Across all trackers · dates are local to the event</p></div>
        {isOwner && <button type="button" className="primary-button" onClick={onAdd}><Plus size={18}/> Add event</button>}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[['Upcoming',upcoming.length],['Booked',upcoming.filter(p=>statusOf(p)==='Booked').length],['To book',upcoming.filter(p=>['Interested','Planned'].includes(statusOf(p))).length]].map(([label,count])=><div key={label} className="border rounded-xl p-3"><p className="collection-caption">{label}</p><strong className="text-2xl">{count}</strong></div>)}
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <div className="view-switch" role="group" aria-label="Schedule layout"><button type="button" aria-pressed={view==='timeline'} className={view==='timeline'?'is-active':''} onClick={()=>setView('timeline')}>Timeline</button><button type="button" aria-pressed={view==='calendar'} className={view==='calendar'?'is-active':''} onClick={()=>{setView('calendar'); if(items.length && !items.some(p=>p.eventStartDate!.slice(0,7)===format(month,'yyyy-MM'))) setMonth(startOfMonth(parseISO(items[0].eventStartDate!)));}}>Calendar</button></div>
        <SiteSelect aria-label="Schedule status" value={filter} onChange={e=>setFilter(e.target.value)}>{['Upcoming','All',...statuses].map(s=><option key={s} value={s}>{s}</option>)}</SiteSelect>
        <SiteSelect aria-label="Schedule region" value={region} onChange={e=>setRegion(e.target.value)}>{['All',...new Set(all.map(p=>p.scope))].map(s=><option key={s} value={s}>{s==='All'?'All trackers':s}</option>)}</SiteSelect>
        <label className="collection-search"><input type="search" aria-label="Search scheduled events" placeholder="Search events…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      </div>
      {loading ? <p role="status">Loading scheduled activities…</p> : view==='calendar' ? <div className="border rounded-xl p-2 sm:p-4">
        <div className="flex justify-between items-center mb-3"><button type="button" className="icon-button" aria-label="Previous month" onClick={()=>setMonth(m=>addMonths(m,-1))}><ChevronLeft/></button><h3 className="font-bold">{format(month,'MMMM yyyy')}</h3><button type="button" className="icon-button" aria-label="Next month" onClick={()=>setMonth(m=>addMonths(m,1))}><ChevronRight/></button></div>
        <div className="grid grid-cols-7 gap-1">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><div className="text-center text-xs" key={d}>{d}</div>)}{Array.from({length:42},(_,i)=>{const d=addDays(first,i), iso=format(d,'yyyy-MM-dd');return <div key={iso} className={'border rounded min-w-0 min-h-[72px] p-1 '+(d.getMonth()!==month.getMonth()?'opacity-50':'')}><span className="text-xs" aria-current={iso===today?'date':undefined}>{d.getDate()}</span>{items.filter(p=>p.eventStartDate!<=iso && endOf(p)>=iso).map(p=><button key={p.id} type="button" title={p.name+' · '+statusOf(p)} onClick={()=>onOpen(p)} className="block w-full text-left text-xs truncate underline">{p.name}</button>)}</div>;})}</div>
      </div> : items.length ? groups.map(g=><div key={g} className="space-y-2"><h3 className="font-bold flex items-center gap-2"><CalendarDays size={18}/>{format(parseISO(g+'-01'),'MMMM yyyy')}</h3>{items.filter(p=>p.eventStartDate!.startsWith(g)).map(p=><article key={p.id} className="border rounded-xl p-3 sm:p-4 flex flex-wrap items-start gap-3">
        <div className="text-center border rounded-lg p-2 min-w-[58px]"><div className="text-xs uppercase">{format(parseISO(p.eventStartDate!),'MMM')}</div><strong className="text-2xl">{format(parseISO(p.eventStartDate!),'d')}</strong></div>
        <div className="flex-1 min-w-[150px]"><button type="button" className="font-bold text-left hover:underline" onClick={()=>onOpen(p)}>{p.name}</button><p className="collection-caption">{dayLabel(p.eventStartDate!)}{endOf(p)!==p.eventStartDate?' – '+dayLabel(endOf(p)):''}</p><p className="text-sm flex items-start gap-1"><MapPin size={15} className="shrink-0"/>{p.address || p.scope}</p><p className="collection-caption">{p.scope} · {statusOf(p)}{p.eventStartDate!>=today?' · '+Math.round((Date.parse(p.eventStartDate!)-Date.parse(today))/86400000)+' days away':''}</p></div>
        {isOwner && <div className="w-36"><SiteSelect aria-label={'Booking status for '+p.name} disabled={saving} value={statusOf(p)} onChange={e=>void changeStatus(p,e.target.value as Status)}>{statuses.map(s=><option key={s} value={s}>{s}</option>)}</SiteSelect></div>}
      </article>)}</div>) : <div className="collection-empty"><CalendarDays size={32}/><p>No events match these filters.</p><button type="button" className="secondary-button" onClick={()=>{setFilter('All');setRegion('All');setQuery('');}}>Reset filters</button></div>}
    </div>
  </section>;
}
