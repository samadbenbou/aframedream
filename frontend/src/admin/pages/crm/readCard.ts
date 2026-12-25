/** What a scanned code or a photographed business card says about a person. The form shows it before anything is saved. */
export interface CardFields { name?: string; company_name?: string; email?: string; phone?: string; address?: string; city?: string; country?: string; ice?: string }

const unescape = (v: string) => v.replace(/\\n/gi, ', ').replace(/\\([,;:\\])/g, '$1').trim();

/** Contact written in a QR code (vCard or MECARD). Null when the code holds something else. */
export function readContactCode(text: string): CardFields | null {
  if (/^BEGIN:VCARD/i.test(text.trim())) {
    const get = (key: string) => {
      const line = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/).find((l) => new RegExp(`^(item\\d+\\.)?${key}[;:]`, 'i').test(l));
      return line ? line.slice(line.indexOf(':') + 1) : undefined;
    };
    const n = get('N')?.split(/(?<!\\);/).map(unescape);
    const adr = get('ADR')?.split(/(?<!\\);/).map(unescape);
    return tidy({
      name: unescape(get('FN') ?? '') || [n?.[1], n?.[0]].filter(Boolean).join(' '), company_name: unescape((get('ORG') ?? '').split(';')[0]),
      email: get('EMAIL')?.trim(), phone: get('TEL')?.replace(/^tel:/i, '').trim(), address: adr?.[2], city: adr?.[3],
    });
  }
  if (/^MECARD:/i.test(text.trim())) {
    const parts = Object.fromEntries(text.trim().slice(7).split(/(?<!\\);/).filter((p) => p.includes(':')).map((p) => [p.slice(0, p.indexOf(':')).toUpperCase(), unescape(p.slice(p.indexOf(':') + 1))]));
    return tidy({ name: parts.N?.split(',').reverse().join(' ').trim(), company_name: parts.ORG, email: parts.EMAIL, phone: parts.TEL, address: parts.ADR });
  }
  return null;
}

/** Number of a client sheet, when the code is one of ours. */
export function readClientLink(text: string): number | null {
  const m = /^https?:\/\/[^/]+\/admin\/clients\/(\d+)(?:[/?#]|$)/.exec(text.trim());
  return m ? Number(m[1]) : null;
}

const CITIES = ['Agadir', 'Al Hoceima', 'Béni Mellal', 'Berrechid', 'Bouskoura', 'Casablanca', 'Chefchaouen', 'Dakhla', 'El Jadida', 'Errachidia', 'Essaouira', 'Fès', 'Ifrane', 'Kénitra', 'Khouribga', 'Laâyoune', 'Larache', 'Marrakech', 'Meknès', 'Mohammedia', 'Nador', 'Ouarzazate', 'Oujda', 'Rabat', 'Safi', 'Salé', 'Settat', 'Tanger', 'Taroudant', 'Témara', 'Tétouan'];
const plain = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const COMPANY = /\b(sarl(\s?au)?|s\.a\.r\.l|sas|sa|s\.a|ste|soci[ée]t[ée]|group[e]?|holding|company|co|ltd|llc|inc|gmbh|sl|agence|cabinet|studio|h[oô]tel|riad)\b|شركة|مجموعة/i;
const STREET = /\b(rue|avenue|av|ave|bd|bld|boulevard|route|rte|lot|lotissement|r[ée]sidence|immeuble|imm|appt|quartier|zone|km|place|street|st|road|calle|plaza)\b|شارع|زنقة|حي/i;
const JOB = /\b(directeur|directrice|g[ée]rant|g[ée]rante|manager|director|ing[ée]nieur|engineer|architecte|architect|commercial|responsable|chef|consultant|assistant|founder|fondateur|ceo|president|pr[ée]sident|avocat|notaire|docteur|sales|marketing)\b/i;

/** Best guess from the lines read on a photo of a business card. */
export function readCardText(text: string): CardFields {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}+(]+|[^\p{L}\p{N})]+$/gu, '').trim()).filter((l) => l.length > 1);
  const email = /[\w.+-]+\s?@\s?[\w-]+(?:\.[\w-]+)+/.exec(text)?.[0].replace(/\s/g, '').toLowerCase();
  const ice = /(?:\bI|[1l|])CE\b\D{0,5}((?:\d[\s/.|]?){15})/i.exec(text)?.[1].replace(/\D/g, '');
  const phones = lines.flatMap((l) => (/\b(fax|ICE|RC|IF|CNSS)\b/i.test(l) && !/\b(t[ée]l|gsm|mob)/i.test(l) ? [] : l.match(/(?:\+|00)?\(?\d[\d\s().-]{7,}\d/g) ?? [])).map((p) => p.trim()).filter((p) => { const n = p.replace(/\D/g, '').length; return n >= 9 && n <= 14; });
  const mobile = phones.find((p) => /^(?:\+?212|00212|0)?[67]/.test(p.replace(/\D/g, '').replace(/^2120/, '212')));
  const city = CITIES.find((c) => new RegExp(`(^|[^a-z])${plain(c)}([^a-z]|$)`).test(plain(text)));
  const words = lines.filter((l) => !/[@\d]|www\.|https?:|\.(com|ma|fr|net|org)\b/i.test(l) && !STREET.test(l));
  const company = words.find((l) => COMPANY.test(l) && !JOB.test(l));
  // A name is two to four words of letters; the one that looks like the e-mail address wins, then a line above a job title.
  const names = words.filter((l) => l !== company && !JOB.test(l) && /^[\p{L}'’.\-\s]+$/u.test(l) && l.split(' ').length >= 2 && l.split(' ').length <= 4 && l.length < 40 && (!city || plain(l) !== plain(city)));
  const local = plain(email?.split('@')[0] ?? '');
  const domain = email?.split('@')[1]?.split('.')[0] ?? '';
  const free = /^(gmail|hotmail|outlook|yahoo|live|icloud|menara)$/i.test(domain);
  const name = names.find((l) => plain(l).split(' ').some((w) => w.length > 2 && local.includes(w))) ?? names.find((l) => JOB.test(lines[lines.indexOf(l) + 1] ?? '')) ?? names[0];
  const byDomain = domain && !free ? words.find((l) => l !== name && plain(l).replace(/[^a-z0-9]/g, '').includes(plain(domain).replace(/[^a-z0-9]/g, ''))) : undefined;
  return tidy({ name, company_name: company ?? byDomain, email, phone: mobile ?? phones[0], ice, city, country: city ? 'MA' : undefined, address: lines.find((l) => STREET.test(l) && !/@/.test(l)) });
}

function tidy(fields: CardFields): CardFields {
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => v && String(v).trim())) as CardFields;
}
