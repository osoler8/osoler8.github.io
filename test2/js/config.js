// Configuració de l’app de sortides de Gravel Catalunya.
// Les dues claus de Supabase es troben a: Project Settings > API.
// La clau «anon public» es pot publicar: la seguretat la donen les regles de schema.sql.
// Si SUPABASE_URL és buit, l’app funciona en mode demostració (dades al navegador).
window.GC_CONFIG = {
  SUPABASE_URL: '',          // p. ex. 'https://abcdefgh.supabase.co'
  SUPABASE_ANON_KEY: '',     // la clau llarga «anon public»
  LOGO_URL: 'https://www.gravelcatalunya.com/img/logo.png',
  TOPO_URL: 'https://www.gravelcatalunya.com/img/topo.jpg',   // fons de corbes de nivell
  HOME_URL: 'https://www.gravelcatalunya.com/',               // on porta el logotip
  GOOGLE_LOGIN: false,       // posa-ho a true quan activis Google a Supabase > Authentication > Providers
  EMBED_MAP: true,           // mostra el mapa de Google Maps del punt de sortida a la fitxa
  INTERACTIVE_MAP: true,     // botó «Mapa interactiu» del track (OpenStreetMap)
  COMMUNITY_LINKS: [
    ['Strava', 'https://www.strava.com/clubs/640698'],
    ['Komoot', 'https://www.komoot.com/es-es/user/2075181927542'],
    ['Telegram', 'https://t.me/gravelcatalunya'],
    ['Instagram', 'https://www.instagram.com/gravelcatalunya'],
  ],
};
