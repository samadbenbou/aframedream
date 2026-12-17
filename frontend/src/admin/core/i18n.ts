import { useTranslation } from 'react-i18next';

/** Admin translations (namespace "admin"). */
export function useT() {
  const { t, i18n } = useTranslation('admin');
  return { t, i18n };
}

/** Translate an enum value (status, source, role…) with a readable fallback. */
export function useEnumLabel() {
  const { t } = useTranslation('admin');
  return (group: string, value: string | null | undefined) => {
    if (!value) return '—';
    return t(`enums.${group}.${value}`, { defaultValue: humanize(value) });
  };
}

export function humanize(value: string): string {
  return value.replace(/[_.-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
