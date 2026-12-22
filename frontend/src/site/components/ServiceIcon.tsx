import {
  Armchair, Award, BadgeCheck, Building2, Compass, Droplets, Fence, Flower2, Hammer, Handshake, Home, Hotel, Lamp, Layers,
  Leaf, Lightbulb, MapPin, Mountain, Move, PenTool, Recycle, Route, Ruler, ShieldCheck, Sparkles, Sprout, Sun, Tent, TrendingUp,
  Trees, Users, Waves, Wind, Clock, Coins, Plane, Car, TreePine, BedDouble, Boxes, CalendarCheck, ChartLine, ConciergeBell, FileCheck,
  Globe, KeyRound, Timer, Triangle, SolarPanel, type LucideIcon,
} from 'lucide-react';

const MAP: Record<string, LucideIcon> = {
  trees: Trees, tree: TreePine, 'tree-pine': TreePine, home: Home, house: Home, waves: Waves, pool: Waves, sprout: Sprout, sun: Sun,
  hammer: Hammer, mountain: Mountain, leaf: Leaf, ruler: Ruler, compass: Compass, building: Building2, 'building-2': Building2,
  droplets: Droplets, fence: Fence, flower: Flower2, 'flower-2': Flower2, lamp: Lamp, armchair: Armchair, 'trending-up': TrendingUp,
  recycle: Recycle, 'pen-tool': PenTool, move: Move, route: Route, 'map-pin': MapPin, clock: Clock, 'shield-check': ShieldCheck,
  sparkles: Sparkles, award: Award, 'badge-check': BadgeCheck, handshake: Handshake, hotel: Hotel, layers: Layers, lightbulb: Lightbulb,
  tent: Tent, users: Users, wind: Wind, coins: Coins, plane: Plane, car: Car, 'bed-double': BedDouble, boxes: Boxes,
  'calendar-check': CalendarCheck, 'chart-line': ChartLine, 'concierge-bell': ConciergeBell, 'file-check': FileCheck, globe: Globe,
  'key-round': KeyRound, timer: Timer, triangle: Triangle, 'solar-panel': SolarPanel,
};

export function ServiceIcon({ name, className = 'h-5 w-5', strokeWidth = 1.4 }: { name?: string | null; className?: string; strokeWidth?: number }) {
  const key = (name ?? '').toLowerCase().replace(/([a-z])([A-Z])/g, '$1-$2').replace(/_/g, '-').toLowerCase();
  const Icon = MAP[key] ?? MAP[key.replace(/-\d+$/, '')] ?? Sparkles;
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
