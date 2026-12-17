/** Curated Lucide icon picker for services / collections (static imports keep the bundle small). */
import clsx from 'clsx';
import {
  Axe, Building2, Compass, Droplets, Fence, Flame, Flower2, Hammer, HardHat, Home, House, Lamp, Landmark, Leaf, LineChart, MapPin, Mountain,
  Palmtree, PencilRuler, Ruler, Shield, ShieldCheck, Sofa, Sparkles, Sprout, Sun, SunMedium, Tent, TreePine, Trees, TrendingUp, Waves, Wrench, Zap,
  Banknote, Plane, Route, Recycle, Clock, Users, Handshake, BadgeCheck, Layers, Warehouse, BedDouble, Boxes, CalendarCheck, ChartLine,
  ConciergeBell, FileCheck, Globe, KeyRound, Move, PenTool, Timer, Triangle, type LucideIcon,
} from 'lucide-react';
import { Input } from './ui';

export const ICONS: Record<string, LucideIcon> = {
  hammer: Hammer, axe: Axe, 'hard-hat': HardHat, ruler: Ruler, 'pencil-ruler': PencilRuler, wrench: Wrench, compass: Compass,
  home: Home, house: House, tent: Tent, warehouse: Warehouse, 'building-2': Building2, landmark: Landmark, layers: Layers,
  'tree-pine': TreePine, trees: Trees, leaf: Leaf, sprout: Sprout, 'flower-2': Flower2, palmtree: Palmtree, mountain: Mountain,
  waves: Waves, droplets: Droplets, sun: Sun, 'sun-medium': SunMedium, zap: Zap, flame: Flame, recycle: Recycle,
  fence: Fence, lamp: Lamp, sofa: Sofa, sparkles: Sparkles, shield: Shield, 'shield-check': ShieldCheck, 'badge-check': BadgeCheck,
  'trending-up': TrendingUp, 'line-chart': LineChart, banknote: Banknote, plane: Plane, route: Route, 'map-pin': MapPin, clock: Clock,
  users: Users, handshake: Handshake, 'bed-double': BedDouble, boxes: Boxes, 'calendar-check': CalendarCheck, 'chart-line': ChartLine,
  'concierge-bell': ConciergeBell, 'file-check': FileCheck, globe: Globe, 'key-round': KeyRound, move: Move, 'pen-tool': PenTool, timer: Timer, triangle: Triangle,
};

export function IconPreview({ name, className }: { name?: string | null; className?: string }) {
  const Icon = name ? ICONS[name] : undefined;
  return Icon ? <Icon className={className ?? 'h-4 w-4'} aria-hidden /> : null;
}

export function IconPicker({ value, onChange }: { value?: string | null; onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-8 gap-1">
        {Object.entries(ICONS).map(([name, Icon]) => (
          <button key={name} type="button" title={name} aria-label={name} aria-pressed={value === name} onClick={() => onChange(name)}
            className={clsx('flex h-8 items-center justify-center rounded border transition-colors',
              value === name ? 'border-taupe bg-taupe text-ivory dark:border-sage dark:bg-sage dark:text-charcoal' : 'border-transparent text-taupe hover:border-line hover:bg-ivory dark:text-ivory/60 dark:hover:border-night-3 dark:hover:bg-night-3')}>
            <Icon className="h-4 w-4" />
          </button>
        ))}
      </div>
      <Input value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="lucide icon name" dir="ltr" className="h-8 text-[12px]" aria-label="Icon name" />
    </div>
  );
}
