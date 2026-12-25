import type { Entry } from './dates';

/** Colours of the calendar: one family per kind, so invoices to collect and to pay stand out from meetings. */
const STYLES: Record<string, string> = {
  meeting: 'bg-taupe text-ivory dark:bg-taupe-light dark:text-charcoal',
  site_visit: 'bg-[#5f6b45] text-white dark:bg-[#a9b88a] dark:text-charcoal',
  call: 'bg-[#3a5163] text-white dark:bg-[#9db6c9] dark:text-charcoal',
  delivery: 'bg-[#7a5418] text-white dark:bg-[#d9b06a] dark:text-charcoal',
  other: 'bg-charcoal-soft text-ivory dark:bg-ivory/70 dark:text-charcoal',
  task: 'border border-taupe/40 bg-white text-charcoal dark:border-ivory/30 dark:bg-night dark:text-ivory',
  lead_meeting: 'bg-[#e3e9ee] text-[#3a5163] dark:bg-[#3a5163]/50 dark:text-[#cfdde8]',
  invoice_due: 'bg-[#e6eedf] text-[#3f5b31] dark:bg-[#3f5b31]/50 dark:text-[#d3e5c5]',
  supplier_due: 'bg-[#f5e1de] text-[#8a352c] dark:bg-[#8a352c]/50 dark:text-[#f3c0b8]',
  leave: 'bg-[#efe4f0] text-[#5d3f63] dark:bg-[#5d3f63]/60 dark:text-[#e5cfe9]',
};
export const entryStyle = (e: Entry) => STYLES[e.type] ?? STYLES.other;
