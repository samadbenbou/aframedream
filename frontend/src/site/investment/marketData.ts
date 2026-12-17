import type { CollectionItem, MarketIndicatorData, MarketSeriesData } from '@/lib/types';
import type { TFunction } from 'i18next';

/**
 * Official 2025 tourism figures (Ministry of Tourism / Tourism Observatory / Office des Changes).
 * Used ONLY when the CMS has no market_indicators / market_series entries yet, so the page never shows empty charts.
 * Figures are market context — never project returns.
 */
const MINISTRY = 'https://mtaess.gov.ma/fr/chiffres-cles/';
const OC = 'https://www.oc.gov.ma';

const INDICATORS: Array<{ key: string; data: MarketIndicatorData }> = [
  { key: 'arrivals', data: { value: 19.8, unit: 'M', year: 2025, change: '+14%', scope: 'national', source: 'Ministry of Tourism', source_url: MINISTRY } },
  { key: 'overnights', data: { value: 43.4, unit: 'M', year: 2025, change: '+9%', scope: 'national', source: 'Tourism Observatory', source_url: MINISTRY } },
  { key: 'receipts', data: { value: 138, unit: 'Md MAD', year: 2025, change: '+21%', scope: 'national', source: 'Office des Changes', source_url: OC } },
  { key: 'marrakechOvernights', data: { value: 13.66, unit: 'M', year: 2025, change: '+3%', scope: 'marrakech', source: 'Tourism Observatory', source_url: MINISTRY } },
  { key: 'marrakechOccupancy', data: { value: 73, unit: '%', year: 2025, scope: 'marrakech', source: 'Tourism Observatory', source_url: MINISTRY } },
  { key: 'essaouiraOvernights', data: { value: 1.249, unit: 'M', year: 2025, change: '+7%', scope: 'essaouira', source: 'Tourism Observatory', source_url: MINISTRY } },
];

const SERIES: Array<{ key: string; data: MarketSeriesData }> = [
  {
    key: 'arrivals',
    data: {
      unit: 'M', chart: 'bar', source: 'Ministry of Tourism', source_url: MINISTRY,
      points: [{ label: '2019', value: 12.9 }, { label: '2022', value: 10.9 }, { label: '2023', value: 14.5 }, { label: '2024', value: 17.4 }, { label: '2025', value: 19.8 }],
    },
  },
  {
    key: 'receipts',
    data: {
      unit: 'Md MAD', chart: 'bar', source: 'Office des Changes', source_url: OC,
      points: [{ label: '2023', value: 104.7 }, { label: '2024', value: 112.5 }, { label: '2025', value: 138 }],
    },
  },
];

export function fallbackIndicators(t: TFunction): CollectionItem<MarketIndicatorData>[] {
  return INDICATORS.map((it, i) => ({ id: -(i + 1), group: 'market_indicators', title: t(`investment.market.indicators.${it.key}`), body: null, data: it.data }));
}

export function fallbackSeries(t: TFunction): CollectionItem<MarketSeriesData>[] {
  return SERIES.map((it, i) => ({ id: -(i + 101), group: 'market_series', title: t(`investment.market.series.${it.key}`), body: null, data: it.data }));
}

/** Localised unit label ("M" → "M" / "مليون"…). Unknown units are shown verbatim. */
export function unitLabel(unit: string | undefined, t: TFunction): string {
  if (!unit) return '';
  const key = { M: 'million', 'Md MAD': 'billionMad', '%': 'percent' }[unit];
  return key ? t(`investment.units.${key}`) : unit;
}
