const SA_COUNTRIES = ['AR', 'CL', 'CO', 'PE', 'UY', 'BO', 'PY', 'EC', 'VE', 'GY', 'SR'];
const EU_FR = ['FR', 'MC', 'BE', 'LU'];
const EU_DE = ['DE', 'AT', 'LI'];
const EU_IT = ['IT', 'SM', 'VA'];
const NA_COUNTRIES = ['US', 'CA', 'MX'];

export const REGION_DATA = {
  SA: {
    lang: 'es',
    cta: { plan: 'Ingresar' },
    nav: { destinations: 'Destinos', business: 'Para negocios', advertise: 'Publicidad' },
  },
  BR: {
    lang: 'pt',
    cta: { plan: 'Entrar' },
    nav: { destinations: 'Destinos', business: 'Para negócios', advertise: 'Publicidade' },
  },
  FR: {
    lang: 'fr',
    cta: { plan: 'Se connecter' },
    nav: { destinations: 'Destinations', business: 'Pour les entreprises', advertise: 'Publicité' },
  },
  DE: {
    lang: 'de',
    cta: { plan: 'Anmelden' },
    nav: { destinations: 'Reiseziele', business: 'Für Unternehmen', advertise: 'Werbung' },
  },
  IT: {
    lang: 'it',
    cta: { plan: 'Accedi' },
    nav: { destinations: 'Destinazioni', business: 'Per le aziende', advertise: 'Pubblicità' },
  },
  JP: {
    lang: 'ja',
    cta: { plan: 'ログイン' },
    nav: { destinations: '目的地', business: 'ビジネス向け', advertise: '広告' },
  },
  NA: {
    lang: 'en',
    cta: { plan: 'Sign in' },
    nav: { destinations: 'Destinations', business: 'For businesses', advertise: 'Advertising' },
  },
  DEFAULT: {
    lang: 'en',
    cta: { plan: 'Sign in' },
    nav: { destinations: 'Destinations', business: 'For businesses', advertise: 'Advertising' },
  },
};

export function getRegionData(countryCode) {
  if (!countryCode) return REGION_DATA.DEFAULT;
  const c = countryCode.toUpperCase();
  if (c === 'BR') return REGION_DATA.BR;
  if (SA_COUNTRIES.includes(c)) return REGION_DATA.SA;
  if (EU_FR.includes(c)) return REGION_DATA.FR;
  if (EU_DE.includes(c)) return REGION_DATA.DE;
  if (EU_IT.includes(c)) return REGION_DATA.IT;
  if (c === 'JP') return REGION_DATA.JP;
  if (NA_COUNTRIES.includes(c)) return REGION_DATA.NA;
  return REGION_DATA.DEFAULT;
}
