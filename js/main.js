// ===========================================================
// TripToCost — shared interactivity
// ===========================================================

/* ---------- Idle timeout: refreshing a page after a long break goes back to the home page ----------
   Only a reload counts. Opening a link from Google, Pinterest or a bookmark always lands where the link points. */
(function idleTimeout() {
  const KEY = "wanderlist_last_active";
  const IDLE_MS = 30 * 60 * 1000; // 30 minutes without any activity in any tab
  const read = () => { try { return parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) { return 0; } };
  const write = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} };
  let navType = "";
  try { const entry = performance.getEntriesByType("navigation")[0]; navType = entry ? entry.type : ""; } catch (e) {}
  const last = read();
  const onHome = location.pathname === "/" || location.pathname === "/index" || location.pathname === "/index.html";
  if (navType === "reload" && last && Date.now() - last > IDLE_MS && !onHome) {
    write();
    location.replace("/");
    return;
  }
  write();
  // Activity is recorded 2 seconds after it happens and at most every 15 seconds. The delay matters: a refresh
  // (F5, Ctrl+R, pull to refresh) starts with a key press or a touch, and its page unload cancels the pending write,
  // so the refresh still sees the time of the last real activity. Nothing is written on unload for the same reason.
  let pending = 0, lastWrite = Date.now();
  const bump = (e) => {
    if (e && e.type === "keydown" && (e.key === "F5" || ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === "r"))) return;
    if (pending || Date.now() - lastWrite < 15000) return;
    pending = setTimeout(() => { pending = 0; lastWrite = Date.now(); write(); }, 2000);
  };
  ["pointerdown", "keydown", "scroll", "touchstart", "mousemove"].forEach((ev) => window.addEventListener(ev, bump, { passive: true }));
})();

/* ---------- Trip catalog (used to render Saved Trips from localStorage) ---------- */
const TRIP_CATALOG = {
  "tokyo-kyoto": { title: "7 Days in Tokyo & Kyoto: A Hidden Gems Itinerary", place: "Tokyo & Kyoto, Japan", tag: "Historic Old Towns", duration: "7 Days", cost: "$1,400-1,900/person", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Kyoto%2C_Japan_%2849667780482%29.jpg/960px-Kyoto%2C_Japan_%2849667780482%29.jpg", alt: "Kyoto cityscape, Japan", country: "Japan", continent: "Asia", lat: 35.68, lon: 139.65, season: "Mar – May" },
  "amalfi-coast": { title: "7 Days in Amalfi Coast on a Budget", place: "Amalfi Coast, Italy", tag: "Beach & Coastal", duration: "7 Days", cost: "$950-1,450/person", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/Amalfi_Coast_%28Italy%2C_October_2020%29_-_75_%2850558355441%29.jpg/960px-Amalfi_Coast_%28Italy%2C_October_2020%29_-_75_%2850558355441%29.jpg", alt: "Amalfi Coast, Italy", country: "Italy", continent: "Europe", lat: 40.63, lon: 14.6, season: "May – Jun, Sep" },
  "utah-national-parks": { title: "7 Days in Utah's National Parks: A Road Trip Itinerary", place: "Utah, USA", tag: "Road Trips & National Parks", duration: "7 Days", cost: "$950-1,500/person", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f0/Delicate_arch_sunset.jpg/960px-Delicate_arch_sunset.jpg", alt: "Delicate Arch at sunset, Utah", country: "USA", continent: "North America", lat: 38.57, lon: -109.55, season: "Apr – May, Sep – Oct" },
  "lisbon": { title: "7 Days in Lisbon: A Local Highlights Itinerary", place: "Lisbon, Portugal", tag: "Historic Old Towns", duration: "7 Days", cost: "$750-1,150/person", img: "/img/hero/lisbon-960.webp", alt: "Belém Tower, Lisbon", country: "Portugal", continent: "Europe", lat: 38.72, lon: -9.14, season: "Mar – May, Sep" },
  "banff": { title: "7 Days in Banff & Lake Louise: A Luxury Itinerary", place: "Banff, Canada", tag: "Mountain Escapes", duration: "7 Days", cost: "$2,050-2,750/person", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Moraine_Lake_17092005.jpg/960px-Moraine_Lake_17092005.jpg", alt: "Moraine Lake, Banff National Park", country: "Canada", continent: "North America", lat: 51.18, lon: -115.57, season: "Jun – Sep" },
  "bali": { title: "7 Days in Bali: A Wellness & Solo Travel Itinerary", place: "Bali, Indonesia", tag: "Beach & Coastal", duration: "7 Days", cost: "$700-1,000/person", img: "/img/hero/bali-960.webp", alt: "Pura Luhur Uluwatu temple on a clifftop, Bali", country: "Indonesia", continent: "Asia", lat: -8.34, lon: 115.09, season: "Apr – Oct" },
  "paris": { title: "3 Days in Paris: A Long Weekend Itinerary", place: "Paris, France", tag: "Historic Old Towns", duration: "3 Days", cost: "$550-750/person", img: "/img/hero/paris-960.webp", alt: "Eiffel Tower, Paris", country: "France", continent: "Europe", lat: 48.86, lon: 2.35, season: "Apr – Jun, Sep" },
  "new-york-city": { title: "7 Days in New York City: An Itinerary and Budget for First-Timers", place: "New York City, USA", tag: "Modern Cities", duration: "7 Days", cost: "$1,500-1,850/person", img: "/img/hero/new-york-city-960.webp", alt: "The Manhattan skyline at dusk seen from Top of the Rock, with the Empire State Building lit green, One World Trade Center and the harbour beyond", country: "USA", continent: "North America", lat: 40.71, lon: -74.01, season: "Apr – Jun, Sep – Nov" },
  "barcelona": { title: "3 Days in Barcelona", place: "Barcelona, Spain", tag: "Historic Old Towns", duration: "3 Days", cost: "$500-700/person", img: "/img/hero/barcelona-960.webp", alt: "Sagrada Família, Barcelona", country: "Spain", continent: "Europe", lat: 41.39, lon: 2.17, season: "May – Jun, Sep" },
  "athens": { title: "7 Days in Athens: Ancient Ruins & Island Escapes", place: "Athens, Greece", tag: "Historic Old Towns", duration: "7 Days", cost: "$880-1,300/person", img: "/img/hero/athens-960.webp", alt: "The Parthenon, Athens, Greece", country: "Greece", continent: "Europe", lat: 37.98, lon: 23.73, season: "Apr – Jun, Sep – Oct" },
  "nice": { title: "7 Days in Nice & the French Riviera", place: "Nice, France", tag: "Beach & Coastal", duration: "7 Days", cost: "$1,250-1,950/person", img: "/img/hero/nice-960.webp", alt: "Promenade des Anglais, Nice, France", country: "France", continent: "Europe", lat: 43.70, lon: 7.27, season: "May – Jun, Sep" },
  "milano": { title: "4 Days in Milan: Duomo, Navigli & Brera", place: "Milan, Italy", tag: "Modern Cities", duration: "4 Days", cost: "$650-850/person", img: "/img/hero/milano-960.webp", alt: "Milan Cathedral (Duomo di Milano) at golden hour", country: "Italy", continent: "Europe", lat: 45.46, lon: 9.19, season: "Apr – Jun, Sep – Oct" },
  "toscana": { title: "6 Days in Tuscany: A Self-Drive Road Trip", place: "Tuscany, Italy", tag: "Road Trips & National Parks", duration: "6 Days", cost: "$1,100-1,500/person", img: "/img/hero/toscana-960.webp", alt: "Cypress-lined road through the Tuscan countryside", country: "Italy", continent: "Europe", lat: 43.32, lon: 11.33, season: "Apr – Jun, Sep – Oct" },
  "madeira": { title: "5 Days in Madeira, Portugal", place: "Madeira, Portugal", tag: "Beach & Coastal", duration: "5 Days", cost: "$800-1,100/person", img: "/img/hero/madeira-960.webp", alt: "Coastal cliffs and waterfall, Madeira, Portugal", country: "Portugal", continent: "Europe", lat: 32.65, lon: -16.91, season: "Apr – Oct" },
  "thailand": { title: "7 Days in Thailand: Bangkok to the Andaman Coast", place: "Bangkok & Andaman Coast, Thailand", tag: "Beach & Coastal", duration: "7 Days", cost: "$800-1,100/person", img: "/img/hero/thailand-960.webp", alt: "Wat Arun's spire at golden hour, Bangkok, Thailand", country: "Thailand", continent: "Asia", lat: 13.75, lon: 100.50, season: "Nov – Mar" },
  "sofia": { title: "4 Days in Sofia, Bulgaria", place: "Sofia, Bulgaria", tag: "Historic Old Towns", duration: "4 Days", cost: "$360-560/person", img: "/img/hero/sofia-960.webp", alt: "Alexander Nevsky Cathedral's golden dome, Sofia, Bulgaria", country: "Bulgaria", continent: "Europe", lat: 42.70, lon: 23.32, season: "May – Jun, Sep" },
  "budapest": { title: "5 Days in Budapest: Christmas Markets, Thermal Baths & Castle Hill", place: "Budapest, Hungary", tag: "Historic Old Towns", duration: "5 Days", cost: "$600-800/person", img: "/img/hero/budapest-960.webp", alt: "Crowds among lit market stalls and a tall Christmas tree in front of St. Stephen's Basilica at dusk, Budapest", country: "Hungary", continent: "Europe", lat: 47.50, lon: 19.04, season: "Nov – Dec (Christmas Markets), Apr – Jun, Sep – Oct" },
  "prague": { title: "4 Days in Prague: Christmas Markets, Castle & Charles Bridge", place: "Prague, Czech Republic", tag: "Historic Old Towns", duration: "4 Days", cost: "$460-730/person", img: "/img/hero/prague-960.webp", alt: "A lit Christmas tree beside market stalls on Old Town Square in Prague at night, with the Old Town Hall tower and the dome of St. Nicholas Church behind", country: "Czech Republic", continent: "Europe", lat: 50.09, lon: 14.42, season: "Nov – Dec (Christmas Markets)" },
  "lapland": { title: "5 Days in Finnish Lapland: Christmas in Rovaniemi & the Arctic Circle", place: "Finnish Lapland", tag: "Lakes & Nature", duration: "5 Days", cost: "$1,800-2,400/person", img: "/img/hero/lapland-960.webp", alt: "Santa Claus Village at night in the Christmas season, with a tree glowing with blue lights, a second tree strung with warm lights, two snowmen and cabins around a snowy square", country: "Finland", continent: "Europe", lat: 66.50, lon: 25.73, season: "Dec – Mar (Christmas & Aurora)" },
  "zermatt": { title: "4 Days in Zermatt: Matterhorn Views & Alpine Trails", place: "Zermatt, Switzerland", tag: "Mountain Escapes", duration: "4 Days", cost: "$1,250-1,950/person", img: "/img/hero/zermatt-960.webp", alt: "Zermatt village chalets with the Matterhorn behind them", country: "Switzerland", continent: "Europe", lat: 46.02, lon: 7.75, season: "Jun – Sep" },
  "shanghai": { title: "5 Days in Shanghai: The Bund, Yu Garden & Zhujiajiao", place: "Shanghai, China", tag: "Modern Cities", duration: "5 Days", cost: "$460-720/person", img: "/img/hero/shanghai-960.webp", alt: "Pudong skyline with the Oriental Pearl Tower at dusk, viewed from the Bund", country: "China", continent: "Asia", lat: 31.23, lon: 121.47, season: "Mar – May, Sep – Nov" },
  "strasbourg": { title: "4 Days in Strasbourg: Christmas Markets, Cathedral & Colmar", place: "Strasbourg, France", tag: "Historic Old Towns", duration: "4 Days", cost: "$650-850/person", img: "/img/hero/strasbourg-960.webp", alt: "The illuminated Christkindelsmärik gate on Place Broglie in Strasbourg at dusk, an arch of lit fir trees and snowflakes with a crowd passing beneath", country: "France", continent: "Europe", lat: 48.58, lon: 7.75, season: "Nov – Dec (Christmas Markets), May – Jun, Sep" },
  "kotor": { title: "4 Days in Kotor, Montenegro: Old Town, Fortress & Bay", place: "Kotor, Montenegro", tag: "Historic Old Towns", duration: "4 Days", cost: "$450-720/person", img: "/img/hero/kotor-960.webp", alt: "Panoramic view of the Bay of Kotor from the fortress walls above the Old Town", country: "Montenegro", continent: "Europe", lat: 42.42, lon: 18.77, season: "May – Jun, Sep" },
  "seville": { title: "4 Days in Seville: Alcázar, Cathedral & Triana", place: "Seville, Spain", tag: "Historic Old Towns", duration: "4 Days", cost: "$500-800/person", img: "/img/hero/seville-960.webp", alt: "Plaza de España's grand semicircular building viewed through an arch", country: "Spain", continent: "Europe", lat: 37.39, lon: -5.99, season: "Mar – May, Oct – Nov" },
  "zakopane": { title: "4 Days in Zakopane: Tatra Peaks & Highland Culture", place: "Zakopane, Poland", tag: "Mountain Escapes", duration: "4 Days", cost: "$500-700/person", img: "/img/hero/zakopane-960.webp", alt: "Traditional wooden hut in a mountain valley beneath the jagged Tatra peaks, Zakopane, Poland", country: "Poland", continent: "Europe", lat: 49.30, lon: 19.95, season: "Jun – Sep" },
  "chamonix": { title: "5 Days in Chamonix: Mont Blanc, Aiguille du Midi & Alpine Villages", place: "Chamonix, France", tag: "Mountain Escapes", duration: "5 Days", cost: "$1,050-1,650/person", img: "/img/hero/chamonix-960.webp", alt: "Aerial view from the Aiguille du Midi over the Chamonix valley and the snow-covered French Alps", country: "France", continent: "Europe", lat: 45.92, lon: 6.87, season: "Jun – Sep" },
  "valletta": { title: "3 Days in Valletta, Malta: Fortifications, Harbours & Baroque Streets", place: "Valletta, Malta", tag: "Historic Old Towns", duration: "3 Days", cost: "$380-600/person", img: "/img/hero/valletta-960.webp", alt: "A narrow Valletta street lined with traditional wooden balconies, opening onto the Grand Harbour, Malta", country: "Malta", continent: "Europe", lat: 35.90, lon: 14.51, season: "Apr – Jun, Sep – Oct" },
  "grindelwald": { title: "4 Days in Grindelwald: Eiger, Jungfraujoch & Alpine Trails", place: "Grindelwald, Switzerland", tag: "Mountain Escapes", duration: "4 Days", cost: "$1,200-1,850/person", img: "/img/hero/grindelwald-960.webp", alt: "Grindelwald village in a green alpine valley beneath the snow-dusted north face of the Eiger, Switzerland", country: "Switzerland", continent: "Europe", lat: 46.62, lon: 8.03, season: "Jun – Sep" },
  "canary-islands": { title: "7 Days in the Canary Islands: Tenerife's Volcanoes to Lanzarote's Lava Fields", place: "Canary Islands, Spain", tag: "Beach & Coastal", duration: "7 Days", cost: "$1,200-1,600/person", img: "/img/hero/canary-islands-960.webp", alt: "Aerial view of a volcanic Canary island, dark cones rising from an arid coastline surrounded by turquoise Atlantic water", country: "Spain", continent: "Europe", lat: 28.29, lon: -16.63, season: "Year-round (Oct – Apr best)" },
  "edinburgh": { title: "4 Days in Edinburgh: Castle, Old Town & the Scottish Highlands Edge", place: "Edinburgh, Scotland", tag: "Historic Old Towns", duration: "4 Days", cost: "$700-900/person", img: "/img/hero/edinburgh-960.webp", alt: "Edinburgh Castle perched dramatically on its volcanic rock outcrop against a blue sky", country: "Scotland", continent: "Europe", lat: 55.95, lon: -3.19, season: "May – Sep" },
  "austrian-alps": { title: "5 Days in the Austrian Alps: Innsbruck, Tyrol & Mountain Villages", place: "Austrian Alps, Austria", tag: "Mountain Escapes", duration: "5 Days", cost: "$850-1,300/person", img: "/img/hero/austrian-alps-960.webp", alt: "Jagged limestone peaks of the Austrian Alps rising above a forested mountain slope", country: "Austria", continent: "Europe", lat: 47.26, lon: 11.39, season: "Jun – Sep" },
  "bansko": { title: "4 Days in Bansko: Pirin Peaks & Bulgarian Mountain Culture", place: "Bansko, Bulgaria", tag: "Mountain Escapes", duration: "4 Days", cost: "$370-590/person", img: "/img/hero/bansko-960.webp", alt: "Aerial view of Bansko's rooftops with the Pirin Mountains rising behind the town at golden hour", country: "Bulgaria", continent: "Europe", lat: 41.84, lon: 23.49, season: "Jun – Sep" },
  "bruges": { title: "3 Days in Bruges: Canals, Belfry & Medieval Streets", place: "Bruges, Belgium", tag: "Historic Old Towns", duration: "3 Days", cost: "$500-700/person", img: "/img/hero/bruges-960.webp", alt: "A canal boat gliding past classic Bruges townhouses with the Church of Our Lady's spire in the background", country: "Belgium", continent: "Europe", lat: 51.21, lon: 3.22, season: "Apr – Jun, Sep – Oct" },
  "copenhagen": { title: "4 Days in Copenhagen: Tivoli Christmas, Nyhavn Lights & Danish Design", place: "Copenhagen, Denmark", tag: "Modern Cities", duration: "4 Days", cost: "$830-1,300/person", img: "/img/hero/copenhagen-960.webp", alt: "Nyhavn canal glowing with Christmas lights at dusk in Copenhagen", country: "Denmark", continent: "Europe", lat: 55.68, lon: 12.57, season: "Nov – Dec (Christmas Season), May – Sep" },
  "lauterbrunnen": { title: "3 Days in Lauterbrunnen: Waterfalls, Cliffside Villages & the Schilthorn", place: "Lauterbrunnen, Switzerland", tag: "Mountain Escapes", duration: "3 Days", cost: "$850-1,300/person", img: "/img/hero/lauterbrunnen-960.webp", alt: "Aerial view of the Lauterbrunnen valley, with the village on the valley floor and Staubbach Falls dropping from the cliffside", country: "Switzerland", continent: "Europe", lat: 46.59, lon: 7.91, season: "Jun – Sep" },
  "plitvice-lakes": { title: "3 Days at Plitvice Lakes: Waterfalls, Turquoise Pools & Boardwalk Trails", place: "Plitvice Lakes, Croatia", tag: "Lakes & Nature", duration: "3 Days", cost: "$340-540/person", img: "/img/hero/plitvice-lakes-960.webp", alt: "Veliki Slap, Plitvice's largest waterfall, cascading into a turquoise pool surrounded by forest", country: "Croatia", continent: "Europe", lat: 44.86, lon: 15.58, season: "May – Jun, Sep – Oct" },
  "hakone": { title: "3 Days in Hakone: Mount Fuji Views, Onsen & Lake Ashi", place: "Hakone, Japan", tag: "Lakes & Nature", duration: "3 Days", cost: "$460-740/person", img: "/img/hero/hakone-960.webp", alt: "Snow-capped Mount Fuji above Lake Ashi on a clear winter day, with the red torii of Hakone Shrine on the wooded shore", country: "Japan", continent: "Asia", lat: 35.23, lon: 139.03, season: "Oct – Feb" },
  "hallstatt": { title: "3 Days in Hallstatt: Lakeside Village, Salt Mines & Alpine Views", place: "Hallstatt, Austria", tag: "Lakes & Nature", duration: "3 Days", cost: "$480-750/person", img: "/img/hero/hallstatt-960.webp", alt: "Hallstatt's lakeside village with its church spire reflected in Lake Hallstatt, mountains rising behind", country: "Austria", continent: "Europe", lat: 47.56, lon: 13.65, season: "May – Sep" },
  "cortina-dampezzo": { title: "4 Days in Cortina d'Ampezzo: Dolomites Peaks & Alpine Luxury", place: "Cortina d'Ampezzo, Italy", tag: "Mountain Escapes", duration: "4 Days", cost: "$850-1,350/person", img: "/img/hero/cortina-dampezzo-960.webp", alt: "The Dolomites' enrosadira alpenglow, a mountain peak glowing pink-orange at sunset above a forested ridge", country: "Italy", continent: "Europe", lat: 46.54, lon: 12.14, season: "Jun – Sep" },
  "bordeaux": { title: "4 Days in Bordeaux: Old Town, La Cité du Vin & Saint-Émilion", place: "Bordeaux, France", tag: "Historic Old Towns", duration: "4 Days", cost: "$600-940/person", img: "/img/hero/bordeaux-960.webp", alt: "Place de la Bourse and a tram, Bordeaux", country: "France", continent: "Europe", lat: 44.84, lon: -0.58, season: "May – Jun, Sep" },
  "st-moritz": { title: "4 Days in St. Moritz: Ski Slopes, the Cresta Run & Frozen-Lake Glamour", place: "St. Moritz, Switzerland", tag: "Mountain Escapes", duration: "4 Days", cost: "$1,900-2,600/person", img: "/img/hero/st-moritz-960.webp", alt: "Snow-covered chalets in the Engadin valley near St. Moritz, Switzerland, under a clear winter sky", country: "Switzerland", continent: "Europe", lat: 46.50, lon: 9.84, season: "Dec – Mar" },
  "dolomites": { title: "6 Days Through the Dolomites: Alpe di Siusi, Seceda & Mountain Passes", place: "Val Gardena, Italy", label: "Val Gardena, Italy (Summer hiking)", tag: "Mountain Escapes", duration: "6 Days", cost: "$1,300-1,750/person", img: "/img/hero/dolomites-1920.webp", alt: "The jagged Geisler-Odle peaks seen from the green Seceda ridge in summer, Val Gardena, Dolomites", country: "Italy", continent: "Europe", lat: 46.57, lon: 11.68, season: "Jun – Sep" },
  "marrakech": { title: "5 Days in Marrakech: Medina Souks, Palaces & the High Atlas", place: "Marrakech, Morocco", tag: "Historic Old Towns", duration: "5 Days", cost: "$440-700/person", img: "/img/hero/marrakech-960.webp", alt: "Jemaa el-Fnaa square and the Marrakech souks seen from above, Morocco", country: "Morocco", continent: "Africa", lat: 31.63, lon: -7.99, season: "Mar – May, Oct – Nov" },
  "tromso": { title: "4 Days in Tromsø: Polar Night Christmas, Aurora & Whale Watching", place: "Tromsø, Norway", tag: "Lakes & Nature", duration: "4 Days", cost: "$1,300-1,980/person", img: "/img/hero/tromso-960.webp", alt: "Tromsø at early afternoon in the polar night, with the lit Tromsø Bridge, the glowing Arctic Cathedral and the city lights under a purple twilight sky and snowy mountains", country: "Norway", continent: "Europe", lat: 69.65, lon: 18.96, season: "Nov – Mar (Christmas & New Year peak)" },
  "stockholm": { title: "5 Days in Stockholm: Gamla Stan, the Vasa Museum & the Archipelago", place: "Stockholm, Sweden", tag: "Modern Cities", duration: "5 Days", cost: "$1,000-1,400/person", img: "/img/hero/stockholm-960.webp", alt: "Colorful waterfront buildings and church spires across the Stockholm skyline in summer", country: "Sweden", continent: "Europe", lat: 59.33, lon: 18.07, season: "May – Sep" },
  "bavaria": { title: "6 Days in Bavaria: Castles, Alps & Beer Halls", place: "Bavaria, Germany", tag: "Road Trips & National Parks", duration: "6 Days", cost: "$1,000-1,400/person", img: "/img/hero/bavaria-960.webp", alt: "Neuschwanstein Castle rising above the forest near Füssen, Bavaria", country: "Germany", continent: "Europe", lat: 48.14, lon: 11.58, season: "May – Jun, Sep" },
  "zhangye": { title: "4 Days in Zhangye: Rainbow Mountains, Silk Road Oasis & Giant Buddha", place: "Zhangye, China", tag: "Lakes & Nature", duration: "4 Days", cost: "$260-420/person", img: "/img/hero/zhangye-960.webp", alt: "Rippling bands of red, orange, yellow and green sandstone across the Zhangye Danxia National Geopark", country: "China", continent: "Asia", lat: 38.93, lon: 100.45, season: "Jun – Sep" },
  "lencois-maranhenses": { title: "4 Days at Lençóis Maranhenses: White Dunes, Blue Lagoons & the Preguiças River", place: "Lençóis Maranhenses, Brazil", tag: "Lakes & Nature", duration: "4 Days", cost: "$380-600/person", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Lençóis_Maranhenses_-_Lagoa_Azul.JPG/960px-Lençóis_Maranhenses_-_Lagoa_Azul.JPG", alt: "A turquoise freshwater lagoon between rolling white sand dunes at Lençóis Maranhenses National Park, Brazil", country: "Brazil", continent: "South America", lat: -2.75, lon: -42.83, season: "Jun – Sep" },
  "waitomo": { title: "3 Days in Waitomo: Glowworm Caves, Ruakuri Cave & Hobbiton", place: "Waitomo, New Zealand", tag: "Lakes & Nature", duration: "3 Days", cost: "$650-900/person", img: "/img/hero/waitomo-960.webp", alt: "Thousands of tiny blue bioluminescent glow-worms lighting up a dark New Zealand forest", country: "New Zealand", continent: "Oceania", lat: -38.26, lon: 175.10, season: "Nov – Mar" },
  "cappadocia": { title: "4 Days in Cappadocia: Fairy Chimneys, Cave Towns & Sunrise Balloons", place: "Cappadocia, Turkey", tag: "Historic Old Towns", duration: "4 Days", cost: "$600-850/person", img: "/img/hero/cappadocia-960.webp", alt: "Hot air balloons rising at sunrise over the fairy chimneys of Cappadocia, Turkey", country: "Turkey", continent: "Asia", lat: 38.64, lon: 34.83, season: "Apr – Jun, Sep – Oct" },
  "milos": { title: "4 Days in Milos: Sarakiniko's White Rocks, Klima & the Kleftiko Caves", place: "Milos, Greece", tag: "Beach & Coastal", duration: "4 Days", cost: "$900-1,200/person", img: "/img/hero/milos-960.webp", alt: "The white volcanic rock coastline of Sarakiniko Beach, Milos, Greece", country: "Greece", continent: "Europe", lat: 36.69, lon: 24.44, season: "Jun – Sep" },
  "mykonos": { title: "5 Days in Mykonos: Windmills, Beach Clubs & Delos", place: "Mykonos, Greece", tag: "Beach & Coastal", duration: "5 Days", cost: "$1,100-1,500/person", img: "/img/hero/mykonos-960.webp", alt: "Windmills of Kato Mili overlooking the sea, Mykonos, Greece", country: "Greece", continent: "Europe", lat: 37.45, lon: 25.33, season: "Jun – Sep" },
  "crete": { title: "6 Days in Crete, Greece: Knossos, the Samaria Gorge & Balos Lagoon", place: "Crete, Greece", tag: "Beach & Coastal", duration: "6 Days", cost: "$850-1,150/person", img: "/img/hero/crete-960.webp", alt: "Aerial view of Balos Lagoon's turquoise water and sandbar, Crete, Greece", country: "Greece", continent: "Europe", lat: 35.34, lon: 25.13, season: "May – Jun, Sep" },
  "abisko": { title: "4 Days in Abisko, Sweden: Northern Lights & Arctic Wilderness", place: "Abisko, Sweden", tag: "Lakes & Nature", duration: "4 Days", cost: "$1,400-1,900/person", img: "/img/hero/abisko-960.webp", alt: "The aurora borealis glowing green over Abisko National Park, Sweden", country: "Sweden", continent: "Europe", lat: 68.35, lon: 18.83, season: "Sep – Mar" },
  "annecy": { title: "4 Days in Annecy: Canals, Lake Swims & Alpine Paragliding", place: "Annecy, France", tag: "Lakes & Nature", duration: "4 Days", cost: "$700-950/person", img: "/img/hero/annecy-960.webp", alt: "Annecy's Palais de l'Île surrounded by the canal, France", country: "France", continent: "Europe", lat: 45.90, lon: 6.13, season: "May – Sep" },
  "bangkok-phuket": { title: "6 Days in Thailand: Bangkok & Phuket Island", place: "Bangkok & Phuket, Thailand", tag: "Beach & Coastal", duration: "6 Days", cost: "$750-1,050/person", img: "/img/hero/bangkok-phuket-960.webp", alt: "The Big Buddha statue overlooking Phuket, Thailand", country: "Thailand", continent: "Asia", lat: 7.88, lon: 98.39, season: "Nov – Feb" },
  "colmar": { title: "4 Days in Colmar: Christmas Markets & Alsace Villages", place: "Colmar, France", tag: "Historic Old Towns", duration: "4 Days", cost: "$750-1,000/person", img: "/img/hero/colmar-960.webp", alt: "Christmas market chalets on Place des Dominicains in Colmar at night, with the Dominican church's stained-glass windows lit behind a tree strung with lights", country: "France", continent: "Europe", lat: 48.08, lon: 7.36, season: "Nov – Dec (Christmas Markets)" },
  "dublin": { title: "4 Days in Dublin: Trinity College, Guinness & the Wicklow Mountains", place: "Dublin, Ireland", tag: "Historic Old Towns", duration: "4 Days", cost: "$850-1,150/person", img: "/img/hero/dublin-960.webp", alt: "The Ha'penny Bridge crossing the River Liffey, Dublin, Ireland", country: "Ireland", continent: "Europe", lat: 53.35, lon: -6.26, season: "May – Sep" },
  "iceland": { title: "5 Days in Iceland: Golden Circle, South Coast & the Northern Lights", place: "Iceland", tag: "Road Trips & National Parks", duration: "5 Days", cost: "$1,350-2,050/person", img: "/img/hero/iceland-960.webp", alt: "Skogafoss waterfall framed by frozen cliffs and thick snow on a clear winter day in Iceland", country: "Iceland", continent: "Europe", lat: 64.13, lon: -21.90, season: "Sep – Mar" },
  "interlaken": { title: "4 Days in Interlaken: Paragliding, Harder Kulm & Two Alpine Lakes", place: "Interlaken, Switzerland", tag: "Mountain Escapes", duration: "4 Days", cost: "$1,500-2,000/person", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Paragliding_Interlaken_-_Switzerland_%28Unsplash%29.jpg/960px-Paragliding_Interlaken_-_Switzerland_%28Unsplash%29.jpg", alt: "A paraglider soaring above Interlaken, Switzerland", country: "Switzerland", continent: "Europe", lat: 46.69, lon: 7.87, season: "May – Sep" },
  "krakow": { title: "4 Days in Krakow: Old Town, Wawel & Auschwitz-Birkenau", place: "Krakow, Poland", tag: "Historic Old Towns", duration: "4 Days", cost: "$450-700/person", img: "/img/hero/krakow-960.webp", alt: "Kraków's Rynek Główny market square panorama, Poland", country: "Poland", continent: "Europe", lat: 50.06, lon: 19.94, season: "Apr – Jun, Sep" },
  "lofoten": { title: "5 Days in the Lofoten Islands: Reinebringen, Reine & the Midnight Sun", place: "Lofoten Islands, Norway", tag: "Road Trips & National Parks", duration: "5 Days", cost: "$1,600-2,200/person", img: "/img/hero/lofoten-960.webp", alt: "The view from Reinebringen over the Lofoten Islands, Norway", country: "Norway", continent: "Europe", lat: 68.15, lon: 13.61, season: "Jun – Aug" },
  "london": { title: "5 Days in London: Royals, the River & the West End", place: "London, England", tag: "Modern Cities", duration: "5 Days", cost: "$1,000-1,400/person", img: "/img/hero/london-960.webp", alt: "Tower Bridge over the River Thames, London, England", country: "England", continent: "Europe", lat: 51.51, lon: -0.13, season: "Apr – Jun, Sep" },
  "puglia": { title: "6 Days in Puglia: A Self-Drive Road Trip Through Italy's Heel", place: "Puglia, Italy", tag: "Road Trips & National Parks", duration: "6 Days", cost: "$1,000-1,350/person", img: "https://commons.wikimedia.org/wiki/Special:FilePath/Ostuni%20-%20View%20from%20Northwest%20-%201.jpg?width=960", alt: "Ostuni's whitewashed hilltop old town, Puglia, Italy", country: "Italy", continent: "Europe", lat: 40.73, lon: 17.58, season: "May – Jun, Sep" },
  "salzburg": { title: "4 Days in Salzburg: Old Town, Hohensalzburg Fortress & Wolfgangsee", place: "Salzburg, Austria", tag: "Historic Old Towns", duration: "4 Days", cost: "$620-920/person", img: "/img/hero/salzburg-960.webp", alt: "Salzburg's Old Town across the Salzach river, Austria", country: "Austria", continent: "Europe", lat: 47.80, lon: 13.04, season: "Apr – Jun, Sep" },
  "seoul": { title: "5 Days in Seoul: Palaces, Markets & Neon Nights", place: "Seoul, South Korea", tag: "Modern Cities", duration: "5 Days", cost: "$480-740/person", img: "/img/hero/seoul-960.webp", alt: "Seoul's palace rooftops against the modern skyline, South Korea", country: "South Korea", continent: "Asia", lat: 37.57, lon: 126.98, season: "Apr – Jun, Sep – Oct" },
  "tenerife": { title: "5 Days in Tenerife: Resort Beaches, Water Parks & Mount Teide by Starlight", place: "Tenerife, Spain", tag: "Beach & Coastal", duration: "5 Days", cost: "$740-1,150/person", img: "/img/hero/tenerife-960.webp", alt: "Aerial view of Playa de Torviscas beach, Costa Adeje, Tenerife, Spain", country: "Spain", continent: "Europe", lat: 28.09, lon: -16.74, season: "Year-round (Oct – Apr for winter sun)" },
  "mount-fuji": { title: "4 Days in Mount Fuji: Fuji Five Lakes, Chureito Pagoda & Kawaguchiko", place: "Fuji Five Lakes, Japan", tag: "Lakes & Nature", duration: "4 Days", cost: "$480-720/person", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Chureito_Pagoda_and_Mount_Fuji_2023-03-07.jpg/960px-Chureito_Pagoda_and_Mount_Fuji_2023-03-07.jpg", alt: "The red Chureito Pagoda framed against snow-capped Mount Fuji", country: "Japan", continent: "Asia", lat: 35.50, lon: 138.76, season: "Nov – Feb" },
  "valensole": { title: "4 Days in Valensole: A Provence Lavender Fields Road Trip", place: "Valensole, France", tag: "Road Trips & National Parks", duration: "4 Days", cost: "$720-1,080/person", img: "/img/hero/valensole-960.webp", alt: "Lavender rows leading toward two trees at sunset on the Plateau de Valensole, Provence", country: "France", continent: "Europe", lat: 43.84, lon: 5.99, season: "Late Jun – Late Jul (peak early-mid Jul)" },
  "salar-de-uyuni": { title: "4 Days at Salar de Uyuni: Mirror Reflections, Incahuasi Island & the Colored Lagoons", place: "Salar de Uyuni, Bolivia", tag: "Lakes & Nature", duration: "4 Days", cost: "$460-720/person", img: "/img/hero/salar-de-uyuni-960.webp", alt: "A perfectly mirrored pre-dawn sky reflected on the flooded surface of the Salar de Uyuni salt flat, Bolivia", country: "Bolivia", continent: "South America", lat: -20.46, lon: -66.83, season: "Dec – Apr" },
  "vatnajokull": { title: "4 Days in the Vatnajökull Glacier Region: Blue Ice Caves & Jökulsárlón", place: "Vatnajökull, Iceland", tag: "Lakes & Nature", duration: "4 Days", cost: "$1,350-1,950/person", img: "/img/hero/vatnajokull-960.webp", alt: "A guide exploring the glowing blue interior of a natural ice cave inside Vatnajokull glacier, Iceland", country: "Iceland", continent: "Europe", lat: 64.25, lon: -15.21, season: "Nov – Mar" },
  "tallinn": { title: "4 Days in Tallinn: Old Town, Toompea & Kalamaja", place: "Tallinn, Estonia", tag: "Historic Old Towns", duration: "4 Days", cost: "$440-670/person", img: "/img/hero/tallinn-960.webp", alt: "Panoramic skyline of Tallinn's medieval Old Town, with Toompea Hill's spires rising above red-tiled roofs", country: "Estonia", continent: "Europe", lat: 59.44, lon: 24.75, season: "May – Sep" },
  "megeve": { title: "4 Days in Megève: Christmas Lights, Sleigh Rides & Gourmet Dining", place: "Megève, France", tag: "Mountain Escapes", duration: "4 Days", cost: "$1,250-1,950/person", img: "/img/hero/megeve-960.webp", alt: "A tall Christmas tree strung with warm lights and snowflake decorations on a square in Megève at dusk, with snowy mountains behind the village roofs", country: "France", continent: "Europe", lat: 45.86, lon: 6.62, season: "Dec – Mar (Christmas & New Year peak)" },
  "quebec-city": { title: "4 Days in Quebec City: German Christmas Market, Château Frontenac & Montmorency Falls", place: "Quebec City, Canada", tag: "Historic Old Towns", duration: "4 Days", cost: "$560-850/person", img: "/img/hero/quebec-city-960.webp", alt: "Wooden Christmas market stalls and a tree strung with white lights in front of an illuminated stone building in Quebec City at night", country: "Canada", continent: "North America", lat: 46.81, lon: -71.21, season: "Nov – Dec (Christmas Markets), Jun – Sep" },
  "bergen": { title: "4 Days in Bergen: Bryggen, Fjords & the Fløibanen Funicular", place: "Bergen, Norway", tag: "Historic Old Towns", duration: "4 Days", cost: "$760-1,150/person", img: "/img/hero/bergen-960.webp", alt: "Rows of colorful wooden Hanseatic buildings lining Bryggen wharf in Bergen, Norway", country: "Norway", continent: "Europe", lat: 60.39, lon: 5.32, season: "May – Sep" },
  "ljubljana": { title: "4 Days in Ljubljana: Old Town, Castle Hill & Lake Bled", place: "Ljubljana, Slovenia", tag: "Historic Old Towns", duration: "4 Days", cost: "$480-740/person", img: "/img/hero/ljubljana-960.webp", alt: "Lake Bled's island church with the Julian Alps behind, Slovenia", country: "Slovenia", continent: "Europe", lat: 46.06, lon: 14.51, season: "May – Sep" },
  "riga": { title: "4 Days in Riga: Art Nouveau, Old Town & the Central Market", place: "Riga, Latvia", tag: "Historic Old Towns", duration: "4 Days", cost: "$350-540/person", img: "/img/hero/riga-960.webp", alt: "The ornate sculptural facade of Alberta iela 13, one of Mikhail Eisenstein's landmark Art Nouveau buildings in Riga, Latvia", country: "Latvia", continent: "Europe", lat: 56.95, lon: 24.11, season: "May – Sep" },
  "madagascar": { title: "6 Days in Madagascar: Avenue of the Baobabs & Andasibe-Mantadia National Park", place: "Madagascar", tag: "Lakes & Nature", duration: "6 Days", cost: "$1,550-2,050/person", img: "/img/hero/madagascar-960.webp", alt: "The Avenue of the Baobabs glowing orange at sunset near Morondava, Madagascar", country: "Madagascar", continent: "Africa", lat: -18.88, lon: 47.51, season: "Apr – Nov" },
  "marble-caves": { title: "4 Days at the Marble Caves: Cuevas de Mármol, General Carrera Lake & the Carretera Austral", place: "Marble Caves, Chile", tag: "Lakes & Nature", duration: "4 Days", cost: "$800-1,100/person", img: "/img/hero/marble-caves-960.webp", alt: "The swirling blue-and-white marble cave interiors reflected in the turquoise water of General Carrera Lake, Chile", country: "Chile", continent: "South America", lat: -46.60, lon: -72.68, season: "Nov – Mar (Dec – Feb peak)" },
  "rio-de-janeiro": { title: "5 Days in Rio de Janeiro: Christ the Redeemer, Sugarloaf & Copacabana", place: "Rio de Janeiro, Brazil", tag: "Beach & Coastal", duration: "5 Days", cost: "$600-940/person", img: "/img/hero/rio-de-janeiro-960.webp", alt: "Panoramic view of Rio de Janeiro and Sugarloaf Mountain, Brazil", country: "Brazil", continent: "South America", lat: -22.91, lon: -43.17, season: "Apr – Jun, Sep – Nov" },
  "cusco": { title: "4 Days in Cusco: Sacsayhuamán, the Sacred Valley & the Rainbow Mountain Trek", place: "Cusco, Peru", tag: "Lakes & Nature", duration: "4 Days", cost: "$350-550/person", img: "/img/hero/cusco-960.webp", alt: "The mineral-striped red, gold, and turquoise slopes of Vinicunca, the Rainbow Mountain, near Cusco, Peru", country: "Peru", continent: "South America", lat: -13.53, lon: -71.97, season: "May – Sep" },
  "antelope-canyon": { title: "3 Days in Page, Arizona: Antelope Canyon, Horseshoe Bend & Lake Powell", place: "Page, Arizona, USA", tag: "Lakes & Nature", duration: "3 Days", cost: "$700-1,070/person", img: "/img/hero/antelope-canyon-960.webp", alt: "Golden light beams shafting down through the narrow sandstone walls of Upper Antelope Canyon, Page, Arizona", country: "USA", continent: "North America", lat: 36.91, lon: -111.46, season: "Jun – Aug (Light Beams)" },
  "yoshino": { title: "3 Days in Yoshinoyama: Mount Yoshino's 30,000 Cherry Trees", place: "Yoshino, Japan", tag: "Lakes & Nature", duration: "3 Days", cost: "$350-540/person", img: "/img/hero/yoshino-960.webp", alt: "Thousands of cherry trees in bloom across the slopes of Mount Yoshino, with Kinpusen-ji's Zao-do hall visible in the distance", country: "Japan", continent: "Asia", lat: 34.36, lon: 135.87, season: "Mid – Late Apr" },
  "chiang-mai": { title: "4 Days in Chiang Mai: The Yi Peng Lantern Festival, Doi Suthep & the Old City", place: "Chiang Mai, Thailand", tag: "Historic Old Towns", duration: "4 Days", cost: "$480-720/person", img: "/img/hero/chiang-mai-960.webp", alt: "Hundreds of glowing sky lanterns released into the night sky during the Yi Peng festival near Chiang Mai", country: "Thailand", continent: "Asia", lat: 18.79, lon: 98.99, season: "Nov (dates shift yearly)" },
  "luang-prabang": { title: "4 Days in Luang Prabang: Kuang Si Falls, Old Town & the Mekong", place: "Luang Prabang, Laos", tag: "Lakes & Nature", duration: "4 Days", cost: "$270-410/person", img: "/img/hero/luang-prabang-960.webp", alt: "Turquoise, multi-tiered pools of Kuang Si Falls near Luang Prabang, Laos", country: "Laos", continent: "Asia", lat: 19.89, lon: 102.13, season: "Nov – Feb" },
  "socotra": { title: "5 Days on Socotra Island: Dragon's Blood Forests, Detwah Lagoon & the Dunes of Arher", place: "Socotra Island, Yemen", tag: "Lakes & Nature", duration: "5 Days", cost: "$1,000-1,450/person", img: "/img/hero/socotra-960.webp", alt: "A single mushroom-shaped dragon's blood tree (Dracaena cinnabari) on the Dixam Plateau, Socotra Island, Yemen", country: "Yemen", continent: "Asia", lat: 12.47, lon: 53.82, season: "Oct – Apr" },
  "sedona": { title: "4 Days in Sedona: Red Rocks, Vortexes & Art Galleries", place: "Sedona, USA", tag: "Mountain Escapes", duration: "4 Days", cost: "$800-1,100/person", img: "/img/hero/sedona-960.webp", alt: "Cathedral Rock at sunset, Sedona, Arizona", country: "USA", continent: "North America", lat: 34.87, lon: -111.76, season: "Mar – May, Sep – Nov" },
  "algarve": { title: "4 Days in the Algarve, Portugal", place: "Algarve, Portugal", tag: "Beach & Coastal", duration: "4 Days", cost: "$700-950/person", img: "/img/hero/algarve-960.webp", alt: "Benagil Cave's circular skylight opening above turquoise water, Algarve, Portugal", country: "Portugal", continent: "Europe", lat: 37.10, lon: -8.40, season: "May – Sep" },
  "mauritius": { title: "5 Days in Mauritius: Le Morne, Chamarel & the Seven Colored Earths", place: "Mauritius", tag: "Beach & Coastal", duration: "5 Days", cost: "$720-1,060/person", img: "/img/hero/mauritius-960.webp", alt: "The Seven Colored Earths of Chamarel, Mauritius", country: "Mauritius", continent: "Africa", lat: -20.35, lon: 57.55, season: "May – Dec" },
  "serengeti": { title: "5 Days in Tanzania: Serengeti National Park & Ngorongoro Crater Safari", place: "Tanzania", tag: "Lakes & Nature", duration: "5 Days", cost: "$1,800-2,700/person", img: "/img/hero/serengeti-960.webp", alt: "Golden sunset light breaking through storm clouds over the endless open plains of the Serengeti National Park, Tanzania", country: "Tanzania", continent: "Africa", lat: -2.33, lon: 34.83, season: "Jun – Oct" },
  "egypt": { title: "7 Days in Egypt: Cairo & a Nile Cruise from Luxor to Aswan", place: "Cairo, Egypt", tag: "Historic Old Towns", duration: "7 Days", cost: "$850-1,300/person", img: "/img/hero/egypt-960.webp", alt: "The Pyramids of Giza silhouetted against a golden sunset, Egypt", country: "Egypt", continent: "Africa", lat: 30.04, lon: 31.24, season: "Oct – Apr" },
  "iguazu-falls": { title: "4 Days at Iguazu Falls: Devil's Throat, Boat Rides & Both Sides of the Border", place: "Iguazu Falls, Argentina & Brazil", tag: "Lakes & Nature", duration: "4 Days", cost: "$480-750/person", img: "/img/hero/iguazu-falls-960.webp", alt: "Panoramic view of Iguazu Falls, the horseshoe-shaped cascades straddling the Argentina-Brazil border", country: "Argentina", continent: "South America", lat: -25.68, lon: -54.44, season: "Apr, Sep" },
  "zhangjiajie": { title: "5 Days in Zhangjiajie: Avatar Mountains, Glass Bridge & Fenghuang Ancient Town", place: "Zhangjiajie, China", tag: "Road Trips & National Parks", duration: "5 Days", cost: "$380-570/person", img: "/img/hero/zhangjiajie-960.webp", alt: "Dawn mist breaking on thousands of towering quartz-sandstone pillars at Zhangjiajie National Forest Park, Hunan, China", country: "China", continent: "Asia", lat: 29.12, lon: 110.48, season: "Apr – May, Sep – Oct" },
  "brussels": { title: "3 Days in Brussels: Grand Place, Comics & the Atomium", place: "Brussels, Belgium", tag: "Modern Cities", duration: "3 Days", cost: "$650-900/person", img: "/img/hero/brussels-960.webp", alt: "The ornate gilded guildhalls of Brussels' Grand Place illuminated at twilight", country: "Belgium", continent: "Europe", lat: 50.85, lon: 4.35, season: "Apr – Sep" },
  "oslo": { title: "4 Days in Oslo: Opera House, Vigeland & Viking Heritage", place: "Oslo, Norway", tag: "Modern Cities", duration: "4 Days", cost: "$720-1,040/person", img: "/img/hero/oslo-960.webp", alt: "Visitors walking up the sloped white marble roof of the Oslo Opera House", country: "Norway", continent: "Europe", lat: 59.91, lon: 10.75, season: "May – Sep" },
  "mont-saint-michel": { title: "3 Days in Mont Saint-Michel: Abbey, Tides & the Normandy Coast", place: "Mont Saint-Michel, France", tag: "Historic Old Towns", duration: "3 Days", cost: "$480-750/person", img: "/img/hero/mont-saint-michel-960.webp", alt: "Mont Saint-Michel's tidal abbey silhouetted against a golden sunset sky, rising above the bay", country: "France", continent: "Europe", lat: 48.64, lon: -1.51, season: "Apr – Oct" },
  "singapore": { title: "4 Days in Singapore: Gardens by the Bay, Marina Bay & Hawker Culture", place: "Singapore", tag: "Modern Cities", duration: "4 Days", cost: "$600-950/person", img: "/img/hero/singapore-960.webp", alt: "The Merlion statue spouting water into Marina Bay at dusk, with the Marina Bay Sands skyline lit up behind it", country: "Singapore", continent: "Asia", lat: 1.35, lon: 103.82, season: "Year-round (driest Feb – Apr)" },
  "istanbul": { title: "4 Days in Istanbul: Byzantine Domes, Grand Bazaars & the Bosphorus", place: "Istanbul, Turkey", tag: "Historic Old Towns", duration: "4 Days", cost: "$520-780/person", img: "/img/hero/istanbul-960.webp", alt: "The Hagia Sophia, Istanbul, Turkey", country: "Turkey", continent: "Asia", lat: 41.01, lon: 28.98, season: "Apr – Jun, Sep – Oct" },
  "morocco": { title: "6 Days in Morocco: Fes, Chefchaouen & the Sahara Desert", place: "Fes, Chefchaouen & the Sahara, Morocco", tag: "Road Trips & National Parks", duration: "6 Days", cost: "$540-840/person", img: "/img/hero/morocco-960.webp", alt: "A narrow blue-washed alley in Chefchaouen, Morocco's Blue City", country: "Morocco", continent: "Africa", lat: 34.03, lon: -5.00, season: "Mar – May, Sep – Nov" },
  "machu-picchu": { title: "5 Days at Machu Picchu: The Sacred Valley & the Lost City of the Incas", place: "Machu Picchu, Peru", tag: "Historic Old Towns", duration: "5 Days", cost: "$700-1,000/person", img: "/img/hero/machu-picchu-960.webp", alt: "The classic overlook of Machu Picchu with Huayna Picchu peak rising behind the Inca citadel, Peru", country: "Peru", continent: "South America", lat: -13.16, lon: -72.55, season: "May – Sep" },
  "nepal": { title: "6 Days in Nepal: Kathmandu, Pokhara & the Poon Hill Trek", place: "Nepal", tag: "Mountain Escapes", duration: "6 Days", cost: "$750-1,050/person", img: "/img/hero/nepal-960.webp", alt: "Golden sunrise light over the snow-capped Annapurna range seen from the Poon Hill viewpoint near Ghorepani, Nepal", country: "Nepal", continent: "Asia", lat: 27.72, lon: 85.32, season: "Oct – Nov" },
  "albania": { title: "6 Days of Hidden Gems in Albania: Krujë, Valbona-Theth & the Blue Eye", place: "Krujë, the Blue Eye & the Albanian Alps", tag: "Road Trips & National Parks", duration: "6 Days", cost: "$550-750/person", img: "/img/hero/albania-960.webp", alt: "The impossibly vivid blue water of Syri i Kaltër, the Blue Eye spring, in southern Albania", country: "Albania", continent: "Europe", lat: 41.33, lon: 19.82, season: "Jun – Sep" },
  "berlin": { title: "4 Days in Berlin: Christmas Markets, Wall History & Museum Island", place: "Berlin, Germany", tag: "Modern Cities", duration: "4 Days", cost: "$520-800/person", img: "/img/hero/berlin-960.webp", alt: "The Konzerthaus at Gendarmenmarkt in Berlin lit up at night behind the illuminated WeihnachtsZauber sign, a tall Christmas tree and white market tents", country: "Germany", continent: "Europe", lat: 52.52, lon: 13.4, season: "Nov – Dec (Christmas Markets), Apr – Jun, Sep" },
  "chongqing": { title: "4 Days in Chongqing: Hotpot, Hongyadong & Dazu Carvings", place: "Chongqing, China", tag: "Modern Cities", duration: "4 Days", cost: "$300-460/person", img: "/img/hero/chongqing-960.webp", alt: "Hongyadong's stilted riverside towers glowing gold at night above the Jialing River in Chongqing", country: "China", continent: "Asia", lat: 29.56, lon: 106.55, season: "Mar – May, Sep – Nov" },
  "vienna": { title: "4 Days in Vienna: Christmas Markets, Palaces & Coffeehouses", place: "Vienna, Austria", tag: "Historic Old Towns", duration: "4 Days", cost: "$600-930/person", img: "/img/hero/vienna-960.webp", alt: "The Vienna City Hall lit up behind the Christmas market stalls on Rathausplatz at night", country: "Austria", continent: "Europe", lat: 48.21, lon: 16.37, season: "Nov – Dec (Christmas Markets)" },
  "nuremberg": { title: "4 Days in Nuremberg: Christmas Market, Castle & Franconia", place: "Nuremberg, Germany", tag: "Historic Old Towns", duration: "4 Days", cost: "$480-740/person", img: "/img/hero/nuremberg-960.webp", alt: "Christmas angel hanging above a crowded lane near the Fleischbrücke at the Christkindlesmarkt in Nuremberg at dusk", country: "Germany", continent: "Europe", lat: 49.45, lon: 11.08, season: "Nov – Dec (Christmas Markets)" },
  "dresden": { title: "4 Days in Dresden: Christmas Markets, Baroque Palaces & the Elbe", place: "Dresden, Germany", tag: "Historic Old Towns", duration: "4 Days", cost: "$460-720/person", img: "/img/hero/dresden-960.webp", alt: "The Dresdner Striezelmarkt gate and a large illuminated Christmas tree on the Altmarkt in Dresden at night", country: "Germany", continent: "Europe", lat: 51.05, lon: 13.74, season: "Nov – Dec (Christmas Markets)" },
  "rome": { title: "4 Days in Rome: The Colosseum, the Vatican & Trastevere", place: "Rome, Italy", tag: "Historic Old Towns", duration: "4 Days", cost: "$650-900/person", img: "/img/hero/rome-960.webp", alt: "The Colosseum in Rome lit up at dusk against a deep blue sky", country: "Italy", continent: "Europe", lat: 41.9, lon: 12.5, season: "Apr – Jun, Sep – Oct" },
  "mardin": { title: "4 Days in Mardin: Stone Old Town, Monasteries & the Plain", place: "Mardin, Turkey", tag: "Historic Old Towns", duration: "4 Days", cost: "$350-500/person", img: "/img/hero/mardin-960.webp", alt: "Warm evening light on the stone houses of Mardin's old town stacked up the hillside beneath the rocky castle crag, with an arcaded building in the foreground and a deep blue sky", country: "Turkey", continent: "Asia", lat: 37.31, lon: 40.74, season: "Nov – Mar" },
  "borovets": { title: "4 Days in Borovets: Skiing, Rila Monastery & Sofia", place: "Borovets, Bulgaria", tag: "Mountain Escapes", duration: "4 Days", cost: "$480-700/person", img: "/img/hero/borovets-960.webp", alt: "Aerial view of the Borovets resort among snow-covered fir forest in winter", country: "Bulgaria", continent: "Europe", lat: 42.27, lon: 23.6, season: "Dec – Mar" },
  "beijing": { title: "4 Days in Beijing: The Forbidden City, the Great Wall & the Hutongs", place: "Beijing, China", tag: "Historic Old Towns", duration: "4 Days", cost: "$300-520/person", img: "/img/hero/beijing-960.webp", alt: "The Great Wall at Mutianyu winding over brown wooded ridges, with a watchtower and a few walkers on the path", country: "China", continent: "Asia", lat: 39.9, lon: 116.4, season: "Apr – May, Sep – Oct" },
  "curacao": { title: "4 Days in Curaçao: Willemstad, West Coast Beaches & Snorkelling", place: "Curaçao, Caribbean", tag: "Beach & Coastal", duration: "4 Days", cost: "$450-700/person", img: "/img/hero/curacao-960.webp", alt: "Colourful Dutch-style facades along the Handelskade in Willemstad, Curaçao, seen across the turquoise harbour under a blue sky", country: "Curaçao", continent: "North America", lat: 12.17, lon: -68.99, season: "Year-round (Feb – Jun driest)" },
  "sharm-el-sheikh": { title: "4 Days in Sharm el-Sheikh: Reefs, Ras Mohammed & the Old Market", place: "Sharm el-Sheikh, Egypt", tag: "Beach & Coastal", duration: "4 Days", cost: "$300-500/person", img: "/img/hero/sharm-el-sheikh-960.webp", alt: "A sandy beach with straw parasols beside turquoise water at Ras Um Sid Bay in Sharm el-Sheikh, with dive boats moored offshore", country: "Egypt", continent: "Africa", lat: 27.91, lon: 34.33, season: "Oct – Apr" },
  "san-juan": { title: "4 Days in San Juan: Old San Juan, the Forts & El Yunque", place: "San Juan, Puerto Rico", tag: "Historic Old Towns", duration: "4 Days", cost: "$630-980/person", img: "/img/hero/san-juan-960.webp", alt: "Castillo San Felipe del Morro in Old San Juan seen across the green lawn under a bright blue sky and heavy clouds", country: "Puerto Rico", continent: "North America", lat: 18.47, lon: -66.12, season: "Dec – Apr" },
  "alicante": { title: "4 Days in Alicante: The Castle, Tabarca Island & the Elche Palm Grove", place: "Alicante, Spain", tag: "Beach & Coastal", duration: "4 Days", cost: "$270-480/person", img: "/img/hero/alicante-960.webp", alt: "Postiguet Beach in Alicante with sunbathers on the sand and Santa Bárbara Castle on the hill above", country: "Spain", continent: "Europe", lat: 38.35, lon: -0.48, season: "Year-round (mild winters, Apr – Jun and Sep – Oct best)" },
  "saranda": { title: "4 Days in Sarandë: Butrint, Ksamil & the Blue Eye", place: "Sarandë, Albania", tag: "Beach & Coastal", duration: "4 Days", cost: "$300-500/person", img: "/img/hero/saranda-960.webp", alt: "Sarandë bay at dusk, with an orange glow on the horizon and the lights of the town along the shore", country: "Albania", continent: "Europe", lat: 39.87, lon: 20, season: "May – Sep" },
  "gran-canaria": { title: "4 Days in Gran Canaria: Las Palmas, Roque Nublo & the Maspalomas Dunes", place: "Gran Canaria, Spain", tag: "Beach & Coastal", duration: "4 Days", cost: "$300-500/person", img: "/img/hero/gran-canaria-960.webp", alt: "Sand dunes of Maspalomas on Gran Canaria under a deep blue sky with the Atlantic on the horizon", country: "Spain", continent: "Europe", lat: 27.96, lon: -15.6, season: "Year-round (Nov – Apr for winter sun)" },
  "dubai": { title: "4 Days in Dubai: Burj Khalifa, Old Dubai & the Desert", place: "Dubai, United Arab Emirates", tag: "Modern Cities", duration: "4 Days", cost: "$450-700/person", img: "/img/hero/dubai-960.webp", alt: "The Burj Khalifa and the Downtown Dubai skyline in silhouette under clouds, with rays of low sun breaking through", country: "United Arab Emirates", continent: "Asia", lat: 25.2, lon: 55.27, season: "Nov – Mar" },
  "malaga": { title: "4 Days in Málaga: The Alcazaba, Picasso & Winter Sun", place: "Málaga, Spain", tag: "Beach & Coastal", duration: "4 Days", cost: "$300-520/person", img: "/img/hero/malaga-960.webp", alt: "The brick walls of the Alcazaba in Málaga with Gibralfaro hill above and the coast beyond on a sunny day", country: "Spain", continent: "Europe", lat: 36.72, lon: -4.42, season: "Year-round (mild winters, Mar – May and Sep – Nov best)" },
  "budva": { title: "4 Days in Budva: Old Town, Beaches & Sveti Stefan", place: "Budva, Montenegro", tag: "Beach & Coastal", duration: "4 Days", cost: "$300-520/person", img: "/img/hero/budva-960.webp", alt: "The walled Old Town and Citadel of Budva on its small peninsula beside the blue Adriatic, with mountains behind", country: "Montenegro", continent: "Europe", lat: 42.29, lon: 18.84, season: "May – Sep" },
  "luxembourg": { title: "4 Days in Luxembourg City: Christmas Markets & the Old Quarter", place: "Luxembourg City, Luxembourg", tag: "Historic Old Towns", duration: "4 Days", cost: "$600-850/person", img: "/img/hero/luxembourg-960.webp", alt: "The Wantermaart Ferris wheel on Place de la Constitution in Luxembourg City, lit in purple at dusk above the market stalls", country: "Luxembourg", continent: "Europe", lat: 49.61, lon: 6.13, season: "Late Nov – Dec (Christmas Markets), May – Sep" },
  "dhermi": { title: "4 Days in Dhërmi & Palasë: Beaches on the Albanian Riviera", place: "Dhërmi & Palasë, Albania", tag: "Beach & Coastal", duration: "4 Days", cost: "$280-480/person", img: "/img/hero/dhermi-960.webp", alt: "The long beach at Palasë below the Llogara Pass, with deep blue Ionian water and the island of Corfu faint on the horizon", country: "Albania", continent: "Europe", lat: 40.15, lon: 19.63, season: "Jun – Sep" },
  "mostar": { title: "4 Days in Mostar: The Old Bridge, Kravica & Blagaj", place: "Mostar, Bosnia and Herzegovina", tag: "Historic Old Towns", duration: "4 Days", cost: "$220-420/person", img: "/img/hero/mostar-960.webp", alt: "The Old Bridge in Mostar in bright sun, with its stone tower and a group of people on the Neretva riverbank", country: "Bosnia and Herzegovina", continent: "Europe", lat: 43.34, lon: 17.81, season: "Apr – Jun, Sep – Oct" },
  "livigno": { title: "4 Days in Livigno: Budget Skiing, Duty Free & Snowshoes", place: "Livigno, Italy", tag: "Mountain Escapes", duration: "4 Days", cost: "$540-780/person", img: "/img/hero/livigno-960.webp", alt: "The village of Livigno in its snowy valley seen from the Carosello 3000 slopes, with a lift station and bright mountains behind", country: "Italy", continent: "Europe", lat: 46.54, lon: 10.14, season: "Dec – Mar" },
  "schladming": { title: "4 Days in Schladming: Skiing, the Dachstein Glacier & Ramsau", place: "Schladming, Austria", tag: "Mountain Escapes", duration: "4 Days", cost: "$620-850/person", img: "/img/hero/schladming-960.webp", alt: "Snow-covered Schladming seen through frosted branches, with two church spires in the valley and forested slopes behind", country: "Austria", continent: "Europe", lat: 47.39, lon: 13.69, season: "Dec – Mar" },
  "bardenas-reales": { title: "4 Days in Bardenas Reales: Desert Badlands, Olite & Ujué", place: "Bardenas Reales, Spain", tag: "Road Trips & National Parks", duration: "4 Days", cost: "$430-640/person", img: "/img/hero/bardenas-reales-960.webp", alt: "Castildetierra, a tall earth pinnacle in the Bardenas Reales, under a blue sky streaked with thin cloud", country: "Spain", continent: "Europe", lat: 42.17, lon: -1.48, season: "Apr – May, Sep – Oct" },
  "formentera": { title: "4 Days in Formentera: Ses Illetes, Cala Saona & Cap de Barbaria", place: "Formentera, Spain", tag: "Beach & Coastal", duration: "4 Days", cost: "$430-650/person", img: "/img/hero/formentera-960.webp", alt: "The narrow white sand spit of Ses Illetes on Formentera, with turquoise sea on both sides and a few sunbathers on the sand", country: "Spain", continent: "Europe", lat: 38.7, lon: 1.45, season: "May – Jun, Sep – Oct" },
  "setenil": { title: "4 Days in Setenil de las Bodegas & the White Villages of Andalusia", place: "Setenil de las Bodegas, Spain", tag: "Historic Old Towns", duration: "4 Days", cost: "$360-580/person", img: "/img/hero/setenil-960.webp", alt: "A whitewashed street in Setenil de las Bodegas running beneath an overhanging rock", country: "Spain", continent: "Europe", lat: 36.86, lon: -5.18, season: "Mar – May, Sep – Nov" },
  "scottish-highlands": { title: "4 Days in the Scottish Highlands: A Self-Drive Road Trip", place: "Scottish Highlands, Scotland", tag: "Road Trips & National Parks", duration: "4 Days", cost: "$450-680/person", img: "/img/hero/scottish-highlands-960.webp", alt: "Buachaille Etive Mòr rising above a white cottage and green moorland at the head of Glen Coe", country: "Scotland", continent: "Europe", lat: 57.2, lon: -4.8, season: "Apr – Jun, Sep – Oct" },
  "val-gardena-ski": { title: "4 Days Skiing in Val Gardena: Sella Ronda, Seceda & Alpe di Siusi", place: "Val Gardena, Italy", label: "Val Gardena, Italy (Winter ski)", tag: "Mountain Escapes", duration: "4 Days", cost: "$900-1,150/person", img: "/img/hero/val-gardena-ski-960.webp", alt: "A snowfield with ski tracks in Val Gardena, with the Sassolungo massif rising in the distance under a pale blue sky", country: "Italy", continent: "Europe", lat: 46.56, lon: 11.67, season: "Dec – Mar" },
  "whistler": { title: "4 Days in Whistler: Skiing, Peak 2 Peak & Budget Tips", place: "Whistler, Canada", tag: "Mountain Escapes", duration: "4 Days", cost: "$750-1,000/person", img: "/img/hero/whistler-960.webp", alt: "A snow-covered peak at Whistler Blackcomb with chairlifts crossing the slope under a blue sky", country: "Canada", continent: "North America", lat: 50.12, lon: -122.95, season: "Dec – Apr" },
  "kopaonik": { title: "4 Days in Kopaonik: A Budget Ski Trip in Serbia", place: "Kopaonik, Serbia", tag: "Mountain Escapes", duration: "4 Days", cost: "$380-620/person", img: "/img/hero/kopaonik-960.webp", alt: "Skiers on a wide groomed run at Kopaonik with spruce forest and the snow-capped ridge of Pančićev vrh behind", country: "Serbia", continent: "Europe", lat: 43.29, lon: 20.81, season: "Dec – Mar" },
  "jahorina": { title: "4 Days in Sarajevo & Jahorina: Old Town, Olympic Sites & Skiing", place: "Sarajevo & Jahorina, Bosnia and Herzegovina", tag: "Mountain Escapes", duration: "4 Days", cost: "$350-560/person", img: "/img/hero/jahorina-960.webp", alt: "A ski chairlift pylon on Jahorina in the Bosnian mountains at sunset, with soft snow in the foreground", country: "Bosnia and Herzegovina", continent: "Europe", lat: 43.73, lon: 18.57, season: "Dec – Mar" },
  "gudauri": { title: "4 Days in Tbilisi & Gudauri: Baths, Mountain Road & Skiing", place: "Tbilisi & Gudauri, Georgia", tag: "Mountain Escapes", duration: "4 Days", cost: "$300-520/person", img: "/img/hero/gudauri-960.webp", alt: "Steep snow-covered mountain faces and ridges above the Gudauri ski area in the Greater Caucasus", country: "Georgia", continent: "Asia", lat: 42.48, lon: 44.48, season: "Dec – Mar" },
  "niseko": { title: "4 Days in Niseko: Powder Skiing, Onsen & Ramen on a Budget", place: "Niseko, Japan", tag: "Mountain Escapes", duration: "4 Days", cost: "$620-820/person", img: "/img/hero/niseko-960.webp", alt: "Mount Yotei and the snow-covered slopes of Mount Niseko-Annupuri under a clear blue winter sky", country: "Japan", continent: "Asia", lat: 42.86, lon: 140.7, season: "Dec – Mar" },
  "uludag": { title: "4 Days in Uludağ & Bursa: Skiing, Mosques & Thermal Baths", place: "Uludağ & Bursa, Turkey", tag: "Mountain Escapes", duration: "4 Days", cost: "$330-550/person", img: "/img/hero/uludag-960.webp", alt: "Snow-covered ridges and peaks of the Uludağ mountain range under a blue sky with thin cloud", country: "Turkey", continent: "Asia", lat: 40.07, lon: 29.13, season: "Dec – Mar" },
  "munich": { title: "4 Days in Munich: Christmas Markets & the Harry Potter Market", place: "Munich, Germany", tag: "Historic Old Towns", duration: "4 Days", cost: "$500-720/person", img: "/img/hero/munich-960.webp", alt: "Aerial view of the Christmas market on Marienplatz in Munich at dusk, with the Neues Rathaus tower and the twin domes of the Frauenkirche", country: "Germany", continent: "Europe", lat: 48.14, lon: 11.58, season: "Late Nov – Dec 24 (Christmas Markets)" },
  "wild-atlantic-way": { title: "7 Days on the Wild Atlantic Way: Kerry, Dingle & the Cliffs of Moher", place: "Wild Atlantic Way, Ireland", tag: "Road Trips & National Parks", duration: "7 Days", cost: "$965-1,410/person", img: "/img/hero/wild-atlantic-way-960.webp", alt: "A narrow road with a low stone wall curving along the cliffs of Slea Head on the Dingle Peninsula above the Atlantic", country: "Ireland", continent: "Europe", lat: 52.4, lon: -9.9, season: "Late May to June, or September (long days; weather changes fast in any month)" },
  "pacific-coast-highway": { title: "7 Days on the Pacific Coast Highway: Big Sur, Hearst Castle & Malibu", place: "Pacific Coast Highway, California", tag: "Road Trips & National Parks", duration: "7 Days", cost: "$1,325-1,810/person", img: "/img/hero/pacific-coast-highway-960.webp", alt: "Bixby Creek Bridge arching across a canyon on the Big Sur coast, with the Pacific Ocean on the right", country: "USA", continent: "North America", lat: 36.2, lon: -121.8, season: "Late September to mid-October (second best: late April to May)" },
  "north-coast-500": { title: "6 Days on the North Coast 500: Mountain Passes, Sea Lochs & the Far North", place: "North Coast 500, Scotland", tag: "Road Trips & National Parks", duration: "6 Days", cost: "$845-1,185/person", img: "/img/hero/north-coast-500-960.webp", alt: "Looking across the Kyle of Tongue towards Ben Hope and Ben Loyal from a cairn on the hillside", country: "Scotland", continent: "Europe", lat: 58.1, lon: -4.9, season: "Late May to June, or September" },
  "route-66": { title: "7 Days on Route 66: Neon Motels, Painted Desert & the Santa Monica Pier", place: "Route 66, USA (Albuquerque to Santa Monica)", tag: "Road Trips & National Parks", duration: "7 Days", cost: "$840-1,345/person", img: "/img/hero/route-66-960.webp", alt: "Route 66 shields painted on a straight desert road at Amboy in the Mojave Desert, with low buildings in the distance", country: "USA", continent: "North America", lat: 35.2, lon: -112, season: "Mid-April to May or late September to October; summer desert heat is extreme" },
  "iceland-ring-road": { title: "7 Days on the Iceland Ring Road: Waterfalls, Glaciers & Hot Springs", place: "Iceland Ring Road, Iceland", tag: "Road Trips & National Parks", duration: "7 Days", cost: "$1,075-1,580/person", img: "/img/hero/iceland-ring-road-960.webp", alt: "Route 1, the Iceland Ring Road, curving across pale barren moorland near Hverir in north Iceland with two vehicles on the road", country: "Iceland", continent: "Europe", lat: 64.9, lon: -18.2, season: "Jun or Sep" },
  "san-francisco": { title: "4 Days in San Francisco: An Itinerary and Budget for First-Timers", place: "San Francisco, USA", tag: "Modern Cities", duration: "4 Days", cost: "$800-1,050/person", img: "/img/hero/san-francisco-960.webp", alt: "The Golden Gate Bridge seen from rocks on Marshall's Beach, with its two red towers and the Marin Headlands behind", country: "USA", continent: "North America", lat: 37.77, lon: -122.42, season: "Sep – Nov (warmest and clearest; summer brings fog)" },
  "los-angeles": { title: "5 Days in Los Angeles: A Local-Style Itinerary and Budget", place: "Los Angeles, USA", tag: "Modern Cities", duration: "5 Days", cost: "$800-1,050/person", img: "/img/hero/los-angeles-960.webp", alt: "The Los Angeles skyline at dusk with the snow-capped San Gabriel Mountains behind it", country: "USA", continent: "North America", lat: 34.05, lon: -118.24, season: "Mar to May or Sep to Nov" },
  "chicago": { title: "4 Days in Chicago: An Itinerary and Budget for First-Timers", place: "Chicago, USA", tag: "Modern Cities", duration: "4 Days", cost: "$700-920/person", img: "/img/hero/chicago-960.webp", alt: "Aerial view of Navy Pier reaching into Lake Michigan at sunset, with the Chicago skyline beyond", country: "USA", continent: "North America", lat: 41.88, lon: -87.63, season: "May – Oct (warm days, river cruises running; winters are cold and windy)" },
  "seattle": { title: "4 Days in Seattle: An Itinerary and Budget for First-Timers", place: "Seattle, USA", tag: "Modern Cities", duration: "4 Days", cost: "$700-900/person", img: "/img/hero/seattle-960.webp", alt: "A Washington State ferry crossing Elliott Bay at dusk with its deck lights on and the lit Seattle skyline behind", country: "USA", continent: "North America", lat: 47.61, lon: -122.33, season: "Jul – Sep (driest and clearest; the rest of the year is wetter)" },
  "austin": { title: "4 Days in Austin: An Itinerary and Budget for First-Timers", place: "Austin, USA", tag: "Modern Cities", duration: "4 Days", cost: "$560-780/person", img: "/img/hero/austin-960.webp", alt: "Downtown Austin towers rising above Lady Bird Lake, with kayakers paddling on the water below", country: "USA", continent: "North America", lat: 30.27, lon: -97.74, season: "Mar – May, Oct – Nov (mild days, bats fly Mar to Oct; summers are very hot)" },
  "denver": { title: "4 Days in Denver: An Itinerary and Budget for First-Timers", place: "Denver, USA", tag: "Modern Cities", duration: "4 Days", cost: "$650-870/person", img: "/img/hero/denver-960.webp", alt: "Downtown Denver office towers seen over a green park, with the snow-dusted Rocky Mountains along the horizon under a clear blue sky", country: "USA", continent: "North America", lat: 39.74, lon: -104.99, season: "Jun – Sep (sunny days, summer afternoon storms; snow is possible from Oct to Apr)" },
  "las-vegas": { title: "4 Days in Las Vegas: An Itinerary and Budget for First-Timers", place: "Las Vegas, USA", tag: "Modern Cities", duration: "4 Days", cost: "$600-840/person", img: "/img/hero/las-vegas-960.webp", alt: "The Las Vegas Strip at night seen from above, with lit resort towers on the left and a bright boulevard running toward the city lights", country: "USA", continent: "North America", lat: 36.17, lon: -115.14, season: "Mar – May, Oct – Nov (mild days; summer highs pass 40°C)" },
  "miami": { title: "4 Days in Miami: An Itinerary and Budget for First-Timers", place: "Miami, USA", tag: "Beach & Coastal", duration: "4 Days", cost: "$540-780/person", img: "/img/hero/miami-960.webp", alt: "Glass apartment towers on the Brickell waterfront in Miami, lit by golden evening light with clouds above Biscayne Bay", country: "USA", continent: "North America", lat: 25.76, lon: -80.19, season: "Dec – Apr (dry, sunny and mild; June to November is hot, wet and hurricane season)" },
  "san-diego": { title: "4 Days in San Diego: An Itinerary and Budget for First-Timers", place: "San Diego, USA", tag: "Beach & Coastal", duration: "4 Days", cost: "$650-860/person", img: "/img/hero/san-diego-960.webp", alt: "The downtown San Diego skyline lit at dusk across the calm water of San Diego Bay, with towers reflected under a purple and pink sky", country: "USA", continent: "North America", lat: 32.72, lon: -117.16, season: "Sep – Oct (sunny, warmest sea; May and June are often grey with June gloom)" },
  "washington-dc": { title: "4 Days in Washington, DC: An Itinerary and Budget for First-Timers", place: "Washington, DC, USA", tag: "Historic Old Towns", duration: "4 Days", cost: "$500-730/person", img: "/img/hero/washington-dc-960.webp", alt: "The Washington Monument reflected in the still water of the Lincoln Memorial Reflecting Pool, with trees along both banks and clouds above", country: "USA", continent: "North America", lat: 38.91, lon: -77.04, season: "Late Mar to May and Sep to Oct (mild; cherry blossom weeks are busy and pricey; July and August are hot and humid)" },
  "tokyo": { title: "5 Days in Tokyo: An Itinerary and Budget for First-Timers", place: "Tokyo, Japan", tag: "Modern Cities", duration: "5 Days", cost: "$450-680/person", img: "/img/hero/tokyo-960.webp", alt: "Tokyo Tower lit in orange among glass skyscrapers and city lights at night, seen across the low-rise districts of Minato City", country: "Japan", continent: "Asia", lat: 35.68, lon: 139.69, season: "Late Mar to Apr and Oct to Nov (cherry blossom late Mar to early Apr, autumn leaves late Nov to Dec; summers are hot and humid, typhoons Aug to Oct)" },
  "boston": { title: "4 Days in Boston: An Itinerary and Budget for First-Timers", place: "Boston, USA", tag: "Historic Old Towns", duration: "4 Days", cost: "$680-900/person", img: "/img/hero/boston-960.webp", alt: "The red-brick townhouses and towers of Back Bay reflected in the still water of the Charles River in low golden light", country: "USA", continent: "North America", lat: 42.36, lon: -71.06, season: "May to Jun and Sep to Oct (mild and bright; July and August are warm and humid; Nov to Mar is cold, with snow and sunset before 5 PM)" },
  "costa-rica": { title: "7 Days in Costa Rica: An Itinerary and Budget for First-Timers", place: "Costa Rica", tag: "Road Trips & National Parks", duration: "7 Days", cost: "$900-1,300/person", img: "/img/hero/costa-rica-960.webp", alt: "The cone of Arenal Volcano rising above green rainforest and pasture under a blue sky with white clouds", country: "Costa Rica", continent: "North America", lat: 10.3, lon: -84.8, season: "Dec – Apr (dry season; May to Nov is the green season, with afternoon rain)" },
  "mexico-city": { title: "4 Days in Mexico City: An Itinerary and Budget for First-Timers", place: "Mexico City, Mexico", tag: "Historic Old Towns", duration: "4 Days", cost: "$450-680/person", img: "/img/hero/mexico-city-960.webp", alt: "The Zócalo in Mexico City at nightfall, with traffic light trails around the vast square and the lit colonial buildings along its sides under a deep blue sky", country: "Mexico", continent: "North America", lat: 19.43, lon: -99.13, season: "Nov – Apr (dry, sunny days and cool nights; June to September brings afternoon storms)" },
  "yellowstone": { title: "4 Days in Yellowstone: A Self-Drive Itinerary and Budget", place: "Yellowstone National Park, USA", tag: "Road Trips & National Parks", duration: "4 Days", cost: "$700-1,150/person", img: "/img/hero/yellowstone-960.webp", alt: "The Lower Falls of the Yellowstone River between pines and yellow canyon walls, seen from Artist Point", country: "USA", continent: "North America", lat: 44.43, lon: -110.59, season: "Late May to early October (all park roads open, including Dunraven Pass; most roads close to cars from 1 November to mid-April)" },
  "vietnam": { title: "7 Days in Vietnam: An Itinerary and Budget for First-Timers", place: "Vietnam", tag: "Historic Old Towns", duration: "7 Days", cost: "$500-850/person", img: "/img/hero/vietnam-960.webp", alt: "Limestone islands rising from the calm water of Ha Long Bay at dusk, with a small boat and layers of karst peaks under an orange sky", country: "Vietnam", continent: "Asia", lat: 16.05, lon: 108.2, season: "Feb – Apr (mild and mostly dry; the central coast floods Sep to Dec)" },
  "kyoto": { title: "4 Days in Kyoto: A Local-Style Itinerary and Budget", place: "Kyoto, Japan", tag: "Historic Old Towns", duration: "4 Days", cost: "$450-650/person", img: "/img/hero/kyoto-960.webp", alt: "A quiet Higashiyama lane of wooden townhouses and glowing paper lanterns leading to the five-storey Yasaka Pagoda under a grey early-morning sky", country: "Japan", continent: "Asia", lat: 35.01, lon: 135.77, season: "Late Mar to early Apr and mid Nov to early Dec (cherry blossom and autumn colour, but the busiest and priciest weeks); Oct and May are milder and quieter; Jul and Aug are hot and humid; Jan and Feb are cold with fewer crowds" },
  "cape-town": { title: "4 Days in Cape Town: A Local-Style Itinerary and Budget", place: "Cape Town, South Africa", tag: "Mountains & Nature", duration: "4 Days", cost: "$450-680/person", img: "/img/hero/cape-town-960.webp", alt: "Table Mountain and Devil's Peak rising behind the Cape Town city bowl, seen from Signal Hill under a clear blue sky", country: "South Africa", continent: "Africa", lat: -33.92, lon: 18.42, season: "Oct to Apr (warm, dry and long daylight; Dec to Jan is busiest and priciest; Mar to Apr is calmer; May to Aug is cool and wet, and wind can close the Table Mountain cableway)" },
  "new-orleans": { title: "4 Days in New Orleans: A Local-Style Itinerary and Budget", place: "New Orleans, USA", tag: "Food &amp; Culture", duration: "4 Days", cost: "$600-840/person", img: "/img/hero/new-orleans-960.webp", alt: "The New Orleans skyline at dusk under a pink sky, with Central Business District towers rising above low houses and trees", country: "USA", continent: "North America", lat: 29.95, lon: -90.07, season: "Mar to May and Oct to Nov (mild and dry enough for walking; Jun to Sep is hot, humid and hurricane season; Mardi Gras and Jazz Fest push prices up)" },
  "alaska": { title: "7 Days in Alaska: A Local-Style Itinerary and Budget", place: "Alaska, USA", tag: "Mountains & Nature", duration: "7 Days", cost: "$1,800-2,400/person", img: "/img/hero/alaska-960.webp", alt: "Mount Denali and the Alaska Range, white with snow, reflected in the still water of Wonder Lake under a blue sky with thin cloud", country: "USA", continent: "North America", lat: 61.22, lon: -149.9, season: "Late May to mid-Sep (rail, park buses and cruises mostly run mid-May to mid-September; Jun to Aug is warmest, with up to 19 hours of daylight in Anchorage at midsummer; Sep is quieter, but services wind down; winter is cold and many tours stop)" },
  "guatemala": { title: "6 Days in Guatemala: A Local-Style Itinerary and Budget", place: "Guatemala", tag: "Mountains & Nature", duration: "6 Days", cost: "$450-700/person", img: "/img/hero/guatemala-960.webp", alt: "Lake Atitlán seen from a green hillside, with blue water stretching towards a line of volcanoes and soft clouds in the distance", country: "Guatemala", continent: "Central America", lat: 14.56, lon: -90.73, season: "Nov to Apr (dry, clear volcano views; cold nights in Dec and Jan; May to Oct brings afternoon rain and cloud)" },
  "glacier-national-park": { title: "4 Days in Glacier National Park: A Local-Style Itinerary and Budget", place: "Glacier National Park, USA", tag: "Road Trips & National Parks", duration: "4 Days", cost: "$750-980/person", img: "/img/hero/glacier-national-park-960.webp", alt: "HERO_ALT", country: "USA", continent: "North America", lat: 48.76, lon: -113.79, season: "Early July to mid-September (the full Going-to-the-Sun Road usually opens between late June and early July and closes around the third Monday in October; Many Glacier Hotel's 2027 season is 3 June to 20 September)" },
  "nashville": { title: "3 Days in Nashville: A Local-Style Itinerary and Budget", place: "Nashville, USA", tag: "Modern Cities", duration: "3 Days", cost: "$520-760/person", img: "/img/hero/nashville-960.webp", alt: "The Nashville skyline from the Cumberland River on a clear day, with the twin-spired Batman Building and glass towers above brick buildings and a stepped riverbank lawn, all reflected in the water", country: "USA", continent: "North America", lat: 36.16, lon: -86.78, season: "Apr to May and Sep to Nov (mild days for walking; Jun to Aug is hot and humid, winter can be cold; big events and weekends push hotel prices up)" },
  "osaka": { title: "4 Days in Osaka: A Local-Style Itinerary and Budget", place: "Osaka, Japan", tag: "Modern Cities", duration: "4 Days", cost: "$440-640/person", img: "/img/hero/osaka-960.webp", alt: "The Dotonbori canal in Osaka at night, with neon-lit shop and restaurant fronts along the far bank and a riverside walkway with pedestrians in front", country: "Japan", continent: "Asia", lat: 34.69, lon: 135.5, season: "Late Mar to early Apr and mid Nov to early Dec (cherry blossom at Osaka Castle and autumn colour at Minoo, but the busiest weeks); Oct and May are milder, with roses on Nakanoshima; Jul and Aug are hot and humid; Jan and Feb are cold and quieter" },
  "porto": { title: "4 Days in Porto: A Local-Style Itinerary and Budget", place: "Porto, Portugal", tag: "Historic Old Towns", duration: "4 Days", cost: "$440-645/person", img: "/img/hero/porto-960.webp", alt: "The Ribeira district of Porto at sunset, with the sun sinking over the Douro, colourful houses on the hillside and tour boats on the river", country: "Portugal", continent: "Europe", lat: 41.15, lon: -8.61, season: "Apr to Jun and Sep to Oct (mild and mostly dry, with long daylight; Jul to Aug is warm and busy, the São João festival on 23 to 24 June fills hotels, and Nov to Mar is the wettest and cheapest)" },
};

/* ---------- Day-level search index: lets search surface a specific landmark buried
   inside another destination's itinerary (e.g. searching "Ruakuri Cave" finds
   Waitomo Day 2), not just top-level destination names. ---------- */
const DAY_INDEX = [
  { page: "tokyo-kyoto", day: 1, title: "Arrival & Shibuya Nights", text: "Arrival & Shibuya Nights · Arrive at Narita/Haneda & transfer to hotel · Light exploration around Shinjuku · Shibuya Crossing & izakaya dinner", place: "Tokyo & Kyoto, Japan" },
  { page: "tokyo-kyoto", day: 2, title: "Old Tokyo: Asakusa & Ueno", text: "Old Tokyo: Asakusa & Ueno · Senso-ji Temple, early · Ueno Park & museums · Yanaka Ginza sunset stroll", place: "Tokyo & Kyoto, Japan" },
  { page: "tokyo-kyoto", day: 3, title: "Tsukiji, teamLab & Odaiba", text: "Tsukiji, teamLab & Odaiba · Tsukiji Outer Market breakfast · teamLab Planets digital art museum · Odaiba waterfront & Rainbow Bridge view", place: "Tokyo & Kyoto, Japan" },
  { page: "tokyo-kyoto", day: 4, title: "Bullet Train to Kyoto", text: "Bullet Train to Kyoto · Shinkansen from Tokyo to Kyoto · Check in & explore Nishiki Market · Pontocho Alley dinner", place: "Tokyo & Kyoto, Japan" },
  { page: "tokyo-kyoto", day: 5, title: "Fushimi Inari & Southern Higashiyama", text: "Fushimi Inari & Southern Higashiyama · Fushimi Inari Shrine at sunrise · Kiyomizu-dera & Sannenzaka lanes · Gion district lantern walk", place: "Tokyo & Kyoto, Japan" },
  { page: "tokyo-kyoto", day: 6, title: "Arashiyama & Hidden Kyoto", text: "Arashiyama & Hidden Kyoto · Arashiyama Bamboo Grove, early · Ohara Village hidden gem · Local sake bar in Kiyamachi", place: "Tokyo & Kyoto, Japan" },
  { page: "tokyo-kyoto", day: 7, title: "Last Temple, Last Sweets, Departure", text: "Last Temple, Last Sweets, Departure · Ginkaku-ji & Philosopher's Path · Last-minute souvenirs & matcha sweets · Shinkansen back to Tokyo & departure", place: "Tokyo & Kyoto, Japan" },
  { page: "amalfi-coast", day: 1, title: "Arrival & First Sunset in Positano", text: "Arrival & First Sunset in Positano · Naples airport & transfer to Sorrento · Settle in & explore Sorrento's old town · Ferry to Positano for golden hour", place: "Amalfi Coast, Italy" },
  { page: "amalfi-coast", day: 2, title: "Path of the Gods Hike", text: "Path of the Gods Hike · SITA bus to Bomerano · Sentiero degli Dei to Nocelle · Bus back to Sorrento", place: "Amalfi Coast, Italy" },
  { page: "amalfi-coast", day: 3, title: "Amalfi Town & the Duomo", text: "Amalfi Town & the Duomo · Ferry to Amalfi town · Duomo di Sant'Andrea & Valle delle Ferriere · Budget trattoria dinner", place: "Amalfi Coast, Italy" },
  { page: "amalfi-coast", day: 4, title: "Ravello's Gardens", text: "Ravello's Gardens · Bus up to Ravello · Villa Rufolo & Villa Cimbrone · Sunset from the town square", place: "Amalfi Coast, Italy" },
  { page: "amalfi-coast", day: 5, title: "Capri on a Day Ferry", text: "Capri on a Day Ferry · Early ferry from Sorrento · Marina Grande & the Faraglioni · Last ferry back to Sorrento", place: "Amalfi Coast, Italy" },
  { page: "amalfi-coast", day: 6, title: "Fiordo di Furore & a Slow Beach Day", text: "Fiordo di Furore & a Slow Beach Day · Bus to Furore · Marina di Praia · Home-style dinner in Sorrento", place: "Amalfi Coast, Italy" },
  { page: "amalfi-coast", day: 7, title: "Lemon Groves & Departure", text: "Lemon Groves & Departure · Family-run limoncello tasting · Last walk & souvenir shopping · Transfer to Naples for departure", place: "Amalfi Coast, Italy" },
  { page: "utah-national-parks", day: 1, title: "Fly In & Into Zion", text: "Fly In & Into Zion · Land in Las Vegas & pick up rental car · Zion Canyon Visitor Center & shuttle · Riverside Walk & sunset at Canyon Junction Bridge", place: "Utah, USA" },
  { page: "utah-national-parks", day: 2, title: "Zion: Angels Landing & The Narrows", text: "Zion: Angels Landing & The Narrows · Angels Landing (permit required) · The Narrows · Casual dinner in Springdale", place: "Utah, USA" },
  { page: "utah-national-parks", day: 3, title: "Drive to Bryce Canyon", text: "Drive to Bryce Canyon · Zion–Mt. Carmel Highway · Bryce Canyon Rim Trail · Sunset at Inspiration Point", place: "Utah, USA" },
  { page: "utah-national-parks", day: 4, title: "Bryce Sunrise & Drive to Moab", text: "Bryce Sunrise & Drive to Moab · Sunrise at Bryce Point · Scenic drive to Moab · Arrive in Moab", place: "Utah, USA" },
  { page: "utah-national-parks", day: 5, title: "Arches National Park", text: "Arches National Park · Early entry & Delicate Arch hike · Devils Garden & the Windows Section · Sunset at Balanced Rock", place: "Utah, USA" },
  { page: "utah-national-parks", day: 6, title: "Canyonlands: Island in the Sky", text: "Canyonlands: Island in the Sky · Mesa Arch at sunrise · Grand View Point & Green River Overlook · Optional river rafting or jeep trail", place: "Utah, USA" },
  { page: "utah-national-parks", day: 7, title: "Moab Morning & Departure", text: "Moab Morning & Departure · Easy trail or bike rental · Scenic drive back · Return rental car & fly home", place: "Utah, USA" },
  { page: "lisbon", day: 1, title: "Arrival & Baixa Orientation", text: "Arrival & Baixa Orientation · Arrive & transfer into Baixa · Praça do Comércio & Rua Augusta Arch · Sunset at Miradouro de Santa Catarina", place: "Lisbon, Portugal" },
  { page: "lisbon", day: 2, title: "Alfama & Fado Night", text: "Alfama & Fado Night · Wander Alfama's lanes & São Jorge Castle · National Pantheon & Feira da Ladra · Traditional fado dinner", place: "Lisbon, Portugal" },
  { page: "lisbon", day: 3, title: "Belém: Towers, Monasteries & Pastéis", text: "Belém: Towers, Monasteries & Pastéis · Jerónimos Monastery & Belém Tower · Pastéis de Belém, still warm · MAAT museum & riverside sunset", place: "Lisbon, Portugal" },
  { page: "lisbon", day: 4, title: "Day Trip to Sintra", text: "Day Trip to Sintra · Early train to Sintra · Pena Palace & Quinta da Regaleira · Train back & quiet dinner near Rossio", place: "Lisbon, Portugal" },
  { page: "lisbon", day: 5, title: "Tram 28 & Bairro Alto", text: "Tram 28 & Bairro Alto · Ride Tram 28 end to end · Chiado & Livraria Bertrand · Bairro Alto bar-hopping", place: "Lisbon, Portugal" },
  { page: "lisbon", day: 6, title: "Cascais Coastal Day Trip", text: "Cascais Coastal Day Trip · Train along the coast to Cascais · Boca do Inferno & the old town marina · Seafood dinner & train back", place: "Lisbon, Portugal" },
  { page: "lisbon", day: 7, title: "Markets & Departure", text: "Markets & Departure · Time Out Market breakfast · Last souvenir shopping in Baixa · Transfer to the airport", place: "Lisbon, Portugal" },
  { page: "banff", day: 1, title: "Arrival & Banff Townsite", text: "Arrival & Banff Townsite · Calgary airport & transfer to Banff · Check in & explore Banff Avenue · Spa evening & welcome dinner", place: "Banff, Canada" },
  { page: "banff", day: 2, title: "Lake Louise", text: "Lake Louise · Canoe on Lake Louise · Afternoon tea at Fairmont Chateau Lake Louise · Sunset walk along the lakeshore trail", place: "Banff, Canada" },
  { page: "banff", day: 3, title: "Moraine Lake & the Banff Gondola", text: "Moraine Lake & the Banff Gondola · Moraine Lake at sunrise · Rest & spa time back in Banff · Banff Gondola at sunset", place: "Banff, Canada" },
  { page: "banff", day: 4, title: "Icefields Parkway", text: "Icefields Parkway · Drive the Icefields Parkway north · Columbia Icefield · Drive back to Banff", place: "Banff, Canada" },
  { page: "banff", day: 5, title: "Peyto Lake & Bow Lake", text: "Peyto Lake & Bow Lake · Peyto Lake viewpoint · Bow Lake & Bow Glacier Falls · Relaxed dinner back in Banff", place: "Banff, Canada" },
  { page: "banff", day: 6, title: "Emerald Lake & Johnston Canyon", text: "Emerald Lake & Johnston Canyon · Canoe on Emerald Lake · Johnston Canyon hike · Final dinner in Banff", place: "Banff, Canada" },
  { page: "banff", day: 7, title: "Fairmont Spa Day & Departure", text: "Fairmont Spa Day & Departure · Spa morning at the Fairmont Banff Springs · Last souvenir shopping in Banff · Transfer to Calgary for departure", place: "Banff, Canada" },
  { page: "bali", day: 1, title: "Arrival & Welcome to Ubud", text: "Arrival & Welcome to Ubud · Denpasar airport & transfer to Ubud · Check in & ease into the pace · Welcome yoga session", place: "Bali, Indonesia" },
  { page: "bali", day: 2, title: "Rice Terraces & the Local Market", text: "Rice Terraces & the Local Market · Tegallalang Rice Terrace · Ubud Traditional Market · Solo dinner & a traditional dance show", place: "Bali, Indonesia" },
  { page: "bali", day: 3, title: "Sacred Monkey Forest & Water Purification", text: "Sacred Monkey Forest & Water Purification · Sacred Monkey Forest Sanctuary · Tirta Empul water purification · Quiet dinner & early night", place: "Bali, Indonesia" },
  { page: "bali", day: 4, title: "Uluwatu Temple", text: "Uluwatu Temple · Drive south to the Bukit Peninsula · Uluwatu Temple clifftop walk · Kecak fire dance at sunset", place: "Bali, Indonesia" },
  { page: "bali", day: 5, title: "Seminyak", text: "Seminyak · Transfer to Seminyak · Beach time & a proper spa massage · Sunset at a beach club", place: "Bali, Indonesia" },
  { page: "bali", day: 6, title: "Nusa Penida Day Trip", text: "Nusa Penida Day Trip · Fast boat to Nusa Penida · Kelingking Beach & Broken Bay · Return boat to Bali", place: "Bali, Indonesia" },
  { page: "bali", day: 7, title: "Kuta Beach & Departure", text: "Kuta Beach & Departure · Sunrise walk on Kuta Beach · Last-minute souvenirs · Transfer to Denpasar airport", place: "Bali, Indonesia" },
  { page: "paris", day: 1, title: "The Eiffel Tower & the Seine", text: "The Eiffel Tower & the Seine · Arrive & check in near Le Marais · Eiffel Tower summit & Champ de Mars · Seine river cruise at sunset", place: "Paris, France" },
  { page: "paris", day: 2, title: "The Louvre & Notre-Dame", text: "The Louvre & Notre-Dame · The Louvre, skip-the-line entry · Île de la Cité & Notre-Dame exterior · Dinner in Le Marais", place: "Paris, France" },
  { page: "paris", day: 3, title: "Montmartre & Departure", text: "Montmartre & Departure · Sacré-Cœur & Montmartre · Last café & shopping · Transfer to the airport", place: "Paris, France" },
  { page: "new-york-city", day: 1, title: "Arrival, Rockefeller Center & Times Square", text: "Arrival, Rockefeller Center & Times Square · Arrival at JFK, Newark or LaGuardia · Rockefeller Center & Top of the Rock · Times Square & a Broadway show", place: "New York City, USA" },
  { page: "new-york-city", day: 2, title: "Lower Manhattan: Liberty, 9/11 & the Brooklyn Bridge", text: "Lower Manhattan: Liberty, 9/11 & the Brooklyn Bridge · Statue of Liberty & Ellis Island · Wall Street & the 9/11 Memorial and Museum · Brooklyn Bridge walk at sunset", place: "New York City, USA" },
  { page: "new-york-city", day: 3, title: "The Met, Central Park & the Upper West Side", text: "The Met, Central Park & the Upper West Side · The Metropolitan Museum of Art · Central Park & the Upper East Side · Lincoln Center & the Upper West Side", place: "New York City, USA" },
  { page: "new-york-city", day: 4, title: "Brooklyn: Gardens, DUMBO & Williamsburg", text: "Brooklyn: Gardens, DUMBO & Williamsburg · Brooklyn Botanic Garden & Prospect Park · DUMBO & Brooklyn Bridge Park · Williamsburg & Domino Park", place: "New York City, USA" },
  { page: "new-york-city", day: 5, title: "Greenwich Village, the High Line & Hudson Yards", text: "Greenwich Village, the High Line & Hudson Yards · Greenwich Village & Washington Square Park · Chelsea Market & the High Line · Hudson Yards & The Edge at sunset", place: "New York City, USA" },
  { page: "new-york-city", day: 6, title: "The Cloisters, Harlem & Morningside Heights", text: "The Cloisters, Harlem & Morningside Heights · The Cloisters & Fort Tryon Park · Harlem: the Apollo, soul food & gospel · Morningside Heights & Riverside Park", place: "New York City, USA" },
  { page: "new-york-city", day: 7, title: "Roosevelt Island, Grand Central & Departure", text: "Roosevelt Island, Grand Central & Departure · Roosevelt Island Tramway · Grand Central Terminal & Bryant Park · Departure: JFK, Newark or LaGuardia", place: "New York City, USA" },
  { page: "barcelona", day: 1, title: "Sagrada Família & Eixample", text: "Sagrada Família & Eixample · Sagrada Família, timed entry · Casa Batlló & Passeig de Gràcia · Tapas dinner in Eixample", place: "Barcelona, Spain" },
  { page: "barcelona", day: 2, title: "Gothic Quarter & the Beach", text: "Gothic Quarter & the Beach · Gothic Quarter & the Cathedral · Barceloneta Beach · Sunset at Bunkers del Carmel", place: "Barcelona, Spain" },
  { page: "barcelona", day: 3, title: "Park Güell & La Rambla", text: "Park Güell & La Rambla · Park Güell, timed entry · La Rambla & La Boqueria Market · Transfer to the airport", place: "Barcelona, Spain" },
  { page: "athens", day: 1, title: "Arrival & Plaka", text: "Arrival & Plaka · Athens airport transfer & check-in · Wander Plaka's lanes · First Acropolis view at sunset", place: "Athens, Greece" },
  { page: "athens", day: 2, title: "Acropolis, Museum & the Ancient Agora", text: "Acropolis, Museum & the Ancient Agora · Acropolis & the Parthenon · Acropolis Museum · Ancient Agora at golden hour", place: "Athens, Greece" },
  { page: "athens", day: 3, title: "Museum, Flea Market & Psiri", text: "Museum, Flea Market & Psiri · National Archaeological Museum · Monastiraki flea market · Dinner in Psiri", place: "Athens, Greece" },
  { page: "athens", day: 4, title: "Cape Sounion Day Trip", text: "Cape Sounion Day Trip · Sleep in, then head for the coast road · Beach time near Sounion · Temple of Poseidon at sunset", place: "Athens, Greece" },
  { page: "athens", day: 5, title: "Delphi Day Trip", text: "Delphi Day Trip · Drive into the mountains · Sanctuary of Apollo & the Oracle's temple · Delphi Archaeological Museum & return drive", place: "Athens, Greece" },
  { page: "athens", day: 6, title: "Hydra Island Day Trip", text: "Hydra Island Day Trip · Ferry from Piraeus to Hydra · Harbor town & a swim off the rocks · Seafood dinner before the last ferry", place: "Athens, Greece" },
  { page: "athens", day: 7, title: "Syntagma Square & Departure", text: "Syntagma Square & Departure · Changing of the Guard, Syntagma Square · Last-minute shopping & a light lunch · Rooftop bar view, then airport transfer", place: "Athens, Greece" },
  { page: "nice", day: 1, title: "Arrival & Vieux Nice", text: "Arrival & Vieux Nice · Arrival at Nice Côte d'Azur Airport · Vieux Nice & Cours Saleya Market · First sunset walk on the Promenade des Anglais", place: "Nice, France" },
  { page: "nice", day: 2, title: "Castle Hill & the Baie des Anges", text: "Castle Hill & the Baie des Anges · Colline du Château viewpoint · Beach afternoon on the Baie des Anges · Matisse Museum or Chagall Museum", place: "Nice, France" },
  { page: "nice", day: 3, title: "Èze, the Eagle's Nest Village", text: "Èze, the Eagle's Nest Village · Train & shuttle up to Èze village · Jardin d'Èze exotic garden · Clifftop dinner in Èze or back in Nice", place: "Nice, France" },
  { page: "nice", day: 4, title: "Monaco & Monte Carlo", text: "Monaco & Monte Carlo · Train to Monaco-Monte Carlo & the Prince's Palace · Oceanographic Museum of Monaco · Monte Carlo Casino exterior & Café de Paris", place: "Nice, France" },
  { page: "nice", day: 5, title: "Antibes & Saint-Paul de Vence", text: "Antibes & Saint-Paul de Vence · Antibes old town ramparts · Picasso Museum, Antibes · Saint-Paul de Vence art village", place: "Nice, France" },
  { page: "nice", day: 6, title: "Cannes", text: "Cannes · Train to Cannes & La Croisette · Le Suquet old town & Marché Forville · Sunset drinks on La Croisette", place: "Nice, France" },
  { page: "nice", day: 7, title: "Last Morning in Nice & Departure", text: "Last Morning in Nice & Departure · Bike ride along the Promenade des Anglais · Last-minute shopping on Rue de France · Transfer to Nice Côte d'Azur Airport", place: "Nice, France" },
  { page: "milano", day: 1, title: "Arrival & Piazza del Duomo", text: "Arrival & Piazza del Duomo · Arrival & check-in near the city center · First look at Piazza del Duomo · Evening aperitivo near the Duomo", place: "Milan, Italy" },
  { page: "milano", day: 2, title: "Galleria Vittorio Emanuele II & Sforza Castle", text: "Galleria Vittorio Emanuele II & Sforza Castle · Galleria Vittorio Emanuele II · Quadrilatero della Moda shopping district · Castello Sforzesco & Parco Sempione", place: "Milan, Italy" },
  { page: "milano", day: 3, title: "Navigli Canal District", text: "Navigli Canal District · Daytime walk along the Naviglio Grande · Aperitivo culture along the water · Evening along the canals", place: "Milan, Italy" },
  { page: "milano", day: 4, title: "Brera & a Final Duomo Rooftop", text: "Brera & a Final Duomo Rooftop · Pinacoteca di Brera & the antique quarter · Final visit to the Duomo rooftop terraces · Transfer to Malpensa or Linate for departure", place: "Milan, Italy" },
  { page: "toscana", day: 1, title: "Arrival & Into the Val d'Orcia", text: "Arrival & Into the Val d'Orcia · Land in Florence or Pisa & pick up the rental car · Check into an agriturismo near Siena · First cypress-road sunset drive", place: "Tuscany, Italy" },
  { page: "toscana", day: 2, title: "Florence", text: "Florence · Drive in & the Duomo · Uffizi Gallery · Ponte Vecchio & dinner in Oltrarno", place: "Tuscany, Italy" },
  { page: "toscana", day: 3, title: "Siena", text: "Siena · Piazza del Campo · Siena Duomo · Torre del Mangia & a contrada Palio museum", place: "Tuscany, Italy" },
  { page: "toscana", day: 4, title: "San Gimignano & Chianti", text: "San Gimignano & Chianti · San Gimignano's medieval towers · Chianti wine estate tasting · Dinner in a Chianti hill town", place: "Tuscany, Italy" },
  { page: "toscana", day: 5, title: "Val d'Orcia Scenic Drive", text: "Val d'Orcia Scenic Drive · Pienza, the Renaissance \"ideal city\" · Montepulciano & a Vino Nobile cellar · Cypress-road photography at golden hour", place: "Tuscany, Italy" },
  { page: "toscana", day: 6, title: "Pisa & Departure", text: "Pisa & Departure · Drive to Pisa & climb the Leaning Tower · Piazza dei Miracoli, Duomo & Baptistery · Return the rental car & fly out", place: "Tuscany, Italy" },
  { page: "madeira", day: 1, title: "Arrival in Funchal", text: "Arrival in Funchal · Arrival at Madeira Airport & transfer to Funchal · Check in & wander the Zona Velha · First dinner & a poncha tasting", place: "Madeira, Portugal" },
  { page: "madeira", day: 2, title: "Funchal's Gardens, Market & the Monte Toboggan", text: "Funchal's Gardens, Market & the Monte Toboggan · Mercado dos Lavradores · Cable car to Monte & the Tropical Garden · Wicker toboggan ride down to Livramento", place: "Madeira, Portugal" },
  { page: "madeira", day: 3, title: "A Levada Walk Through the Laurel Forest", text: "A Levada Walk Through the Laurel Forest · Transfer to Rabaçal · Levada das 25 Fontes hike · Return via Ribeira Brava", place: "Madeira, Portugal" },
  { page: "madeira", day: 4, title: "Pico do Arieiro to Pico Ruivo", text: "Pico do Arieiro to Pico Ruivo · Pre-dawn drive to Pico do Arieiro · PR1 trail to Pico Ruivo · Pickup at Achada do Teixeira & return to Funchal", place: "Madeira, Portugal" },
  { page: "madeira", day: 5, title: "North Coast: Cabo Girão & Porto Moniz", text: "North Coast: Cabo Girão & Porto Moniz · Cabo Girão skywalk · Porto Moniz natural swimming pools · Transfer to Madeira Airport & departure", place: "Madeira, Portugal" },
  { page: "thailand", day: 1, title: "Arrival in Bangkok & Wat Arun at Sunset", text: "Arrival in Bangkok & Wat Arun at Sunset · Land at Suvarnabhumi & transfer to the riverside · Check in & a first ride on the Chao Phraya Express Boat · Wat Arun, the Temple of Dawn, lit at sunset", place: "Bangkok & Andaman Coast, Thailand" },
  { page: "thailand", day: 2, title: "Grand Palace & Wat Phra Kaew", text: "Grand Palace & Wat Phra Kaew · Grand Palace & Wat Phra Kaew (Temple of the Emerald Buddha) · Wat Pho & the Reclining Buddha · Street food crawl in Chinatown (Yaowarat)", place: "Bangkok & Andaman Coast, Thailand" },
  { page: "thailand", day: 3, title: "Floating Markets & a Flight South", text: "Floating Markets & a Flight South · Damnoen Saduak floating market · Chatuchak Weekend Market (or a quiet Bangkok neighborhood) · Evening flight to Krabi", place: "Bangkok & Andaman Coast, Thailand" },
  { page: "thailand", day: 4, title: "Railay Beach", text: "Railay Beach · Longtail boat to Railay · Railay East to West walk & the lagoon viewpoint hike · Sunset on Railay West Beach", place: "Bangkok & Andaman Coast, Thailand" },
  { page: "thailand", day: 5, title: "Phi Phi Islands Day Trip", text: "Phi Phi Islands Day Trip · Earliest speedboat to Phi Phi & Maya Bay · Snorkeling at Pileh Lagoon & Monkey Beach · Return speedboat to Krabi", place: "Bangkok & Andaman Coast, Thailand" },
  { page: "thailand", day: 6, title: "A Slower Beach Day", text: "A Slower Beach Day · Sleep in & kayak the Railay lagoon · Koh Poda or Chicken Island · Sunset at Phra Nang Cave Beach", place: "Bangkok & Andaman Coast, Thailand" },
  { page: "thailand", day: 7, title: "Return Flight & Departure", text: "Return Flight & Departure · Transfer to Krabi Airport & fly to Bangkok · Last-minute souvenirs near the river · Rooftop sunset & transfer to the airport", place: "Bangkok & Andaman Coast, Thailand" },
  { page: "sofia", day: 1, title: "Arrival & Alexander Nevsky Cathedral", text: "Arrival & Alexander Nevsky Cathedral · Arrival at Sofia Airport & transfer to the center · Alexander Nevsky Cathedral · First walk through the historic center", place: "Sofia, Bulgaria" },
  { page: "sofia", day: 2, title: "Vitosha Boulevard & the Square of Tolerance", text: "Vitosha Boulevard & the Square of Tolerance · Vitosha Boulevard & the National Palace of Culture · Sofia's religious tolerance square · Dinner at a traditional mehana", place: "Sofia, Bulgaria" },
  { page: "sofia", day: 3, title: "Vitosha Mountain", text: "Vitosha Mountain · Cable car up from Simeonovo · Hike toward Cherni Vrah or the Golden Bridges · Descend for dinner at a mountain hut", place: "Sofia, Bulgaria" },
  { page: "sofia", day: 4, title: "Rila Monastery Day Trip & Departure", text: "Rila Monastery Day Trip & Departure · Depart Sofia for Rila Monastery · Explore the monastery complex · Return to Sofia & departure", place: "Sofia, Bulgaria" },
  { page: "budapest", day: 1, title: "Arrival, Parliament Lights & the Basilica Market", text: "Arrival, Parliament Lights & the Basilica Market · Arrival & transfer to Deák Ferenc tér · Danube promenade, Parliament & the national Christmas tree · St. Stephen's Basilica Advent market & light show", place: "Budapest, Hungary" },
  { page: "budapest", day: 2, title: "Buda Castle Hill in Winter", text: "Buda Castle Hill in Winter · Funicular up to Fisherman's Bastion · Buda Castle grounds · Matthias Church & Holy Trinity Square Advent", place: "Budapest, Hungary" },
  { page: "budapest", day: 3, title: "Széchenyi Thermal Baths in Winter & City Park", text: "Széchenyi Thermal Baths in Winter & City Park · Széchenyi Thermal Baths · Poolside lunch & more soaking · City Park ice rink & Heroes' Square", place: "Budapest, Hungary" },
  { page: "budapest", day: 4, title: "Great Market Hall, the Jewish Quarter & the Winter Danube", text: "Great Market Hall, the Jewish Quarter & the Winter Danube · Great Market Hall · Jewish Quarter & Dohány Street Synagogue · Winter Danube cruise", place: "Budapest, Hungary" },
  { page: "budapest", day: 5, title: "Margaret Island, the Last Christmas Fair & Departure", text: "Margaret Island, the Last Christmas Fair & Departure · Margaret Island · Vörösmarty tér Christmas Fair & Váci utca · Transfer to the airport", place: "Budapest, Hungary" },
  { page: "prague", day: 1, title: "Arrival, Old Town Square & the Christmas Market", text: "Arrival, Old Town Square & the Christmas Market · Arrival & check-in near the Old Town · Old Town Square: the tree, the market & the nativity · The Astronomical Clock, tree lights & a first Czech dinner", place: "Prague, Czech Republic" },
  { page: "prague", day: 2, title: "Prague Castle in Winter & Charles Bridge at Dusk", text: "Prague Castle in Winter & Charles Bridge at Dusk · St. Vitus Cathedral & the castle in winter · Golden Lane & the castle's Christmas Stroll · Charles Bridge at dusk & the Advent lamplighter", place: "Prague, Czech Republic" },
  { page: "prague", day: 3, title: "Jewish Quarter, River Cruise & a Malá Strana Christmas", text: "Jewish Quarter, River Cruise & a Malá Strana Christmas · Josefov & the Spanish Synagogue · Vltava river cruise on a heated boat · Lesser Town (Malá Strana): nativity scenes & a courtyard dinner", place: "Prague, Czech Republic" },
  { page: "prague", day: 4, title: "Petřín Hill, Last Christmas Shopping & Departure", text: "Petřín Hill, Last Christmas Shopping & Departure · Petřín Hill & its lookout tower · Last Christmas shopping & cukroví near Wenceslas Square · Transfer to Václav Havel Airport for departure", place: "Prague, Czech Republic" },
  { page: "lapland", day: 1, title: "Arrival, the Arctic Circle & Santa Claus Village", text: "Arrival, the Arctic Circle & Santa Claus Village · Arrival at Rovaniemi Airport & transfer to your hotel · Crossing the Arctic Circle & meeting Santa at Santa Claus Village · First Northern Lights hunting tour", place: "Finnish Lapland" },
  { page: "lapland", day: 2, title: "Husky Sledding Safari", text: "Husky Sledding Safari · Hotel pickup & husky farm briefing · Husky sledding safari through the snowy forest · Campfire dinner at the husky farm", place: "Finnish Lapland" },
  { page: "lapland", day: 3, title: "Reindeer Sleigh Ride & Snowmobile Safari", text: "Reindeer Sleigh Ride & Snowmobile Safari · Reindeer farm visit & sleigh ride · Snowmobile safari · Reindeer-herder storytelling dinner", place: "Finnish Lapland" },
  { page: "lapland", day: 4, title: "Snow Hotel & a Second Aurora Hunt", text: "Snow Hotel & a Second Aurora Hunt · Transfer to the Arctic SnowHotel & ice room tour · Snow sauna & ice chapel · Second Northern Lights hunting tour", place: "Finnish Lapland" },
  { page: "lapland", day: 5, title: "Relaxed Morning, Sauna & Departure", text: "Relaxed Morning, Sauna & Departure · Relaxed breakfast & optional lake ice swim · Traditional Finnish sauna experience · Transfer to Rovaniemi Airport for departure", place: "Finnish Lapland" },
  { page: "zermatt", day: 1, title: "Arrival by Train & First Village Walk", text: "Arrival by Train & First Village Walk · Train to Täsch, then the shuttle into Zermatt · Check in and an electric taxi to the hotel · First walk through the village with a Matterhorn view", place: "Zermatt, Switzerland" },
  { page: "zermatt", day: 2, title: "Gornergrat Railway & Panoramic Viewpoint", text: "Gornergrat Railway & Panoramic Viewpoint · Ride the Gornergrat Railway to the summit · Gornergrat viewpoint and the terrace · Descend partway and hike back through Riffelalp", place: "Zermatt, Switzerland" },
  { page: "zermatt", day: 3, title: "Matterhorn Glacier Paradise & Close-Up Trails", text: "Matterhorn Glacier Paradise & Close-Up Trails · Cable car up to Matterhorn Glacier Paradise · Glacier Palace and the summit viewing platform · Alpine hike to the Matterhorn Glacier Trail", place: "Zermatt, Switzerland" },
  { page: "zermatt", day: 4, title: "Village Mornings & Departure", text: "Village Mornings & Departure · Slow breakfast and Bahnhofstrasse shopping · Spa hour or a final short walk to Gorner Gorge · Train departure via Täsch or Visp", place: "Zermatt, Switzerland" },
  { page: "shanghai", day: 1, title: "Arrival & The Bund at Dusk", text: "Arrival & The Bund at Dusk · Arrival at Pudong International Airport & transfer into the city · Check-in & a first walk along the Bund promenade · The Bund at dusk, facing the Pudong skyline", place: "Shanghai, China" },
  { page: "shanghai", day: 2, title: "Yu Garden, the Old Bazaar & Nanjing Road", text: "Yu Garden, the Old Bazaar & Nanjing Road · Yu Garden, early · Yuyuan Bazaar's old streets · Nanjing Road Pedestrian Street", place: "Shanghai, China" },
  { page: "shanghai", day: 3, title: "French Concession & Tianzifang", text: "French Concession & Tianzifang · Tree-lined streets of the former French Concession · Tianzifang's lanes · Cafe hopping & dinner in the Concession", place: "Shanghai, China" },
  { page: "shanghai", day: 4, title: "Zhujiajiao Water Town Day Trip", text: "Zhujiajiao Water Town Day Trip · Transfer to Zhujiajiao & the old street · Canal boat ride & Fangsheng Bridge · Old street snacks & the return trip", place: "Shanghai, China" },
  { page: "shanghai", day: 5, title: "Pudong Skyline & Departure", text: "Pudong Skyline & Departure · Shanghai Tower or Oriental Pearl Tower observation deck · Lujiazui & a last riverside lunch · Transfer to Pudong Airport for departure", place: "Shanghai, China" },
  { page: "strasbourg", day: 1, title: "Arrival, Petite France & the First Christmas Lights", text: "Arrival, Petite France & the First Christmas Lights · Arrival, security checks and check-in on the Grande Île · Petite France and its canal-side Christmas market · Christmas lights, the Ponts Couverts and a winstub dinner", place: "Strasbourg, France" },
  { page: "strasbourg", day: 2, title: "The Cathedral, the Place Kléber Tree & the Christmas Markets", text: "The Cathedral, the Place Kléber Tree & the Christmas Markets · Strasbourg Cathedral's pink sandstone facade and the tower platform · Place de la Cathédrale market, bredele & vin chaud · Place Kléber's tree, Place Broglie & Maison Kammerzell", place: "Strasbourg, France" },
  { page: "strasbourg", day: 3, title: "Colmar's Christmas Markets & an Alsace Village", text: "Colmar's Christmas Markets & an Alsace Village · Day trip to Colmar by train · Colmar's Petite Venise and its Christmas markets · A Christmas market in an Alsace wine village", place: "Strasbourg, France" },
  { page: "strasbourg", day: 4, title: "Last Market Loop, European Quarter & Departure", text: "Last Market Loop, European Quarter & Departure · A last market loop for bredele and gifts · The European Quarter and European Parliament · Transfer to the station or airport for departure", place: "Strasbourg, France" },
  { page: "kotor", day: 1, title: "Arrival & the Walled Old Town", text: "Arrival & the Walled Old Town · Arrival & check-in near the Old Town · First wander through the walled Old Town · First evening inside the walls", place: "Kotor, Montenegro" },
  { page: "kotor", day: 2, title: "Fortress of St. John & the Bay Panorama", text: "Fortress of St. John & the Bay Panorama · Hike the fortress walls of St. John · Rest and rehydrate back in the Old Town · Golden hour on the harbor promenade", place: "Kotor, Montenegro" },
  { page: "kotor", day: 3, title: "Perast & Our Lady of the Rocks", text: "Perast & Our Lady of the Rocks · Drive or bus to Perast · Boat trip to Our Lady of the Rocks · Lunch on the Perast waterfront", place: "Kotor, Montenegro" },
  { page: "kotor", day: 4, title: "Budva's Old Town & Departure", text: "Budva's Old Town & Departure · Bus down the coast to Budva · Wander Budva's Old Town & citadel · Transfer to Tivat or Dubrovnik for departure", place: "Kotor, Montenegro" },
  { page: "seville", day: 1, title: "Arrival & Plaza de España", text: "Arrival & Plaza de España · Arrival & check-in near the historic center · Plaza de España at golden hour · First tapas dinner in the historic center", place: "Seville, Spain" },
  { page: "seville", day: 2, title: "Real Alcázar & the Santa Cruz Quarter", text: "Real Alcázar & the Santa Cruz Quarter · Real Alcázar at opening · The Alcázar's gardens · Wandering the Santa Cruz quarter", place: "Seville, Spain" },
  { page: "seville", day: 3, title: "Seville Cathedral, the Giralda & a Flamenco Night", text: "Seville Cathedral, the Giralda & a Flamenco Night · Seville Cathedral · Climbing the Giralda tower · Flamenco show", place: "Seville, Spain" },
  { page: "seville", day: 4, title: "Triana & Departure", text: "Triana & Departure · Triana's ceramics workshops & market · Riverside tapas in Triana · Transfer to Seville Airport for departure", place: "Seville, Spain" },
  { page: "zakopane", day: 1, title: "Arrival & Krupówki Street", text: "Arrival & Krupówki Street · Arrival by bus or train from Kraków · Krupówki Street and the wooden old town · Highland folk dinner with oscypek and kwaśnica", place: "Zakopane, Poland" },
  { page: "zakopane", day: 2, title: "Kasprowy Wierch by Cable Car", text: "Kasprowy Wierch by Cable Car · Cable car from Kuźnice to Kasprowy Wierch · Summit panorama and the border ridge walk · Mountain-hut lunch, or the Gubałówka funicular for an easier afternoon", place: "Zakopane, Poland" },
  { page: "zakopane", day: 3, title: "Morskie Oko Lake Hike", text: "Morskie Oko Lake Hike · Bus or taxi to the Palenica Białczańska trailhead · The paved uphill walk to Morskie Oko · Lakeside rest and the return walk", place: "Zakopane, Poland" },
  { page: "zakopane", day: 4, title: "Dolina Chochołowska & Departure", text: "Dolina Chochołowska & Departure · Bus to the Dolina Chochołowska trailhead · Flat valley walk beneath the peaks · Return to Zakopane and onward transfer to Kraków", place: "Zakopane, Poland" },
  { page: "chamonix", day: 1, title: "Arrival & the Chamonix Town Center", text: "Arrival & the Chamonix Town Center · Transfer in from Geneva · Town center and the church of Saint-Michel · Riverside walk and a Savoyard dinner", place: "Chamonix, France" },
  { page: "chamonix", day: 2, title: "Aiguille du Midi & Pointe Helbronner", text: "Aiguille du Midi & Pointe Helbronner · Cable car to the Aiguille du Midi · Step into the Void and the summit terraces · Panoramic Mont-Blanc gondola to Pointe Helbronner", place: "Chamonix, France" },
  { page: "chamonix", day: 3, title: "Montenvers & the Mer de Glace", text: "Montenvers & the Mer de Glace · Montenvers rack railway from town · The ice cave and the glacier's retreat · Belvedere trail and the ride back down", place: "Chamonix, France" },
  { page: "chamonix", day: 4, title: "Grand Balcon Nord & a Valley Village", text: "Grand Balcon Nord & a Valley Village · Planpraz lift up to the Grand Balcon Nord · Onward to Lac Blanc for a bigger hike · Afternoon in Argentière or Les Houches", place: "Chamonix, France" },
  { page: "chamonix", day: 5, title: "Slow Morning & Departure", text: "Slow Morning & Departure · Spa morning or a walk to Lac des Gaillands · Last coffee and souvenir shopping in town · Shuttle back to Geneva", place: "Chamonix, France" },
  { page: "valletta", day: 1, title: "Arrival, the Baroque Grid & St. John's Co-Cathedral", text: "Arrival, the Baroque Grid & St. John's Co-Cathedral · Arrival & check-in in the capital · Walking the Baroque grid & St. John's Co-Cathedral · Upper Barrakka Gardens & the Saluting Battery", place: "Valletta, Malta" },
  { page: "valletta", day: 2, title: "The Grand Harbour, Fort St. Elmo & the Three Cities", text: "The Grand Harbour, Fort St. Elmo & the Three Cities · A dgħajsa cruise around the Grand Harbour · Fort St. Elmo & the National War Museum · Across the harbour to the Three Cities", place: "Valletta, Malta" },
  { page: "valletta", day: 3, title: "Mdina, the Silent City & Rabat", text: "Mdina, the Silent City & Rabat · Out to Mdina, the Silent City · Wandering Mdina's walls & cathedral · Rabat's catacombs & the trip back to Valletta", place: "Valletta, Malta" },
  { page: "grindelwald", day: 1, title: "Arrival & First Village Walk", text: "Arrival & First Village Walk · Scenic train from Interlaken Ost on the BOB line · Check in and an easy valley walk · Fondue dinner and a first look at the Eiger", place: "Grindelwald, Switzerland" },
  { page: "grindelwald", day: 2, title: "Jungfraujoch, Top of Europe", text: "Jungfraujoch, Top of Europe · Eiger Express to Eigergletscher, then the cogwheel train up · Sphinx Observatory and the Aletsch Glacier · Ice Palace and the descent through Kleine Scheidegg", place: "Grindelwald, Switzerland" },
  { page: "grindelwald", day: 3, title: "Grindelwald-First & the Eiger Trail", text: "Grindelwald-First & the Eiger Trail · Cable car up to Grindelwald-First and the Cliff Walk · First Flyer, mountain carts, or the walk to Bachalpsee · Alternative: the Eiger Trail beneath the north face", place: "Grindelwald, Switzerland" },
  { page: "grindelwald", day: 4, title: "Lauterbrunnen Valley & Departure", text: "Lauterbrunnen Valley & Departure · A slow morning at the Grindelwald Sports Centre · Waterfalls in the Lauterbrunnen valley · Train departure via Interlaken", place: "Grindelwald, Switzerland" },
  { page: "canary-islands", day: 1, title: "Arrival & La Laguna's Colonial Old Town", text: "Arrival & La Laguna's Colonial Old Town · Land at Tenerife South & transfer north · San Cristóbal de La Laguna's old town · Santa Cruz de Tenerife by night", place: "Canary Islands, Spain" },
  { page: "canary-islands", day: 2, title: "Teide National Park", text: "Teide National Park · Drive up into Teide National Park · Cable car toward Mount Teide's summit · Stargazing under a Starlight-certified sky", place: "Canary Islands, Spain" },
  { page: "canary-islands", day: 3, title: "Anaga Rural Park & the North Coast", text: "Anaga Rural Park & the North Coast · Hike the laurisilva forest of Anaga · Garachico's volcanic rock pools · Dinner in Puerto de la Cruz", place: "Canary Islands, Spain" },
  { page: "canary-islands", day: 4, title: "Beach Morning & Transfer to Lanzarote", text: "Beach Morning & Transfer to Lanzarote · Playa de las Teresitas · Return the car & head to the airport · Short flight to Lanzarote", place: "Canary Islands, Spain" },
  { page: "canary-islands", day: 5, title: "Timanfaya National Park", text: "Timanfaya National Park · Ruta de los Volcanes coach tour · Geyser demonstration & a camel ride · Dinner grilled over geothermal heat at El Diablo", place: "Canary Islands, Spain" },
  { page: "canary-islands", day: 6, title: "César Manrique's Lanzarote & La Geria Vineyards", text: "César Manrique's Lanzarote & La Geria Vineyards · Jameos del Agua · Mirador del Río or the Jardín de Cactus · Wine tasting in La Geria", place: "Canary Islands, Spain" },
  { page: "canary-islands", day: 7, title: "Playa Blanca & Departure", text: "Playa Blanca & Departure · Playa Blanca or the Papagayo coves · Last-minute shopping & lunch at the marina · Transfer to Lanzarote Airport", place: "Canary Islands, Spain" },
  { page: "edinburgh", day: 1, title: "Edinburgh Castle & the Royal Mile", text: "Edinburgh Castle & the Royal Mile · Arrival & transfer into the Old Town · Edinburgh Castle · Royal Mile amble & a historic Old Town pub", place: "Edinburgh, Scotland" },
  { page: "edinburgh", day: 2, title: "Holyrood & Arthur's Seat", text: "Holyrood & Arthur's Seat · Palace of Holyroodhouse & the Scottish Parliament · Hike up Arthur's Seat · National Museum of Scotland", place: "Edinburgh, Scotland" },
  { page: "edinburgh", day: 3, title: "New Town, Calton Hill & Dean Village", text: "New Town, Calton Hill & Dean Village · New Town, Princes Street Gardens & the Scott Monument · Dean Village · Sunset from Calton Hill", place: "Edinburgh, Scotland" },
  { page: "edinburgh", day: 4, title: "Stirling Castle & the Wallace Monument", text: "Stirling Castle & the Wallace Monument · Train to Stirling & Stirling Castle · National Wallace Monument · Return to Edinburgh & departure", place: "Edinburgh, Scotland" },
  { page: "austrian-alps", day: 1, title: "Innsbruck Arrival, the Golden Roof & Nordkette", text: "Innsbruck Arrival, the Golden Roof & Nordkette · Fly into Innsbruck, or take the train from Munich · Wander the Altstadt to the Golden Roof · Nordkette cable car straight from the city center", place: "Austrian Alps, Austria" },
  { page: "austrian-alps", day: 2, title: "Stubai Glacier Day Trip", text: "Stubai Glacier Day Trip · Transfer to the Stubai Glacier's Mutterbergalm base · 3S gondola onto the glacier at Eisgrat · Snowfield walk, or swap for Swarovski Crystal Worlds", place: "Austrian Alps, Austria" },
  { page: "austrian-alps", day: 3, title: "Base Change to Seefeld & Lake Wildsee", text: "Base Change to Seefeld & Lake Wildsee · Regional train up to the Seefeld plateau · Stroll the shore of Lake Wildsee · Rosshütte cable car and a ridge-line hike", place: "Austrian Alps, Austria" },
  { page: "austrian-alps", day: 4, title: "Hut Hike & a Traditional Tyrolean Dinner", text: "Hut Hike & a Traditional Tyrolean Dinner · Hike to the Nördlinger Hütte for lunch · Lunch on the hut's sun terrace · Tiroler Gröstl and Kaiserschmarrn back in the village", place: "Austrian Alps, Austria" },
  { page: "austrian-alps", day: 5, title: "Alpine Spa Morning & Departure", text: "Alpine Spa Morning & Departure · A slow morning at Alpenbad Seefeld · Regional train back to Innsbruck and a last riverside walk · Transfer to Innsbruck Airport or onward by rail", place: "Austrian Alps, Austria" },
  { page: "bansko", day: 1, title: "Arrival & Bansko's Old Town", text: "Arrival & Bansko's Old Town · Arrival by shuttle or bus from Sofia · Baryakova Cheshma and the old town's stone houses · Mehana dinner with kapama and live kaba gaida music", place: "Bansko, Bulgaria" },
  { page: "bansko", day: 2, title: "Bansko Gondola & Pirin National Park", text: "Bansko Gondola & Pirin National Park · Gondola from Bansko to Bunderishka Polyana · Hiking the marked trails around the Bunderishka circus · Vihren hut option for bigger hikers, or an easy ride back down", place: "Bansko, Bulgaria" },
  { page: "bansko", day: 3, title: "Rila Monastery Day Trip", text: "Rila Monastery Day Trip · Transfer to Rila Monastery via Blagoevgrad · The striped courtyard, frescoes, and Hrelyo's Tower · Return to Bansko, or the Vasilashki lakes alternative", place: "Bansko, Bulgaria" },
  { page: "bansko", day: 4, title: "Mineral Spa Morning & Departure", text: "Mineral Spa Morning & Departure · Mineral pools in nearby Banya · Last look at the old town and a light lunch · Transfer back to Sofia", place: "Bansko, Bulgaria" },
  { page: "bruges", day: 1, title: "Arrival, the Markt & the Burg", text: "Arrival, the Markt & the Burg · Arrival and check-in near the Markt · The Belfry tower and the Burg's Basilica of the Holy Blood · A canal boat tour at golden hour", place: "Bruges, Belgium" },
  { page: "bruges", day: 2, title: "Church of Our Lady, Groeninge Museum & the Béguinage", text: "Church of Our Lady, Groeninge Museum & the Béguinage · The Church of Our Lady's Michelangelo Madonna · Flemish Primitives at the Groeninge Museum · The Béguinage and a chocolate and waffle tasting walk", place: "Bruges, Belgium" },
  { page: "bruges", day: 3, title: "Damme by Bike, the Ramparts Windmills & Departure", text: "Damme by Bike, the Ramparts Windmills & Departure · A bike ride along the canal to Damme · The windmills along the old city ramparts · Transfer to the station for departure", place: "Bruges, Belgium" },
  { page: "copenhagen", day: 1, title: "Arrival, Amalienborg & Nyhavn at Christmas", text: "Arrival, Amalienborg & Nyhavn at Christmas · Arrival & transfer into central Copenhagen · Amalienborg Palace & the changing of the Guard · Nyhavn, Kongens Nytorv lights & a heated canal boat", place: "Copenhagen, Denmark" },
  { page: "copenhagen", day: 2, title: "Danish Design, Strøget & Tivoli's Christmas Lights", text: "Danish Design, Strøget & Tivoli's Christmas Lights · Design Museum Denmark or the National Gallery (SMK) · Strøget, the Nytorv market & Danish design shopping · Tivoli Gardens at Christmas", place: "Copenhagen, Denmark" },
  { page: "copenhagen", day: 3, title: "Christiania, Christianshavn & a Winter Harbour Walk", text: "Christiania, Christianshavn & a Winter Harbour Walk · Freetown Christiania & its Christmas market · A winter walk through Christianshavn's canals · The Opera House, Playhouse waterfront & a julefrokost", place: "Copenhagen, Denmark" },
  { page: "copenhagen", day: 4, title: "Christmas Pastries, Louisiana in Winter & Departure", text: "Christmas Pastries, Louisiana in Winter & Departure · Bakery breakfast & Danish Christmas sweets · Louisiana Museum of Modern Art · Transfer to the airport", place: "Copenhagen, Denmark" },
  { page: "lauterbrunnen", day: 1, title: "Arrival & the Valley's Waterfalls", text: "Arrival & the Valley's Waterfalls · Train into the valley via Interlaken Ost · Staubbach Falls, then Trümmelbach's glacier-fed chambers · A first evening in the village", place: "Lauterbrunnen, Switzerland" },
  { page: "lauterbrunnen", day: 2, title: "Mürren, Gimmelwald & the Schilthorn", text: "Mürren, Gimmelwald & the Schilthorn · Cable car to Gimmelwald and Mürren · Onward and up to the Schilthorn summit · Birg's Skyline Walk and the descent", place: "Lauterbrunnen, Switzerland" },
  { page: "lauterbrunnen", day: 3, title: "Männlichen Ridge Walk & Departure", text: "Männlichen Ridge Walk & Departure · Train to Wengen, cable car to Männlichen · The ridge walk toward Kleine Scheidegg · Train departure via Interlaken", place: "Lauterbrunnen, Switzerland" },
  { page: "plitvice-lakes", day: 1, title: "Arrival & the Lower Lakes to Veliki Slap", text: "Arrival & the Lower Lakes to Veliki Slap · Arrival & check-in near the park · Lower Lakes boardwalk to Veliki Slap · Dinner back at the guesthouse village", place: "Plitvice Lakes, Croatia" },
  { page: "plitvice-lakes", day: 2, title: "Upper Lakes & the Kozjak Boat Crossing", text: "Upper Lakes & the Kozjak Boat Crossing · The Upper Lakes loop, Gornja jezera · Electric boat crossing on Kozjak Lake · Back through the Lower Lakes at golden hour", place: "Plitvice Lakes, Croatia" },
  { page: "plitvice-lakes", day: 3, title: "A Quieter Trail, Rastoke Village & Departure", text: "A Quieter Trail, Rastoke Village & Departure · A quieter walk to Labudovac Waterfall · Rastoke village, Plitvice's smaller cousin · Departure toward Zagreb or Zadar", place: "Plitvice Lakes, Croatia" },
  { page: "hakone", day: 1, title: "Arrival & the Hakone Open-Air Museum", text: "Arrival & the Hakone Open-Air Museum · Odakyu Romancecar from Shinjuku to Hakone-Yumoto · Hakone Open-Air Museum · Check into a ryokan & a first onsen soak", place: "Hakone, Japan" },
  { page: "hakone", day: 2, title: "The Hakone Round Course: Owakudani & Lake Ashi", text: "The Hakone Round Course: Owakudani & Lake Ashi · Hakone Ropeway over Owakudani · Black eggs at Owakudani, then a cruise across Lake Ashi · Hakone Shrine's torii gate at Motohakone", place: "Hakone, Japan" },
  { page: "hakone", day: 3, title: "Onsen Morning & the Old Tokaido Road", text: "Onsen Morning & the Old Tokaido Road · A slow morning soak in the ryokan onsen · A walk on the old Tokaido highway · Return to Tokyo", place: "Hakone, Japan" },
  { page: "hallstatt", day: 1, title: "Arrival & the Lakeside Village", text: "Arrival & the Lakeside Village · Train and ferry from Salzburg to Hallstatt · The Marktplatz and the village lanes · Sunset at the World Heritage Skywalk", place: "Hallstatt, Austria" },
  { page: "hallstatt", day: 2, title: "Salzwelten Salt Mine & the Bone House", text: "Salzwelten Salt Mine & the Bone House · Funicular up to Salzwelten and the miners' slide · Underground lake and the Bronze Age galleries · The painted skulls of the Beinhaus", place: "Hallstatt, Austria" },
  { page: "hallstatt", day: 3, title: "Waldbachstrub Waterfall & Departure", text: "Waldbachstrub Waterfall & Departure · The walking trail to Waldbachstrub waterfall · A boat trip for the classic view · Ferry and train back toward Salzburg", place: "Hallstatt, Austria" },
  { page: "cortina-dampezzo", day: 1, title: "Arrival & First Views Over the Ampezzo Valley", text: "Arrival & First Views Over the Ampezzo Valley · Transfer in from Venice Marco Polo Airport · Check in and a walk down Corso Italia · Faloria cable car for a sunset panorama", place: "Cortina d'Ampezzo, Italy" },
  { page: "cortina-dampezzo", day: 2, title: "The Tre Cime di Lavaredo Loop", text: "The Tre Cime di Lavaredo Loop · Drive to Rifugio Auronzo via Lago di Misurina · Hike the loop past Rifugio Locatelli · Rifugio lunch and the drive back to Cortina", place: "Cortina d'Ampezzo, Italy" },
  { page: "cortina-dampezzo", day: 3, title: "Lago di Braies & the Cinque Torri", text: "Lago di Braies & the Cinque Torri · Drive to Lago di Braies and walk the shoreline loop · Drive back toward Cortina for lunch · Cinque Torri chairlift and the WWI open-air museum", place: "Cortina d'Ampezzo, Italy" },
  { page: "cortina-dampezzo", day: 4, title: "Slow Morning, Spa & Departure", text: "Slow Morning, Spa & Departure · Slow breakfast and a last look at Corso Italia · Spa hour at a Cortina luxury hotel · Drive back to Venice Marco Polo Airport", place: "Cortina d'Ampezzo, Italy" },
  { page: "bordeaux", day: 1, title: "Arrival & the Port of the Moon", text: "Arrival & the Port of the Moon · Arrive & check in near the Old Town · Place de la Bourse & the Miroir d'Eau · Rue Sainte-Catherine & a first Bordelaise dinner", place: "Bordeaux, France" },
  { page: "bordeaux", day: 2, title: "Cathédrale Saint-André & La Cité du Vin", text: "Cathédrale Saint-André & La Cité du Vin · Cathédrale Saint-André & the Pey-Berland tower · La Cité du Vin · Wine bars in the Chartrons quarter", place: "Bordeaux, France" },
  { page: "bordeaux", day: 3, title: "Saint-Émilion: A Full Day in Wine Country", text: "Saint-Émilion: A Full Day in Wine Country · The monolithic church & village streets · Château tour & tasting · Return to Bordeaux for dinner", place: "Bordeaux, France" },
  { page: "bordeaux", day: 4, title: "Marché des Capucins & Departure", text: "Marché des Capucins & Departure · Marché des Capucins · Jardin Public & last-minute wine shopping · Transfer to Gare Saint-Jean or the airport", place: "Bordeaux, France" },
  { page: "st-moritz", day: 1, title: "Arrival in the Engadin & First Winter Walk", text: "Arrival in the Engadin & First Winter Walk · Arrival by the Rhaetian Railway · A first stroll down Via Serlas · A first fondue in the Dorf", place: "St. Moritz, Switzerland" },
  { page: "st-moritz", day: 2, title: "Corviglia and Corvatsch: Two Ski Areas, One Valley", text: "Corviglia and Corvatsch: Two Ski Areas, One Valley · Funicular up to Corviglia · Lunch on a sun terrace above the Engadin · Cable car to the Corvatsch glacier station", place: "St. Moritz, Switzerland" },
  { page: "st-moritz", day: 3, title: "The Cresta Run, the Frozen Lake & the Engadin's Nordic Trails", text: "The Cresta Run, the Frozen Lake & the Engadin's Nordic Trails · Watch or ride the Cresta Run · Walk out onto the frozen lake · Cross-country skiing on the Engadin's valley trails", place: "St. Moritz, Switzerland" },
  { page: "st-moritz", day: 4, title: "The Bernina Express & a Grand Hotel Farewell", text: "The Bernina Express & a Grand Hotel Farewell · Ride the Bernina Express toward the glaciers · Afternoon tea in the grand-hotel style · A last snowy walk to the station", place: "St. Moritz, Switzerland" },
  { page: "dolomites", day: 1, title: "Innsbruck to Val Gardena Over the Brenner Pass", text: "Innsbruck to Val Gardena Over the Brenner Pass · Land in Innsbruck & pick up the rental car · Drive over the Brenner Pass into South Tyrol · Settle into Ortisei & a South Tyrolean dinner", place: "Val Gardena, Italy" },
  { page: "dolomites", day: 2, title: "Alpe di Siusi: Europe's Largest Alpine Meadow", text: "Alpe di Siusi: Europe's Largest Alpine Meadow · Cable car up from Siusi to Compatsch · Hike across the meadow to the Sassopiatto viewpoints · Rifugio dinner on the plateau, last cabin down", place: "Val Gardena, Italy" },
  { page: "dolomites", day: 3, title: "Seceda Ridge & the Odle Peaks", text: "Seceda Ridge & the Odle Peaks · Two-stage cable car from Ortisei to Seceda · Walk the ridge toward the Val di Funes overlook · Drive to Selva di Val Gardena for dinner", place: "Val Gardena, Italy" },
  { page: "dolomites", day: 4, title: "Three Passes: Gardena, Pordoi & Giau", text: "Three Passes: Gardena, Pordoi & Giau · Passo Gardena & Passo Sella · Passo Pordoi & the Sass Pordoi cable car · Sunset detour over Passo Giau, then down to San Vito di Cadore", place: "Val Gardena, Italy" },
  { page: "dolomites", day: 5, title: "Lago di Sorapis: The Milky Turquoise Lake", text: "Lago di Sorapis: The Milky Turquoise Lake · Drive to the Passo Tre Croci trailhead · Hike in via the CAI 215 trail · The lake, then hike back down for a late dinner", place: "Val Gardena, Italy" },
  { page: "dolomites", day: 6, title: "Lago di Braies at Sunrise & Departure", text: "Lago di Braies at Sunrise & Departure · Sunrise walk around Lago di Braies · Drive south to Venice Marco Polo Airport · Return the rental car & fly home", place: "Val Gardena, Italy" },
  { page: "marrakech", day: 1, title: "Arrival & Jemaa el-Fnaa First Look", text: "Arrival & Jemaa el-Fnaa First Look · Marrakech Menara Airport transfer & riad check-in · First wander into Souk Semmarine · Jemaa el-Fnaa by night", place: "Marrakech, Morocco" },
  { page: "marrakech", day: 2, title: "Palaces, Tombs & a Rooftop Dinner", text: "Palaces, Tombs & a Rooftop Dinner · Bahia Palace · Saadian Tombs · Rooftop dinner with Koutoubia Mosque views", place: "Marrakech, Morocco" },
  { page: "marrakech", day: 3, title: "Deep in the Souks & a Hammam", text: "Deep in the Souks & a Hammam · Spice, leather & dye souks · Ben Youssef Madrasa · Traditional hammam & massage", place: "Marrakech, Morocco" },
  { page: "marrakech", day: 4, title: "Jardin Majorelle & Gueliz", text: "Jardin Majorelle & Gueliz · Jardin Majorelle & the YSL Museum · Wander Gueliz, the Ville Nouvelle · Le Jardin Secret at golden hour", place: "Marrakech, Morocco" },
  { page: "marrakech", day: 5, title: "Atlas Mountains & Ourika Valley Day Trip", text: "Atlas Mountains & Ourika Valley Day Trip · Drive into the High Atlas foothills · Berber villages & the Setti Fatma waterfalls · Return to Marrakech & a farewell dinner", place: "Marrakech, Morocco" },
  { page: "tromso", day: 1, title: "Arrival, Christmas Lights & the Arctic Cathedral", text: "Arrival, Christmas Lights & the Arctic Cathedral · Land at Tromsø Airport & settle in downtown · Walk the bridge to the Arctic Cathedral (Ishavskatedralen) · Fjellheisen cable car to Storsteinen for a first aurora hunt", place: "Tromsø, Norway" },
  { page: "tromso", day: 2, title: "Winter Whale Watching in the Polar Night", text: "Winter Whale Watching in the Polar Night · Early departure from Tromsø harbor · Orca & humpback encounters on the water · Harbor-front Arctic seafood dinner", place: "Tromsø, Norway" },
  { page: "tromso", day: 3, title: "Husky Sledding & a Sami Reindeer Camp", text: "Husky Sledding & a Sami Reindeer Camp · Husky farm pickup & dog sledding safari · Sami reindeer camp & lavvu culture · Second aurora hunt, away from city lights", place: "Tromsø, Norway" },
  { page: "tromso", day: 4, title: "Polaria, the Polar Museum & Departure", text: "Polaria, the Polar Museum & Departure · Polaria's Arctic aquarium & bearded seal feeding · The Polar Museum: trapping, hunting & polar expeditions · Transfer to Tromsø Airport & depart", place: "Tromsø, Norway" },
  { page: "stockholm", day: 1, title: "Arrival, Gamla Stan & the Royal Palace", text: "Arrival, Gamla Stan & the Royal Palace · Arrival & transfer into central Stockholm · The Royal Palace & changing of the guard · Gamla Stan's golden-hour lanes", place: "Stockholm, Sweden" },
  { page: "stockholm", day: 2, title: "The Vasa Museum, Skansen & Djurgården", text: "The Vasa Museum, Skansen & Djurgården · The Vasa Museum · Skansen open-air museum · The ABBA Museum", place: "Stockholm, Sweden" },
  { page: "stockholm", day: 3, title: "A Stockholm Archipelago Day Trip to Vaxholm", text: "A Stockholm Archipelago Day Trip to Vaxholm · Ferry departure into the archipelago · Vaxholm's town & fortress · Return cruise & a waterfront dinner", place: "Stockholm, Sweden" },
  { page: "stockholm", day: 4, title: "Södermalm, Fotografiska & Fika Culture", text: "Södermalm, Fotografiska & Fika Culture · Fotografiska photography museum · Södermalm cafes, design shops & a proper fika · Stadshuset (City Hall) at sunset", place: "Stockholm, Sweden" },
  { page: "stockholm", day: 5, title: "The Nobel Prize Museum, Kungsträdgården & Departure", text: "The Nobel Prize Museum, Kungsträdgården & Departure · The Nobel Prize Museum · Kungsträdgården & last souvenirs · Transfer to the airport", place: "Stockholm, Sweden" },
  { page: "bavaria", day: 1, title: "Munich: Marienplatz & the Glockenspiel", text: "Munich: Marienplatz & the Glockenspiel · Land at Munich Airport & ride the S-Bahn in · Marienplatz & the Glockenspiel show · Dinner at the Hofbräuhaus", place: "Bavaria, Germany" },
  { page: "bavaria", day: 2, title: "Munich: Nymphenburg, BMW & the Beer Gardens", text: "Munich: Nymphenburg, BMW & the Beer Gardens · Schloss Nymphenburg · BMW Museum & BMW Welt · Viktualienmarkt beer garden", place: "Bavaria, Germany" },
  { page: "bavaria", day: 3, title: "Neuschwanstein & Hohenschwangau Castles", text: "Neuschwanstein & Hohenschwangau Castles · Pick up the rental car & tour Neuschwanstein · Hohenschwangau Castle · Dinner in Füssen's old town", place: "Bavaria, Germany" },
  { page: "bavaria", day: 4, title: "Zugspitze & Garmisch-Partenkirchen", text: "Zugspitze & Garmisch-Partenkirchen · Drive to Grainau & ride the Zugspitzbahn · Partnachklamm gorge walk · Dinner on Ludwigstraße", place: "Bavaria, Germany" },
  { page: "bavaria", day: 5, title: "Berchtesgaden & the Königssee", text: "Berchtesgaden & the Königssee · Drive to Berchtesgaden & the Königssee boat trip · Eagle's Nest (Kehlsteinhaus) · Dinner with a view of the Watzmann", place: "Bavaria, Germany" },
  { page: "bavaria", day: 6, title: "Chiemsee & Departure", text: "Chiemsee & Departure · Ferry to Herreninsel on the Chiemsee · Herrenchiemsee Palace & drive back to Munich · Return the rental car & fly out", place: "Bavaria, Germany" },
  { page: "zhangye", day: 1, title: "Arrival & the Old Silk Road Town", text: "Arrival & the Old Silk Road Town · Arrival by rail into the Hexi Corridor · The Drum Tower and the walled old town · Dinner: Zhangye's own noodle culture", place: "Zhangye, China" },
  { page: "zhangye", day: 2, title: "Sunrise to Sunset at the Zhangye Danxia Rainbow Mountains", text: "Sunrise to Sunset at the Zhangye Danxia Rainbow Mountains · Sunrise at the Colorful Sea of Clouds Platform · Boardwalks across Platforms 2 and 3 · Sunset at Platform 4", place: "Zhangye, China" },
  { page: "zhangye", day: 3, title: "Giant Buddha Temple & Zhangye's Wetland Park", text: "Giant Buddha Temple & Zhangye's Wetland Park · The Giant Buddha Temple complex · Asia's largest reclining Buddha · An afternoon in Zhangye Wetland Park", place: "Zhangye, China" },
  { page: "zhangye", day: 4, title: "Mati Temple's Cliff Grottoes & Departure", text: "Mati Temple's Cliff Grottoes & Departure · The drive out to Mati Temple · Climbing the grottoes · Return to Zhangye & departure", place: "Zhangye, China" },
  { page: "lencois-maranhenses", day: 1, title: "Arrival in Barreirinhas", text: "Arrival in Barreirinhas · Fly into São Luís, then transfer to Barreirinhas · Check in and walk out to the edge of the dune field · First taste of Maranhão cuisine in town", place: "Lençóis Maranhenses, Brazil" },
  { page: "lencois-maranhenses", day: 2, title: "4x4 into the Dunes: Lagoa Azul & Lagoa Bonita", text: "4x4 into the Dunes: Lagoa Azul & Lagoa Bonita · 4x4 dune-buggy tour from Barreirinhas · Swimming in Lagoa Azul · Sunset at Lagoa Bonita", place: "Lençóis Maranhenses, Brazil" },
  { page: "lencois-maranhenses", day: 3, title: "Rio Preguiças Boat Trip to Atins", text: "Rio Preguiças Boat Trip to Atins · Downriver by boat to Vassouras · Mandacaru lighthouse · Atins, where the river meets the ocean", place: "Lençóis Maranhenses, Brazil" },
  { page: "lencois-maranhenses", day: 4, title: "Last Morning & Departure", text: "Last Morning & Departure · A free morning along the river · Transfer back to São Luís · A last look at São Luís before flying out", place: "Lençóis Maranhenses, Brazil" },
  { page: "waitomo", day: 1, title: "Arrival & the Waitomo Glowworm Cave", text: "Arrival & the Waitomo Glowworm Cave · The drive south through King Country farmland · A silent boat glide beneath thousands of glowworms · Settling in above the caves", place: "Waitomo, New Zealand" },
  { page: "waitomo", day: 2, title: "Ruakuri Cave & Black-Water Rafting", text: "Ruakuri Cave & Black-Water Rafting · The spiral ramp into Ruakuri Cave · Floating an underground river on an inner tube · An easy evening over the King Country hills", place: "Waitomo, New Zealand" },
  { page: "waitomo", day: 3, title: "Hobbiton Movie Set & Departure", text: "Hobbiton Movie Set & Departure · The Hobbit Holes of the Shire · A cider at the Green Dragon Inn · The drive back toward Auckland", place: "Waitomo, New Zealand" },
  { page: "cappadocia", day: 1, title: "Arrival & Uçhisar Orientation", text: "Arrival & Uçhisar Orientation · Fly into Kayseri or Nevşehir, transfer to Göreme · Climb Uçhisar Castle · Sunset from the cave hotel terrace & welcome dinner", place: "Cappadocia, Turkey" },
  { page: "cappadocia", day: 2, title: "Sunrise Balloon & Göreme Open Air Museum", text: "Sunrise Balloon & Göreme Open Air Museum · Sunrise hot air balloon flight · Göreme Open Air Museum · Wander Göreme village over çay", place: "Cappadocia, Turkey" },
  { page: "cappadocia", day: 3, title: "Derinkuyu Underground City & Rose Valley Hike", text: "Derinkuyu Underground City & Rose Valley Hike · Derinkuyu underground city · Rose Valley hike · Sunset Point & dinner back in Göreme", place: "Cappadocia, Turkey" },
  { page: "cappadocia", day: 4, title: "Avanos Pottery, Valley ATV Tour & Departure", text: "Avanos Pottery, Valley ATV Tour & Departure · Pottery-making in Avanos · ATV tour through Pigeon Valley · Farewell dinner, then transfer to the airport", place: "Cappadocia, Turkey" },
  { page: "milos", day: 1, title: "Arrival, Adamas & Plaka's Sunset Kastro", text: "Arrival, Adamas & Plaka's Sunset Kastro · Arrive by ferry & check in at Adamas · Wander up to Plaka · Sunset from Plaka's Kastro", place: "Milos, Greece" },
  { page: "milos", day: 2, title: "Sarakiniko's Lunar Coastline & Mytakas", text: "Sarakiniko's Lunar Coastline & Mytakas · Explore Sarakiniko's white rock formations · Mytakas's colorful syrmata & a quiet swim · Seafood dinner in Pollonia", place: "Milos, Greece" },
  { page: "milos", day: 3, title: "Kleftiko Sea Caves & Klima's Boathouses", text: "Kleftiko Sea Caves & Klima's Boathouses · Boat pickup & cruise to Kleftiko · Swim through Kleftiko's sea caves · Klima's colorful syrmata at sunset", place: "Milos, Greece" },
  { page: "milos", day: 4, title: "South Coast Beaches, Mining Museum & Departure", text: "South Coast Beaches, Mining Museum & Departure · Tsigrado's hidden cove · Milos Mining Museum · Airport transfer & departure", place: "Milos, Greece" },
  { page: "mykonos", day: 1, title: "Arrival & Mykonos Town (Chora)", text: "Arrival & Mykonos Town (Chora) · Arrive by ferry & check in · Wander Chora's alleys & boutique shopping · Windmills at Kato Mili, then Little Venice", place: "Mykonos, Greece" },
  { page: "mykonos", day: 2, title: "Paradise & Super Paradise Beach Clubs", text: "Paradise & Super Paradise Beach Clubs · Water-taxi from Platis Gialos to Paradise Beach · Beach club day at Super Paradise · Sunset drinks before heading back to Chora", place: "Mykonos, Greece" },
  { page: "mykonos", day: 3, title: "Delos Island Day Trip", text: "Delos Island Day Trip · Boat over to Delos · Terrace of the Lions & the sacred site · Back to Mykonos for a Little Venice dinner", place: "Mykonos, Greece" },
  { page: "mykonos", day: 4, title: "Panagia Paraportiani & a Calmer Beach", text: "Panagia Paraportiani & a Calmer Beach · Panagia Paraportiani, five churches in one · A calmer afternoon at Ornos Beach · Sunset dinner in Little Venice", place: "Mykonos, Greece" },
  { page: "mykonos", day: 5, title: "Last Swim & Departure", text: "Last Swim & Departure · One last quiet swim · Last-minute shopping in Chora · Airport transfer & departure", place: "Mykonos, Greece" },
  { page: "crete", day: 1, title: "Arrival in Heraklion & the Venetian Harbor", text: "Arrival in Heraklion & the Venetian Harbor · Land in Heraklion & transfer to the old town · Koules Fortress & the Venetian Harbor · Lion Square & a first Cretan dinner", place: "Crete, Greece" },
  { page: "crete", day: 2, title: "Knossos Palace & the Archaeological Museum", text: "Knossos Palace & the Archaeological Museum · Explore the Palace of Knossos · Heraklion Archaeological Museum · Dakos & raki in the old town", place: "Crete, Greece" },
  { page: "crete", day: 3, title: "The Lasithi Plateau: Windmills & the Cave of Zeus", text: "The Lasithi Plateau: Windmills & the Cave of Zeus · Drive up to the Lasithi Plateau · Psychro Cave, mythical birthplace of Zeus · A village taverna on the plateau", place: "Crete, Greece" },
  { page: "crete", day: 4, title: "Rethymno's Old Town & the Road to Chania", text: "Rethymno's Old Town & the Road to Chania · Rethymno's Venetian harbor · The Fortezza, Rethymno's Venetian fortress · Arrival in Chania at sunset", place: "Crete, Greece" },
  { page: "crete", day: 5, title: "Samaria Gorge — A Full-Day Hike", text: "Samaria Gorge — A Full-Day Hike · Descend from Xyloskalo into the gorge · Through the Iron Gates · Agia Roumeli & the boat back", place: "Crete, Greece" },
  { page: "crete", day: 6, title: "Balos Lagoon & Departure", text: "Balos Lagoon & Departure · Boat to Balos Lagoon · Beach time & the return crossing · Transfer to the airport & departure", place: "Crete, Greece" },
  { page: "abisko", day: 1, title: "Arrival in Arctic Sweden & the First Northern Lights Hunt", text: "Arrival in Arctic Sweden & the First Northern Lights Hunt · Arrival at Kiruna Airport & the train to Abisko Turiststation · Settling in & a walk to the Lapporten viewpoint · Chairlift to Aurora Sky Station for the first Northern Lights hunt", place: "Abisko, Sweden" },
  { page: "abisko", day: 2, title: "Dog Sledding & a Sami Reindeer Evening", text: "Dog Sledding & a Sami Reindeer Evening · Husky farm briefing & meeting the team · Dog sledding safari through the birch forest · Sami reindeer encounter & a lavvu tent dinner", place: "Abisko, Sweden" },
  { page: "abisko", day: 3, title: "Snowshoeing, Ice Fishing & the Blue Hole on Frozen Torneträsk", text: "Snowshoeing, Ice Fishing & the Blue Hole on Frozen Torneträsk · Guided snowshoe hike into Abisko National Park · Ice fishing for Arctic char on Lake Torneträsk · Aurora watch from inside Abisko's \"blue hole\"", place: "Abisko, Sweden" },
  { page: "abisko", day: 4, title: "A Slow Morning at Abisko Turiststation & Departure", text: "A Slow Morning at Abisko Turiststation & Departure · Relaxed breakfast & a wood-fired sauna · A last walk in Abisko National Park · Train to Kiruna & departure", place: "Abisko, Sweden" },
  { page: "annecy", day: 1, title: "Arrival & the Canals of the Vieille Ville", text: "Arrival & the Canals of the Vieille Ville · Train into Annecy from Geneva or Lyon · The Thiou canals and the Palais de l'Île · Jardins de l'Europe and the Pont des Amours", place: "Annecy, France" },
  { page: "annecy", day: 2, title: "Lake Annecy: A Swim & a Boat Cruise", text: "Lake Annecy: A Swim & a Boat Cruise · A swim at the Plage de l'Impérial · A cruise on the Lac d'Annecy Express · A Savoyard dinner in the old town", place: "Annecy, France" },
  { page: "annecy", day: 3, title: "Cycling the Lakeshore & Château d'Annecy", text: "Cycling the Lakeshore & Château d'Annecy · Riding the Voie Verte lakeside greenway · Château d'Annecy and the Musée-Château · An excursion to Menthon-Saint-Bernard", place: "Annecy, France" },
  { page: "annecy", day: 4, title: "Paragliding over the Lake & Departure", text: "Paragliding over the Lake & Departure · Tandem paragliding from Col de la Forclaz · Panoramic views from Le Semnoz · Train back toward Geneva or Lyon", place: "Annecy, France" },
  { page: "bangkok-phuket", day: 1, title: "Arrival in Bangkok & Thonburi's Canals", text: "Arrival in Bangkok & Thonburi's Canals · Land at Suvarnabhumi & transfer to Sukhumvit · Longtail boat through Thonburi's khlongs to Khlong Bang Luang · Dinner cruise on the Chao Phraya", place: "Bangkok & Phuket, Thailand" },
  { page: "bangkok-phuket", day: 2, title: "Silk House, Cooking Class & a Muay Thai Fight", text: "Silk House, Cooking Class & a Muay Thai Fight · Jim Thompson House · Hands-on Thai cooking class · Fight night at Rajadamnern Stadium", place: "Bangkok & Phuket, Thailand" },
  { page: "bangkok-phuket", day: 3, title: "Fly to Phuket & the Big Buddha", text: "Fly to Phuket & the Big Buddha · Morning flight Bangkok to Phuket · The Big Buddha & Wat Chalong · Sunset on Patong Beach & Bangla Road", place: "Bangkok & Phuket, Thailand" },
  { page: "bangkok-phuket", day: 4, title: "Old Phuket Town & the West Coast Beaches", text: "Old Phuket Town & the West Coast Beaches · Thalang Road & Soi Rommanee · Karon or Kata Beach · Fresh seafood at Rawai", place: "Bangkok & Phuket, Thailand" },
  { page: "bangkok-phuket", day: 5, title: "Phang Nga Bay & James Bond Island", text: "Phang Nga Bay & James Bond Island · Boat tour into Phang Nga Bay · James Bond Island & Koh Panyee's floating village · Sunset at Laem Phromthep", place: "Bangkok & Phuket, Thailand" },
  { page: "bangkok-phuket", day: 6, title: "Phi Phi Islands Day Trip & Departure", text: "Phi Phi Islands Day Trip & Departure · Speedboat from Phuket to Phi Phi · Phi Phi viewpoint hike & Long Beach snorkel · Return to Phuket & transfer to the airport", place: "Bangkok & Phuket, Thailand" },
  { page: "colmar", day: 1, title: "Arrival & Colmar's Christmas Old Town", text: "Arrival & Colmar's Christmas Old Town · Arrival at Gare de Colmar and check-in near the old town · Place de l'Ancienne Douane and the Koifhus market · Petite Venise strung with lights, and a first cup of vin chaud", place: "Colmar, France" },
  { page: "colmar", day: 2, title: "Colmar's Decorated Old Town & Christmas Squares", text: "Colmar's Decorated Old Town & Christmas Squares · Maison Pfister and the carved facades of the old town · Wandering Rue des Marchands and the Grand'Rue · Place Jeanne-d'Arc, Place des Dominicains and the Marché Couvert", place: "Colmar, France" },
  { page: "colmar", day: 3, title: "Riquewihr & Kaysersberg Christmas Markets", text: "Riquewihr & Kaysersberg Christmas Markets · Riquewihr's walled village market · Kaysersberg, voted France's favorite village · Back to Colmar for a second evening among the market lights", place: "Colmar, France" },
  { page: "colmar", day: 4, title: "Eguisheim's Christmas Market & Farewell to Alsace", text: "Eguisheim's Christmas Market & Farewell to Alsace · Eguisheim's circular village market · Last-minute Christmas shopping: pain d'épices, bredele and the Marché Couvert · Transfer to Gare de Colmar for departure", place: "Colmar, France" },
  { page: "dublin", day: 1, title: "Trinity College & Temple Bar", text: "Trinity College & Temple Bar · Arrival & transfer into the city center · Trinity College: the Book of Kells & the Long Room · Grafton Street & Temple Bar's first pints", place: "Dublin, Ireland" },
  { page: "dublin", day: 2, title: "Dublin Castle, St Patrick's & the Guinness Storehouse", text: "Dublin Castle, St Patrick's & the Guinness Storehouse · Dublin Castle · St Patrick's Cathedral · Guinness Storehouse & the Gravity Bar", place: "Dublin, Ireland" },
  { page: "dublin", day: 3, title: "Kilmainham Gaol & the National Museum", text: "Kilmainham Gaol & the National Museum · Kilmainham Gaol · National Museum of Ireland – Archaeology · A real trad session in Smithfield", place: "Dublin, Ireland" },
  { page: "dublin", day: 4, title: "Glendalough & the Wicklow Mountains", text: "Glendalough & the Wicklow Mountains · Drive to Glendalough via the Wicklow Mountains · Upper Lake hike & Lough Tay viewpoint · Return to Dublin & departure", place: "Dublin, Ireland" },
  { page: "iceland", day: 1, title: "Keflavik Arrival, the Blue Lagoon & First Reykjavik Night", text: "Keflavik Arrival, the Blue Lagoon & First Reykjavik Night · Land at Keflavik & pick up a 4x4 with winter tires · Blue Lagoon geothermal spa · Downtown Reykjavik & a first Northern Lights watch", place: "Iceland" },
  { page: "iceland", day: 2, title: "The Golden Circle: Thingvellir, Geysir & Gullfoss", text: "The Golden Circle: Thingvellir, Geysir & Gullfoss · Thingvellir National Park · Geysir geothermal field & Strokkur · Gullfoss waterfall", place: "Iceland" },
  { page: "iceland", day: 3, title: "South Coast Waterfalls & the Black Sand Coast", text: "South Coast Waterfalls & the Black Sand Coast · Seljalandsfoss & Gljufrabui · Skogafoss waterfall · Reynisfjara black sand beach & Vik", place: "Iceland" },
  { page: "iceland", day: 4, title: "Jokulsarlon Glacier Lagoon, Diamond Beach & a Blue Ice Cave", text: "Jokulsarlon Glacier Lagoon, Diamond Beach & a Blue Ice Cave · Drive to Vatnajokull National Park & a guided blue ice cave · Jokulsarlon Glacier Lagoon & Diamond Beach · Long drive back toward the South Coast", place: "Iceland" },
  { page: "iceland", day: 5, title: "Return to Reykjavik & Departure", text: "Return to Reykjavik & Departure · Scenic drive back to Reykjavik · Harpa Concert Hall & downtown Reykjavik · Return rental car & depart from Keflavik", place: "Iceland" },
  { page: "interlaken", day: 1, title: "Arrival on the Bödeli", text: "Arrival on the Bödeli · Train in to Interlaken West · Höhematte park and a walk down the Höheweg · An evening along the turquoise Aare canal", place: "Interlaken, Switzerland" },
  { page: "interlaken", day: 2, title: "Harder Kulm's Eagle's Nest & Tandem Paragliding", text: "Harder Kulm's Eagle's Nest & Tandem Paragliding · Harderbahn funicular up to Harder Kulm · The eagle's-nest terrace over both lakes · Tandem paragliding, landing back in Höhematte", place: "Interlaken, Switzerland" },
  { page: "interlaken", day: 3, title: "Lake Thun", text: "Lake Thun · BLS boat cruise from Interlaken West · St. Beatus Caves · Oberhofen Castle on the lakeshore", place: "Interlaken, Switzerland" },
  { page: "interlaken", day: 4, title: "Lake Brienz & Departure", text: "Lake Brienz & Departure · A swim or boat out on Lake Brienz · Giessbach Falls and Switzerland's oldest funicular · Train departure via Interlaken Ost or West", place: "Interlaken, Switzerland" },
  { page: "krakow", day: 1, title: "Arrival & the Rynek Główny", text: "Arrival & the Rynek Główny · Arrival & check-in near the Old Town · Rynek Główny & the Cloth Hall · St. Mary's Basilica & the hourly bugle call", place: "Krakow, Poland" },
  { page: "krakow", day: 2, title: "Wawel Hill & the Kazimierz Jewish Quarter", text: "Wawel Hill & the Kazimierz Jewish Quarter · Wawel Castle & Cathedral · Schindler's Factory Museum & Kazimierz's synagogues · Plac Nowy & Kazimierz after dark", place: "Krakow, Poland" },
  { page: "krakow", day: 3, title: "Auschwitz-Birkenau Memorial and Museum", text: "Auschwitz-Birkenau Memorial and Museum · Travel to Oświęcim & Auschwitz I · Auschwitz II-Birkenau · Return to Krakow", place: "Krakow, Poland" },
  { page: "krakow", day: 4, title: "Wieliczka Salt Mine & Departure", text: "Wieliczka Salt Mine & Departure · Wieliczka Salt Mine · A milk-bar lunch & last-minute shopping · Transfer to Kraków-Balice for departure", place: "Krakow, Poland" },
  { page: "lofoten", day: 1, title: "Arrival & Settling Into Reine", text: "Arrival & Settling Into Reine · Fly into Bodø, then a short hop to Leknes · Rental car pickup & the E10 south to Reine · Check into a red rorbu & a first walk around Reine's harbour", place: "Lofoten Islands, Norway" },
  { page: "lofoten", day: 2, title: "Reinebringen & the Reine Postcard View", text: "Reinebringen & the Reine Postcard View · Reinebringen: the Sherpa staircase · Wander Reine's harbour & photograph the red rorbuer · Golden hour at the Hamnøy bridge", place: "Lofoten Islands, Norway" },
  { page: "lofoten", day: 3, title: "Kvalvika Beach, Å & Nusfjord", text: "Kvalvika Beach, Å & Nusfjord · Ridge hike in to Kvalvika Beach · Å i Lofoten: the literal end of the road · Nusfjord's preserved 19th-century fishing village", place: "Lofoten Islands, Norway" },
  { page: "lofoten", day: 4, title: "Haukland, Uttakleiv & the Midnight Sun", text: "Haukland, Uttakleiv & the Midnight Sun · Haukland Beach · Uttakleiv Beach & the coastal footpath · Midnight sun boat trip toward Trollfjord", place: "Lofoten Islands, Norway" },
  { page: "lofoten", day: 5, title: "Henningsvær & Departure", text: "Henningsvær & Departure · Henningsvær's football pitch & harbor galleries · Scenic drive back along the E10 to Leknes · Return the rental car & fly out via Bodø", place: "Lofoten Islands, Norway" },
  { page: "london", day: 1, title: "Westminster & Royal London", text: "Westminster & Royal London · Westminster Abbey & the Houses of Parliament · Buckingham Palace & the Changing of the Guard · South Bank walk & the London Eye at sunset", place: "London, England" },
  { page: "london", day: 2, title: "The Tower, the City & Borough Market", text: "The Tower, the City & Borough Market · Tower of London & the Crown Jewels · Tower Bridge & Borough Market lunch · Shakespeare's Globe & a riverside pub dinner", place: "London, England" },
  { page: "london", day: 3, title: "Museums & the West End", text: "Museums & the West End · The British Museum · Covent Garden · A West End show", place: "London, England" },
  { page: "london", day: 4, title: "Notting Hill, Afternoon Tea & Camden", text: "Notting Hill, Afternoon Tea & Camden · Portobello Road & Notting Hill · Traditional afternoon tea · Camden Market & the canal at golden hour", place: "London, England" },
  { page: "london", day: 5, title: "Greenwich & Farewell London", text: "Greenwich & Farewell London · Greenwich, Cutty Sark & the Prime Meridian · Sky Garden's free skyline view · A traditional pub dinner & departure", place: "London, England" },
  { page: "puglia", day: 1, title: "Bari: Arrival & the Old Town's Pasta Alleys", text: "Bari: Arrival & the Old Town's Pasta Alleys · Land in Bari & pick up the rental car · Watch orecchiette made by hand in Bari Vecchia · Sunset walk & seafood on the Lungomare", place: "Puglia, Italy" },
  { page: "puglia", day: 2, title: "Polignano a Mare & the Adriatic Cliffs", text: "Polignano a Mare & the Adriatic Cliffs · Lama Monachile cove & the cliffside old town · Cliffside walk to the diving platform & lunch over the sea · Drive to the Valle d'Itria & check into a trullo stay", place: "Puglia, Italy" },
  { page: "puglia", day: 3, title: "Alberobello's Trulli & Locorotondo", text: "Alberobello's Trulli & Locorotondo · Rione Monti & Rione Aia Piccola, Alberobello's UNESCO trulli · Locorotondo's circular old town · Masseria dinner experience in the Valle d'Itria", place: "Puglia, Italy" },
  { page: "puglia", day: 4, title: "Ostuni, the White City & Torre Guaceto", text: "Ostuni, the White City & Torre Guaceto · Ostuni's whitewashed hilltop center & Cattedrale · Torre Guaceto nature reserve beach & snorkeling · Drive to Lecce & an evening passeggiata", place: "Puglia, Italy" },
  { page: "puglia", day: 5, title: "Lecce, the Florence of the Baroque South", text: "Lecce, the Florence of the Baroque South · Piazza del Duomo & Lecce's Baroque stone facades · Basilica di Santa Croce & the Roman amphitheater · Aperitivo in Piazza Sant'Oronzo", place: "Puglia, Italy" },
  { page: "puglia", day: 6, title: "Salento Coast, Otranto & Departure", text: "Salento Coast, Otranto & Departure · Otranto's Aragonese Castle & the cathedral's mosaic floor · Beach time at Torre dell'Orso · Return the rental car & fly out of Bari", place: "Puglia, Italy" },
  { page: "salzburg", day: 1, title: "Arrival & the Getreidegasse", text: "Arrival & the Getreidegasse · Arrival & check-in near the Altstadt · Getreidegasse's iron signs & Mozart's Birthplace · Residenzplatz & a first Austrian dinner", place: "Salzburg, Austria" },
  { page: "salzburg", day: 2, title: "Hohensalzburg Fortress & St. Peter's", text: "Hohensalzburg Fortress & St. Peter's · Festungsbahn funicular to Hohensalzburg Fortress · St. Peter's Cemetery & catacombs · Augustiner Bräustübl monastery brewery", place: "Salzburg, Austria" },
  { page: "salzburg", day: 3, title: "Mirabell Gardens, Mozart's Residence & Hellbrunn", text: "Mirabell Gardens, Mozart's Residence & Hellbrunn · Mirabell Palace & Gardens · Mozart's Residence on Makartplatz · Hellbrunn Palace's trick fountains", place: "Salzburg, Austria" },
  { page: "salzburg", day: 4, title: "Wolfgangsee Day Trip & Departure", text: "Wolfgangsee Day Trip & Departure · Bus & boat to Wolfgangsee · St. Wolfgang village & the White Horse Inn · Return to Salzburg & departure", place: "Salzburg, Austria" },
  { page: "seoul", day: 1, title: "Arrival & Myeongdong Nights", text: "Arrival & Myeongdong Nights · Arrival at Incheon International Airport & AREX transfer · Check-in & up Namsan by cable car · Myeongdong's street food stalls & neon shopping", place: "Seoul, South Korea" },
  { page: "seoul", day: 2, title: "Gyeongbokgung Palace & Bukchon Hanok Village", text: "Gyeongbokgung Palace & Bukchon Hanok Village · Gyeongbokgung Palace in hanbok · Bukchon Hanok Village's hillside alleys · Insadong's tea houses & craft streets", place: "Seoul, South Korea" },
  { page: "seoul", day: 3, title: "Markets, Design & Hongdae Nights", text: "Markets, Design & Hongdae Nights · Gwangjang Market's food stalls · Dongdaemun Design Plaza · Hongdae's street art & nightlife", place: "Seoul, South Korea" },
  { page: "seoul", day: 4, title: "Han River, Jjimjilbang & Korean BBQ", text: "Han River, Jjimjilbang & Korean BBQ · Biking & picnicking at Yeouido Hangang Park · A jjimjilbang sweat & sauna session · Korean BBQ & the Banpo Bridge fountain", place: "Seoul, South Korea" },
  { page: "seoul", day: 5, title: "Gangnam, Last Bites & Departure", text: "Gangnam, Last Bites & Departure · Starfield Library & a Gangnam stroll · Last-minute shopping at Namdaemun Market · AREX transfer to Incheon Airport for departure", place: "Seoul, South Korea" },
  { page: "tenerife", day: 1, title: "Arrival & Costa Adeje's Resort Coast", text: "Arrival & Costa Adeje's Resort Coast · Land at Tenerife South & transfer to Costa Adeje · Playa del Duque · Dinner at the Los Cristianos harbourfront", place: "Tenerife, Spain" },
  { page: "tenerife", day: 2, title: "Siam Park & Playa de las Américas", text: "Siam Park & Playa de las Américas · Arrive early at Siam Park · Wave Palace & Siam Beach · Dinner & the strip at Playa de las Américas", place: "Tenerife, Spain" },
  { page: "tenerife", day: 3, title: "Loro Parque, Puerto de la Cruz & La Orotava", text: "Loro Parque, Puerto de la Cruz & La Orotava · Loro Parque's parrots, penguins & orcas · Lago Martiánez · La Orotava's balconied old town", place: "Tenerife, Spain" },
  { page: "tenerife", day: 4, title: "Mount Teide National Park & a Night Under the Stars", text: "Mount Teide National Park & a Night Under the Stars · Drive up through La Orotava valley to Llano de Ucanca · Cable car toward Teide's summit · Stargazing near the Teide Observatory", place: "Tenerife, Spain" },
  { page: "tenerife", day: 5, title: "Whale Watching, Paragliding & Departure", text: "Whale Watching, Paragliding & Departure · Whale & dolphin watching boat trip · Tandem paragliding above Costa Adeje · Return the car & fly home from Tenerife South", place: "Tenerife, Spain" },
  { page: "mount-fuji", day: 1, title: "Arrival & the Chureito Pagoda", text: "Arrival & the Chureito Pagoda · Direct highway bus from Shinjuku to Kawaguchiko · The 398 steps to Chureito Pagoda · Hoto noodles & check into a Fuji-view ryokan", place: "Fuji Five Lakes, Japan" },
  { page: "mount-fuji", day: 2, title: "Lake Kawaguchiko & the Kachi Kachi Yama Ropeway", text: "Lake Kawaguchiko & the Kachi Kachi Yama Ropeway · Kachi Kachi Yama Ropeway to Mount Tenjo · A cruise across Lake Kawaguchiko · Kaiseki dinner with a sunset view of Fuji", place: "Fuji Five Lakes, Japan" },
  { page: "mount-fuji", day: 3, title: "Oshino Hakkai & the Fuji Subaru Line 5th Station", text: "Oshino Hakkai & the Fuji Subaru Line 5th Station · Oshino Hakkai's eight spring-fed ponds · Fuji Subaru Line 5th Station · Stargazing, or plan the summit for July-September", place: "Fuji Five Lakes, Japan" },
  { page: "mount-fuji", day: 4, title: "Fuji Sengen Shrine & Return to Tokyo", text: "Fuji Sengen Shrine & Return to Tokyo · Kitaguchi Hongu Fuji Sengen Shrine · A last lakeside walk in Kawaguchiko · Highway bus back to Shinjuku", place: "Fuji Five Lakes, Japan" },
  { page: "valensole", day: 1, title: "Arrival & Into the Plateau de Valensole", text: "Arrival & Into the Plateau de Valensole · Land in Marseille & pick up the rental car · Check into a farmhouse near Valensole village · First lavender-field golden-hour drive", place: "Valensole, France" },
  { page: "valensole", day: 2, title: "Golden-Hour Lavender Fields & Valensole Village", text: "Golden-Hour Lavender Fields & Valensole Village · Sunrise among the lavender rows · Lavender distillery tour & the village center · Provençal market dinner in Valensole", place: "Valensole, France" },
  { page: "valensole", day: 3, title: "Moustiers-Sainte-Marie & Gorges du Verdon", text: "Moustiers-Sainte-Marie & Gorges du Verdon · Moustiers-Sainte-Marie, a hilltop village wedged into a cliff · Gorges du Verdon scenic drive · Lac de Sainte-Croix at the mouth of the gorge", place: "Valensole, France" },
  { page: "valensole", day: 4, title: "Lac de Sainte-Croix, Market & Departure", text: "Lac de Sainte-Croix, Market & Departure · Swim or kayak on Lac de Sainte-Croix · Provençal market: herbes de Provence & rosé · Return the rental car & fly out", place: "Valensole, France" },
  { page: "salar-de-uyuni", day: 1, title: "Arrival in Uyuni & the Train Cemetery", text: "Arrival in Uyuni & the Train Cemetery · Fly in and settle into Uyuni town · The Great Train Cemetery · First Bolivian meal and tour briefing", place: "Salar de Uyuni, Bolivia" },
  { page: "salar-de-uyuni", day: 2, title: "Onto the Salt Flat: Incahuasi Island & the Sunset Mirror", text: "Onto the Salt Flat: Incahuasi Island & the Sunset Mirror · Onto the salt flat: the Dakar monument and salt piles · Incahuasi Island and the Ojos de Sal · Forced-perspective photos and the sunset mirror", place: "Salar de Uyuni, Bolivia" },
  { page: "salar-de-uyuni", day: 3, title: "Colored Lagoons Day Trip: Geysers, Flamingos & Hot Springs", text: "Colored Lagoons Day Trip: Geysers, Flamingos & Hot Springs · Sol de Mañana geysers at sunrise · Laguna Colorada's flamingos · Termas de Polques hot springs", place: "Salar de Uyuni, Bolivia" },
  { page: "salar-de-uyuni", day: 4, title: "Sunrise Mirror Finale & Departure", text: "Sunrise Mirror Finale & Departure · Sunrise on the mirror · One last look across the flat · Transfer out of Uyuni", place: "Salar de Uyuni, Bolivia" },
  { page: "vatnajokull", day: 1, title: "Arrival in Höfn & First Views of the Ice Cap", text: "Arrival in Höfn & First Views of the Ice Cap · The long drive east to Höfn, or a short regional flight · Settling into Höfn & a first look at Vatnajökull's ice cap · A langoustine dinner in Iceland's self-declared lobster capital", place: "Vatnajökull, Iceland" },
  { page: "vatnajokull", day: 2, title: "A Guided Blue Ice Cave Inside Vatnajökull", text: "A Guided Blue Ice Cave Inside Vatnajökull · Meet your glacier guide & the super jeep ride onto the ice · Walking inside a natural blue ice cave · A slow evening back in Höfn", place: "Vatnajökull, Iceland" },
  { page: "vatnajokull", day: 3, title: "Skaftafell Nature Reserve: Glacier Hiking & Svartifoss", text: "Skaftafell Nature Reserve: Glacier Hiking & Svartifoss · Crampons on: a guided glacier hike up Svínafellsjökull · Svartifoss: the waterfall that inspired Hallgrímskirkja · Sunset over the Skaftafellsjökull glacier tongue", place: "Vatnajökull, Iceland" },
  { page: "vatnajokull", day: 4, title: "Jökulsárlón Glacier Lagoon & Diamond Beach, in Depth", text: "Jökulsárlón Glacier Lagoon & Diamond Beach, in Depth · A zodiac boat trip weaving between the icebergs · Diamond Beach: hours, not minutes, with the ice · Long drive back, or fly out from Höfn", place: "Vatnajökull, Iceland" },
  { page: "tallinn", day: 1, title: "Arrival & the Medieval Old Town", text: "Arrival & the Medieval Old Town · Arrival & check-in near the Old Town · Raekoja plats & the Town Hall · A medieval-style dinner & first taste of Estonia", place: "Tallinn, Estonia" },
  { page: "tallinn", day: 2, title: "Toompea Hill & Panoramic Viewpoints", text: "Toompea Hill & Panoramic Viewpoints · Toompea Hill & Alexander Nevsky Cathedral · Toompea Castle & the Kohtuotsa viewing platform · St. Olaf's Church tower & a Vana Tallinn nightcap", place: "Tallinn, Estonia" },
  { page: "tallinn", day: 3, title: "City Walls, Kalamaja & Telliskivi", text: "City Walls, Kalamaja & Telliskivi · The city walls & Kiek in de Kök · Kalamaja's colorful wooden houses · Telliskivi Creative City after dark", place: "Tallinn, Estonia" },
  { page: "tallinn", day: 4, title: "Seaplane Harbour, e-Estonia & Departure", text: "Seaplane Harbour, e-Estonia & Departure · Seaplane Harbour & Patarei Sea Fortress · e-Estonia & last-minute shopping · Transfer to Lennart Meri Airport for departure", place: "Tallinn, Estonia" },
  { page: "megeve", day: 1, title: "Arrival, Christmas Lights & the Village Center", text: "Arrival, Christmas Lights & the Village Center · Private or shared transfer from Geneva · Check in and a first walk through Place de l'Église · Fondue or raclette at a chalet restaurant", place: "Megève, France" },
  { page: "megeve", day: 2, title: "Gentle Skiing on Rochebrune & Mont d'Arbois", text: "Gentle Skiing on Rochebrune & Mont d'Arbois · Cable car up to Rochebrune and a first run · A long lunch on a sun terrace · Gondola to Mont d'Arbois for the Mont Blanc panorama", place: "Megève, France" },
  { page: "megeve", day: 3, title: "Village Traditions, Christmas Lights & Gourmet Dining", text: "Village Traditions, Christmas Lights & Gourmet Dining · A horse-drawn sleigh ride through the decorated village · Browsing Rue Charles Feige, Rue Ambroise Martin & the Christmas Village · A reserved table at one of Megève's celebrated restaurants", place: "Megève, France" },
  { page: "megeve", day: 4, title: "Spa Morning, Ice Skating & Departure", text: "Spa Morning, Ice Skating & Departure · A slow morning at the hotel spa · A few laps on the Place de la Résistance rink · Last coffee and the transfer back to Geneva", place: "Megève, France" },
  { page: "quebec-city", day: 1, title: "Arrival, Château Frontenac & the German Christmas Market", text: "Arrival, Château Frontenac & the German Christmas Market · Arrival & check-in in Vieux-Québec · Château Frontenac, Dufferin Terrace & the toboggan slide · German Christmas Market & Rue du Trésor", place: "Quebec City, Canada" },
  { page: "quebec-city", day: 2, title: "Ramparts, the Citadelle & Petit-Champlain Lights", text: "Ramparts, the Citadelle & Petit-Champlain Lights · The Fortifications & the Citadelle in winter · Funicular & Breakneck Stairs down to Petit-Champlain · Place Royale's tree, tourtière & hot chocolate", place: "Quebec City, Canada" },
  { page: "quebec-city", day: 3, title: "Plains of Abraham & Montmorency Falls in Winter", text: "Plains of Abraham & Montmorency Falls in Winter · The Plains of Abraham in the snow · Montmorency Falls in winter · Skating at Place d'Youville", place: "Quebec City, Canada" },
  { page: "quebec-city", day: 4, title: "Île d'Orléans & Departure", text: "Île d'Orléans & Departure · Crossing to Île d'Orléans in winter · Ice cider, chocolate & a village Christmas market · Transfer to Jean Lesage Airport for departure", place: "Quebec City, Canada" },
  { page: "bergen", day: 1, title: "Arrival & Bryggen's Colorful Wharf", text: "Arrival & Bryggen's Colorful Wharf · Arrival & transfer into central Bergen · Bryggen's Hanseatic wharf & the Hanseatic Museum · Dinner at Fisketorget, the Bergen Fish Market", place: "Bergen, Norway" },
  { page: "bergen", day: 2, title: "Fløyen, Bergenhus Fortress & Panoramic Views", text: "Fløyen, Bergenhus Fortress & Panoramic Views · The Fløibanen funicular to Mount Fløyen · A forest walk on Fløyfjellet · Bergenhus Fortress & Håkonshallen at sunset", place: "Bergen, Norway" },
  { page: "bergen", day: 3, title: "A Full-Day Fjord Cruise", text: "A Full-Day Fjord Cruise · Depart Bergen for the fjord · Cruising the narrows · Return to Bergen & dinner in Bryggen", place: "Bergen, Norway" },
  { page: "bergen", day: 4, title: "KODE Art Museums, Local Life & Departure", text: "KODE Art Museums, Local Life & Departure · The KODE art museums · Torgallmenningen & last-day shopping · Transfer to Bergen Airport", place: "Bergen, Norway" },
  { page: "ljubljana", day: 1, title: "Arrival & the Riverside Old Town", text: "Arrival & the Riverside Old Town · Arrival & transfer into the Old Town · Triple Bridge & Prešeren Square · Dragon Bridge & dinner along the river", place: "Ljubljana, Slovenia" },
  { page: "ljubljana", day: 2, title: "Ljubljana Castle & the Central Market", text: "Ljubljana Castle & the Central Market · Funicular up to Ljubljana Castle · Plečnik's Central Market · Riverside café culture", place: "Ljubljana, Slovenia" },
  { page: "ljubljana", day: 3, title: "Lake Bled Day Trip", text: "Lake Bled Day Trip · Bus to Bled & the pletna boat to the island · Bled Castle · Kremšnita & the bus back to Ljubljana", place: "Ljubljana, Slovenia" },
  { page: "ljubljana", day: 4, title: "Tivoli Park & Departure", text: "Tivoli Park & Departure · Tivoli City Park · Last stroll through the Old Town · Transfer to the airport", place: "Ljubljana, Slovenia" },
  { page: "riga", day: 1, title: "Arrival & Riga's Old Town", text: "Arrival & Riga's Old Town · Arrival & check-in near the Old Town · Rātslaukums & the House of the Blackheads · Rye bread, gray peas & a Black Balsam toast", place: "Riga, Latvia" },
  { page: "riga", day: 2, title: "Art Nouveau Riga: Alberta & Elizabetes iela", text: "Art Nouveau Riga: Alberta & Elizabetes iela · Alberta iela & the Eisenstein facades · Elizabetes iela & the Riga Art Nouveau Centre · Dinner in the Quiet Center", place: "Riga, Latvia" },
  { page: "riga", day: 3, title: "The Central Market & the Riga Ghetto", text: "The Central Market & the Riga Ghetto · Rīgas Centrāltirgus, the zeppelin-hangar market · The Riga Ghetto and Latvian Holocaust Museum · St. Peter's Church tower at golden hour", place: "Riga, Latvia" },
  { page: "riga", day: 4, title: "The Bourse, Freedom Monument & Departure", text: "The Bourse, Freedom Monument & Departure · Art Museum Riga Bourse · Freedom Monument & last-minute shopping · Transfer to Riga International Airport for departure", place: "Riga, Latvia" },
  { page: "madagascar", day: 1, title: "Antananarivo Arrival & the Road to Andasibe", text: "Antananarivo Arrival & the Road to Andasibe · Land in Antananarivo & meet your guide · Drive east on the RN2 to Andasibe · First night walk near Andasibe", place: "Madagascar" },
  { page: "madagascar", day: 2, title: "Andasibe-Mantadia National Park: Chasing the Indri's Call", text: "Andasibe-Mantadia National Park: Chasing the Indri's Call · Track indri lemurs in the Analamazaotra Reserve · Deeper into Mantadia's primary forest · Dinner by the river & Madagascar's biodiversity story", place: "Madagascar" },
  { page: "madagascar", day: 3, title: "Farewell Indri, the Highland Market & the Flight to Morondava", text: "Farewell Indri, the Highland Market & the Flight to Morondava · One more indri walk & a stop in Andasibe village · Drive back to Antananarivo & the Analakely market · Fly Antananarivo to Morondava", place: "Madagascar" },
  { page: "madagascar", day: 4, title: "The Avenue of the Baobabs at Sunset", text: "The Avenue of the Baobabs at Sunset · Arrive in Morondava & the fishing coast · Baobabs Amoureux & local fady · Sunset at the Avenue of the Baobabs", place: "Madagascar" },
  { page: "madagascar", day: 5, title: "Kirindy Forest Reserve: Nocturnal Madagascar", text: "Kirindy Forest Reserve: Nocturnal Madagascar · Drive to Kirindy & a guided day walk · Ancient baobabs inside Kirindy · Night walk: fossa, mouse lemurs & more", place: "Madagascar" },
  { page: "madagascar", day: 6, title: "Last Light on the Coast, the Flight Home & a Farewell Dinner", text: "Last Light on the Coast, the Flight Home & a Farewell Dinner · A final walk through Morondava · Fly back to Antananarivo · Farewell dinner & departure", place: "Madagascar" },
  { page: "marble-caves", day: 1, title: "Arrival via the Carretera Austral to Puerto Río Tranquilo", text: "Arrival via the Carretera Austral to Puerto Río Tranquilo · Flight to Balmaceda & the drive north · Check-in & first look at the lake · A Patagonian lamb dinner", place: "Marble Caves, Chile" },
  { page: "marble-caves", day: 2, title: "The Marble Cathedral, Chapel & Tunnel by Boat", text: "The Marble Cathedral, Chapel & Tunnel by Boat · Boat tour to the Marble Cathedral (Catedral de Mármol) · The Marble Chapel (Capilla de Mármol) · The Marble Tunnel (Túnel de Mármol) & the Great Marble Hall", place: "Marble Caves, Chile" },
  { page: "marble-caves", day: 3, title: "Exploradores Glacier & the Carretera Austral", text: "Exploradores Glacier & the Carretera Austral · Driving the Carretera Austral toward Exploradores Valley · Hiking to Exploradores Glacier · Return drive & a quiet dinner in the village", place: "Marble Caves, Chile" },
  { page: "marble-caves", day: 4, title: "Sunrise on the Lake & Departure", text: "Sunrise on the Lake & Departure · A calmer, second look at the caves by kayak · A last walk through Puerto Río Tranquilo · Departure drive to Balmaceda", place: "Marble Caves, Chile" },
  { page: "rio-de-janeiro", day: 1, title: "Arrival & Copacabana", text: "Arrival & Copacabana · Arrival at Galeão International Airport · First walk along Copacabana Beach · Sunset and a first caipirinha on the beach", place: "Rio de Janeiro, Brazil" },
  { page: "rio-de-janeiro", day: 2, title: "Christ the Redeemer, Santa Teresa & Lapa", text: "Christ the Redeemer, Santa Teresa & Lapa · Cog train up Corcovado to Christ the Redeemer · Santa Teresa & the Selarón Steps · Samba & nightlife in Lapa", place: "Rio de Janeiro, Brazil" },
  { page: "rio-de-janeiro", day: 3, title: "Ipanema & Sugarloaf Mountain", text: "Ipanema & Sugarloaf Mountain · Morning at Ipanema Beach · Sugarloaf Mountain cable car at sunset · Dinner in Urca", place: "Rio de Janeiro, Brazil" },
  { page: "rio-de-janeiro", day: 4, title: "Tijuca Forest & Maracanã", text: "Tijuca Forest & Maracanã · Tijuca National Forest · Maracanã Stadium tour · Churrascaria dinner & caipirinhas", place: "Rio de Janeiro, Brazil" },
  { page: "rio-de-janeiro", day: 5, title: "Leblon, Museum of Tomorrow & Departure", text: "Leblon, Museum of Tomorrow & Departure · A last morning at Leblon Beach · Museu do Amanhã on the revitalized waterfront · Transfer to Galeão Airport", place: "Rio de Janeiro, Brazil" },
  { page: "cusco", day: 1, title: "Arrival in Cusco & Easing Into the Altitude", text: "Arrival in Cusco & Easing Into the Altitude · Fly into Cusco and settle in slowly · An easy walk to the Plaza de Armas · First Peruvian flavors: ceviche and a pisco sour", place: "Cusco, Peru" },
  { page: "cusco", day: 2, title: "San Pedro Market & the Walls of Sacsayhuamán", text: "San Pedro Market & the Walls of Sacsayhuamán · San Pedro Market's stalls and juice bars · Sacsayhuamán's massive zigzag walls · Coca tea and an alpaca dinner in San Blas", place: "Cusco, Peru" },
  { page: "cusco", day: 3, title: "Sacred Valley Day Trip: Pisac & Ollantaytambo", text: "Sacred Valley Day Trip: Pisac & Ollantaytambo · Pisac's Inca terraces and hilltop ruins · Pisac's artisan market · Ollantaytambo's living Inca streets and fortress", place: "Cusco, Peru" },
  { page: "cusco", day: 4, title: "Vinicunca: The Rainbow Mountain Trek", text: "Vinicunca: The Rainbow Mountain Trek · A very early pickup and the drive to the trailhead · Reaching the striped summit at 5,200m · The descent and return to Cusco", place: "Cusco, Peru" },
  { page: "antelope-canyon", day: 1, title: "Arrival in Page & Lower Antelope Canyon", text: "Arrival in Page & Lower Antelope Canyon · Arrival & orientation on Navajo Nation land · Lower Antelope Canyon's ladders & corkscrew walls · Horseshoe Bend at sunset", place: "Page, Arizona, USA" },
  { page: "antelope-canyon", day: 2, title: "Upper Antelope Canyon's Light Beams & Navajo Culture", text: "Upper Antelope Canyon's Light Beams & Navajo Culture · Navajo Village Heritage Center · Upper Antelope Canyon's famous light beams · Dinner in Page & sunset over Lake Powell", place: "Page, Arizona, USA" },
  { page: "antelope-canyon", day: 3, title: "Lake Powell, Glen Canyon Dam & Departure", text: "Lake Powell, Glen Canyon Dam & Departure · Lake Powell boat tour to Rainbow Bridge · Glen Canyon Dam & Visitor Center · Departure from Page", place: "Page, Arizona, USA" },
  { page: "yoshino", day: 1, title: "Arrival & the Lower Slopes: Shimo Senbon", text: "Arrival & the Lower Slopes: Shimo Senbon · Kintetsu Yoshino Line from Kyoto or Osaka · Kuzu shops on Sakura no Baba, then the Shimo Senbon blossoms · The Nanakuzari corridor lit up after dark", place: "Yoshino, Japan" },
  { page: "yoshino", day: 2, title: "Kinpusen-ji & Yoshimizu Shrine: The Naka Senbon", text: "Kinpusen-ji & Yoshimizu Shrine: The Naka Senbon · Kinpusen-ji's Zao-do, second only to Todai-ji · Yoshimizu Shrine's hitome-senbon view · A hanami-themed dinner in Yoshino", place: "Yoshino, Japan" },
  { page: "yoshino", day: 3, title: "Kami Senbon & Oku Senbon: Up the Mountain by Ropeway", text: "Kami Senbon & Oku Senbon: Up the Mountain by Ropeway · The Yoshino Ropeway toward Kami Senbon · Oku Senbon and the Saigyo-an hermitage · A last look, then back to Kyoto, Osaka or Nara", place: "Yoshino, Japan" },
  { page: "chiang-mai", day: 1, title: "Arrival & the Old City's Temples", text: "Arrival & the Old City's Temples · Land at Chiang Mai International & settle into the Old City · Wat Phra Singh & Wat Chedi Luang · Chiang Mai Night Bazaar", place: "Chiang Mai, Thailand" },
  { page: "chiang-mai", day: 2, title: "Doi Suthep, a Cooking Class & Khao Soi", text: "Doi Suthep, a Cooking Class & Khao Soi · Wat Phra That Doi Suthep · Hands-on Thai cooking class · Khao soi for dinner", place: "Chiang Mai, Thailand" },
  { page: "chiang-mai", day: 3, title: "An Ethical Elephant Sanctuary", text: "An Ethical Elephant Sanctuary · Transfer into the hills & meet the herd · Walk with the elephants & a river bath · Old City wind-down & a Thai massage", place: "Chiang Mai, Thailand" },
  { page: "chiang-mai", day: 4, title: "Sky Lanterns & the Yi Peng Festival", text: "Sky Lanterns & the Yi Peng Festival · A slow morning in the Old City · Head to the ticketed festival grounds · The mass lantern release", place: "Chiang Mai, Thailand" },
  { page: "luang-prabang", day: 1, title: "Arrival & the UNESCO Old Town", text: "Arrival & the UNESCO Old Town · Arrival & check-in in the Old Town · Wat Xieng Thong & the Old Town's colonial lanes · Sunset from Mount Phousi & the night market", place: "Luang Prabang, Laos" },
  { page: "luang-prabang", day: 2, title: "Tak Bat Alms Ceremony & Kuang Si Falls", text: "Tak Bat Alms Ceremony & Kuang Si Falls · Tak Bat, the dawn alms-giving ceremony · Kuang Si Falls · Return to town & a first taste of Lao food", place: "Luang Prabang, Laos" },
  { page: "luang-prabang", day: 3, title: "Royal Palace, the Mekong & Pak Ou Caves", text: "Royal Palace, the Mekong & Pak Ou Caves · The Royal Palace Museum (Haw Kham) · Slow boat to the Pak Ou Caves · Sunset on the Mekong & a riverside dinner", place: "Luang Prabang, Laos" },
  { page: "luang-prabang", day: 4, title: "Wat Mai, Old Town Markets & Departure", text: "Wat Mai, Old Town Markets & Departure · Wat Mai Suwannaphumaham & the morning market · Last shopping on Sisavangvong Road · Transfer to Luang Prabang International Airport", place: "Luang Prabang, Laos" },
  { page: "socotra", day: 1, title: "Arrival in Hadibo & First Desert Camp", text: "Arrival in Hadibo & First Desert Camp · Fly in via Abu Dhabi & meet your guide · Hadibo's fish market & gearing up · First desert camp & a briefing under the stars", place: "Socotra Island, Yemen" },
  { page: "socotra", day: 2, title: "Qalansiyah Village & the Turquoise Waters of Detwah Lagoon", text: "Qalansiyah Village & the Turquoise Waters of Detwah Lagoon · West to Qalansiyah, the island's second town · Swimming in Detwah Lagoon · Camp on the dunes above the lagoon", place: "Socotra Island, Yemen" },
  { page: "socotra", day: 3, title: "Dixam Plateau, the Firmihin Forest & Wadi Dirhur Canyon", text: "Dixam Plateau, the Firmihin Forest & Wadi Dirhur Canyon · Onto the Dixam Plateau · Firmihin, the largest dragon's blood forest on Earth · Camp above Wadi Dirhur Canyon", place: "Socotra Island, Yemen" },
  { page: "socotra", day: 4, title: "Homhil's Rock Pools & the Dunes of Arher", text: "Homhil's Rock Pools & the Dunes of Arher · Trekking the Homhil Protected Area · The infinity pool over the Arabian Sea · Camp among the dunes of Arher", place: "Socotra Island, Yemen" },
  { page: "socotra", day: 5, title: "Endemic Wildlife, Farewell & Departure", text: "Endemic Wildlife, Farewell & Departure · A last walk & Socotra's endemic wildlife · Dragon's blood resin & the road back to Hadibo · Farewell dinner & flight out", place: "Socotra Island, Yemen" },
  { page: "sedona", day: 1, title: "Arrive & Airport Mesa Sunset", text: "Arrive & Airport Mesa Sunset · Land in Phoenix & pick up rental car · Airport Mesa vortex & overlook walk · Uptown Sedona galleries & sunset dinner", place: "Sedona, USA" },
  { page: "sedona", day: 2, title: "Cathedral Rock & Bell Rock", text: "Cathedral Rock & Bell Rock · Cathedral Rock Trail · Bell Rock & the Bell Rock Pathway · Tlaquepaque Arts & Crafts Village", place: "Sedona, USA" },
  { page: "sedona", day: 3, title: "Oak Creek Canyon & Slide Rock", text: "Oak Creek Canyon & Slide Rock · Oak Creek Canyon scenic drive (SR-89A) · Slide Rock State Park · West Fork Trail & dinner back in town", place: "Sedona, USA" },
  { page: "sedona", day: 4, title: "Boynton Canyon, Jeep Tour & Departure", text: "Boynton Canyon, Jeep Tour & Departure · Boynton Canyon vortex hike · Pink Jeep or off-road tour · Return rental car & fly out of Phoenix", place: "Sedona, USA" },
  { page: "algarve", day: 1, title: "Arrival & Albufeira's Old Town", text: "Arrival & Albufeira's Old Town · Arrival at Faro Airport & transfer to Albufeira · Check in & wander Albufeira's old town · First dinner & a cataplana", place: "Algarve, Portugal" },
  { page: "algarve", day: 2, title: "Benagil Cave & Praia da Marinha", text: "Benagil Cave & Praia da Marinha · Kayak or boat tour to Benagil Cave · Praia da Marinha · Sunset at Algar Seco & dinner in Carvoeiro", place: "Algarve, Portugal" },
  { page: "algarve", day: 3, title: "The Seven Hanging Valleys Trail & Carvoeiro", text: "The Seven Hanging Valleys Trail & Carvoeiro · Hike the Seven Hanging Valleys Trail · Wander Carvoeiro's old town · Sunset over the cliffs & dinner", place: "Algarve, Portugal" },
  { page: "algarve", day: 4, title: "Lagos & Ponta da Piedade, Then Departure", text: "Lagos & Ponta da Piedade, Then Departure · Wander Lagos' old town · Boat tour of Ponta da Piedade's cliffs & grottoes · Transfer to Faro Airport & departure", place: "Algarve, Portugal" },
  { page: "mauritius", day: 1, title: "Arrival & Le Morne Brabant", text: "Arrival & Le Morne Brabant · Land at SSR International & transfer to Le Morne · Le Morne Brabant, up close · Sunset at the foot of the mountain", place: "Mauritius" },
  { page: "mauritius", day: 2, title: "Chamarel: Seven Colored Earths & a Waterfall", text: "Chamarel: Seven Colored Earths & a Waterfall · The Seven Colored Earths · Chamarel Waterfall · Rum tasting at Rhumerie de Chamarel", place: "Mauritius" },
  { page: "mauritius", day: 3, title: "Black River Gorges National Park", text: "Black River Gorges National Park · Into Black River Gorges · Pink pigeons & a conservation story · Trou aux Cerfs at sunset", place: "Mauritius" },
  { page: "mauritius", day: 4, title: "Catamaran to Île aux Cerfs", text: "Catamaran to Île aux Cerfs · Board the catamaran · Île aux Cerfs · Sail back at golden hour", place: "Mauritius" },
  { page: "mauritius", day: 5, title: "Port Louis: Market, Waterfront & Departure", text: "Port Louis: Market, Waterfront & Departure · Port Louis Central Market · Dholl puri & a street food lunch · Caudan Waterfront & the flight home", place: "Mauritius" },
  { page: "serengeti", day: 1, title: "Arusha Arrival & the Road to the Ngorongoro Highlands", text: "Arusha Arrival & the Road to the Ngorongoro Highlands · Land at Kilimanjaro International Airport & meet your guide · Drive to Karatu & a respectful Maasai village visit · First light over the Ngorongoro Crater at sunset", place: "Serengeti, Tanzania" },
  { page: "serengeti", day: 2, title: "Ngorongoro Crater: A World Inside a Volcano", text: "Ngorongoro Crater: A World Inside a Volcano · Descend into the crater at dawn · Lake Magadi's flamingos & the open crater floor · Exit the crater & drive into the Serengeti", place: "Serengeti, Tanzania" },
  { page: "serengeti", day: 3, title: "Full-Day Serengeti Game Drives & the Big Five", text: "Full-Day Serengeti Game Drives & the Big Five · Dawn game drive: predators at their most active · Camp downtime & the Big Five, properly explained · Evening game drive: golden hour & elephant herds", place: "Serengeti, Tanzania" },
  { page: "serengeti", day: 4, title: "Hot-Air Balloon Safari & Under the Serengeti Stars", text: "Hot-Air Balloon Safari & Under the Serengeti Stars · Hot-air balloon safari at sunrise (optional) · Open-plains game drive: cheetah country · Campfire dinner & stargazing", place: "Serengeti, Tanzania" },
  { page: "serengeti", day: 5, title: "Final Game Drive, the Road Back & Departure", text: "Final Game Drive, the Road Back & Departure · Final game drive & the Big Five tally · Drive back to Arusha · Depart from Kilimanjaro International Airport", place: "Serengeti, Tanzania" },
  { page: "egypt", day: 1, title: "Arrival in Cairo", text: "Arrival in Cairo · Land at Cairo International Airport & check in · Orientation from Cairo Tower · First dinner on the Nile", place: "Cairo, Egypt" },
  { page: "egypt", day: 2, title: "Pyramids, Sphinx & the Grand Egyptian Museum", text: "Pyramids, Sphinx & the Grand Egyptian Museum · Great Pyramids of Giza & the Sphinx · Grand Egyptian Museum · Tutankhamun Galleries", place: "Cairo, Egypt" },
  { page: "egypt", day: 3, title: "Islamic Cairo & Khan el-Khalili", text: "Islamic Cairo & Khan el-Khalili · Citadel of Saladin & the Mosque of Muhammad Ali · Khan el-Khalili bazaar · Overnight sleeper train to Luxor", place: "Cairo, Egypt" },
  { page: "egypt", day: 4, title: "Luxor: Karnak & Luxor Temple", text: "Luxor: Karnak & Luxor Temple · Arrive in Luxor & Karnak Temple · Rest & the Luxor Museum · Luxor Temple after dark", place: "Cairo, Egypt" },
  { page: "egypt", day: 5, title: "Valley of the Kings & Cruise Embarkation", text: "Valley of the Kings & Cruise Embarkation · Valley of the Kings · Hatshepsut's Temple & the Colossi of Memnon · Board the Nile cruise & sail south", place: "Cairo, Egypt" },
  { page: "egypt", day: 6, title: "Nile Cruise: Edfu & Kom Ombo", text: "Nile Cruise: Edfu & Kom Ombo · Temple of Horus, Edfu · Double Temple of Kom Ombo · Felucca sail toward Aswan", place: "Cairo, Egypt" },
  { page: "egypt", day: 7, title: "Aswan: Philae Temple, the High Dam & Departure", text: "Aswan: Philae Temple, the High Dam & Departure · Philae Temple · Aswan High Dam · Nubian village visit & flight home", place: "Cairo, Egypt" },
  { page: "iguazu-falls", day: 1, title: "Arrival & the Argentine Lower Circuit", text: "Arrival & the Argentine Lower Circuit · Arrival & check-in in Puerto Iguazú · Lower Circuit, Circuito Inferior · Dinner in Puerto Iguazú town", place: "Iguazu Falls, Argentina & Brazil" },
  { page: "iguazu-falls", day: 2, title: "Devil's Throat, the Upper Circuit & the Boat Ride", text: "Devil's Throat, the Upper Circuit & the Boat Ride · The Eco-Train & Devil's Throat walkway · Upper Circuit, Circuito Superior · Gran Aventura: the boat ride under the falls", place: "Iguazu Falls, Argentina & Brazil" },
  { page: "iguazu-falls", day: 3, title: "Crossing to Brazil for the Panoramic View", text: "Crossing to Brazil for the Panoramic View · Border crossing to Brazil · The Brazilian side's panoramic walkway · Parque das Aves", place: "Iguazu Falls, Argentina & Brazil" },
  { page: "iguazu-falls", day: 4, title: "Coatis, the Triple Frontier & Departure", text: "Coatis, the Triple Frontier & Departure · Coatis of the subtropical rainforest · Hito Tres Fronteras · Departure", place: "Iguazu Falls, Argentina & Brazil" },
  { page: "zhangjiajie", day: 1, title: "Arrival in Zhangjiajie & the Gateway to the Avatar Mountains", text: "Arrival in Zhangjiajie & the Gateway to the Avatar Mountains · Fly into Zhangjiajie Hehua Airport · Settle into Wulingyuan village · First taste of Hunan's fiery cuisine", place: "Zhangjiajie, China" },
  { page: "zhangjiajie", day: 2, title: "Zhangjiajie National Forest Park: The Avatar Hallelujah Mountains", text: "Zhangjiajie National Forest Park: The Avatar Hallelujah Mountains · Ride the Bailong (Hundred Dragons) Elevator · Yuanjiajie: the real Avatar Hallelujah Mountains · Sunset over the pillars from Tianzi Mountain", place: "Zhangjiajie, China" },
  { page: "zhangjiajie", day: 3, title: "Glass Bridge Thrills & Tianmen Mountain's Heaven's Gate", text: "Glass Bridge Thrills & Tianmen Mountain's Heaven's Gate · Cross the Zhangjiajie Grand Canyon Glass Bridge · The Tianmen Mountain cable car from the city · Heaven's Gate: the mountain with a hole through it", place: "Zhangjiajie, China" },
  { page: "zhangjiajie", day: 4, title: "Furong Ancient Town's Waterfall Streets to Fenghuang", text: "Furong Ancient Town's Waterfall Streets to Fenghuang · Drive south to Furong (Hibiscus) Ancient Town · Walk the stone streets and the waterfall stairway · Continue to Fenghuang & a riverside dinner", place: "Zhangjiajie, China" },
  { page: "zhangjiajie", day: 5, title: "Fenghuang: Stilted Houses on the Tuo River & Departure", text: "Fenghuang: Stilted Houses on the Tuo River & Departure · Sunrise walk along the Tuo River · Old-town streets, Miao and Tujia craft shops · Onward travel via Jishou East", place: "Zhangjiajie, China" },
  { page: "brussels", day: 1, title: "Arrival & the Grand Place", text: "Arrival & the Grand Place · Arrival & transfer into central Brussels · The Grand Place, Town Hall & Manneken Pis · Galeries Royales Saint-Hubert & a cone of frites", place: "Brussels, Belgium" },
  { page: "brussels", day: 2, title: "Comic Strip Culture, Chocolate & the Atomium", text: "Comic Strip Culture, Chocolate & the Atomium · The Comic Strip Route & the Belgian Comic Strip Center · A Belgian chocolate-making workshop · The Atomium at sunset", place: "Brussels, Belgium" },
  { page: "brussels", day: 3, title: "Mont des Arts, the EU Quarter & Beer Culture", text: "Mont des Arts, the EU Quarter & Beer Culture · Mont des Arts & the Royal District · The European Quarter & Cinquantenaire Park · A Belgian beer tasting & farewell waffle", place: "Brussels, Belgium" },
  { page: "oslo", day: 1, title: "Arrival, the Opera House & the Waterfront", text: "Arrival, the Opera House & the Waterfront · Arrival & transfer into central Oslo · The Oslo Opera House & its walkable roof · Dinner at Aker Brygge & Tjuvholmen", place: "Oslo, Norway" },
  { page: "oslo", day: 2, title: "Akershus Fortress, Viking Gold & the Barcode District", text: "Akershus Fortress, Viking Gold & the Barcode District · Akershus Fortress · Viking-Age treasures at the Historical Museum · The Barcode district & a Bjørvika dinner", place: "Oslo, Norway" },
  { page: "oslo", day: 3, title: "Bygdøy Peninsula: Polar Ships & the Kon-Tiki Raft", text: "Bygdøy Peninsula: Polar Ships & the Kon-Tiki Raft · Ferry to Bygdøy & the Fram Museum · The Kon-Tiki Museum · Dinner & nightlife in Grünerløkka", place: "Oslo, Norway" },
  { page: "oslo", day: 4, title: "Vigeland Sculpture Park, a Fjord Island & Departure", text: "Vigeland Sculpture Park, a Fjord Island & Departure · Vigeland Sculpture Park · An Oslofjord ferry to Hovedøya · Transfer to Gardermoen Airport", place: "Oslo, Norway" },
  { page: "mont-saint-michel", day: 1, title: "Arrival & the Climb to the Abbey", text: "Arrival & the Climb to the Abbey · Train to Pontorson and the shuttle onto the Mont · Climbing the Grande Rue to the abbey gates · The illuminated abbey after dark", place: "Mont Saint-Michel, France" },
  { page: "mont-saint-michel", day: 2, title: "Inside the Abbey & Along the Ramparts", text: "Inside the Abbey & Along the Ramparts · Guided tour of the abbey: nave, cloister & La Merveille · The ramparts walk and quiet village lanes · A Norman dinner: cider, Camembert & seafood", place: "Mont Saint-Michel, France" },
  { page: "mont-saint-michel", day: 3, title: "Guided Bay Walk & the Wider Bay", text: "Guided Bay Walk & the Wider Bay · A guided walk across the bay's tidal flats · Cancale's oyster harbor, a coastal detour · High tide and departure: the classic island view", place: "Mont Saint-Michel, France" },
  { page: "singapore", day: 1, title: "Arrival & Marina Bay Icons", text: "Arrival & Marina Bay Icons · Arrival at Changi Airport & transfer into the city · Merlion Park & a walk around Marina Bay · Marina Bay Sands SkyPark observation deck at sunset", place: "Singapore" },
  { page: "singapore", day: 2, title: "Gardens by the Bay & Chinatown's Hawker Culture", text: "Gardens by the Bay & Chinatown's Hawker Culture · Cloud Forest & Flower Dome · Chinatown's Buddha Tooth Relic Temple & a hawker lunch at Maxwell Food Centre · Supertree Grove's Garden Rhapsody light show", place: "Singapore" },
  { page: "singapore", day: 3, title: "Little India & Kampong Glam, with a Night Safari", text: "Little India & Kampong Glam, with a Night Safari · Little India's Sri Veeramakaliamman Temple & Tekka Centre · Kampong Glam: Sultan Mosque & Haji Lane · Night Safari at Mandai Wildlife Reserve", place: "Singapore" },
  { page: "singapore", day: 4, title: "Sentosa Island & Departure via Jewel Changi", text: "Sentosa Island & Departure via Jewel Changi · Sentosa's beaches & the cable car crossing · Universal Studios Singapore or S.E.A. Aquarium · Jewel Changi Airport's Rain Vortex before departure", place: "Singapore" },
  { page: "istanbul", day: 1, title: "Sultanahmet & the Hagia Sophia", text: "Sultanahmet & the Hagia Sophia · Istanbul Airport transfer & check-in · The Hagia Sophia, four lives in one dome · First look at the Blue Mosque across the square", place: "Istanbul, Turkey" },
  { page: "istanbul", day: 2, title: "Blue Mosque, Topkapi Palace & the Basilica Cistern", text: "Blue Mosque, Topkapi Palace & the Basilica Cistern · Sultan Ahmed (Blue) Mosque interior · Topkapi Palace & the Imperial Treasury · The Basilica Cistern", place: "Istanbul, Turkey" },
  { page: "istanbul", day: 3, title: "Grand Bazaar, Spice Bazaar & Crossing to Asia", text: "Grand Bazaar, Spice Bazaar & Crossing to Asia · The Grand Bazaar · Spice Bazaar, then a ferry to the Asian side · Bosphorus sunset cruise back to Europe", place: "Istanbul, Turkey" },
  { page: "istanbul", day: 4, title: "Hammam, Galata Tower & Beyoğlu", text: "Hammam, Galata Tower & Beyoğlu · A traditional hammam · Galata Tower & Karaköy · İstiklal Avenue, tea & the airport transfer · Optional: Istanbul Aquarium in Florya", place: "Istanbul, Turkey" },
  { page: "morocco", day: 1, title: "Arrival in Fes & First Steps into Fes el-Bali", text: "Arrival in Fes & First Steps into Fes el-Bali · Land at Fes-Saiss Airport & transfer into the Medina · Through Bab Boujloud into the world's largest car-free urban area · First dinner in a Fes riad courtyard", place: "Fes, Chefchaouen & the Sahara, Morocco" },
  { page: "morocco", day: 2, title: "Deep in Fes el-Bali: Tanneries, Al-Qarawiyyin & the Medina Maze", text: "Deep in Fes el-Bali: Tanneries, Al-Qarawiyyin & the Medina Maze · Chouara Tannery viewing terrace · Al-Qarawiyyin, among the world's oldest universities · Chicken tagine with preserved lemon", place: "Fes, Chefchaouen & the Sahara, Morocco" },
  { page: "morocco", day: 3, title: "Middle Atlas Cedars to Chefchaouen, the Blue City", text: "Middle Atlas Cedars to Chefchaouen, the Blue City · Drive north through the Middle Atlas cedar forests · First look at Chefchaouen's blue medina · Wander the blue alleys at dusk", place: "Fes, Chefchaouen & the Sahara, Morocco" },
  { page: "morocco", day: 4, title: "A Full Day in Chefchaouen's Blue Medina", text: "A Full Day in Chefchaouen's Blue Medina · The Kasbah & its small ethnographic museum · Plaza Uta el-Hammam & the weavers' souk · Sunset at Ras el-Ma spring", place: "Fes, Chefchaouen & the Sahara, Morocco" },
  { page: "morocco", day: 5, title: "Ziz Valley, Todra Gorge & a Sunset Camel Trek into Erg Chebbi", text: "Ziz Valley, Todra Gorge & a Sunset Camel Trek into Erg Chebbi · South over the Tizi n'Talghomt pass & down into the Ziz Valley · Detour through Todra Gorge, then on to Merzouga · Sunset camel trek into the Erg Chebbi dunes", place: "Fes, Chefchaouen & the Sahara, Morocco" },
  { page: "morocco", day: 6, title: "Desert Camp, Sunrise Over the Dunes & the Return Drive", text: "Desert Camp, Sunrise Over the Dunes & the Return Drive · Climb a dune for sunrise, mint tea at camp · Camel out, then the drive back north · Farewell dinner back in Fes", place: "Fes, Chefchaouen & the Sahara, Morocco" },
  { page: "machu-picchu", day: 1, title: "Cusco Arrival & Onward to the Sacred Valley", text: "Cusco Arrival & Onward to the Sacred Valley · Fly into Cusco, then keep moving · Moray's concentric terraces · Salineras de Maras at golden hour", place: "Machu Picchu, Peru" },
  { page: "machu-picchu", day: 2, title: "Pisac & Ollantaytambo: Deeper Into the Sacred Valley", text: "Pisac & Ollantaytambo: Deeper Into the Sacred Valley · Pisac's terraces and hilltop ceremonial center · Pisac's market, down in the town · Ollantaytambo's fortress and living Inca streets", place: "Machu Picchu, Peru" },
  { page: "machu-picchu", day: 3, title: "The Train to Aguas Calientes & Machu Picchu Pueblo", text: "The Train to Aguas Calientes & Machu Picchu Pueblo · Board the train at Ollantaytambo station · Settle into Aguas Calientes · Hot springs, dinner, and an early night", place: "Machu Picchu, Peru" },
  { page: "machu-picchu", day: 4, title: "Machu Picchu at Sunrise: the Citadel Itself", text: "Machu Picchu at Sunrise: the Citadel Itself · The switchback bus and a sunrise entry · The Temple of the Sun & the Intihuatana stone · The terraces, and an optional climb higher", place: "Machu Picchu, Peru" },
  { page: "machu-picchu", day: 5, title: "Return Through the Valley & Departure", text: "Return Through the Valley & Departure · Train back to Ollantaytambo or Cusco · A last Peruvian lunch: lomo saltado · Airport transfer & departure", place: "Machu Picchu, Peru" },
  { page: "nepal", day: 1, title: "Arrival in Kathmandu & Durbar Square", text: "Arrival in Kathmandu & Durbar Square · Land in Kathmandu and settle into Thamel · Kathmandu Durbar Square's temples and palaces · First dal bhat in Thamel", place: "Nepal" },
  { page: "nepal", day: 2, title: "Boudhanath Stupa & Swayambhunath", text: "Boudhanath Stupa & Swayambhunath · Boudhanath, one of the world's largest stupas · Swayambhunath, the \"Monkey Temple\" · Momos back in Thamel", place: "Nepal" },
  { page: "nepal", day: 3, title: "Pashupatinath Temple & the Flight to Pokhara", text: "Pashupatinath Temple & the Flight to Pokhara · Pashupatinath, on the Bagmati River · The short flight (or tourist bus) to Pokhara · First sight of the Annapurnas over Phewa Lake", place: "Nepal" },
  { page: "nepal", day: 4, title: "Pokhara Morning & Onto the Trail", text: "Pokhara Morning & Onto the Trail · Phewa Lake and the World Peace Pagoda · Drive to Nayapul and the first climb · First teahouse night in Ghorepani", place: "Nepal" },
  { page: "nepal", day: 5, title: "Sunrise from Poon Hill & Down to Ghandruk", text: "Sunrise from Poon Hill & Down to Ghandruk · The pre-dawn push to Poon Hill · Descending through forest to Ghandruk · Prayer flags and a Gurung dinner in Ghandruk", place: "Nepal" },
  { page: "nepal", day: 6, title: "Back to Pokhara & Onward from Kathmandu", text: "Back to Pokhara & Onward from Kathmandu · The last descent to the trailhead · Back to Pokhara, then on to Kathmandu · Last-night shopping and a farewell dinner in Thamel", place: "Nepal" },
  { page: "albania", day: 1, title: "Tirana Arrival & Krujë's Castle and Bazaar", text: "Tirana Arrival & Krujë's Castle and Bazaar · Land at Tirana International Airport & pick up the rental car · Skanderbeg Castle & Museum in Krujë · Browsing the Old Bazaar & a first Albanian dinner", place: "Krujë, the Blue Eye & the Albanian Alps" },
  { page: "albania", day: 2, title: "North to the Accursed Mountains via the Komani Lake Ferry", text: "North to the Accursed Mountains via the Komani Lake Ferry · Drive to Koman & board the Lake Komani ferry · Fierzë to Valbonë by shared 4x4 or furgon · Settle into a Valbonë guesthouse", place: "Krujë, the Blue Eye & the Albanian Alps" },
  { page: "albania", day: 3, title: "The Valbona-Theth Trek Over Qafa e Valbonës", text: "The Valbona-Theth Trek Over Qafa e Valbonës · Climb to Qafa e Valbonës, the Valbona Pass · Descend into the Theth valley · Guesthouse dinner in Theth", place: "Krujë, the Blue Eye & the Albanian Alps" },
  { page: "albania", day: 4, title: "The Long Transfer South: Theth to Gjirokastër", text: "The Long Transfer South: Theth to Gjirokastër · Furgon from Theth back to Shkodër · On to Tirana, then south toward Gjirokastër · Arrive in Gjirokastër, dinner over the old town", place: "Krujë, the Blue Eye & the Albanian Alps" },
  { page: "albania", day: 5, title: "Syri i Kaltër & Gjirokastër's Ottoman Old Town", text: "Syri i Kaltër & Gjirokastër's Ottoman Old Town · Syri i Kaltër, the Blue Eye spring · Wander Gjirokastër's UNESCO old town · Gjirokastër Castle at golden hour", place: "Krujë, the Blue Eye & the Albanian Alps" },
  { page: "albania", day: 6, title: "Llogara Pass & Palasë Beach on the Riviera", text: "Llogara Pass & Palasë Beach on the Riviera · Drive over Llogara Pass to the coast · Palasë Beach on the Albanian Riviera · Drive back to Tirana & return the rental car", place: "Krujë, the Blue Eye & the Albanian Alps" },
  { page: "berlin", day: 1, title: "Arrival, the Brandenburg Gate & Gendarmenmarkt", text: "Arrival, the Brandenburg Gate & Gendarmenmarkt · Arrival at BER & the Airport Express into Mitte · The Brandenburg Gate & the Reichstag dome · Gendarmenmarkt WeihnachtsZauber", place: "Berlin, Germany" },
  { page: "berlin", day: 2, title: "The Wall, Kreuzberg & the Lucia Market", text: "The Wall, Kreuzberg & the Lucia Market · Berlin Wall Memorial at Bernauer Straße · East Side Gallery, Oberbaumbrücke & Kreuzberg · Lucia Christmas Market at the Kulturbrauerei", place: "Berlin, Germany" },
  { page: "berlin", day: 3, title: "Museum Island, Charlottenburg & Alexanderplatz", text: "Museum Island, Charlottenburg & Alexanderplatz · Museum Island: the Neues Museum & Altes Museum · Charlottenburg Palace Christmas market · Rotes Rathaus market & the Fernsehturm", place: "Berlin, Germany" },
  { page: "berlin", day: 4, title: "Potsdam & Departure", text: "Potsdam & Departure · Train to Potsdam & Sanssouci Palace and Park · Potsdam's Brandenburg Gate, Dutch Quarter & Christmas market · Return to Berlin & transfer to BER", place: "Berlin, Germany" },
  { page: "chongqing", day: 1, title: "Arrival, Jiefangbei & Hongyadong", text: "Arrival, Jiefangbei & Hongyadong · Arrival at Jiangbei Airport & the metro into Yuzhong · Jiefangbei & the Liberation Monument · Hongyadong at dusk & your first hotpot", place: "Chongqing, China" },
  { page: "chongqing", day: 2, title: "Ciqikou, Liziba & the Rivers", text: "Ciqikou, Liziba & the Rivers · Ciqikou Ancient Town · Liziba Station & Chaotianmen · Yangtze River Cableway at night", place: "Chongqing, China" },
  { page: "chongqing", day: 3, title: "Dazu Rock Carvings Day Trip", text: "Dazu Rock Carvings Day Trip · Train to Dazu & Baodingshan Carvings · Beishan Rock Carvings · Back to the city & xiaomian for dinner", place: "Chongqing, China" },
  { page: "chongqing", day: 4, title: "Shibati, Museum & Departure", text: "Shibati, Museum & Departure · The Great Hall of the People & Three Gorges Museum · Mountain City Trail & Shibati · Chaotianmen at night & transfer to the airport", place: "Chongqing, China" },
  { page: "vienna", day: 1, title: "Arrival, Stephansdom & Rathausplatz", text: "Arrival, Stephansdom & Rathausplatz · Arrival at Vienna Airport & into the centre · Stephansdom, the Graben & Kärntner Straße · Rathausplatz Christkindlmarkt & your first punch", place: "Vienna, Austria" },
  { page: "vienna", day: 2, title: "Hofburg, Coffeehouses & Spittelberg", text: "Hofburg, Coffeehouses & Spittelberg · Hofburg: Sisi Museum & Imperial Apartments · Coffeehouse culture: Demel & Café Sacher · Spittelberg Christmas market", place: "Vienna, Austria" },
  { page: "vienna", day: 3, title: "Schönbrunn, Naschmarkt & the Opera", text: "Schönbrunn, Naschmarkt & the Opera · Schönbrunn Palace & the Gloriette · Schönbrunn Christmas market & the Naschmarkt · State Opera on a standing ticket", place: "Vienna, Austria" },
  { page: "vienna", day: 4, title: "Belvedere, the Ring & Departure", text: "Belvedere, the Ring & Departure · Upper Belvedere & Klimt's The Kiss · Karlskirche & the Ringstrasse by tram · Riesenrad & the transfer to the airport", place: "Vienna, Austria" },
  { page: "nuremberg", day: 1, title: "Arrival, Frauenkirche & the Christkindlesmarkt", text: "Arrival, Frauenkirche & the Christkindlesmarkt · Arrival at Nuremberg Airport & into the old town · The Hauptmarkt & the Frauenkirche · Christkindlesmarkt: Rostbratwurst, Lebkuchen & Feuerzangenbowle", place: "Nuremberg, Germany" },
  { page: "nuremberg", day: 2, title: "Kaiserburg, Dürer's House & a Franconian Dinner", text: "Kaiserburg, Dürer's House & a Franconian Dinner · Kaiserburg & the Sinwell Tower · Albrecht-Dürer-Haus & the Handwerkerhof · Red beer, rock-cut cellars & a Franconian dinner", place: "Nuremberg, Germany" },
  { page: "nuremberg", day: 3, title: "Rally Grounds, Toy Museum & the Market Again", text: "Rally Grounds, Toy Museum & the Market Again · Documentation Center Nazi Party Rally Grounds · The Toy Museum (Spielzeugmuseum) · Back at the market: Sister Cities & Kinderweihnacht", place: "Nuremberg, Germany" },
  { page: "nuremberg", day: 4, title: "Bamberg Day Trip & Departure", text: "Bamberg Day Trip & Departure · Train to Bamberg & the Cathedral Hill · Rauchbier at Schlenkerla & the Old Town Hall · Back to Nuremberg & the U2 to the airport", place: "Nuremberg, Germany" },
  { page: "dresden", day: 1, title: "Arrival, the Striezelmarkt & the Frauenkirche", text: "Arrival, the Striezelmarkt & the Frauenkirche · Arrival at Dresden Airport & the S2 into the centre · Altmarkt, the Striezelmarkt & Dresden stollen · The Frauenkirche & the Neumarkt after dark", place: "Dresden, Germany" },
  { page: "dresden", day: 2, title: "Zwinger, Green Vault & Brühl's Terrace", text: "Zwinger, Green Vault & Brühl's Terrace · The Zwinger, the Old Masters & the Semperoper · The Fürstenzug & the Historic Green Vault · Brühl's Terrace & the medieval market in the Stallhof", place: "Dresden, Germany" },
  { page: "dresden", day: 3, title: "Neustadt, the Elbe & Augustusmarkt", text: "Neustadt, the Elbe & Augustusmarkt · Kunsthofpassage & Pfunds Molkerei · The Elbe promenade, Canaletto view & Loschwitz · Augustusmarkt on the Hauptstraße", place: "Dresden, Germany" },
  { page: "dresden", day: 4, title: "Saxon Switzerland & Departure", text: "Saxon Switzerland & Departure · S1 to Kurort Rathen & the ferry · The Bastei Bridge & the walk down · Back to Dresden & the airport", place: "Dresden, Germany" },
  { page: "rome", day: 1, title: "Arrival, the Pantheon & the Trevi Fountain", text: "Arrival, the Pantheon & the Trevi Fountain · Arrival at Fiumicino & the Leonardo Express to Termini · The Pantheon & Piazza Navona · Trevi Fountain, the Spanish Steps & a first carbonara", place: "Rome, Italy" },
  { page: "rome", day: 2, title: "Ancient Rome: the Colosseum, the Forum & the Capitoline", text: "Ancient Rome: the Colosseum, the Forum & the Capitoline · The Colosseum · The Roman Forum & Palatine Hill · Capitoline Hill & dinner in Monti", place: "Rome, Italy" },
  { page: "rome", day: 3, title: "The Vatican & Trastevere", text: "The Vatican & Trastevere · The Vatican Museums & the Sistine Chapel · St. Peter's Basilica & the dome · Trastevere: Santa Maria & dinner", place: "Rome, Italy" },
  { page: "rome", day: 4, title: "Ostia Antica, the Aventine & Departure", text: "Ostia Antica, the Aventine & Departure · Ostia Antica, ancient Rome's port · The Aventine Keyhole & the Orange Garden · Transfer to Fiumicino", place: "Rome, Italy" },
  { page: "mardin", day: 1, title: "Arrival & Cumhuriyet Caddesi", text: "Arrival & Cumhuriyet Caddesi · Arrival at Mardin Airport & the ride up to the old town · Cumhuriyet Caddesi & the old town lanes · Terrace dinner & the plain at dusk", place: "Mardin, Turkey" },
  { page: "mardin", day: 2, title: "Medreses, a Monastery & the Great Mosque", text: "Medreses, a Monastery & the Great Mosque · Zinciriye & Kasımiye Medreses · Deyrulzafaran (Saffron) Monastery · Ulu Camii & dinner", place: "Mardin, Turkey" },
  { page: "mardin", day: 3, title: "Dara, Mor Gabriel & Midyat", text: "Dara, Mor Gabriel & Midyat · Dara, the ancient frontier city · Lunch in Midyat & Mor Gabriel Monastery · Midyat old town & Syriac wine", place: "Mardin, Turkey" },
  { page: "mardin", day: 4, title: "Bazaar, Soap, Wine & Departure", text: "Bazaar, Soap, Wine & Departure · The Mardin Museum · Bazaar, soap, almonds & Syriac wine · Transfer to Mardin Airport", place: "Mardin, Turkey" },
  { page: "borovets", day: 1, title: "Arrival, Transfer & First Look at the Resort", text: "Arrival, Transfer & First Look at the Resort · Arrival at Sofia Airport & the transfer to Borovets · Checking in & the resort centre · A mehana dinner & an early night", place: "Borovets, Bulgaria" },
  { page: "borovets", day: 2, title: "The Ski Day: Pistes, the Cabin Lift & Floodlights", text: "The Ski Day: Pistes, the Cabin Lift & Floodlights · Hire, a lesson & the beginner slope · The Yastrebets cabin lift & the Markudjik area · Floodlit slopes, après-ski & dinner", place: "Borovets, Bulgaria" },
  { page: "borovets", day: 3, title: "Samokov & Rila Monastery", text: "Samokov & Rila Monastery · Samokov: the old town & the Bayrakli Mosque · Rila Monastery · Back in Borovets: spa, snowshoes or a sleigh ride", place: "Borovets, Bulgaria" },
  { page: "borovets", day: 4, title: "Transfer to Sofia, Alexander Nevsky & Departure", text: "Transfer to Sofia, Alexander Nevsky & Departure · The transfer from Borovets to Sofia · Alexander Nevsky Cathedral & the crypt · Vitosha Boulevard & the metro to the airport", place: "Borovets, Bulgaria" },
  { page: "beijing", day: 1, title: "Arrival, the Hutongs & Peking Duck", text: "Arrival, the Hutongs & Peking Duck · Arrival & the Airport Express · Nanluoguxiang, the Hutongs & the Drum Tower · Peking duck dinner", place: "Beijing, China" },
  { page: "beijing", day: 2, title: "Tiananmen, the Forbidden City & Jingshan Park", text: "Tiananmen, the Forbidden City & Jingshan Park · Tiananmen Square · The Forbidden City · Jingshan Park at sunset", place: "Beijing, China" },
  { page: "beijing", day: 3, title: "The Great Wall at Mutianyu", text: "The Great Wall at Mutianyu · Getting to Mutianyu (or Jinshanling) · Walking the wall & the toboggan · Wangfujing & a simple dinner", place: "Beijing, China" },
  { page: "beijing", day: 4, title: "The Temple of Heaven, the Lama Temple & Departure", text: "The Temple of Heaven, the Lama Temple & Departure · The Temple of Heaven & its park · The Lama Temple (or the 798 Art District) · Transfer to the airport", place: "Beijing, China" },
  { page: "curacao", day: 1, title: "Arrival, Punda & the Queen Emma Bridge", text: "Arrival, Punda & the Queen Emma Bridge · Arrival at Curaçao International Airport (CUR) · Punda, the Handelskade & the floating market · Queen Emma Bridge, Otrobanda & Rif Fort", place: "Curaçao, Caribbean" },
  { page: "curacao", day: 2, title: "The West Coast: Grote Knip, Lagun & Westpunt", text: "The West Coast: Grote Knip, Lagun & Westpunt · Pick up the car & Grote Knip (Kenepa Grandi) · Playa Lagun & snorkelling with turtles · Westpunt, Playa Forti & sunset", place: "Curaçao, Caribbean" },
  { page: "curacao", day: 3, title: "Christoffel Park, the Distillery & Pietermaai", text: "Christoffel Park, the Distillery & Pietermaai · Christoffel National Park & Mount Christoffel · Landhuis Chobolobo, home of Curaçao liqueur · Pietermaai, a restored colonial district", place: "Curaçao, Caribbean" },
  { page: "curacao", day: 4, title: "Tugboat Beach, Jan Thiel & Departure", text: "Tugboat Beach, Jan Thiel & Departure · Tugboat Beach, a shallow wreck · Jan Thiel Beach or Mambo Beach · Return the car & fly home", place: "Curaçao, Caribbean" },
  { page: "sharm-el-sheikh", day: 1, title: "Arrival, Naama Bay & the Promenade", text: "Arrival, Naama Bay & the Promenade · Arrival at Sharm el-Sheikh Airport & transfer to Naama Bay · Naama Bay beach & a first swim · The Naama Bay promenade after dark", place: "Sharm el-Sheikh, Egypt" },
  { page: "sharm-el-sheikh", day: 2, title: "Ras Mohammed National Park & Ras Um Sid", text: "Ras Mohammed National Park & Ras Um Sid · Ras Mohammed: the park & the Mangrove Channel · Snorkelling the Ras Mohammed reefs · Sunset at Ras Um Sid", place: "Sharm el-Sheikh, Egypt" },
  { page: "sharm-el-sheikh", day: 3, title: "The Straits of Tiran by Boat & the Old Market", text: "The Straits of Tiran by Boat & the Old Market · Boat trip to the Straits of Tiran · Gordon Reef, the Loullia wreck & Tiran snorkelling · The Old Market in Sharm el-Maya", place: "Sharm el-Sheikh, Egypt" },
  { page: "sharm-el-sheikh", day: 4, title: "House Reef, Sharm el-Maya & Departure", text: "House Reef, Sharm el-Maya & Departure · A morning on the Naama Bay house reef · Sharm el-Maya Bay & Al Sahaba Mosque · Transfer to Sharm el-Sheikh Airport", place: "Sharm el-Sheikh, Egypt" },
  { page: "san-juan", day: 1, title: "Arrival & Old San Juan on Foot", text: "Arrival & Old San Juan on Foot · Arrival at Luis Muñoz Marín (SJU) & the transfer · Plaza de Armas, the cathedral & the blue cobblestones · Paseo de la Princesa & sunset on the sea wall", place: "San Juan, Puerto Rico" },
  { page: "san-juan", day: 2, title: "The Forts of Old San Juan & a Rum Evening", text: "The Forts of Old San Juan & a Rum Evening · Castillo San Felipe del Morro · Castillo San Cristóbal & Calle Fortaleza · Casa Bacardí by ferry, then mofongo", place: "San Juan, Puerto Rico" },
  { page: "san-juan", day: 3, title: "El Yunque Rainforest & Luquillo Beach", text: "El Yunque Rainforest & Luquillo Beach · El Portal, PR-191 & La Coca Falls · Luquillo Beach (Balneario La Monserrate) · The Luquillo kiosks & the drive back", place: "San Juan, Puerto Rico" },
  { page: "san-juan", day: 4, title: "Condado, Ocean Park, Santurce & Departure", text: "Condado, Ocean Park, Santurce & Departure · Ocean Park & Condado beaches · Santurce street art on Calle Cerra · Departure from SJU (and the bio bay option)", place: "San Juan, Puerto Rico" },
  { page: "alicante", day: 1, title: "Arrival, Postiguet Beach & the Explanada", text: "Arrival, Postiguet Beach & the Explanada · Arrival at Alicante-Elche Airport & the C-6 bus · Postiguet Beach under the castle · The Explanada de España & the marina", place: "Alicante, Spain" },
  { page: "alicante", day: 2, title: "Central Market, Santa Bárbara Castle & Santa Cruz", text: "Central Market, Santa Bárbara Castle & Santa Cruz · The Central Market · Santa Bárbara Castle · Santa Cruz & tapas in the old town", place: "Alicante, Spain" },
  { page: "alicante", day: 3, title: "Tabarca Island, the Walled Marine Reserve", text: "Tabarca Island, the Walled Marine Reserve · The ferry from Alicante to Tabarca · The walled village & a caldero lunch · Coves, the marine reserve & the boat home", place: "Alicante, Spain" },
  { page: "alicante", day: 4, title: "The Elche Palm Grove & Departure", text: "The Elche Palm Grove & Departure · Train to Elche & the Palmeral · Huerto del Cura & central Elche · Transfer to Alicante-Elche Airport", place: "Alicante, Spain" },
  { page: "saranda", day: 1, title: "Arrival & the Sarandë Waterfront", text: "Arrival & the Sarandë Waterfront · Arrival: Tirana or Corfu to Sarandë · Check-in & the Ancient Synagogue · Sunset on the Promenade & a First Dinner", place: "Sarandë, Albania" },
  { page: "saranda", day: 2, title: "Butrint & the Ksamil Beaches", text: "Butrint & the Ksamil Beaches · Butrint National Park · Ksamil Beaches & the Islets · Back to Sarandë: Harbour Dinner", place: "Sarandë, Albania" },
  { page: "saranda", day: 3, title: "The Blue Eye, Gjirokastër & Lëkurësi Castle", text: "The Blue Eye, Gjirokastër & Lëkurësi Castle · The Blue Eye (Syri i Kaltër) · Gjirokastër, the Stone City (Optional) · Lëkurësi Castle at Sunset", place: "Sarandë, Albania" },
  { page: "saranda", day: 4, title: "A Quiet Beach Morning & Departure", text: "A Quiet Beach Morning & Departure · A Quiet Morning at Gjiri i Hartës · Harbour Lunch & Last Souvenirs · Transfer to Tirana Airport or the Corfu Ferry", place: "Sarandë, Albania" },
  { page: "gran-canaria", day: 1, title: "Arrival & Las Canteras Beach", text: "Arrival & Las Canteras Beach · Arrival at Gran Canaria Airport & the bus to Las Palmas · Las Canteras: the city beach & its natural reef · Sunset on the promenade & tapas", place: "Gran Canaria, Spain" },
  { page: "gran-canaria", day: 2, title: "Old Las Palmas: Vegueta, Triana & Santa Catalina", text: "Old Las Palmas: Vegueta, Triana & Santa Catalina · Mercado de Vegueta & Casa de Colón · Santa Ana Cathedral & the Triana shopping street · Parque Santa Catalina & the port quarter", place: "Gran Canaria, Spain" },
  { page: "gran-canaria", day: 3, title: "The Mountains: Teror, Roque Nublo & Tejeda", text: "The Mountains: Teror, Roque Nublo & Tejeda · Teror & its Sunday market · Roque Nublo (reservation required) · Tejeda village & the drive back", place: "Gran Canaria, Spain" },
  { page: "gran-canaria", day: 4, title: "Maspalomas Dunes, Puerto de Mogán & Departure", text: "Maspalomas Dunes, Puerto de Mogán & Departure · Maspalomas Dunes, the lighthouse & Playa del Inglés · Puerto de Mogán · Bus to the airport", place: "Gran Canaria, Spain" },
  { page: "dubai", day: 1, title: "Arrival, Downtown & the Burj Khalifa", text: "Arrival, Downtown & the Burj Khalifa · Arrival at Dubai International & the Metro Downtown · The Dubai Mall & the Burj Khalifa At the Top · The Dubai Fountain & dinner at the mall", place: "Dubai, United Arab Emirates" },
  { page: "dubai", day: 2, title: "Old Dubai: Al Fahidi, the Creek & the Souks", text: "Old Dubai: Al Fahidi, the Creek & the Souks · Al Fahidi Historical Neighbourhood · An abra across the creek, then the Gold & Spice Souks · Al Seef waterfront & dinner by the creek", place: "Dubai, United Arab Emirates" },
  { page: "dubai", day: 3, title: "Jumeirah, Burj Al Arab & a Desert Safari", text: "Jumeirah, Burj Al Arab & a Desert Safari · Jumeirah Mosque & Kite Beach · Desert safari: dune bashing & sunset · The desert camp: barbecue dinner & show", place: "Dubai, United Arab Emirates" },
  { page: "dubai", day: 4, title: "Marina, Palm Jumeirah & Departure", text: "Marina, Palm Jumeirah & Departure · Dubai Marina Walk & JBR beach · Palm Jumeirah by monorail: Atlantis & The Pointe · The Metro to Dubai International", place: "Dubai, United Arab Emirates" },
  { page: "malaga", day: 1, title: "Arrival, Calle Larios & First Tapas", text: "Arrival, Calle Larios & First Tapas · Arrival at Málaga Airport & the C1 Train · Calle Larios & Plaza de la Constitución · Tapas Crawl & the Christmas Lights", place: "Málaga, Spain" },
  { page: "malaga", day: 2, title: "The Alcazaba, Gibralfaro & the Cathedral", text: "The Alcazaba, Gibralfaro & the Cathedral · The Roman Theatre & the Alcazaba · Gibralfaro Castle & the Views · The Cathedral (La Manquita) & Tapas", place: "Málaga, Spain" },
  { page: "malaga", day: 3, title: "Picasso, the Port & Sardines", text: "Picasso, the Port & Sardines · The Picasso Museum · Centre Pompidou at El Cubo & Muelle Uno · Espetos de Sardinas at La Malagueta", place: "Málaga, Spain" },
  { page: "malaga", day: 4, title: "Caminito del Rey & Departure", text: "Caminito del Rey & Departure · Train to El Chorro · Walking the Caminito del Rey · Back to Málaga & the Airport", place: "Málaga, Spain" },
  { page: "budva", day: 1, title: "Arrival, the Old Town & the Citadel", text: "Arrival, the Old Town & the Citadel · Arrival at Tivat or Podgorica & the transfer to Budva · Old Town (Stari Grad) walls & the Citadel · The seafront promenade & a first fish dinner", place: "Budva, Montenegro" },
  { page: "budva", day: 2, title: "Beach Day: Mogren, Slovenska & Sveti Nikola", text: "Beach Day: Mogren, Slovenska & Sveti Nikola · Mogren beach · Slovenska Plaža & a boat to Sveti Nikola · Jaz Beach & the Przno coves", place: "Budva, Montenegro" },
  { page: "budva", day: 3, title: "Sveti Stefan & Petrovac", text: "Sveti Stefan & Petrovac · The Sveti Stefan viewpoint · Petrovac · Dinner in Budva: fish, pršut & a glass of Vranac", place: "Budva, Montenegro" },
  { page: "budva", day: 4, title: "Lovćen, Njeguši & Departure", text: "Lovćen, Njeguši & Departure · Lovćen National Park & the Njegoš Mausoleum · Njeguši village: pršut, cheese & the hairpins · Departure via Tivat or Podgorica", place: "Budva, Montenegro" },
  { page: "luxembourg", day: 1, title: "Arrival, Place d'Armes & the Wantermaart", text: "Arrival, Place d'Armes & the Wantermaart · Arrival at Findel & the tram into town · Place d'Armes & the Lëtzebuerger Chrëschtmaart · The Wantermaart, the Ferris wheel & the Pétrusse view", place: "Luxembourg City, Luxembourg" },
  { page: "luxembourg", day: 2, title: "The Old Quarter & its Fortifications", text: "The Old Quarter & its Fortifications · Chemin de la Corniche & the Bock Casemates · The Grund & the Pfaffenthal lift · Notre-Dame Cathedral & dinner in the old town", place: "Luxembourg City, Luxembourg" },
  { page: "luxembourg", day: 3, title: "Museums, Kirchberg & the Palace", text: "Museums, Kirchberg & the Palace · Mudam & the Philharmonie on Kirchberg · The City Museum & the Grand Ducal Palace · Place Guillaume II & the Niklosmaart", place: "Luxembourg City, Luxembourg" },
  { page: "luxembourg", day: 4, title: "Vianden Castle & Departure", text: "Vianden Castle & Departure · To Vianden by train & bus 570 · Vianden Castle · Return & departure from Findel", place: "Luxembourg City, Luxembourg" },
  { page: "dhermi", day: 1, title: "Arrival, the Llogara Pass & Settling into Dhërmi", text: "Arrival, the Llogara Pass & Settling into Dhërmi · Arrival at Tirana Airport & the Rinas Express · Bus south & the Llogara Pass viewpoint · Settling into Dhërmi village", place: "Dhërmi & Palasë, Albania" },
  { page: "dhermi", day: 2, title: "Dhërmi: the Old Village, the Beach & Drymades", text: "Dhërmi: the Old Village, the Beach & Drymades · The old village & Panagia monastery church · Dhërmi main beach & sunbed prices · Drymades & a taverna dinner", place: "Dhërmi & Palasë, Albania" },
  { page: "dhermi", day: 3, title: "Gjipe Canyon, Jale & Palasë", text: "Gjipe Canyon, Jale & Palasë · Gjipe Canyon & beach · Jale beach · Palasë beach at sunset", place: "Dhërmi & Palasë, Albania" },
  { page: "dhermi", day: 4, title: "Porto Palermo, Himarë & the Road North", text: "Porto Palermo, Himarë & the Road North · Porto Palermo castle · Himarë town & lunch · The road north over Llogara to Tirana", place: "Dhërmi & Palasë, Albania" },
  { page: "mostar", day: 1, title: "Arrival via Sarajevo & the Old Bridge at Dusk", text: "Arrival via Sarajevo & the Old Bridge at Dusk · Arrival at Sarajevo Airport & the transfer to town · The Neretva train or bus to Mostar · Check-in & the Old Bridge at dusk", place: "Mostar, Bosnia and Herzegovina" },
  { page: "mostar", day: 2, title: "The Old Town: Bridge, Bazaar & Mosque", text: "The Old Town: Bridge, Bazaar & Mosque · The Old Bridge & the bridge divers · Kujundžiluk, Koski Mehmed Pasha Mosque & an Ottoman house · The Crooked Bridge & ćevapi by the river", place: "Mostar, Bosnia and Herzegovina" },
  { page: "mostar", day: 3, title: "Kravica Waterfalls, Počitelj & Blagaj", text: "Kravica Waterfalls, Počitelj & Blagaj · Kravica Waterfalls · Počitelj, the Ottoman fortress village · Blagaj Tekke at the source of the Buna", place: "Mostar, Bosnia and Herzegovina" },
  { page: "mostar", day: 4, title: "Karađoz-bey, the Partisan Cemetery & Departure", text: "Karađoz-bey, the Partisan Cemetery & Departure · Karađoz-bey Mosque · The Partisan Memorial Cemetery & a last ćevapi lunch · Departing by train or bus", place: "Mostar, Bosnia and Herzegovina" },
  { page: "livigno", day: 1, title: "Arrival, the Livigno Express & Duty-Free Shops", text: "Arrival, the Livigno Express & Duty-Free Shops · Malpensa Airport & the Livigno Express · Village walk & duty-free shopping · Dinner in the village & a night walk", place: "Livigno, Italy" },
  { page: "livigno", day: 2, title: "Mottolino: Pass, Pistes & the Spa", text: "Mottolino: Pass, Pistes & the Spa · Mottolino: lift pass & first runs · Monte Sponda & a mountain lunch · Aquagranda spa & a quiet night", place: "Livigno, Italy" },
  { page: "livigno", day: 3, title: "Carosello 3000 & the High Runs", text: "Carosello 3000 & the High Runs · Carosello 3000: the high runs · Costaccia & the run back to the village · Church square, dinner & a rest day plan", place: "Livigno, Italy" },
  { page: "livigno", day: 4, title: "Snowshoes, Trepalle & Heading Home", text: "Snowshoes, Trepalle & Heading Home · Cross-country or snowshoes on the valley floor · Trepalle & Passo Eira · Last duty-free stop & the road out", place: "Livigno, Italy" },
  { page: "schladming", day: 1, title: "Arrival, Schladming & the Planai Base", text: "Arrival, Schladming & the Planai Base · Salzburg Airport, the bus & the train to Schladming · The Planai base, hire & your lift pass · Schladming centre & a Gasthaus dinner", place: "Schladming, Austria" },
  { page: "schladming", day: 2, title: "Ski Day: Planai, Hochwurzen & the Nightrace", text: "Ski Day: Planai, Hochwurzen & the Nightrace · The Planai gondola & the first runs · Hochwurzen & a pedestrian option · The Nightrace (late January) or night skiing & tobogganing", place: "Schladming, Austria" },
  { page: "schladming", day: 3, title: "The Dachstein Glacier & Ramsau", text: "The Dachstein Glacier & Ramsau · The glacier cable car, Sky Walk & Ice Palace · Cross-country skiing on the Ramsau plateau · Dachsteinbad, a floodlit loop & dinner in Ramsau", place: "Schladming, Austria" },
  { page: "schladming", day: 4, title: "Hauser Kaibling & Departure", text: "Hauser Kaibling & Departure · Hauser Kaibling from Haus im Ennstal · A mountain-hut lunch & the last runs · The train to Salzburg & the airport", place: "Schladming, Austria" },
  { page: "bardenas-reales", day: 1, title: "Arrival, Tudela Old Town & the Ebro", text: "Arrival, Tudela Old Town & the Ebro · Zaragoza Airport & car hire · Tudela Cathedral & the old town · Dinner by the Ebro: Tudela vegetables", place: "Bardenas Reales, Spain" },
  { page: "bardenas-reales", day: 2, title: "The Bardena Blanca: Castildetierra & Pisquerra", text: "The Bardena Blanca: Castildetierra & Pisquerra · Visitor Centre & the Aguilares viewpoint · The Bardena Blanca circuit & Castildetierra · Pisquerra at golden hour", place: "Bardenas Reales, Spain" },
  { page: "bardenas-reales", day: 3, title: "Cortinillas, the Bardena Negra & Olite", text: "Cortinillas, the Bardena Negra & Olite · Cabezo de las Cortinillas · The Bardena Negra with a guide or e-bike · Olite old town after dark", place: "Bardenas Reales, Spain" },
  { page: "bardenas-reales", day: 4, title: "Ujué, the Royal Palace of Olite & the Drive Out", text: "Ujué, the Royal Palace of Olite & the Drive Out · Ujué and its fortress church · The Royal Palace of Olite · Drive to Zaragoza & return the car", place: "Bardenas Reales, Spain" },
  { page: "formentera", day: 1, title: "Arrival: Ibiza, the Ferry & Sant Francesc", text: "Arrival: Ibiza, the Ferry & Sant Francesc · Ibiza Airport, the Bus to the Port & the Ferry · La Savina: Hiring a Bike or Scooter · Sant Francesc & a First Dinner", place: "Formentera, Spain" },
  { page: "formentera", day: 2, title: "Ses Illetes, Llevant & Cala Saona Sunset", text: "Ses Illetes, Llevant & Cala Saona Sunset · Ses Illetes Beach · Llevant Beach & the Trucadors Spit · Cala Saona & the Sunset", place: "Formentera, Spain" },
  { page: "formentera", day: 3, title: "Migjorn, Es Caló & Es Pujols", text: "Migjorn, Es Caló & Es Pujols · Platja de Migjorn · Es Caló de Sant Agustí · Es Pujols Seafront & Dinner", place: "Formentera, Spain" },
  { page: "formentera", day: 4, title: "Cap de Barbaria, Salt Pans & Departure", text: "Cap de Barbaria, Salt Pans & Departure · Cap de Barbaria Lighthouse · Salt Pans & a Last Swim near La Savina · Ferry to Ibiza & the Airport", place: "Formentera, Spain" },
  { page: "setenil", day: 1, title: "Arrival & Ronda's Puente Nuevo", text: "Arrival & Ronda's Puente Nuevo · Málaga airport to Ronda · Puente Nuevo, Puente Viejo & the Arab Baths · Alameda del Tajo, the gorge at sunset & dinner", place: "Setenil de las Bodegas, Spain" },
  { page: "setenil", day: 2, title: "Ronda's Bullring & Setenil's Cave Streets", text: "Ronda's Bullring & Setenil's Cave Streets · The Plaza de Toros of Ronda · Calle Cuevas del Sol & Cuevas de la Sombra, Setenil · The Torreón & dinner under the rock", place: "Setenil de las Bodegas, Spain" },
  { page: "setenil", day: 3, title: "Grazalema, the Mountain Pass & Zahara", text: "Grazalema, the Mountain Pass & Zahara · Grazalema & the Pinsapar permit · The Puerto de las Palomas pass · Zahara de la Sierra & its castle tower", place: "Setenil de las Bodegas, Spain" },
  { page: "setenil", day: 4, title: "Olvera, Arcos & Departure via Seville", text: "Olvera, Arcos & Departure via Seville · Olvera castle & church · Arcos de la Frontera (optional) · Seville airport", place: "Setenil de las Bodegas, Spain" },
  { page: "scottish-highlands", day: 1, title: "Arrival, Culloden & the River Ness", text: "Arrival, Culloden & the River Ness · Inverness Airport & collecting the car · Culloden Battlefield · The River Ness & Ness Islands", place: "Scottish Highlands, Scotland" },
  { page: "scottish-highlands", day: 2, title: "Loch Ness, Urquhart Castle & the Great Glen", text: "Loch Ness, Urquhart Castle & the Great Glen · Urquhart Castle · Fort Augustus & the Caledonian Canal locks · Fort William & Neptune's Staircase", place: "Scottish Highlands, Scotland" },
  { page: "scottish-highlands", day: 3, title: "Glenfinnan, Glen Coe & Glen Nevis", text: "Glenfinnan, Glen Coe & Glen Nevis · Glenfinnan Viaduct & Monument · Glen Coe & the Three Sisters · Glen Nevis & Steall Falls", place: "Scottish Highlands, Scotland" },
  { page: "scottish-highlands", day: 4, title: "Eilean Donan, Glen Shiel & the Road Back to Inverness", text: "Eilean Donan, Glen Shiel & the Road Back to Inverness · Eilean Donan Castle · Glen Shiel, Invermoriston & the A82 home · Refuelling, car return & departure", place: "Scottish Highlands, Scotland" },
  { page: "val-gardena-ski", day: 1, title: "Arrival, Bolzano Bus & Ortisei", text: "Arrival, Bolzano Bus & Ortisei · Arrival at Bolzano Airport & bus 350 to the valley · Ski rental & the Resciesa plateau above Ortisei · Dusk in Ortisei & a South Tyrolean dinner", place: "Val Gardena, Italy" },
  { page: "val-gardena-ski", day: 2, title: "The Sella Ronda: Four Passes in One Day", text: "The Sella Ronda: Four Passes in One Day · Selva to Passo Gardena, Colfosco & Corvara · Passo Campolongo, Arabba & Passo Pordoi · Canazei, Passo Sella & back to Selva", place: "Val Gardena, Italy" },
  { page: "val-gardena-ski", day: 3, title: "Seceda & the La Longia Run", text: "Seceda & the La Longia Run · The Ortisei to Seceda cable car · La Longia, 10 km back to Ortisei · Après-ski, ice skating or a swim in Ortisei", place: "Val Gardena, Italy" },
  { page: "val-gardena-ski", day: 4, title: "Alpe di Siusi & the Journey Home", text: "Alpe di Siusi & the Journey Home · The Ortisei to Alpe di Siusi gondola · Skiing, sledging or snowshoeing on the plateau · Bus 350 to Bolzano & the journey home", place: "Val Gardena, Italy" },
  { page: "whistler", day: 1, title: "Arrival, the Sea to Sky Route & Whistler Village", text: "Arrival, the Sea to Sky Route & Whistler Village · Arrival at YVR & the Sea to Sky bus · Check-in, Whistler Village & a grocery shop · Olympic Plaza & a cheap first dinner", place: "Whistler, Canada" },
  { page: "whistler", day: 2, title: "Whistler Mountain: Rentals, Roundhouse & Creekside", text: "Whistler Mountain: Rentals, Roundhouse & Creekside · Rentals & the Whistler Village Gondola · Roundhouse Lodge & the alpine · Creekside, après & the bus back", place: "Whistler, Canada" },
  { page: "whistler", day: 3, title: "Blackcomb & the Peak 2 Peak Gondola", text: "Blackcomb & the Peak 2 Peak Gondola · Blackcomb Mountain from the Upper Village · The Peak 2 Peak Gondola · Après-ski & the Village at night", place: "Whistler, Canada" },
  { page: "whistler", day: 4, title: "Lost Lake, a Last Village Walk & Departure", text: "Lost Lake, a Last Village Walk & Departure · Lost Lake snowshoe & Nordic trails · Last lunch, souvenirs & bag storage · Bus to YVR & departure", place: "Whistler, Canada" },
  { page: "kopaonik", day: 1, title: "Arrival at Belgrade, the Road to Kopaonik & Centar", text: "Arrival at Belgrade, the Road to Kopaonik & Centar · Arrival at Belgrade & the A1 minibus · The road to Kopaonik: coach, minibus or hire car · Check in at Centar & a first pljeskavica", place: "Kopaonik, Serbia" },
  { page: "kopaonik", day: 2, title: "Ski Pass, Rental & the Easy Blue Runs", text: "Ski Pass, Rental & the Easy Blue Runs · Ski pass, rental & the ski kindergarten · Easy blues: Sunčana Dolina, Malo Jezero & Karaman Greben · Après-ski, night skiing & hot rakija", place: "Kopaonik, Serbia" },
  { page: "kopaonik", day: 3, title: "Pančićev Vrh, Suvo Rudište & the Red Runs", text: "Pančićev Vrh, Suvo Rudište & the Red Runs · Pančićev Vrh: the summit chairlift · Suvo Rudište & the Brzeće gondola · Serbian dinner: pljeskavica, kajmak & rakija", place: "Kopaonik, Serbia" },
  { page: "kopaonik", day: 4, title: "Studenica or Sopoćani, then Departure", text: "Studenica or Sopoćani, then Departure · Raška & Studenica Monastery (optional) · Sopoćani, or lunch in Raška · Back to Belgrade & the airport", place: "Kopaonik, Serbia" },
  { page: "jahorina", day: 1, title: "Arrival, Baščaršija & the Vijećnica", text: "Arrival, Baščaršija & the Vijećnica · Arrival at Sarajevo Airport & the bus to Baščaršija · Baščaršija & the Sebilj · The Vijećnica, the Latin Bridge & a first ćevapi", place: "Sarajevo & Jahorina, Bosnia and Herzegovina" },
  { page: "jahorina", day: 2, title: "The 1984 Olympic Sites & the Move Up to Jahorina", text: "The 1984 Olympic Sites & the Move Up to Jahorina · Trebević cable car & the Olympic bobsled track · The Zetra Olympic Hall · Transfer to Jahorina", place: "Sarajevo & Jahorina, Bosnia and Herzegovina" },
  { page: "jahorina", day: 3, title: "A Ski Day on Jahorina", text: "A Ski Day on Jahorina · Lift pass, rental & the Poljice slopes · Ogorjelica & the medium runs · Dinner in the village", place: "Sarajevo & Jahorina, Bosnia and Herzegovina" },
  { page: "jahorina", day: 4, title: "Last Runs, Pale & Departure", text: "Last Runs, Pale & Departure · Last runs on Jahorina · The road down through Pale · Transfer to Sarajevo Airport", place: "Sarajevo & Jahorina, Bosnia and Herzegovina" },
  { page: "gudauri", day: 1, title: "Arrival in Tbilisi, the Sulphur Baths & Khachapuri", text: "Arrival in Tbilisi, the Sulphur Baths & Khachapuri · Tbilisi Airport (TBS) & into the city · Old Tbilisi & the sulphur baths · Khachapuri, khinkali & Georgian wine", place: "Tbilisi & Gudauri, Georgia" },
  { page: "gudauri", day: 2, title: "Ananuri, the Georgian Military Road & First Turns in Gudauri", text: "Ananuri, the Georgian Military Road & First Turns in Gudauri · Didube to Ananuri Fortress · The Jvari Pass road, ski rental & the Pirveli slope · Dinner in the village & budget stays", place: "Tbilisi & Gudauri, Georgia" },
  { page: "gudauri", day: 3, title: "A Full Ski Day: Beginner Runs & the Upper Mountain", text: "A Full Ski Day: Beginner Runs & the Upper Mountain · Beginner runs & a first lesson · Upper runs & the Kobi gondola · Après-ski & a budget dinner", place: "Tbilisi & Gudauri, Georgia" },
  { page: "gudauri", day: 4, title: "Kazbegi if the Road Is Open, then Departure", text: "Kazbegi if the Road Is Open, then Departure · Over the Jvari Pass to Stepantsminda · Gergeti Trinity Church · Back to Tbilisi & the airport", place: "Tbilisi & Gudauri, Georgia" },
  { page: "niseko", day: 1, title: "Arrival, the Resort Liner & Hirafu", text: "Arrival, the Resort Liner & Hirafu · New Chitose Airport & the Hokkaido Resort Liner · Hirafu village: lift pass, rental & supplies · Ramen & izakaya in Hirafu", place: "Niseko, Japan" },
  { page: "niseko", day: 2, title: "Grand Hirafu & the All Mountain Pass", text: "Grand Hirafu & the All Mountain Pass · Grand Hirafu first lifts · Niseko Village & Annupuri · An onsen soak: Goshiki, Kira no Yu or Iroha", place: "Niseko, Japan" },
  { page: "niseko", day: 3, title: "Annupuri, Hanazono & a Kutchan Night", text: "Annupuri, Hanazono & a Kutchan Night · Annupuri: quiet runs & a lesson option · Hanazono powder & the free shuttle · Night skiing & dinner in Kutchan", place: "Niseko, Japan" },
  { page: "niseko", day: 4, title: "Last Runs & Departure", text: "Last Runs & Departure · Last runs or a cheap morning in Hirafu · Resort Liner back to New Chitose · Ramen at the airport before your flight", place: "Niseko, Japan" },
  { page: "uludag", day: 1, title: "Arrival, the Grand Mosque & İskender Kebap", text: "Arrival, the Grand Mosque & İskender Kebap · Arrival at Istanbul Airport & the coach to Bursa · The Grand Mosque & Koza Han · İskender kebap in the city centre", place: "Uludağ & Bursa, Turkey" },
  { page: "uludag", day: 2, title: "Green Bursa & the TeleferiK to Uludağ", text: "Green Bursa & the TeleferiK to Uludağ · The Green Mosque & the Green Tomb · The TeleferiK cable car to the hotel zone · Check-in, gear hire & a first night on Uludağ", place: "Uludağ & Bursa, Turkey" },
  { page: "uludag", day: 3, title: "A Full Ski Day on Uludağ", text: "A Full Ski Day on Uludağ · Lift pass & the beginner slopes · Mid-mountain runs & lunch · After-ski in the hotel zone", place: "Uludağ & Bursa, Turkey" },
  { page: "uludag", day: 4, title: "Last Runs, Çekirge Baths & Departure", text: "Last Runs, Çekirge Baths & Departure · Final ski morning & the ride down · Çekirge thermal baths · Coach back to Istanbul Airport", place: "Uludağ & Bursa, Turkey" },
  { page: "munich", day: 1, title: "Arrival, Marienplatz & the Christkindlmarkt", text: "Arrival, Marienplatz & the Christkindlmarkt · Arrival at Munich Airport & the S-Bahn into town · Marienplatz & the Christkindlmarkt · Kripperlmarkt, Lebkuchen & a beer hall dinner", place: "Munich, Germany" },
  { page: "munich", day: 2, title: "Frauenkirche, Viktualienmarkt, the Residenz & Tollwood", text: "Frauenkirche, Viktualienmarkt, the Residenz & Tollwood · The Frauenkirche & the Viktualienmarkt · Residenz Weihnachtsdorf & the medieval market · Tollwood Winter Festival on the Theresienwiese", place: "Munich, Germany" },
  { page: "munich", day: 3, title: "Englischer Garten, Deutsches Museum & the Harry Potter Market", text: "Englischer Garten, Deutsches Museum & the Harry Potter Market · The Englischer Garten & the Chinese Tower market · The Deutsches Museum on the Isar · The Harry Potter Christmas Market on the Praterinsel", place: "Munich, Germany" },
  { page: "munich", day: 4, title: "Nymphenburg, Sendlinger Tor & Departure", text: "Nymphenburg, Sendlinger Tor & Departure · Schloss Nymphenburg & its park · Sendlinger Tor market & last gifts · Transfer to Munich Airport", place: "Munich, Germany" },
  { page: "wild-atlantic-way", day: 1, title: "Cork Airport, Charles Fort & Kinsale", text: "Cork Airport, Charles Fort & Kinsale · Arrival at Cork Airport & collecting the car · Charles Fort, Kinsale · Kinsale harbour & first dinner", place: "Wild Atlantic Way, Ireland" },
  { page: "wild-atlantic-way", day: 2, title: "West Cork to the Beara: Glengarriff & the Healy Pass", text: "West Cork to the Beara: Glengarriff & the Healy Pass · Kinsale to Glengarriff · The Healy Pass (R574) · Kenmare: town walk & dinner", place: "Wild Atlantic Way, Ireland" },
  { page: "wild-atlantic-way", day: 3, title: "The Ring of Kerry: Staigue Fort to Killarney", text: "The Ring of Kerry: Staigue Fort to Killarney · Kenmare to Sneem & Staigue Fort · Waterville, Cahersiveen & Ballycarbery Castle · Killorglin to Killarney & Ross Castle", place: "Wild Atlantic Way, Ireland" },
  { page: "wild-atlantic-way", day: 4, title: "Killarney National Park & the road to Dingle", text: "Killarney National Park & the road to Dingle · Torc Waterfall & Muckross House · Inch Beach & the drive to Dingle · Dingle town: harbour & music pubs", place: "Wild Atlantic Way, Ireland" },
  { page: "wild-atlantic-way", day: 5, title: "Slea Head Drive & the Blasket Centre", text: "Slea Head Drive & the Blasket Centre · Slea Head Drive · The Blasket Centre, Dún Chaoin · Gallarus Oratory & dinner in Dingle", place: "Wild Atlantic Way, Ireland" },
  { page: "wild-atlantic-way", day: 6, title: "The Conor Pass, the Shannon ferry & Doolin", text: "The Conor Pass, the Shannon ferry & Doolin · The Conor Pass to Tralee · Tralee, Listowel & the Tarbert-Killimer ferry · Killimer to Doolin", place: "Wild Atlantic Way, Ireland" },
  { page: "wild-atlantic-way", day: 7, title: "Cliffs of Moher, the Burren & Shannon", text: "Cliffs of Moher, the Burren & Shannon · The Cliffs of Moher · The Burren & Poulnabrone dolmen · Return the car at Shannon Airport", place: "Wild Atlantic Way, Ireland" },
  { page: "pacific-coast-highway", day: 1, title: "San Francisco Airport, Half Moon Bay & Santa Cruz", text: "San Francisco Airport, Half Moon Bay & Santa Cruz · SFO, car pick-up & the road to Half Moon Bay · Pigeon Point Lighthouse on Highway 1 · Santa Cruz Wharf & Beach Boardwalk", place: "Pacific Coast Highway, California" },
  { page: "pacific-coast-highway", day: 2, title: "Santa Cruz, Monterey, 17-Mile Drive & Carmel", text: "Santa Cruz, Monterey, 17-Mile Drive & Carmel · West Cliff Drive & Natural Bridges State Beach · Monterey, Cannery Row & the Aquarium · 17-Mile Drive, the Lone Cypress & Carmel Beach", place: "Pacific Coast Highway, California" },
  { page: "pacific-coast-highway", day: 3, title: "Big Sur: Bixby Bridge, McWay Falls & Piedras Blancas", text: "Big Sur: Bixby Bridge, McWay Falls & Piedras Blancas · Bixby Bridge & the start of Big Sur · McWay Falls at Julia Pfeiffer Burns State Park · Piedras Blancas elephant seals & San Simeon", place: "Pacific Coast Highway, California" },
  { page: "pacific-coast-highway", day: 4, title: "Hearst Castle, Morro Bay & the Embarcadero", text: "Hearst Castle, Morro Bay & the Embarcadero · Hearst Castle tour · Morro Rock & Morro Bay · Morro Bay Embarcadero & dinner", place: "Pacific Coast Highway, California" },
  { page: "pacific-coast-highway", day: 5, title: "Pismo Beach, the Gaviota Coast & Santa Barbara", text: "Pismo Beach, the Gaviota Coast & Santa Barbara · Pismo Beach Pier · Refugio State Beach on the Gaviota Coast · Stearns Wharf & State Street, Santa Barbara", place: "Pacific Coast Highway, California" },
  { page: "pacific-coast-highway", day: 6, title: "Santa Barbara, El Matador Beach & Malibu", text: "Santa Barbara, El Matador Beach & Malibu · Old Mission Santa Barbara & the Courthouse tower · El Matador State Beach, Malibu · Malibu Pier & sunset, then Santa Monica", place: "Pacific Coast Highway, California" },
  { page: "pacific-coast-highway", day: 7, title: "Santa Monica, Venice & the Car Return at LAX", text: "Santa Monica, Venice & the Car Return at LAX · Santa Monica Pier · Venice Beach Boardwalk · Refuel, return the car & fly home from LAX", place: "Pacific Coast Highway, California" },
  { page: "north-coast-500", day: 1, title: "Inverness Airport, the Black Isle & Inverness", text: "Inverness Airport, the Black Isle & Inverness · Inverness Airport & collecting the car · Chanonry Point & Fortrose · Inverness: castle, river & supplies", place: "North Coast 500, Scotland" },
  { page: "north-coast-500", day: 2, title: "Strath Bran, the Bealach na Bà & Applecross to Torridon", text: "Strath Bran, the Bealach na Bà & Applecross to Torridon · Inverness to Lochcarron by Strath Bran · The Bealach na Bà · Applecross Bay & the coast road to Torridon", place: "North Coast 500, Scotland" },
  { page: "north-coast-500", day: 3, title: "Glen Torridon, Gairloch, Inverewe & Ullapool", text: "Glen Torridon, Gairloch, Inverewe & Ullapool · Glen Torridon, Beinn Eighe & Loch Maree · Inverewe Garden, Poolewe · Corrieshalloch Gorge & Ullapool", place: "North Coast 500, Scotland" },
  { page: "north-coast-500", day: 4, title: "Assynt, the Drumbeg Road & Durness", text: "Assynt, the Drumbeg Road & Durness · Knockan Crag National Nature Reserve · Lochinver & the B869 to Kylesku · Kylesku to Durness & Smoo Cave", place: "North Coast 500, Scotland" },
  { page: "north-coast-500", day: 5, title: "Tongue, Dunnet Head & John o' Groats", text: "Tongue, Dunnet Head & John o' Groats · Durness to Tongue & Castle Varrich · Bettyhill, Thurso & Dunnet Head · Duncansby Head, John o' Groats & Wick", place: "North Coast 500, Scotland" },
  { page: "north-coast-500", day: 6, title: "Whaligoe, Dunrobin Castle, Dornoch & Departure", text: "Whaligoe, Dunrobin Castle, Dornoch & Departure · Whaligoe Steps · Dunrobin Castle, Golspie · Dornoch & the car back at Inverness Airport", place: "North Coast 500, Scotland" },
  { page: "route-66", day: 1, title: "Arrival in Albuquerque, Old Town & Central Avenue Neon", text: "Arrival in Albuquerque, Old Town & Central Avenue Neon · Arrival at ABQ, the Rental Car Center & the first drive · Old Town Albuquerque & San Felipe de Neri · Central Avenue neon, Nob Hill & green chile", place: "Route 66, USA (Albuquerque to Santa Monica)" },
  { page: "route-66", day: 2, title: "Gallup, Petrified Forest & the Painted Desert", text: "Gallup, Petrified Forest & the Painted Desert · Albuquerque to Gallup & the El Rancho Hotel · Petrified Forest National Park & the Painted Desert · Holbrook & the Wigwam Motel", place: "Route 66, USA (Albuquerque to Santa Monica)" },
  { page: "route-66", day: 3, title: "Winslow, Flagstaff & Williams", text: "Winslow, Flagstaff & Williams · Winslow: Standin' on the Corner & La Posada · Flagstaff: the depot & historic Route 66 · Williams: the Route 66 main street", place: "Route 66, USA (Albuquerque to Santa Monica)" },
  { page: "route-66", day: 4, title: "Seligman, Hackberry, Kingman & Oatman", text: "Seligman, Hackberry, Kingman & Oatman · Seligman & Delgadillo's Snow Cap · Hackberry General Store & Kingman · Oatman, the burros & Needles", place: "Route 66, USA (Albuquerque to Santa Monica)" },
  { page: "route-66", day: 5, title: "Amboy, the Mojave & Barstow", text: "Amboy, the Mojave & Barstow · Roy's Motel & Cafe in Amboy · Bagdad Cafe, Newberry Springs · Barstow: Casa del Desierto & the Mother Road Museum", place: "Route 66, USA (Albuquerque to Santa Monica)" },
  { page: "route-66", day: 6, title: "Wigwams, Pasadena & the Santa Monica Pier", text: "Wigwams, Pasadena & the Santa Monica Pier · Cajon Pass & the Wigwam Motel, San Bernardino · Old Pasadena & the Colorado Street Bridge · Santa Monica Pier & the End of the Trail", place: "Route 66, USA (Albuquerque to Santa Monica)" },
  { page: "route-66", day: 7, title: "Santa Monica Beach & the Flight Home", text: "Santa Monica Beach & the Flight Home · Santa Monica State Beach & Palisades Park · Return the car at the LAX Rental Car Center · LAX departures", place: "Route 66, USA (Albuquerque to Santa Monica)" },
  { page: "iceland-ring-road", day: 1, title: "Keflavík, the Hire Car & the First Waterfalls", text: "Keflavík, the Hire Car & the First Waterfalls · Keflavík Airport & collecting the car · Seljalandsfoss & Gljúfrabúi · Skógafoss & the night in Vík", place: "Iceland Ring Road, Iceland" },
  { page: "iceland-ring-road", day: 2, title: "Black Sand, Skaftafell & the Glacier Lagoon", text: "Black Sand, Skaftafell & the Glacier Lagoon · Reynisfjara black sand beach · Skaftafell & the Svartifoss walk · Jökulsárlón glacier lagoon & Diamond Beach", place: "Iceland Ring Road, Iceland" },
  { page: "iceland-ring-road", day: 3, title: "Höfn, the East Fjords & Seyðisfjörður", text: "Höfn, the East Fjords & Seyðisfjörður · Stokksnes & Vestrahorn · Djúpivogur & the fjord road · Egilsstaðir & the Seyðisfjörður rainbow street", place: "Iceland Ring Road, Iceland" },
  { page: "iceland-ring-road", day: 4, title: "The Highlands, Dettifoss & Mývatn", text: "The Highlands, Dettifoss & Mývatn · Route 1 over the Möðrudalur highlands · Dettifoss on paved Route 862 · Hverir & Lake Mývatn", place: "Iceland Ring Road, Iceland" },
  { page: "iceland-ring-road", day: 5, title: "Mývatn, Goðafoss & Akureyri", text: "Mývatn, Goðafoss & Akureyri · Dimmuborgir & Skútustaðagígar · Goðafoss, the Waterfall of the Gods · Akureyri via the Vaðlaheiðargöng toll tunnel", place: "Iceland Ring Road, Iceland" },
  { page: "iceland-ring-road", day: 6, title: "Skagafjörður, the Moors & Grábrók to Borgarnes", text: "Skagafjörður, the Moors & Grábrók to Borgarnes · Öxnadalur & the Glaumbær turf farm · Holtavörðuheiði & the Grábrók crater · Borgarnes & a last self-catered dinner", place: "Iceland Ring Road, Iceland" },
  { page: "iceland-ring-road", day: 7, title: "Hraunfossar, Reykjavík & the Flight Home", text: "Hraunfossar, Reykjavík & the Flight Home · Deildartunguhver & Hraunfossar · Reykjavík: Hallgrímskirkja & the harbour · Returning the car & flying home from Keflavík", place: "Iceland Ring Road, Iceland" },
  { page: "san-francisco", day: 1, title: "Arrival, Chinatown & North Beach", text: "Arrival, Chinatown & North Beach · Arrival at SFO & BART into the city · Chinatown: Dragon Gate & Stockton Street · North Beach, City Lights & a first dinner", place: "San Francisco, USA" },
  { page: "san-francisco", day: 2, title: "Golden Gate Bridge, the Presidio & the Painted Ladies", text: "Golden Gate Bridge, the Presidio & the Painted Ladies · Walking the Golden Gate Bridge · Crissy Field & the Palace of Fine Arts · Alamo Square, the Painted Ladies & Hayes Valley", place: "San Francisco, USA" },
  { page: "san-francisco", day: 3, title: "Alcatraz, Fisherman's Wharf & the Cable Cars", text: "Alcatraz, Fisherman's Wharf & the Cable Cars · Alcatraz Island · Pier 39 & Fisherman's Wharf · Powell-Hyde cable car & Lombard Street", place: "San Francisco, USA" },
  { page: "san-francisco", day: 4, title: "The Mission, Golden Gate Park & Departure", text: "The Mission, Golden Gate Park & Departure · Mission murals: Balmy Alley · Golden Gate Park: Conservatory of Flowers · Ferry Building & BART to SFO", place: "San Francisco, USA" },
  { page: "los-angeles", day: 1, title: "Arrival, Hollywood & Griffith Observatory", text: "Arrival, Hollywood & Griffith Observatory · Arrival at LAX & the way into town · Hollywood Boulevard, the Walk of Fame & the Chinese Theatre · Sunset at Griffith Observatory", place: "Los Angeles, USA" },
  { page: "los-angeles", day: 2, title: "Downtown LA: Union Station, Grand Central Market & The Broad", text: "Downtown LA: Union Station, Grand Central Market & The Broad · Union Station & Olvera Street · Grand Central Market, Angels Flight & The Broad · Walt Disney Concert Hall & dinner in the Arts District", place: "Los Angeles, USA" },
  { page: "los-angeles", day: 3, title: "Getty Center, Santa Monica & Venice", text: "Getty Center, Santa Monica & Venice · The Getty Center · Santa Monica Pier · Venice Beach Boardwalk & Abbot Kinney", place: "Los Angeles, USA" },
  { page: "los-angeles", day: 4, title: "Universal Studios Hollywood (Optional Paid Day)", text: "Universal Studios Hollywood (Optional Paid Day) · Metro to Universal & the Studio Tour · The Wizarding World of Harry Potter & Super Nintendo World · Universal CityWalk & back by Metro", place: "Los Angeles, USA" },
  { page: "los-angeles", day: 5, title: "Hollywood Sign Views, Beverly Hills & Departure", text: "Hollywood Sign Views, Beverly Hills & Departure · Lake Hollywood Park & Runyon Canyon · Rodeo Drive & Beverly Gardens Park · Transfer to LAX", place: "Los Angeles, USA" },
  { page: "chicago", day: 1, title: "Arrival at O'Hare, Millennium Park & Deep Dish", text: "Arrival at O'Hare, Millennium Park & Deep Dish · Arrival at O'Hare & the Blue Line · Millennium Park & Cloud Gate · Chicago deep-dish pizza", place: "Chicago, USA" },
  { page: "chicago", day: 2, title: "The Art Institute, the River & Skydeck", text: "The Art Institute, the River & Skydeck · Chicago Riverwalk & an architecture cruise · The Art Institute of Chicago · Willis Tower Skydeck at sunset", place: "Chicago, USA" },
  { page: "chicago", day: 3, title: "Lincoln Park Zoo, Navy Pier & Italian Beef", text: "Lincoln Park Zoo, Navy Pier & Italian Beef · Lincoln Park Zoo · Navy Pier & the lakefront · An Italian beef sandwich", place: "Chicago, USA" },
  { page: "chicago", day: 4, title: "Garfield Park, the 606 & Departure", text: "Garfield Park, the 606 & Departure · Garfield Park Conservatory · The 606 elevated trail · Dinner in Wicker Park & the Blue Line to O'Hare", place: "Chicago, USA" },
  { page: "seattle", day: 1, title: "Arrival, Pike Place Market & the Waterfront", text: "Arrival, Pike Place Market & the Waterfront · Arrival at Sea-Tac & Link into town · Pike Place Market · The waterfront & the Seattle Great Wheel", place: "Seattle, USA" },
  { page: "seattle", day: 2, title: "Space Needle, Chihuly Garden & Kerry Park", text: "Space Needle, Chihuly Garden & Kerry Park · The Space Needle · Chihuly Garden and Glass · Kerry Park at sunset", place: "Seattle, USA" },
  { page: "seattle", day: 3, title: "Ballard Locks, Fremont & Capitol Hill", text: "Ballard Locks, Fremont & Capitol Hill · Hiram M. Chittenden (Ballard) Locks · The Fremont Troll · Capitol Hill dinner & nightlife", place: "Seattle, USA" },
  { page: "seattle", day: 4, title: "Bainbridge Island, Discovery Park & Departure", text: "Bainbridge Island, Discovery Park & Departure · Ferry to Bainbridge Island · Discovery Park & West Point Lighthouse · Pioneer Square & Link to Sea-Tac", place: "Seattle, USA" },
  { page: "austin", day: 1, title: "Arrival at AUS, South Congress & the Bats", text: "Arrival at AUS, South Congress & the Bats · Arrival at AUS & CapMetro Route 20 · South Congress Avenue & the Jo's coffee wall · Bats at the Congress Avenue Bridge", place: "Austin, USA" },
  { page: "austin", day: 2, title: "The Capitol, Museum & Live Music", text: "The Capitol, Museum & Live Music · Texas State Capitol & free tour · Bullock Texas State History Museum · Red River & Sixth Street live music", place: "Austin, USA" },
  { page: "austin", day: 3, title: "Lady Bird Lake, Barton Springs & BBQ", text: "Lady Bird Lake, Barton Springs & BBQ · Lady Bird Lake & the Hike-and-Bike Trail · Barton Springs Pool & Zilker Park · Texas barbecue: Franklin, Terry Black's or la Barbecue", place: "Austin, USA" },
  { page: "austin", day: 4, title: "Mount Bonnell, Blanton Museum & Departure", text: "Mount Bonnell, Blanton Museum & Departure · Mount Bonnell · Blanton Museum of Art · Tex-Mex dinner & Route 20 to AUS", place: "Austin, USA" },
  { page: "denver", day: 1, title: "Arrival at DEN, Union Station & LoDo", text: "Arrival at DEN, Union Station & LoDo · Arrival at Denver International & the A Line · Union Station & Larimer Square · Craft beer in LoDo", place: "Denver, USA" },
  { page: "denver", day: 2, title: "16th Street, the Art Museum & RiNo Murals", text: "16th Street, the Art Museum & RiNo Murals · 16th Street FreeRide & the State Capitol · The Denver Art Museum · RiNo Art District murals", place: "Denver, USA" },
  { page: "denver", day: 3, title: "Red Rocks, Golden & Rocky Mountain Oysters", text: "Red Rocks, Golden & Rocky Mountain Oysters · Red Rocks Park & Amphitheatre · Golden & Clear Creek · Rocky Mountain oysters & the W Line", place: "Denver, USA" },
  { page: "denver", day: 4, title: "Botanic Gardens, Washington Park & Departure", text: "Botanic Gardens, Washington Park & Departure · Denver Botanic Gardens · Washington Park · Dinner & the A Line to DEN", place: "Denver, USA" },
  { page: "las-vegas", day: 1, title: "Arrival at LAS, the Strip & Bellagio", text: "Arrival at LAS, the Strip & Bellagio · Arrival at Harry Reid (LAS) & the transfer · The Strip walk & Bellagio Conservatory · Bellagio Fountains", place: "Las Vegas, USA" },
  { page: "las-vegas", day: 2, title: "The Sign, High Roller & Sphere", text: "The Sign, High Roller & Sphere · Welcome to Fabulous Las Vegas sign · High Roller observation wheel · Sphere & its LED exterior", place: "Las Vegas, USA" },
  { page: "las-vegas", day: 3, title: "Red Rock Canyon, Neon Museum & Fremont Street", text: "Red Rock Canyon, Neon Museum & Fremont Street · Red Rock Canyon National Conservation Area · Neon Museum & the Neon Boneyard · Fremont Street Experience", place: "Las Vegas, USA" },
  { page: "las-vegas", day: 4, title: "Hoover Dam, Buffet & Departure", text: "Hoover Dam, Buffet & Departure · Hoover Dam · Buffets, shows & gambling limits · Back to LAS", place: "Las Vegas, USA" },
  { page: "miami", day: 1, title: "Arrival at MIA, Art Deco South Beach & the Beach", text: "Arrival at MIA, Art Deco South Beach & the Beach · Arrival at MIA & getting into town · Ocean Drive & the Art Deco Historic District · Lummus Park beach & sunset", place: "Miami, USA" },
  { page: "miami", day: 2, title: "Wynwood Walls & Little Havana", text: "Wynwood Walls & Little Havana · Wynwood Walls & the street murals · Little Havana, Calle Ocho & Domino Park · Cuban dinner on Calle Ocho", place: "Miami, USA" },
  { page: "miami", day: 3, title: "Vizcaya, Metromover & Brickell", text: "Vizcaya, Metromover & Brickell · Vizcaya Museum & Gardens · The free Metromover & Bayfront Park · Brickell dinner & skyline at dusk", place: "Miami, USA" },
  { page: "miami", day: 4, title: "Key Biscayne, Design District & Departure", text: "Key Biscayne, Design District & Departure · Crandon Park Beach, Key Biscayne · Miami Design District · Metrorail or Route 150 to MIA", place: "Miami, USA" },
  { page: "san-diego", day: 1, title: "Arrival at SAN, USS Midway & the Gaslamp Quarter", text: "Arrival at SAN, USS Midway & the Gaslamp Quarter · Arrival at SAN & getting into town · USS Midway Museum · Gaslamp Quarter dinner", place: "San Diego, USA" },
  { page: "san-diego", day: 2, title: "Balboa Park, Old Town & Little Italy", text: "Balboa Park, Old Town & Little Italy · Balboa Park & the Prado · Old Town State Historic Park · Little Italy dinner & the Mercato", place: "San Diego, USA" },
  { page: "san-diego", day: 3, title: "Cabrillo, Coronado & Hotel del Coronado", text: "Cabrillo, Coronado & Hotel del Coronado · Cabrillo National Monument & tide pools · Coronado ferry & Hotel del Coronado · Coronado Beach at sunset", place: "San Diego, USA" },
  { page: "san-diego", day: 4, title: "La Jolla, Torrey Pines & Departure", text: "La Jolla, Torrey Pines & Departure · La Jolla Cove & the sea lions · Torrey Pines State Natural Reserve · Fish tacos & the ride to SAN", place: "San Diego, USA" },
  { page: "washington-dc", day: 1, title: "Arrival, the Lincoln Memorial & the Tidal Basin", text: "Arrival, the Lincoln Memorial & the Tidal Basin · Arrival at DCA or Dulles & Metro into town · The Lincoln Memorial & the Reflecting Pool · Tidal Basin, MLK Memorial & the Jefferson Memorial", place: "Washington, DC, USA" },
  { page: "washington-dc", day: 2, title: "The Smithsonian Museums & the Washington Monument", text: "The Smithsonian Museums & the Washington Monument · National Air and Space Museum · National Museum of African American History and Culture · The Washington Monument at sunset", place: "Washington, DC, USA" },
  { page: "washington-dc", day: 3, title: "The Capitol, the National Archives & the White House", text: "The Capitol, the National Archives & the White House · US Capitol Visitor Center & the Library of Congress · National Archives Museum · The White House & Lafayette Square", place: "Washington, DC, USA" },
  { page: "washington-dc", day: 4, title: "Arlington National Cemetery, Georgetown & Departure", text: "Arlington National Cemetery, Georgetown & Departure · Arlington National Cemetery & the Tomb of the Unknown Soldier · Georgetown, the canal & the waterfront · Metro to Reagan National or Dulles", place: "Washington, DC, USA" },
  { page: "tokyo", day: 1, title: "Arrival, Meiji Shrine, Harajuku & Shibuya Sky", text: "Arrival, Meiji Shrine, Harajuku & Shibuya Sky · Arrival at Haneda or Narita & the train into town · Meiji Shrine & Harajuku · Shibuya Sky at sunset", place: "Tokyo, Japan" },
  { page: "tokyo", day: 2, title: "Asakusa, Senso-ji, Sumida River & Skytree", text: "Asakusa, Senso-ji, Sumida River & Skytree · Kaminarimon & Senso-ji Temple · Azuma-bashi & Sumida Park · Tokyo Skytree at dusk", place: "Tokyo, Japan" },
  { page: "tokyo", day: 3, title: "Ueno Park, the National Museum, Akihabara & Ginza", text: "Ueno Park, the National Museum, Akihabara & Ginza · Ueno Park & the Tokyo National Museum · Akihabara electronics & anime district · Yurakucho yakitori & Ginza at night", place: "Tokyo, Japan" },
  { page: "tokyo", day: 4, title: "Imperial Palace East Garden, Shinjuku & Golden Gai", text: "Imperial Palace East Garden, Shinjuku & Golden Gai · Imperial Palace East Garden · Tokyo Metropolitan Government Building decks · Golden Gai bars", place: "Tokyo, Japan" },
  { page: "tokyo", day: 5, title: "Day Trip to Kamakura & Departure", text: "Day Trip to Kamakura & Departure · Kamakura & Tsurugaoka Hachimangu · The Great Buddha at Kotoku-in · Back to Tokyo & the airport", place: "Tokyo, Japan" },
  { page: "boston", day: 1, title: "Arrival, the Common, Beacon Hill & Back Bay", text: "Arrival, the Common, Beacon Hill & Back Bay · Arrival at Logan Airport & the Silver Line into town · Boston Common, the Public Garden & Beacon Hill · Back Bay, Newbury Street & the Boston Public Library", place: "Boston, USA" },
  { page: "boston", day: 2, title: "The Freedom Trail: Downtown to the North End", text: "The Freedom Trail: Downtown to the North End · Granary Burying Ground & the Old State House · Faneuil Hall, Quincy Market & the Paul Revere House · Old North Church & dinner in the North End", place: "Boston, USA" },
  { page: "boston", day: 3, title: "Charlestown, the Tea Party Ships & the Harbour", text: "Charlestown, the Tea Party Ships & the Harbour · USS Constitution & Bunker Hill Monument · Boston Tea Party Ships & Museum · The Harborwalk & a seafood dinner", place: "Boston, USA" },
  { page: "boston", day: 4, title: "Harvard, the Museum of Fine Arts & Departure", text: "Harvard, the Museum of Fine Arts & Departure · Harvard Yard & Cambridge · Museum of Fine Arts, Boston · Silver Line or Blue Line to Logan Airport", place: "Boston, USA" },
  { page: "costa-rica", day: 1, title: "Arrival at SJO & the Road to La Fortuna", text: "Arrival at SJO & the Road to La Fortuna · Arrival at SJO & transfer options · Shuttle to La Fortuna & Arenal · La Fortuna town & a soda dinner", place: "Costa Rica" },
  { page: "costa-rica", day: 2, title: "Arenal Volcano, La Fortuna Waterfall & Hot Springs", text: "Arenal Volcano, La Fortuna Waterfall & Hot Springs · Arenal Volcano National Park · La Fortuna Waterfall · Hot springs: free river or resort", place: "Costa Rica" },
  { page: "costa-rica", day: 3, title: "Hanging Bridges, Lake Arenal & Monteverde", text: "Hanging Bridges, Lake Arenal & Monteverde · Arenal hanging bridges · Jeep-boat-jeep to Monteverde · Santa Elena & a casado dinner", place: "Costa Rica" },
  { page: "costa-rica", day: 4, title: "Monteverde Cloud Forest Reserve", text: "Monteverde Cloud Forest Reserve · Monteverde Cloud Forest Reserve · Hummingbirds & a coffee farm · Guided night walk", place: "Costa Rica" },
  { page: "costa-rica", day: 5, title: "Down to the Pacific & Playa Espadilla", text: "Down to the Pacific & Playa Espadilla · Shuttle from Monteverde to Manuel Antonio · Playa Espadilla · Sunset on the Pacific", place: "Costa Rica" },
  { page: "costa-rica", day: 6, title: "Manuel Antonio National Park", text: "Manuel Antonio National Park · Manuel Antonio trails & wildlife · Beaches inside the park · Dinner at Quepos & Marina Pez Vela", place: "Costa Rica" },
  { page: "costa-rica", day: 7, title: "San José & Departure", text: "San José & Departure · Shuttle back to San José · National Theatre & Central Market · Back to SJO", place: "Costa Rica" },
  { page: "mexico-city", day: 1, title: "Arrival at MEX, the Zócalo & Bellas Artes", text: "Arrival at MEX, the Zócalo & Bellas Artes · Arrival at MEX & getting into town · The Zócalo, the Cathedral & Templo Mayor · Palacio de Bellas Artes & Alameda Central", place: "Mexico City, Mexico" },
  { page: "mexico-city", day: 2, title: "Anthropology Museum, Chapultepec & Roma-Condesa", text: "Anthropology Museum, Chapultepec & Roma-Condesa · Museo Nacional de Antropología · Chapultepec Castle & park · Roma & Condesa dinner", place: "Mexico City, Mexico" },
  { page: "mexico-city", day: 3, title: "Coyoacán, Xochimilco & Lucha Libre", text: "Coyoacán, Xochimilco & Lucha Libre · Frida Kahlo Museum (Casa Azul) · Xochimilco trajineras · Lucha libre at Arena México", place: "Mexico City, Mexico" },
  { page: "mexico-city", day: 4, title: "Teotihuacan Day Trip & Departure", text: "Teotihuacan Day Trip & Departure · Bus to Teotihuacan · The Avenue of the Dead & the pyramids · Tacos al pastor & the ride to MEX", place: "Mexico City, Mexico" },
  { page: "yellowstone", day: 1, title: "Bozeman Airport, Paradise Valley & Mammoth Hot Springs", text: "Bozeman Airport, Paradise Valley & Mammoth Hot Springs · Bozeman Airport (BZN), the hire car & Paradise Valley · Mammoth Hot Springs & the terraces · Gardiner & the Roosevelt Arch", place: "Yellowstone National Park, USA" },
  { page: "yellowstone", day: 2, title: "Lamar Valley at Dawn, the Lower Falls & Hayden Valley", text: "Lamar Valley at Dawn, the Lower Falls & Hayden Valley · Lamar Valley wildlife at sunrise · The Grand Canyon of the Yellowstone: Brink of the Lower Falls & Artist Point · Hayden Valley at dusk", place: "Yellowstone National Park, USA" },
  { page: "yellowstone", day: 3, title: "Yellowstone Lake, West Thumb & Old Faithful", text: "Yellowstone Lake, West Thumb & Old Faithful · Yellowstone Lake & West Thumb Geyser Basin · Old Faithful & the Upper Geyser Basin · A sunset eruption & the Old Faithful Inn", place: "Yellowstone National Park, USA" },
  { page: "yellowstone", day: 4, title: "Grand Prismatic Spring, Norris & the Drive to Bozeman", text: "Grand Prismatic Spring, Norris & the Drive to Bozeman · Grand Prismatic Spring & the Fairy Falls overlook · Norris Geyser Basin · West Yellowstone, Gallatin Canyon & Bozeman Airport", place: "Yellowstone National Park, USA" },
  { page: "vietnam", day: 1, title: "Arrival in Hanoi, Hoan Kiem Lake & Water Puppets", text: "Arrival in Hanoi, Hoan Kiem Lake & Water Puppets · Arrival at Noi Bai (HAN) & into the Old Quarter · Hoan Kiem Lake & Ngoc Son Temple · Thang Long Water Puppet Theatre", place: "Vietnam" },
  { page: "vietnam", day: 2, title: "Ba Dinh, the Temple of Literature & Street Food", text: "Ba Dinh, the Temple of Literature & Street Food · Ho Chi Minh Mausoleum & One Pillar Pagoda · Temple of Literature & a word on Train Street · Old Quarter street food", place: "Vietnam" },
  { page: "vietnam", day: 3, title: "A Day Cruise on Ha Long Bay", text: "A Day Cruise on Ha Long Bay · Transfer to Ha Long · Caves, kayaks & karst islands · Back in Hanoi & the night market", place: "Vietnam" },
  { page: "vietnam", day: 4, title: "Fly to Hue & the Imperial City", text: "Fly to Hue & the Imperial City · Flight from Hanoi to Hue · Hue Imperial City · Perfume River & bun bo Hue", place: "Vietnam" },
  { page: "vietnam", day: 5, title: "Khai Dinh Tomb & the Hai Van Pass to Hoi An", text: "Khai Dinh Tomb & the Hai Van Pass to Hoi An · Tomb of Khai Dinh · Over the Hai Van Pass · First evening in Hoi An", place: "Vietnam" },
  { page: "vietnam", day: 6, title: "Hoi An Ancient Town, Tailors & An Bang Beach", text: "Hoi An Ancient Town, Tailors & An Bang Beach · Hoi An Ancient Town & the Japanese Bridge · Tailors & An Bang Beach · Lanterns on the Thu Bon River", place: "Vietnam" },
  { page: "vietnam", day: 7, title: "Marble Mountains, Da Nang & Departure", text: "Marble Mountains, Da Nang & Departure · Marble Mountains · My Khe Beach & Han Market · Fly out from Da Nang (DAD)", place: "Vietnam" },
  { page: "kyoto", day: 1, title: "Arrival, Nishiki Market & the Kamo River", text: "Arrival, Nishiki Market & the Kamo River · Arrival at Kansai Airport & the Haruka express to Kyoto · Nishiki Market & the Teramachi arcade · Pontocho Alley & the Kamo River", place: "Kyoto, Japan" },
  { page: "kyoto", day: 2, title: "Fushimi Inari, Kiyomizu-dera & Gion", text: "Fushimi Inari, Kiyomizu-dera & Gion · Fushimi Inari Taisha at dawn · Kiyomizu-dera & the Higashiyama lanes · Gion, Hanamikoji & the Shirakawa canal", place: "Kyoto, Japan" },
  { page: "kyoto", day: 3, title: "Arashiyama, Kinkaku-ji & a Local Bathhouse", text: "Arashiyama, Kinkaku-ji & a Local Bathhouse · Arashiyama Bamboo Grove & Tenryu-ji · Kinkaku-ji, the Golden Pavilion · Funaoka Onsen, a neighbourhood sento", place: "Kyoto, Japan" },
  { page: "kyoto", day: 4, title: "Ginkaku-ji, Nanzen-ji & Departure", text: "Ginkaku-ji, Nanzen-ji & Departure · Ginkaku-ji & the Philosopher's Path · Nanzen-ji & a tofu lunch · Haruka express from Kyoto Station to Kansai Airport", place: "Kyoto, Japan" },
  { page: "cape-town", day: 1, title: "Arrival, Bo-Kaap & the Waterfront at Sunset", text: "Arrival, Bo-Kaap & the Waterfront at Sunset · Arrival at Cape Town International (CPT) & the transfer into town · Bo-Kaap's painted streets & Wale Street · V&A Waterfront at sunset", place: "Cape Town, South Africa" },
  { page: "cape-town", day: 2, title: "Table Mountain, Camps Bay & Clifton", text: "Table Mountain, Camps Bay & Clifton · Table Mountain by cableway (or the Platteklip Gorge hike) · Camps Bay Beach & the promenade · Clifton 4th Beach at sunset & dinner", place: "Cape Town, South Africa" },
  { page: "cape-town", day: 3, title: "Cape Peninsula: Cape Point, Boulders Penguins & Kalk Bay", text: "Cape Peninsula: Cape Point, Boulders Penguins & Kalk Bay · Cape Point & the Cape of Good Hope · Boulders Beach penguin colony · Kalk Bay harbour & fish and chips", place: "Cape Town, South Africa" },
  { page: "cape-town", day: 4, title: "Robben Island, Kirstenbosch & Departure", text: "Robben Island, Kirstenbosch & Departure · Robben Island Museum (book ahead) · Kirstenbosch Botanical Garden (or a Constantia wine farm) · Uber to Cape Town International (CPT)", place: "Cape Town, South Africa" },
  { page: "new-orleans", day: 1, title: "Arrival, Jackson Square, Beignets & Frenchmen Street", text: "Arrival, Jackson Square, Beignets & Frenchmen Street · Louis Armstrong Airport (MSY) to the French Quarter · Jackson Square, St. Louis Cathedral & Café du Monde · Live music on Frenchmen Street", place: "New Orleans, USA" },
  { page: "new-orleans", day: 2, title: "The St. Charles Streetcar, Garden District & Lafayette Cemetery", text: "The St. Charles Streetcar, Garden District & Lafayette Cemetery · St. Charles streetcar & the Garden District mansions · Lafayette Cemetery No. 1 & lunch on Magazine Street · Audubon Park & dinner by the Riverbend", place: "New Orleans, USA" },
  { page: "new-orleans", day: 3, title: "City Park, the New Orleans Museum of Art & the Riverfront", text: "City Park, the New Orleans Museum of Art & the Riverfront · New Orleans Museum of Art & the Sculpture Garden · City Park's live oaks & Bayou St. John · Woldenberg Park, the Moonwalk & the Algiers Point ferry", place: "New Orleans, USA" },
  { page: "new-orleans", day: 4, title: "The WWII Museum, the French Market & Departure", text: "The WWII Museum, the French Market & Departure · The National WWII Museum · French Market, Royal Street & the Cabildo · Taxi or bus back to Louis Armstrong Airport", place: "New Orleans, USA" },
  { page: "alaska", day: 1, title: "Arrival, Anchorage & the Coastal Trail", text: "Arrival, Anchorage & the Coastal Trail · Arrival at Ted Stevens Airport & the bus into town · Anchorage Museum · Tony Knowles Coastal Trail & Westchester Lagoon", place: "Alaska, USA" },
  { page: "alaska", day: 2, title: "Coastal Classic to Seward & the SeaLife Center", text: "Coastal Classic to Seward & the SeaLife Center · Alaska Railroad Coastal Classic to Seward · Alaska SeaLife Center · Seward waterfront & a harbour dinner", place: "Alaska, USA" },
  { page: "alaska", day: 3, title: "Kenai Fjords Cruise & Lowell Point", text: "Kenai Fjords Cruise & Lowell Point · Lowell Point Road & the Resurrection Bay shore · Kenai Fjords National Park cruise · Downtown murals & a salmon dinner", place: "Alaska, USA" },
  { page: "alaska", day: 4, title: "Exit Glacier & the Train Back to Anchorage", text: "Exit Glacier & the Train Back to Anchorage · Exit Glacier & the Nature Center · Iditarod Mile 0 & the Seward museum · Coastal Classic back to Anchorage", place: "Alaska, USA" },
  { page: "alaska", day: 5, title: "The Denali Star: Anchorage to Denali", text: "The Denali Star: Anchorage to Denali · Denali Star train: Anchorage to Talkeetna · Hurricane Gulch & arrival at Denali Depot · Riley Creek Loop Shuttle & Horseshoe Lake Trail", place: "Alaska, USA" },
  { page: "alaska", day: 6, title: "Denali Park Bus into the Wilderness", text: "Denali Park Bus into the Wilderness · Denali transit bus to Toklat River · Sled dog kennels demonstration · Denali Visitor Center & Mountain Vista", place: "Alaska, USA" },
  { page: "alaska", day: 7, title: "Savage River & the Train Back to Anchorage", text: "Savage River & the Train Back to Anchorage · Savage River Loop · Denali Star south to Anchorage · Anchorage depot to the airport", place: "Alaska, USA" },
  { page: "guatemala", day: 1, title: "Arrival, Shuttle to Antigua, the Arch & Cerro de la Cruz", text: "Arrival, Shuttle to Antigua, the Arch & Cerro de la Cruz · Arrival at La Aurora Airport & the shuttle to Antigua · Parque Central, the Cathedral ruins & the Santa Catalina Arch · Cerro de la Cruz at golden hour & dinner", place: "Guatemala" },
  { page: "guatemala", day: 2, title: "Pacaya Volcano, Convents & Antigua's Market", text: "Pacaya Volcano, Convents & Antigua's Market · Pacaya Volcano half-day hike · Convento de las Capuchinas & La Merced · Mercado de Antigua & a local dinner", place: "Guatemala" },
  { page: "guatemala", day: 3, title: "Chichicastenango Market & the Road to Lake Atitlán", text: "Chichicastenango Market & the Road to Lake Atitlán · Shuttle to Chichicastenango & Santo Tomás church · Chichicastenango market · On to Panajachel & Calle Santander", place: "Guatemala" },
  { page: "guatemala", day: 4, title: "Boat to San Juan La Laguna & San Pedro", text: "Boat to San Juan La Laguna & San Pedro · Panajachel dock & the lancha to San Juan · San Juan La Laguna: weaving cooperatives & murals · San Pedro La Laguna & the last boat back", place: "Guatemala" },
  { page: "guatemala", day: 5, title: "Santiago Atitlán, Santa Catarina Palopó & Sunset", text: "Santiago Atitlán, Santa Catarina Palopó & Sunset · Boat to Santiago Atitlán · Santa Catarina Palopó painted houses · Panajachel lakefront, sunset & dinner", place: "Guatemala" },
  { page: "guatemala", day: 6, title: "Back to the Airport by Shuttle", text: "Back to the Airport by Shuttle · Last lake breakfast in Panajachel · Shuttle from Lake Atitlán to Guatemala City · La Aurora Airport (GUA) departures", place: "Guatemala" },
  { page: "glacier-national-park", day: 1, title: "Kalispell Airport, Avalanche Lake & Lake McDonald", text: "Kalispell Airport, Avalanche Lake & Lake McDonald · Kalispell Airport (FCA), the hire car & the drive to West Glacier · Trail of the Cedars & Avalanche Lake · Lake McDonald & Apgar Village", place: "Glacier National Park, USA" },
  { page: "glacier-national-park", day: 2, title: "Going-to-the-Sun Road, Logan Pass & Hidden Lake", text: "Going-to-the-Sun Road, Logan Pass & Hidden Lake · Going-to-the-Sun Road & the Hidden Lake Overlook · Jackson Glacier Overlook, St. Mary Lake & St. Mary Falls · Wild Goose Island Overlook & St. Mary", place: "Glacier National Park, USA" },
  { page: "glacier-national-park", day: 3, title: "Many Glacier: Grinnell Lake, Swiftcurrent & East Glacier", text: "Many Glacier: Grinnell Lake, Swiftcurrent & East Glacier · Grinnell Lake walk from Many Glacier · Many Glacier Hotel & Swiftcurrent Lake · Drive to East Glacier Park & Glacier Park Lodge", place: "Glacier National Park, USA" },
  { page: "glacier-national-park", day: 4, title: "Two Medicine, Marias Pass & the Drive to Kalispell", text: "Two Medicine, Marias Pass & the Drive to Kalispell · Two Medicine Lake & Running Eagle Falls · Marias Pass & the Goat Lick Overlook · US-2 to Kalispell Airport & the flight home", place: "Glacier National Park, USA" },
  { page: "nashville", day: 1, title: "Arrival, the Ryman, the Pedestrian Bridge & Lower Broadway", text: "Arrival, the Ryman, the Pedestrian Bridge & Lower Broadway · Nashville International Airport (BNA) to downtown · Ryman Auditorium & the John Seigenthaler Pedestrian Bridge · Live music on Lower Broadway", place: "Nashville, USA" },
  { page: "nashville", day: 2, title: "Country Music Hall of Fame, the Parthenon & the Station Inn", text: "Country Music Hall of Fame, the Parthenon & the Station Inn · Country Music Hall of Fame and Museum · Centennial Park & the Parthenon · Bluegrass at the Station Inn", place: "Nashville, USA" },
  { page: "nashville", day: 3, title: "State Capitol, Bicentennial Mall, the Farmers' Market & Departure", text: "State Capitol, Bicentennial Mall, the Farmers' Market & Departure · Tennessee State Capitol, Bicentennial Mall & the Farmers' Market · National Museum of African American Music · WeGo bus or taxi back to Nashville International Airport", place: "Nashville, USA" },
  { page: "osaka", day: 1, title: "Arrival, Kuromon Market & Dotonbori", text: "Arrival, Kuromon Market & Dotonbori · Arrival at Kansai Airport & the Rapi:t to Namba · Kuromon Market & a food crawl · Dotonbori & Hozenji Yokocho", place: "Osaka, Japan" },
  { page: "osaka", day: 2, title: "Osaka Castle, Nakanoshima & Umeda Sky Building", text: "Osaka Castle, Nakanoshima & Umeda Sky Building · Osaka Castle & its moats · Nakanoshima & the Central Public Hall · Umeda Sky Building's Floating Garden Observatory", place: "Osaka, Japan" },
  { page: "osaka", day: 3, title: "Sumiyoshi Taisha, Shinsekai & Kushikatsu", text: "Sumiyoshi Taisha, Shinsekai & Kushikatsu · Sumiyoshi Taisha & the Sorihashi bridge · Shinsekai & Tsutenkaku Tower · Kushikatsu dinner in Shinsekai", place: "Osaka, Japan" },
  { page: "osaka", day: 4, title: "Minoo Falls, Okonomiyaki & Departure", text: "Minoo Falls, Okonomiyaki & Departure · Minoo Falls & the Minoo Park trail · Okonomiyaki lunch & Shinsaibashi-suji · Rapi:t from Namba to Kansai Airport", place: "Osaka, Japan" },
  { page: "porto", day: 1, title: "Arrival, São Bento Station, Ribeira & the Dom Luís I Bridge", text: "Arrival, São Bento Station, Ribeira & the Dom Luís I Bridge · Francisco Sá Carneiro Airport (OPO) to the centre by Metro · São Bento Station & the Ribeira waterfront · Dom Luís I Bridge at dusk & dinner by the river", place: "Porto, Portugal" },
  { page: "porto", day: 2, title: "Livraria Lello, Clérigos Tower, Palácio da Bolsa & Port Cellars", text: "Livraria Lello, Clérigos Tower, Palácio da Bolsa & Port Cellars · Livraria Lello & the Clérigos Tower · Palácio da Bolsa & lunch on Rua das Flores · Port cellars in Vila Nova de Gaia", place: "Porto, Portugal" },
  { page: "porto", day: 3, title: "Serralves, Foz do Douro & a Francesinha Dinner", text: "Serralves, Foz do Douro & a Francesinha Dinner · Serralves Museum, villa & park · Foz do Douro & the Atlantic promenade · Foz sunset & a francesinha at Café Santiago", place: "Porto, Portugal" },
  { page: "porto", day: 4, title: "Bolhão Market, Casa da Música & Departure", text: "Bolhão Market, Casa da Música & Departure · Mercado do Bolhão & Rua de Santa Catarina · Casa da Música tour · Metro Line E back to Francisco Sá Carneiro Airport", place: "Porto, Portugal" },
];

/* ---------- Seasonal picks (home page tiles link to browse?season=...) ---------- */
const SEASON_PICKS = {
  autumn: { title: "Autumn Escapes", ids: ["seoul","toscana","utah-national-parks","new-york-city","sedona","zhangjiajie","nepal","beijing"] },
  christmas: { title: "Christmas Magic", ids: ["colmar","vienna","berlin","luxembourg","nuremberg","dresden","strasbourg","copenhagen","prague","budapest","quebec-city","munich"] },
  "summer-in-winter": { title: "Summer in Winter", ids: ["thailand","bangkok-phuket","canary-islands","tenerife","singapore","egypt","luang-prabang","waitomo","dubai","sharm-el-sheikh","curacao","san-juan","gran-canaria","malaga","alicante","socotra"] },
  "self-drive": { title: "Self-Drive Road Trips", ids: ["iceland-ring-road", "yellowstone","pacific-coast-highway","north-coast-500","wild-atlantic-way","route-66","iceland","scottish-highlands","toscana","puglia","algarve","utah-national-parks","bavaria","valensole","bardenas-reales","albania","lofoten"] },
  winter: { title: "Winter Retreats", ids: ["st-moritz","abisko","iceland","hakone","mount-fuji","vatnajokull","borovets","mardin","livigno","schladming","val-gardena-ski","lapland","tromso","megeve","uludag","niseko","whistler","kopaonik","jahorina","gudauri"] },
};

/* ---------- Live weather (Open-Meteo, free, no API key required) ---------- */
const WEATHER_CODES = {
  0: ["☀️", "Clear sky"], 1: ["🌤️", "Mostly clear"], 2: ["⛅", "Partly cloudy"], 3: ["☁️", "Overcast"],
  45: ["🌫️", "Foggy"], 48: ["🌫️", "Foggy"],
  51: ["🌦️", "Light drizzle"], 53: ["🌦️", "Drizzle"], 55: ["🌧️", "Heavy drizzle"],
  61: ["🌦️", "Light rain"], 63: ["🌧️", "Rain"], 65: ["🌧️", "Heavy rain"],
  71: ["🌨️", "Light snow"], 73: ["🌨️", "Snow"], 75: ["❄️", "Heavy snow"],
  80: ["🌦️", "Rain showers"], 81: ["🌧️", "Rain showers"], 82: ["⛈️", "Violent showers"],
  95: ["⛈️", "Thunderstorm"], 96: ["⛈️", "Thunderstorm"], 99: ["⛈️", "Thunderstorm"],
};

async function fetchDestinationWeather(lat, lon) {
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&temperature_unit=fahrenheit`);
  if (!res.ok) throw new Error("Weather request failed");
  const data = await res.json();
  const temp = Math.round(data.current.temperature_2m);
  const [icon, label] = WEATHER_CODES[data.current.weather_code] || ["🌡️", "Current conditions"];
  return { temp, icon, label };
}

/* ---------- Saved Trips (persisted in localStorage across visits) ---------- */
const SAVED_TRIPS_KEY = "wanderlist_saved_trips";

function getSavedTrips() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_TRIPS_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}

function setSavedTrips(list) {
  try { localStorage.setItem(SAVED_TRIPS_KEY, JSON.stringify(list)); } catch (e) {}
}

function isTripSaved(id) {
  return getSavedTrips().includes(id);
}

function toggleTripSaved(id) {
  const list = getSavedTrips();
  const index = list.indexOf(id);
  if (index === -1) list.push(id); else list.splice(index, 1);
  setSavedTrips(list);
  return list.includes(id);
}

function currentPageId() {
  return window.location.pathname.split("/").pop() || "index";
}

/* ---------- Taste profile: what the visitor searched / filtered / opened (powers Surprise Me) ---------- */
// Stored only in this browser (localStorage); never sent anywhere.
const TASTE_KEY = "wanderlist_taste";
const TASTE_MAX_EVENTS = 60;
const TASTE_MAX_SURPRISED = 12;
const STYLE_TAGS = {
  "mountain": "Mountain Escapes",
  "beach": "Beach & Coastal",
  "modern-city": "Modern Cities",
  "historic-city": "Historic Old Towns",
  "road-trip": "Road Trips & National Parks",
  "lakes-nature": "Lakes & Nature",
};
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function getTaste() {
  try {
    const raw = JSON.parse(localStorage.getItem(TASTE_KEY));
    if (raw && Array.isArray(raw.events)) return { events: raw.events, surprised: Array.isArray(raw.surprised) ? raw.surprised : [] };
  } catch (e) {}
  return { events: [], surprised: [] };
}

function setTaste(taste) {
  try { localStorage.setItem(TASTE_KEY, JSON.stringify(taste)); } catch (e) {}
}

function recordTaste(kind, value) {
  if (!value) return;
  const taste = getTaste();
  const last = taste.events[taste.events.length - 1];
  if (last && last.k === kind && last.v === value) return; // reloads / repeated callbacks aren't new interest
  taste.events.push({ k: kind, v: value, t: Date.now() });
  taste.events = taste.events.slice(-TASTE_MAX_EVENTS);
  setTaste(taste);
}

function rememberSurprised(id) {
  const taste = getTaste();
  taste.surprised = [...taste.surprised.filter((x) => x !== id), id].slice(-TASTE_MAX_SURPRISED);
  setTaste(taste);
}

function clearTaste() {
  try { localStorage.removeItem(TASTE_KEY); } catch (e) {}
}

function tripCostMid(cost) {
  const m = /\$([\d,]+)-([\d,]+)/.exec(cost || "");
  return m ? (parseInt(m[1].replace(/,/g, ""), 10) + parseInt(m[2].replace(/,/g, ""), 10)) / 2 : null;
}

function tripDays(duration) {
  const m = /(\d+)/.exec(duration || "");
  return m ? parseInt(m[1], 10) : null;
}

// "Apr – Jun, Sep – Oct", "Year-round (Oct – Apr best)", "Late Jun – Late Jul (peak early-mid Jul)" -> Set of month indexes
function seasonMonths(str) {
  const out = new Set();
  const clean = String(str || "").replace(/\([^)]*\)/g, "");
  if (/year-round/i.test(clean) || !clean.trim()) { for (let i = 0; i < 12; i++) out.add(i); return out; }
  clean.split(",").forEach((part) => {
    const months = (part.replace(/\b(mid|late|early)\b/gi, "").match(/[A-Za-z]{3}/g) || [])
      .map((t) => MONTH_NAMES.findIndex((n) => n.slice(0, 3).toLowerCase() === t.toLowerCase()))
      .filter((i) => i >= 0);
    if (!months.length) return;
    const from = months[0], to = months[months.length - 1];
    for (let i = from; ; i = (i + 1) % 12) { out.add(i); if (i === to) break; }
  });
  return out;
}

function buildTasteProfile() {
  const p = { style: {}, continent: {}, country: {}, seen: new Set(), costs: [], days: [], queries: [], signals: 0 };
  const add = (map, key, amount) => { if (key) map[key] = (map[key] || 0) + amount; };
  const ingest = (trip, amount) => {
    add(p.style, trip.tag, amount);
    add(p.continent, trip.continent, amount);
    add(p.country, trip.country, amount);
    const cost = tripCostMid(trip.cost);
    if (cost) p.costs.push([cost, amount]);
    const days = tripDays(trip.duration);
    if (days) p.days.push([days, amount]);
  };

  getTaste().events.slice().reverse().forEach((ev, i) => { // newest first, older interest fades
    const decay = Math.pow(0.93, i);
    if (ev.k === "view") {
      const trip = TRIP_CATALOG[ev.v];
      if (!trip) return;
      p.seen.add(ev.v);
      ingest(trip, decay);
      p.signals++;
    } else if (ev.k === "style") {
      if (!STYLE_TAGS[ev.v]) return;
      add(p.style, STYLE_TAGS[ev.v], 1.5 * decay);
      p.signals++;
    } else if (ev.k === "continent") {
      add(p.continent, ev.v, 1.5 * decay);
      p.signals++;
    } else if (ev.k === "query") {
      const q = String(ev.v).trim().toLowerCase();
      if (q.length < 3) return;
      const hits = Object.entries(TRIP_CATALOG).filter(([, t]) => [t.place, t.title, t.country].some((s) => s.toLowerCase().includes(q)));
      if (!hits.length || hits.length > 25) return;
      p.queries.push(String(ev.v).trim());
      hits.forEach(([, t]) => ingest(t, (2 * decay) / hits.length));
      if (hits.length === 1) p.seen.add(hits[0][0]);
      p.signals++;
    }
  });

  getSavedTrips().forEach((id) => {
    const trip = TRIP_CATALOG[id];
    if (!trip) return;
    p.seen.add(id);
    ingest(trip, 2);
    p.signals++;
  });
  return p;
}

function weightedLogCenter(pairs) {
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  return total > 0 ? Math.exp(pairs.reduce((s, [v, w]) => s + Math.log(v) * w, 0) / total) : null;
}

function topKey(map) {
  return Object.entries(map).sort((a, b) => b[1] - a[1])[0] || null;
}

function formatTripCost(cost, code) {
  const m = /\$([\d,]+)-([\d,]+)(.*)/.exec(cost || "");
  if (!m) return cost || "";
  const { symbol } = CURRENCIES[code];
  const low = convertUsd(parseInt(m[1].replace(/,/g, ""), 10), code).toLocaleString();
  const high = convertUsd(parseInt(m[2].replace(/,/g, ""), 10), code).toLocaleString();
  return `${symbol}${low}-${high}${m[3]}`;
}

// Relevant but unexpected: close to what the visitor has been looking at (style, region, budget,
// length, season), but a trip and country they haven't opened yet. With too little history it
// falls back to a random pick that leans towards what is in season.
function pickSurpriseTrip(excludeIds) {
  const profile = buildTasteProfile();
  const personal = profile.signals >= 2;
  const here = currentPageId().replace(/\.html$/, "");
  const month = new Date().getMonth();
  const target = (month + 1) % 12; // people usually travel in the next month or two
  const norm = (map) => Math.max(0.0001, ...Object.values(map));
  const maxStyle = norm(profile.style), maxContinent = norm(profile.continent), maxCountry = norm(profile.country);
  const costCenter = weightedLogCenter(profile.costs);
  const daysCenter = weightedLogCenter(profile.days);
  const entries = Object.entries(TRIP_CATALOG);
  const recent = new Set([...(excludeIds || []), ...getTaste().surprised.slice(-8)]);

  let pool = entries.filter(([id]) => id !== here && !recent.has(id) && !(personal && profile.seen.has(id)));
  if (!pool.length) pool = entries.filter(([id]) => id !== here && !(excludeIds || []).includes(id));
  if (!pool.length) pool = entries;

  const scored = [];
  pool.forEach(([id, trip]) => {
    const months = seasonMonths(trip.season);
    const seasonA = months.has(target) ? 1 : (months.has(month) || months.has((target + 1) % 12)) ? 0.5 : 0;
    const styleA = (profile.style[trip.tag] || 0) / maxStyle;
    const continentA = (profile.continent[trip.continent] || 0) / maxContinent;
    const countryA = (profile.country[trip.country] || 0) / maxCountry;
    const cost = tripCostMid(trip.cost), days = tripDays(trip.duration);
    const budgetA = costCenter && cost ? Math.exp(-Math.abs(Math.log(cost / costCenter)) * 1.5) : 0.5;
    const lengthA = daysCenter && days ? Math.exp(-Math.abs(days - daysCenter) / 4) : 0.5;
    let score;
    if (personal) {
      const relevance = 0.38 * styleA + 0.17 * continentA + 0.2 * budgetA + 0.2 * seasonA + 0.05 * lengthA;
      const novelty = countryA < 0.15 ? 1 : 1 - countryA;
      score = 0.65 * relevance + 0.35 * novelty + Math.random() * 0.25;
    } else {
      score = 0.35 * seasonA + Math.random();
    }
    scored.push({ id, trip, score, styleA, continentA, countryA, budgetA, seasonA });
  });
  // Pick among the best few (weighted by score) so repeated clicks do not keep returning the same trip.
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 6);
  const weights = top.map((c) => Math.exp(c.score * 5));
  let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
  let best = top[0];
  for (let i = 0; i < top.length; i++) { roll -= weights[i]; if (roll <= 0) { best = top[i]; break; } }

  // Plain-language explanation of why this trip came up.
  const fits = [];
  if (personal && best.styleA >= 0.4) fits.push(`your interest in ${best.trip.tag.toLowerCase()}`);
  if (personal && best.continentA >= 0.5 && best.styleA < 0.4) fits.push(`your interest in ${best.trip.continent}`);
  if (personal && costCenter && best.budgetA >= 0.7) fits.push("your usual budget");
  if (best.seasonA === 1) fits.push(`${MONTH_NAMES[target]} being a good time to go`);
  let why;
  if (!personal) {
    why = best.seasonA === 1
      ? `Not much search history yet, so this is a random pick, leaning towards trips that are in season right now.`
      : "Not much search history yet, so this is a random pick from all our itineraries.";
  } else {
    const novel = best.countryA < 0.15 ? `, in ${best.trip.country}, somewhere you haven't looked yet` : "";
    why = fits.length
      ? `Picked to match ${fits.join(", ").replace(/, ([^,]*)$/, " and $1")}${novel}.`
      : `A fresh pick based on what you've been browsing${novel}.`;
  }

  // "Based on" chips: the signals that actually fed the pick.
  const chips = [];
  if (personal) {
    [...new Set(profile.queries)].slice(0, 2).forEach((q) => chips.push(`Searched “${q}”`));
    const style = topKey(profile.style), continent = topKey(profile.continent);
    if (style) chips.push(style[0]);
    if (continent) chips.push(continent[0]);
    if (costCenter) chips.push(`Budget ~${CURRENCIES[getCurrency()].symbol}${convertUsd(Math.round(costCenter), getCurrency()).toLocaleString()}`);
  }
  chips.push(`Timed for ${MONTH_NAMES[target]}`);

  return { id: best.id, trip: best.trip, why, chips, personal };
}

/* ---------- One-time migration: page ids used to end in ".html" before clean URLs ---------- */
function migrateLegacyPageIds() {
  // Itineraries that changed address: keep a visitor's saved trips, packing ticks and taste history.
  const SLUG_MOVES = { "itinerary": "tokyo-kyoto", "rainbow-mountain": "cusco" };
  try {
    const savedNow = getSavedTrips();
    if (savedNow.some((id) => SLUG_MOVES[id])) setSavedTrips([...new Set(savedNow.map((id) => SLUG_MOVES[id] || id))]);
  } catch (e) {}
  try {
    Object.keys(SLUG_MOVES).forEach((oldId) => {
      const oldKey = `wanderlist_packing_${oldId}`, newKey = `wanderlist_packing_${SLUG_MOVES[oldId]}`;
      const val = localStorage.getItem(oldKey);
      if (val !== null) { if (localStorage.getItem(newKey) === null) localStorage.setItem(newKey, val); localStorage.removeItem(oldKey); }
    });
  } catch (e) {}
  try {
    const taste = getTaste();
    let moved = false;
    taste.events.forEach((ev) => { if (SLUG_MOVES[ev.v]) { ev.v = SLUG_MOVES[ev.v]; moved = true; } });
    if (taste.surprised.some((id) => SLUG_MOVES[id])) { taste.surprised = [...new Set(taste.surprised.map((id) => SLUG_MOVES[id] || id))]; moved = true; }
    if (moved) setTaste(taste);
  } catch (e) {}
  try {
    const saved = getSavedTrips();
    let changed = false;
    const migrated = saved.map((id) => {
      if (typeof id === "string" && id.endsWith(".html")) { changed = true; return id.slice(0, -5); }
      return id;
    });
    if (changed) setSavedTrips([...new Set(migrated)]);
  } catch (e) {}

  try {
    const keysToMigrate = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.indexOf("wanderlist_packing_") === 0 && key.slice(-5) === ".html") {
        keysToMigrate.push(key);
      }
    }
    keysToMigrate.forEach((oldKey) => {
      const newKey = oldKey.slice(0, -5);
      if (localStorage.getItem(newKey) === null) {
        localStorage.setItem(newKey, localStorage.getItem(oldKey));
      }
      localStorage.removeItem(oldKey);
    });
  } catch (e) {}
}

/* ---------- Currency display (fixed approximate rates, USD is the source of truth) ---------- */
const CURRENCY_KEY = "wanderlist_currency";
const CURRENCIES = {
  USD: { symbol: "$", rate: 1, step: 10 },
  EUR: { symbol: "€", rate: 0.92, step: 10 },
  GBP: { symbol: "£", rate: 0.79, step: 10 },
  JPY: { symbol: "¥", rate: 149, step: 500 },
  CAD: { symbol: "CA$", rate: 1.36, step: 10 },
  AUD: { symbol: "AU$", rate: 1.52, step: 10 },
};

function getCurrency() {
  return CURRENCIES[localStorage.getItem(CURRENCY_KEY)] ? localStorage.getItem(CURRENCY_KEY) : "USD";
}

function convertUsd(usdAmount, code) {
  const { rate, step } = CURRENCIES[code];
  return Math.round((usdAmount * rate) / step) * step;
}

/* ---------- Trip-search autocomplete dropdown ----------
   Attaches a dropdown to a text input that lists ONLY trips that
   actually exist on the site (sourced from TRIP_CATALOG), plus any
   specific day inside another trip's itinerary whose title or
   activities mention the query (sourced from DAY_INDEX) — e.g.
   searching "Ruakuri Cave" surfaces Waitomo Day 2 even though
   "Ruakuri" never appears in a destination name. Selecting a
   destination match fills the field (it does not navigate away), so
   the rest of the search form (travel style, duration) still applies
   when the user submits. Selecting a day match navigates straight to
   that day on its destination page. Pass onSelect to react to a
   destination pick, e.g. to re-run a live filter. */
// Lower-cases and strips accents, so "uludag", "tromso" and "malaga" find Uludağ, Tromsø and Málaga.
function foldText(t) {
  return String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/ø/g, "o").replace(/ł/g, "l").replace(/đ/g, "d").replace(/ß/g, "ss").replace(/([a-z])\1/g, "$1"); // doubled letters count once, so "viena" finds Vienna
}

function attachTripAutocomplete(input, onSelect) {
  if (!input) return;

  const labelOf = (trip) => trip.label || trip.place;
  const entries = Object.entries(TRIP_CATALOG).sort((a, b) => labelOf(a[1]).localeCompare(labelOf(b[1])));
  const dayEntries = typeof DAY_INDEX !== "undefined" ? DAY_INDEX : [];
  const MAX_DAY_MATCHES = 6;
  const panel = document.createElement("div");
  panel.className = "search-autocomplete";
  panel.setAttribute("role", "listbox");
  input.insertAdjacentElement("afterend", panel);
  input.setAttribute("autocomplete", "off");

  let activeIndex = -1;
  let currentMatches = []; // flat list of { kind: "dest"|"day", ... } in display order

  function close() {
    panel.classList.remove("is-open");
    activeIndex = -1;
  }

  function renderActive() {
    Array.from(panel.querySelectorAll(".search-autocomplete-item")).forEach((el, i) => el.classList.toggle("is-active", i === activeIndex));
  }

  function selectDest(id, trip) {
    input.value = labelOf(trip);
    close();
    if (onSelect) onSelect(id, trip);
  }

  function selectDay(dayEntry) {
    close();
    window.location.href = `/${dayEntry.page}#day-${dayEntry.day}`;
  }

  function open(query) {
    const q = foldText(query.trim());
    const destMatches = q ? entries.filter(([, trip]) => foldText(labelOf(trip)).includes(q) || foldText(trip.place).includes(q) || foldText(trip.title).includes(q)) : entries;
    const dayMatches = q ? dayEntries.filter((d) => foldText(d.text).includes(q)).slice(0, MAX_DAY_MATCHES) : [];
    currentMatches = [
      ...destMatches.map(([id, trip]) => ({ kind: "dest", id, trip })),
      ...dayMatches.map((dayEntry) => ({ kind: "day", dayEntry })),
    ];
    activeIndex = -1;
    panel.innerHTML = "";

    if (!currentMatches.length) {
      panel.innerHTML = '<div class="search-autocomplete-empty">No trips match, try Browse All Trips instead.</div>';
      panel.classList.add("is-open");
      return;
    }

    if (destMatches.length && dayMatches.length) {
      const label = document.createElement("div");
      label.className = "search-autocomplete-section-label";
      label.textContent = "Destinations";
      panel.appendChild(label);
    }

    destMatches.forEach(([id, trip]) => {
      const item = document.createElement("div");
      item.className = "search-autocomplete-item";
      item.setAttribute("role", "option");
      item.textContent = labelOf(trip);
      item.addEventListener("mousedown", (e) => {
        e.preventDefault(); // fires before input blur, so the click always registers
        selectDest(id, trip);
      });
      panel.appendChild(item);
    });

    if (dayMatches.length) {
      if (destMatches.length) {
        const label = document.createElement("div");
        label.className = "search-autocomplete-section-label";
        label.textContent = "Specific stops in other itineraries";
        panel.appendChild(label);
      }
      dayMatches.forEach((dayEntry) => {
        const item = document.createElement("div");
        item.className = "search-autocomplete-item is-day";
        item.setAttribute("role", "option");
        const strong = document.createElement("strong");
        strong.textContent = dayEntry.title;
        const small = document.createElement("small");
        small.textContent = `Day ${dayEntry.day} · ${dayEntry.place}`;
        item.append(strong, small);
        item.addEventListener("mousedown", (e) => {
          e.preventDefault();
          selectDay(dayEntry);
        });
        panel.appendChild(item);
      });
    }

    panel.classList.add("is-open");
  }

  input.addEventListener("focus", () => open(input.value));
  input.addEventListener("input", () => open(input.value));

  input.addEventListener("keydown", (e) => {
    if (!panel.classList.contains("is-open")) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIndex = Math.min(activeIndex + 1, currentMatches.length - 1);
      renderActive();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIndex = Math.max(activeIndex - 1, 0);
      renderActive();
    } else if (e.key === "Enter" && activeIndex >= 0 && currentMatches[activeIndex]) {
      e.preventDefault();
      const match = currentMatches[activeIndex];
      if (match.kind === "day") {
        selectDay(match.dayEntry);
      } else {
        selectDest(match.id, match.trip);
      }
    } else if (e.key === "Escape") {
      close();
    }
  });

  input.addEventListener("blur", () => setTimeout(close, 120));
  document.addEventListener("click", (e) => {
    if (e.target !== input && !panel.contains(e.target)) close();
  });
}

function initWanderList() {

  migrateLegacyPageIds();

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Lazy-load real photos + fade-in on load ---------- */
  const lazyImages = document.querySelectorAll(".photo img[data-src], .day-photo img[data-src], .block-photo img[data-src], .related-card img[data-src], .style-card img[data-src]");
  function loadImage(img) {
    const reveal = () => img.classList.add("is-loaded");
    img.addEventListener("load", reveal);
    img.addEventListener("error", () => { img.style.display = "none"; });
    img.src = img.dataset.src;
    img.removeAttribute("data-src");
  }
  if (lazyImages.length) {
    if ("IntersectionObserver" in window) {
      const lazyObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            loadImage(entry.target);
            lazyObserver.unobserve(entry.target);
          }
        });
      }, { rootMargin: "300px 0px" });
      lazyImages.forEach((img) => lazyObserver.observe(img));
    } else {
      lazyImages.forEach(loadImage);
    }
  }

  // Eager images (e.g. itinerary cover) already carry a real src — just wire the fade-in.
  document.querySelectorAll(".photo img:not([data-src]), .day-photo img:not([data-src]), .related-card img:not([data-src])").forEach((img) => {
    const reveal = () => img.classList.add("is-loaded");
    if (img.complete && img.naturalWidth > 0) {
      reveal();
    } else {
      img.addEventListener("load", reveal);
      img.addEventListener("error", () => { img.style.display = "none"; });
    }
  });

  /* ---------- Custom trip-length picker (condenses the day-by-day to N days) ---------- */
  const durationOptions = document.getElementById("durationOptions");
  if (durationOptions) {
    const dayItems = Array.from(document.querySelectorAll("#dayList .day-item"));
    const totalDays = dayItems.length;
    const note = document.getElementById("durationNote");
    const durationLabel = document.querySelector(".duration-picker-label");
    if (durationLabel) { durationLabel.id = durationLabel.id || "durationLabel"; durationOptions.setAttribute("role", "group"); durationOptions.setAttribute("aria-labelledby", durationLabel.id); }
    note.setAttribute("aria-live", "polite");
    const syncPressed = () => durationOptions.querySelectorAll(".duration-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.classList.contains("active"))));
    syncPressed();

    function rankedDays() {
      return dayItems.slice().sort((a, b) => {
        const pa = parseInt(a.dataset.priority || a.querySelector(".day-number").textContent, 10);
        const pb = parseInt(b.dataset.priority || b.querySelector(".day-number").textContent, 10);
        return pa - pb;
      });
    }

    function applyDuration(n) {
      n = Math.max(1, Math.min(n, 14));
      if (n >= totalDays) {
        dayItems.forEach((d) => d.classList.remove("duration-hidden"));
        note.hidden = true;
        return;
      }
      const keep = new Set(rankedDays().slice(0, n));
      dayItems.forEach((d) => d.classList.toggle("duration-hidden", !keep.has(d)));
      note.hidden = false;
      note.innerHTML = `Showing our recommended ${n}-day plan for this trip. <a data-show-all>Show the full ${totalDays}-day itinerary</a>`;
    }

    /* One button for every trip length, 1 day up to the full itinerary */
    if (totalDays > 1) {
      durationOptions.textContent = "";
      for (let n = 1; n <= totalDays; n++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "filter-chip duration-btn" + (n === totalDays ? " active" : "");
        b.dataset.days = String(n);
        b.textContent = n === totalDays ? `${n} Days (Full)` : `${n} ${n === 1 ? "Day" : "Days"}`;
        durationOptions.appendChild(b);
      }
      syncPressed();
    }

    /* Cost for the chosen length: the trip's budget range scaled to N days, with a small fixed share
       (getting there, first night, airport transfers) that does not shrink with fewer days. */
    const budgetEl = Array.from(document.querySelectorAll(".meta-item")).filter((i) => i.querySelector(".label")?.textContent.trim() === "Est. Budget").map((i) => i.querySelector(".value"))[0];
    const budgetMatch = budgetEl && budgetEl.textContent.trim().match(/^\$([\d,]+)-([\d,]+)/);
    const usdLow = budgetMatch ? parseInt(budgetMatch[1].replace(/,/g, ""), 10) : 0;
    const usdHigh = budgetMatch ? parseInt(budgetMatch[2].replace(/,/g, ""), 10) : 0;
    const FIXED_SHARE = 0.15;
    const round5 = (v) => Math.max(5, Math.round(v / 5) * 5);
    const estimateFor = (n) => {
      const f = FIXED_SHARE + (1 - FIXED_SHARE) * n / totalDays;
      return [round5(usdLow * f), round5(usdHigh * f)];
    };
    const durationEl = Array.from(document.querySelectorAll(".meta-item")).filter((i) => i.querySelector(".label")?.textContent.trim() === "Duration").map((i) => i.querySelector(".value"))[0];
    const durationFull = durationEl ? durationEl.textContent : "";
    let costBox = null, costLadder = null, currentDays = totalDays;
    if (usdLow && usdHigh && totalDays > 1) {
      costBox = document.createElement("div");
      costBox.className = "duration-cost";
      costBox.id = "durationCost";
      costBox.innerHTML =
        '<div class="duration-ladder" role="group" aria-label="Estimated cost by trip length"></div>' +
        '<p class="duration-cost-foot">Estimates per person, based on this trip’s budget range: lodging, meals, local transport and activities, excluding international flights. The lower figure is the cheapest way to do it, the higher one a more comfortable version. Real costs vary with season and spending habits.</p>';
      note.insertAdjacentElement("afterend", costBox);
      costLadder = costBox.querySelector(".duration-ladder");
      costLadder.style.setProperty("--cols", String(totalDays <= 5 ? totalDays : Math.ceil(totalDays / 2)));
      for (let n = 1; n <= totalDays; n++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "duration-ladder-cell";
        cell.dataset.days = String(n);
        cell.innerHTML = `<span class="dl-days">${n} ${n === 1 ? "day" : "days"}</span><span class="dl-price"></span>`;
        costLadder.appendChild(cell);
      }
    }
    function renderDurationCost() {
      if (!costBox) return;
      const code = getCurrency();
      const sym = CURRENCIES[code].symbol;
      const fmt = (usd) => sym + convertUsd(usd, code).toLocaleString();
      const range = (l, h) => fmt(l) + "-" + convertUsd(h, code).toLocaleString();
      const [lo, hi] = estimateFor(currentDays);
      /* keep the Est. Budget and Duration facts at the top of the page in step with the chosen length */
      if (budgetEl) {
        budgetEl.dataset.usdLow = String(lo); budgetEl.dataset.usdHigh = String(hi); budgetEl.dataset.tier = ""; budgetEl.dataset.suffix = "";
        budgetEl.textContent = range(lo, hi);
      }
      if (durationEl) durationEl.textContent = currentDays === totalDays ? durationFull : `${currentDays} ${currentDays === 1 ? "Day" : "Days"}`;
      costLadder.querySelectorAll(".duration-ladder-cell").forEach((cell) => {
        const n = parseInt(cell.dataset.days, 10);
        const [l, h] = estimateFor(n);
        cell.querySelector(".dl-price").textContent = range(l, h);
        const on = n === currentDays;
        cell.classList.toggle("active", on);
        cell.setAttribute("aria-pressed", String(on));
      });
    }

    function selectDays(n) {
      currentDays = n;
      durationOptions.querySelectorAll(".duration-btn").forEach((b) => b.classList.toggle("active", parseInt(b.dataset.days, 10) === n));
      syncPressed();
      applyDuration(n);
      renderDurationCost();
    }

    durationOptions.addEventListener("click", (e) => {
      const btn = e.target.closest(".duration-btn");
      if (btn) selectDays(parseInt(btn.dataset.days, 10));
    });
    if (costLadder) costLadder.addEventListener("click", (e) => {
      const cell = e.target.closest(".duration-ladder-cell");
      if (cell) selectDays(parseInt(cell.dataset.days, 10));
    });
    window.addEventListener("currencychange", renderDurationCost);
    renderDurationCost();

    note.addEventListener("click", (e) => {
      if (!e.target.hasAttribute("data-show-all")) return;
      selectDays(totalDays);
    });
  }

  /* ---------- Itinerary: block paragraphs show at most 3 lines, the rest folds behind "Read more" ---------- */
  document.querySelectorAll(".block-content p, .info-narrow p").forEach((p) => {
    p.classList.add("is-clamped");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "read-more";
    btn.textContent = "Read more";
    btn.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", () => {
      const open = !p.classList.toggle("is-clamped");
      btn.textContent = open ? "Show less" : "Read more";
      btn.setAttribute("aria-expanded", String(open));
    });
    p.insertAdjacentElement("afterend", btn);
    /* only offer the button when the text really is longer than 3 lines (re-checked when a day opens or the width changes) */
    const check = () => { if (p.classList.contains("is-clamped") && p.clientHeight > 0) btn.hidden = !(p.scrollHeight > p.clientHeight + 1); };
    if ("ResizeObserver" in window) new ResizeObserver(check).observe(p); else btn.hidden = false;
  });

  /* ---------- Scroll-reveal ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  if (revealEls.length) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("in-view"));
    } else {
      const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
      revealEls.forEach((el) => revealObserver.observe(el));
    }
  }

  /* ---------- Sticky header scroll shadow ---------- */
  const siteHeader = document.querySelector(".site-header");
  if (siteHeader) {
    const homeHero = document.body.classList.contains("home-page") ? document.querySelector(".hero") : null;
    const updateHeaderState = () => {
      siteHeader.classList.toggle("scrolled", window.scrollY > 8);
      if (homeHero) siteHeader.classList.toggle("is-solid", window.scrollY > homeHero.offsetHeight - siteHeader.offsetHeight);
    };
    window.addEventListener("resize", updateHeaderState);
    updateHeaderState();
    window.addEventListener("scroll", updateHeaderState, { passive: true });
  }

  /* ---------- Mobile nav toggle ---------- */
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      navToggle.classList.toggle("open");
      navLinks.classList.toggle("mobile-open");
    });
  }

  /* ---------- Currency selector ---------- */
  const currencySelect = document.getElementById("currencySelect");
  if (currencySelect) {
    const costRe = /^(\$+ · )?\$([\d,]+)-([\d,]+)(\/person)?$/;

    const costEls = Array.from(document.querySelectorAll(".trip-card .cost")).concat(
      Array.from(document.querySelectorAll(".meta-item")).filter(
        (item) => item.querySelector(".label")?.textContent.trim() === "Est. Budget"
      ).map((item) => item.querySelector(".value"))
    ).filter(Boolean);

    costEls.forEach((el) => {
      if (el.dataset.usdLow) return;
      const match = el.textContent.trim().match(costRe);
      if (!match) return;
      el.dataset.usdLow = match[2].replace(/,/g, "");
      el.dataset.usdHigh = match[3].replace(/,/g, "");
      el.dataset.tier = match[1] || "";
      el.dataset.suffix = match[4] || "";
    });

    function renderCosts(code) {
      const { symbol } = CURRENCIES[code];
      costEls.forEach((el) => {
        if (!el.dataset.usdLow) return;
        const low = convertUsd(parseInt(el.dataset.usdLow, 10), code).toLocaleString();
        const high = convertUsd(parseInt(el.dataset.usdHigh, 10), code).toLocaleString();
        el.textContent = `${el.dataset.tier}${symbol}${low}-${high}${el.dataset.suffix}`;
      });
    }

    const currencyDropdown = initCustomDropdown(currencySelect, () => {
      localStorage.setItem(CURRENCY_KEY, currencySelect.dataset.value);
      renderCosts(currencySelect.dataset.value);
      window.dispatchEvent(new Event("currencychange"));
    });
    currencyDropdown.selectValue(getCurrency());
  }

  /* ---------- Itinerary photos: click to enlarge ---------- */
  const zoomPhotos = Array.from(document.querySelectorAll(".day-photo, .block-photo")).filter((p) => p.querySelector("img"));
  if (zoomPhotos.length) {
    let box = null, boxImg, boxCaption, boxCount, boxPrev, boxNext, boxClose, boxFocus = null, boxIndex = 0, touchX = null;

    function bigSrc(url) {
      return url.replace(/\/(?:500|960)px-/, "/1280px-").replace(/([?&])w=\d+/, "$1w=1600");
    }
    function photoInfo(photo) {
      const img = photo.querySelector("img");
      return { src: img.currentSrc || img.src || img.dataset.src || "", alt: img.alt || "" };
    }
    function buildLightbox() {
      box = document.createElement("div");
      box.className = "lightbox";
      box.hidden = true;
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-label", "Photo viewer");
      const fig = document.createElement("figure");
      fig.className = "lightbox-figure";
      boxImg = document.createElement("img");
      boxImg.className = "lightbox-img";
      boxCaption = document.createElement("figcaption");
      boxCaption.className = "lightbox-caption";
      boxCount = document.createElement("span");
      boxCount.className = "lightbox-count";
      fig.append(boxImg, boxCaption);
      const mk = (cls, label, text) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "lightbox-btn " + cls;
        b.setAttribute("aria-label", label);
        b.textContent = text;
        return b;
      };
      boxClose = mk("lightbox-close", "Close photo", "×");
      boxPrev = mk("lightbox-prev", "Previous photo", "‹");
      boxNext = mk("lightbox-next", "Next photo", "›");
      box.append(fig, boxClose, boxPrev, boxNext);
      document.body.appendChild(box);

      boxClose.addEventListener("click", closeLightbox);
      boxPrev.addEventListener("click", () => showPhoto(boxIndex - 1));
      boxNext.addEventListener("click", () => showPhoto(boxIndex + 1));
      box.addEventListener("mousedown", (e) => { if (e.target === box || e.target === fig) closeLightbox(); });
      box.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
      box.addEventListener("touchend", (e) => {
        if (touchX === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(dx) > 50) showPhoto(boxIndex + (dx < 0 ? 1 : -1));
      });
      box.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { e.preventDefault(); closeLightbox(); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); showPhoto(boxIndex - 1); }
        else if (e.key === "ArrowRight") { e.preventDefault(); showPhoto(boxIndex + 1); }
        else if (e.key === "Tab") {
          const f = [boxClose, boxPrev, boxNext];
          const i = f.indexOf(document.activeElement);
          e.preventDefault();
          f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
        }
      });
    }
    function showPhoto(i) {
      boxIndex = (i + zoomPhotos.length) % zoomPhotos.length;
      const { src, alt } = photoInfo(zoomPhotos[boxIndex]);
      boxImg.src = src; // already cached by the page, so it appears instantly
      boxImg.alt = alt;
      const big = bigSrc(src);
      if (big !== src) {
        const loader = new Image();
        loader.onload = () => { if (boxImg.alt === alt && !box.hidden) boxImg.src = big; };
        loader.src = big; // swap in the sharper version once it arrives; silently keep the first if it fails
      }
      boxCaption.textContent = alt;
      boxCount.textContent = (boxIndex + 1) + " / " + zoomPhotos.length;
      boxCaption.appendChild(boxCount);
      const multi = zoomPhotos.length > 1;
      boxPrev.hidden = boxNext.hidden = !multi;
    }
    function openLightbox(i) {
      if (!box) buildLightbox();
      boxFocus = document.activeElement;
      showPhoto(i);
      box.hidden = false;
      document.body.classList.add("lightbox-open");
      void box.offsetWidth;
      box.classList.add("is-open");
      boxClose.focus({ preventScroll: true });
    }
    function closeLightbox() {
      if (!box || box.hidden) return;
      box.classList.remove("is-open");
      document.body.classList.remove("lightbox-open");
      setTimeout(() => { if (!box.classList.contains("is-open")) box.hidden = true; }, 220);
      if (boxFocus && boxFocus.focus) boxFocus.focus({ preventScroll: true });
    }

    zoomPhotos.forEach((photo, i) => {
      const alt = photo.querySelector("img").alt;
      photo.dataset.zoom = "";
      photo.tabIndex = 0;
      photo.setAttribute("role", "button");
      photo.setAttribute("aria-label", "Enlarge photo" + (alt ? ": " + alt : ""));
      photo.addEventListener("click", () => openLightbox(i));
      photo.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(i); }
      });
    });
  }

  /* ---------- Surprise Me: a personalised, unexpected itinerary shown right away ---------- */
  const surpriseButtons = document.querySelectorAll(".surprise-me-btn");
  if (surpriseButtons.length) {
    let overlay = null, lastFocus = null, shownIds = [], current = null;
    const refs = {};

    function el(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text != null) node.textContent = text;
      return node;
    }

    function buildSurpriseDialog() {
      overlay = el("div", "surprise-overlay");
      overlay.hidden = true;
      const dialog = el("div", "surprise-dialog");
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      dialog.setAttribute("aria-labelledby", "surpriseTitle");
      dialog.tabIndex = -1;

      refs.close = el("button", "surprise-close", "×");
      refs.close.type = "button";
      refs.close.setAttribute("aria-label", "Close");

      const photo = el("div", "surprise-photo");
      refs.img = el("img");
      refs.img.decoding = "async";
      photo.appendChild(refs.img);

      const body = el("div", "surprise-body");
      refs.eyebrow = el("p", "surprise-eyebrow");
      refs.title = el("h2");
      refs.title.id = "surpriseTitle";
      refs.place = el("p", "surprise-place");
      refs.facts = el("dl", "surprise-facts");
      refs.why = el("p", "surprise-why");
      refs.chips = el("div", "surprise-chips");
      const daysHead = el("h3", "surprise-days-head", "Suggested activities");
      refs.days = el("ol", "surprise-days");

      const actions = el("div", "surprise-actions");
      refs.view = el("a", "btn btn-primary", "View full itinerary");
      refs.again = el("button", "btn btn-outline", "Another surprise");
      refs.again.type = "button";
      refs.save = el("button", "surprise-save");
      refs.save.type = "button";
      actions.append(refs.view, refs.again, refs.save);

      refs.reset = el("button", "surprise-reset", "Forget my searches");
      refs.reset.type = "button";
      refs.reset.title = "Clear the searches and trips Surprise Me has remembered in this browser";

      body.append(refs.eyebrow, refs.title, refs.place, refs.facts, refs.why, refs.chips, daysHead, refs.days, actions, refs.reset);
      dialog.append(refs.close, photo, body);
      overlay.appendChild(dialog);
      document.body.appendChild(overlay);
      refs.dialog = dialog;
      refs.body = body;

      refs.close.addEventListener("click", closeSurprise);
      overlay.addEventListener("mousedown", (e) => { if (e.target === overlay) closeSurprise(); });
      refs.again.addEventListener("click", () => showSurprise(true));
      refs.save.addEventListener("click", () => {
        if (!current) return;
        toggleTripSaved(current.id);
        renderSaveState();
      });
      refs.reset.addEventListener("click", () => {
        clearTaste();
        shownIds = [];
        showSurprise(true);
      });
      overlay.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { e.preventDefault(); closeSurprise(); return; }
        if (e.key !== "Tab") return;
        const focusable = Array.from(refs.dialog.querySelectorAll("a[href], button")).filter((n) => n.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === refs.dialog)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
    }

    function renderSaveState() {
      const saved = current && isTripSaved(current.id);
      refs.save.textContent = saved ? "♥ Saved" : "♡ Save";
      refs.save.classList.toggle("is-saved", !!saved);
      refs.save.setAttribute("aria-pressed", String(!!saved));
    }

    function addFact(label, value) {
      const wrap = el("div");
      wrap.append(el("dt", null, label), el("dd", null, value));
      refs.facts.appendChild(wrap);
    }

    function renderSurprise(pick) {
      const { id, trip } = pick;
      current = pick;
      refs.eyebrow.textContent = pick.personal ? "Picked for you" : "Your surprise itinerary";
      refs.title.textContent = trip.title;
      refs.place.textContent = trip.place + " · " + trip.tag;
      refs.img.src = trip.img.replace("/500px-", "/960px-").replace("w=500", "w=900");
      refs.img.alt = trip.alt || trip.place;

      refs.facts.textContent = "";
      addFact("Duration", trip.duration);
      addFact("Budget", formatTripCost(trip.cost, getCurrency()));
      addFact("Ideal season", trip.season);

      refs.why.textContent = pick.why;
      refs.chips.textContent = "";
      pick.chips.forEach((c) => refs.chips.appendChild(el("span", "surprise-chip", c)));

      refs.days.textContent = "";
      const days = DAY_INDEX.filter((d) => d.page === id).sort((a, b) => a.day - b.day).slice(0, 4);
      days.forEach((d) => {
        const li = el("li", "surprise-day");
        li.appendChild(el("strong", null, "Day " + d.day + " · " + d.title));
        const stops = d.text.split(" · ").slice(1, 4);
        if (stops.length) {
          const ul = el("ul");
          stops.forEach((s) => ul.appendChild(el("li", null, s)));
          li.appendChild(ul);
        }
        refs.days.appendChild(li);
      });
      if (!days.length) refs.days.appendChild(el("li", "surprise-day surprise-day-empty", "Open the full itinerary for the day-by-day plan."));

      refs.view.href = id;
      renderSaveState();
    }

    function showSurprise(reroll) {
      const pick = pickSurpriseTrip(shownIds);
      shownIds.push(pick.id);
      rememberSurprised(pick.id);
      if (reroll) {
        refs.dialog.classList.add("is-swapping");
        setTimeout(() => {
          renderSurprise(pick);
          refs.body.scrollTop = 0;
          refs.dialog.classList.remove("is-swapping");
        }, 160);
      } else {
        renderSurprise(pick);
      }
    }

    function openSurprise() {
      if (!overlay) buildSurpriseDialog();
      lastFocus = document.activeElement;
      shownIds = [];
      showSurprise(false);
      overlay.hidden = false;
      document.body.classList.add("surprise-open");
      void overlay.offsetWidth; // commit the hidden->visible change so the fade-in transition runs
      overlay.classList.add("is-open");
      refs.close.focus({ preventScroll: true });
    }

    function closeSurprise() {
      if (!overlay || overlay.hidden) return;
      overlay.classList.remove("is-open");
      document.body.classList.remove("surprise-open");
      setTimeout(() => { if (!overlay.classList.contains("is-open")) overlay.hidden = true; }, 220);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }

    surpriseButtons.forEach((btn) => {
      btn.setAttribute("role", "button");
      btn.setAttribute("aria-haspopup", "dialog");
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const menu = document.getElementById("navLinks");
        const toggle = document.getElementById("navToggle");
        if (menu) menu.classList.remove("mobile-open");
        if (toggle) toggle.classList.remove("open");
        openSurprise();
      });
    });
  }

  /* ---------- Travel styles grid: random itineraries (three picks, one per style where possible) ---------- */
  const randomList = document.getElementById("styleRandomList");
  const shuffleBtn = document.getElementById("styleShuffle");
  if (randomList && shuffleBtn) {
    let randomPicks = [];
    function pickRandomTrips(count, avoidIds) {
      const entries = Object.entries(TRIP_CATALOG).filter(([id]) => !avoidIds.includes(id));
      for (let i = entries.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [entries[i], entries[j]] = [entries[j], entries[i]];
      }
      const picked = [];
      const tags = new Set();
      entries.forEach((entry) => {
        if (picked.length < count && !tags.has(entry[1].tag)) { tags.add(entry[1].tag); picked.push(entry); }
      });
      entries.forEach((entry) => {
        if (picked.length < count && !picked.includes(entry)) picked.push(entry);
      });
      return picked;
    }
    function renderRandomTrips(entries) {
      randomList.innerHTML = "";
      entries.forEach(([id, trip]) => {
        const card = document.createElement("a");
        card.className = "pick-card";
        card.href = "/" + id;
        const img = document.createElement("img");
        img.src = trip.img;
        img.alt = trip.alt;
        img.loading = "lazy";
        img.decoding = "async";
        const body = document.createElement("span");
        body.className = "pick-body";
        const title = document.createElement("strong");
        title.textContent = trip.title;
        const meta = document.createElement("small");
        meta.textContent = trip.duration + " \u00b7 " + trip.cost;
        body.append(title, meta);
        card.append(img, body);
        randomList.appendChild(card);
      });
    }
    function shuffleRandomTrips(initial) {
      randomPicks = pickRandomTrips(3, initial ? [] : randomPicks.map(([id]) => id));
      if (initial) { renderRandomTrips(randomPicks); return; }
      randomList.classList.add("is-swapping");
      setTimeout(() => { renderRandomTrips(randomPicks); randomList.classList.remove("is-swapping"); }, 180);
    }
    shuffleBtn.addEventListener("click", () => shuffleRandomTrips(false));
    shuffleRandomTrips(true);
  }

  /* ---------- Saved Trips page: render from localStorage ---------- */
  const savedGrid = document.getElementById("savedGrid");
  if (savedGrid) {
    function renderSavedTrips() {
      const savedIds = getSavedTrips().filter((id) => TRIP_CATALOG[id]);
      const savedEmpty = document.getElementById("savedEmpty");
      savedGrid.innerHTML = "";

      if (!savedIds.length) {
        savedEmpty.hidden = false;
        return;
      }
      savedEmpty.hidden = true;

      savedIds.forEach((id) => {
        const trip = TRIP_CATALOG[id];
        const card = document.createElement("article");
        card.className = "trip-card reveal in-view";
        card.innerHTML = `
          <div class="photo ph-2" style="height:190px;">
            <img src="${trip.img}" alt="${trip.alt}" loading="lazy" decoding="async">
          </div>
          <div class="trip-card-body">
            <div class="trip-tags"><span class="tag terracotta">${trip.tag}</span><span class="tag">${trip.duration}</span></div>
            <h3>${trip.title}</h3>
            <div class="trip-meta">
              <span class="cost">${trip.cost}</span>
              <a href="/${id}" class="btn btn-outline btn-sm">View Trip</a>
            </div>
            <button class="btn btn-ghost btn-sm saved-remove-btn" data-id="${id}" style="margin-top:12px;width:100%;color:var(--charcoal-soft);border-color:var(--line);">Remove from Saved</button>
          </div>`;
        savedGrid.appendChild(card);
        // Fade the (already-loaded, non-lazy) image straight in.
        const img = card.querySelector("img");
        if (img.complete) img.classList.add("is-loaded");
        else img.addEventListener("load", () => img.classList.add("is-loaded"));
      });
    }

    savedGrid.addEventListener("click", (e) => {
      const removeBtn = e.target.closest(".saved-remove-btn");
      if (!removeBtn) return;
      toggleTripSaved(removeBtn.dataset.id);
      renderSavedTrips();
      syncNavHeart();
    });

    renderSavedTrips();
  }

  /* ---------- Custom dropdown (used by the currency selector and the Browse page style/continent filters) ---------- */
  function initCustomDropdown(container, onChange) {
    const btn = container.querySelector(".filter-dropdown-btn");
    const label = container.querySelector(".filter-dropdown-label");
    const list = container.querySelector(".filter-dropdown-list");
    const items = Array.from(container.querySelectorAll("li[role='option']"));

    // Roving tabindex: only one item is ever in the tab order at a time,
    // so Tab moves focus off the whole widget instead of through every option.
    items.forEach((item, i) => item.setAttribute("tabindex", i === 0 ? "0" : "-1"));

    function close({ focusButton = false } = {}) {
      container.classList.remove("is-open");
      btn.setAttribute("aria-expanded", "false");
      list.hidden = true;
      if (focusButton) btn.focus();
    }
    function open() {
      container.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
      list.hidden = false;
    }

    function focusItem(index) {
      const clamped = Math.max(0, Math.min(index, items.length - 1));
      items.forEach((li, i) => li.setAttribute("tabindex", i === clamped ? "0" : "-1"));
      items[clamped].focus();
    }

    function selectValue(value, silent) {
      const item = items.find((li) => li.dataset.value === value);
      if (!item) return;
      container.dataset.value = value;
      items.forEach((li) => li.setAttribute("aria-selected", String(li === item)));
      label.textContent = item.textContent;
      if (onChange && !silent) onChange();
    }

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (container.classList.contains("is-open")) close();
      else open();
    });

    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
        const selectedIndex = Math.max(0, items.findIndex((li) => li.getAttribute("aria-selected") === "true"));
        focusItem(selectedIndex);
      }
    });

    items.forEach((item, index) => {
      item.addEventListener("click", () => {
        selectValue(item.dataset.value);
        close({ focusButton: true });
      });

      item.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          focusItem(index + 1);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          focusItem(index - 1);
        } else if (e.key === "Home") {
          e.preventDefault();
          focusItem(0);
        } else if (e.key === "End") {
          e.preventDefault();
          focusItem(items.length - 1);
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectValue(item.dataset.value);
          close({ focusButton: true });
        } else if (e.key === "Escape") {
          e.preventDefault();
          close({ focusButton: true });
        } else if (e.key === "Tab") {
          close();
        }
      });
    });

    document.addEventListener("click", (e) => {
      if (!container.contains(e.target)) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && container.classList.contains("is-open") && !container.contains(document.activeElement)) close();
    });

    return { selectValue };
  }

  /* ---------- Browse page: style/continent/search filtering ---------- */
  const browseGrid = document.getElementById("browseGrid");
  if (browseGrid) {
    const styleFilterEl = document.getElementById("styleFilter");
    const continentFilterEl = document.getElementById("continentFilter");
    const searchInput = document.getElementById("searchInput");
    const browseCount = document.getElementById("browseCount");
    const browseEmpty = document.getElementById("browseEmpty");
    const cards = Array.from(browseGrid.querySelectorAll(".trip-card"));
    const driveToggle = document.getElementById("driveToggle");
    const driveIds = new Set(SEASON_PICKS["self-drive"].ids);
    const seasonKey = new URLSearchParams(window.location.search).get("season");
    const seasonPick = SEASON_PICKS[seasonKey] || null;
    let seasonIds = seasonPick ? new Set(seasonPick.ids) : null;
    // Card links are root-relative ("/egypt"), while TRIP_CATALOG and the season lists use bare ids ("egypt").
    const cardId = (card) => (card.querySelector(".trip-meta a")?.getAttribute("href") || "").replace(/^\/+/, "").replace(/\.html$/, "");
    if (seasonPick) {
      const note = document.createElement("p");
      note.className = "season-note";
      note.innerHTML = '<span></span> <a href="/browse">Show all trips</a>';
      note.firstElementChild.textContent = "Showing " + seasonPick.title + ": ";
      document.getElementById("browseCount").insertAdjacentElement("beforebegin", note);
      document.title = seasonPick.title + ": TripToCost";
    }

    function applyFilters() {
      const activeStyle = styleFilterEl.dataset.value;
      const activeContinent = continentFilterEl.dataset.value;
      const query = foldText(searchInput.value.trim());
      let visibleCount = 0;

      cards.forEach((card) => {
        const styles = (card.dataset.style || "").split(" ");
        const name = foldText(card.dataset.name || "");
        const href = cardId(card);
        const place = foldText(TRIP_CATALOG[href]?.place || "");
        const label = foldText(TRIP_CATALOG[href]?.label || "");
        const continent = TRIP_CATALOG[href]?.continent || "";

        const matchesStyle = activeStyle === "all" || styles.includes(activeStyle);
        const matchesContinent = activeContinent === "all" || continent === activeContinent;
        const matchesSearch = !query || name.includes(query) || (label ? label.includes(query) || (place.includes(query) && !query.includes("(")) : place.includes(query));
        const matchesSeason = !seasonIds || seasonIds.has(href);
        const matchesDrive = !driveToggle || driveToggle.getAttribute("aria-pressed") !== "true" || driveIds.has(href);
        const isMatch = matchesStyle && matchesContinent && matchesSearch && matchesSeason && matchesDrive;

        card.classList.toggle("is-hidden", !isMatch);
        if (isMatch) visibleCount++;
      });

      browseCount.textContent = `${visibleCount} ${visibleCount === 1 ? "itinerary" : "itineraries"}`;
      browseEmpty.hidden = visibleCount > 0;
    }

    const styleDropdown = initCustomDropdown(styleFilterEl, () => {
      applyFilters();
      if (styleFilterEl.dataset.value !== "all") recordTaste("style", styleFilterEl.dataset.value);
    });
    const continentDropdown = initCustomDropdown(continentFilterEl, () => {
      applyFilters();
      if (continentFilterEl.dataset.value !== "all") recordTaste("continent", continentFilterEl.dataset.value);
    });
    // Typed searches are remembered once the visitor pauses, not on every keystroke.
    let searchMemoTimer;
    searchInput.addEventListener("input", () => {
      applyFilters();
      clearTimeout(searchMemoTimer);
      searchMemoTimer = setTimeout(() => { if (searchInput.value.trim().length >= 3) recordTaste("query", searchInput.value.trim()); }, 900);
    });
    attachTripAutocomplete(searchInput, (id, trip) => {
      // Picking a destination from the dropdown must always show it: if the selected
      // style, continent or season list would hide it, switch to the trip's own values.
      const card = cards.find((c) => cardId(c) === id);
      const cardStyles = card ? (card.dataset.style || "").split(" ").filter(Boolean) : [];
      const activeStyle = styleFilterEl.dataset.value;
      if (activeStyle !== "all" && cardStyles.length && !cardStyles.includes(activeStyle)) styleDropdown.selectValue(cardStyles[0], true);
      const activeContinent = continentFilterEl.dataset.value;
      if (activeContinent !== "all" && trip && trip.continent && trip.continent !== activeContinent) continentDropdown.selectValue(trip.continent, true);
      if (seasonIds && !seasonIds.has(id)) {
        seasonIds = null;
        const note = document.querySelector(".season-note");
        if (note) note.remove();
        document.title = "Browse Travel Itineraries: TripToCost";
      }
      if (driveToggle && driveToggle.getAttribute("aria-pressed") === "true" && !driveIds.has(id)) { driveToggle.setAttribute("aria-pressed", "false"); driveToggle.classList.remove("active"); }
      applyFilters();
      recordTaste("query", searchInput.value.trim());
    });

    // Deep-link support: browse.html?style=budget pre-selects that option,
    // browse?q=paris pre-fills the search box — both combine naturally.
    const params = new URLSearchParams(window.location.search);
    const styleParam = params.get("style");
    const queryParam = params.get("q");

    if (driveToggle) {
      driveToggle.addEventListener("click", () => {
        const on = driveToggle.getAttribute("aria-pressed") !== "true";
        driveToggle.setAttribute("aria-pressed", String(on));
        driveToggle.classList.toggle("active", on);
        applyFilters();
      });
      if (params.get("drive") === "1") { driveToggle.setAttribute("aria-pressed", "true"); driveToggle.classList.add("active"); }
    }
    if (queryParam) searchInput.value = queryParam;
    if (styleParam) styleDropdown.selectValue(styleParam);
    applyFilters();
  }

  /* ---------- Itinerary pages, phones: price bar that appears once the meta bar has scrolled away ---------- */
  const metaBarEl = document.querySelector(".itinerary-meta-bar");
  const saveBtnEl = document.getElementById("saveBtn");
  if (metaBarEl && saveBtnEl) {
    const bar = document.createElement("div");
    bar.className = "price-bar";
    bar.id = "priceBar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Trip price and save");
    bar.innerHTML = '<span class="price-bar-info"><strong class="price-bar-cost"></strong><span class="price-bar-days"></span></span><button type="button" class="price-bar-save"></button>';
    document.body.appendChild(bar);
    document.body.classList.add("has-price-bar");
    const costEl = bar.querySelector(".price-bar-cost");
    const daysEl = bar.querySelector(".price-bar-days");
    const saveEl = bar.querySelector(".price-bar-save");
    const metaValue = (label) => {
      const item = Array.from(metaBarEl.querySelectorAll(".meta-item")).find((m) => {
        const l = m.querySelector(".label");
        return l && l.textContent.trim().toLowerCase() === label;
      });
      const v = item && item.querySelector(".value");
      return v ? v.textContent.trim() : "";
    };
    const syncBar = () => {
      costEl.textContent = metaValue("est. budget");
      daysEl.textContent = metaValue("duration");
      saveEl.textContent = saveBtnEl.textContent.trim() || "♥ Save Trip";
      saveEl.classList.toggle("is-saved", saveBtnEl.classList.contains("is-saved"));
    };
    syncBar();
    new MutationObserver(syncBar).observe(metaBarEl, { childList: true, subtree: true, characterData: true });
    new MutationObserver(syncBar).observe(saveBtnEl, { childList: true, characterData: true, attributes: true });
    saveEl.addEventListener("click", () => saveBtnEl.click());
    const setVisible = (on) => bar.classList.toggle("is-visible", on);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((e) => setVisible(!e.isIntersecting && e.boundingClientRect.bottom < 0));
      }).observe(metaBarEl);
    } else {
      window.addEventListener("scroll", () => setVisible(metaBarEl.getBoundingClientRect().bottom < 0), { passive: true });
    }
  }

  /* ---------- Scrolling Christmas and winter strip: pause and play ---------- */
  const xmStrip = document.querySelector(".xm-strip");
  if (xmStrip) {
    const xmBtn = xmStrip.querySelector(".xm-toggle");
    if (xmBtn) xmBtn.addEventListener("click", () => {
      const paused = xmStrip.classList.toggle("is-paused");
      xmBtn.setAttribute("aria-pressed", String(paused));
      xmBtn.textContent = paused ? "Play" : "Pause";
      xmBtn.setAttribute("aria-label", paused ? "Play the scrolling strip" : "Pause the scrolling strip");
    });
  }

  /* ---------- "What’s new!" notification: links to the newest itinerary (a "#" link scrolls to that section instead) ---------- */
  const whatsNew = document.getElementById("whatsNew");
  const seasonSection = document.getElementById("season");
  if (whatsNew && seasonSection) {
    const WN_KEY = "wanderlist_whatsnew_usa_cities";
    let dismissed = false;
    try { dismissed = sessionStorage.getItem(WN_KEY) === "1"; } catch (e) {}
    const hideWhatsNew = (remember) => {
      whatsNew.classList.add("is-hidden");
      if (remember) { dismissed = true; try { sessionStorage.setItem(WN_KEY, "1"); } catch (e) {} }
    };
    if (dismissed) whatsNew.classList.add("is-hidden");

    whatsNew.querySelector(".whats-new-link").addEventListener("click", (e) => {
      const href = e.currentTarget.getAttribute("href") || "";
      hideWhatsNew(true);
      if (href.charAt(0) !== "#") return; // a normal link: let the browser open the page
      e.preventDefault();
      seasonSection.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
      seasonSection.focus({ preventScroll: true });
      try { history.replaceState(null, "", "#season"); } catch (err) {}
    });
    whatsNew.querySelector(".whats-new-close").addEventListener("click", () => hideWhatsNew(true));
    whatsNew.addEventListener("keydown", (e) => { if (e.key === "Escape") hideWhatsNew(true); });

    /* once the visitor has reached (or scrolled past) the seasonal section the notice has done its job,
       so it never sits over the lower part of the page or the footer; it returns if they scroll back up */
    const syncWhatsNew = () => {
      if (dismissed) return;
      const reached = seasonSection.getBoundingClientRect().top < window.innerHeight * 0.85;
      whatsNew.classList.toggle("is-hidden", reached);
    };
    window.addEventListener("scroll", syncWhatsNew, { passive: true });
    window.addEventListener("resize", syncWhatsNew);
    window.addEventListener("pageshow", syncWhatsNew);
    syncWhatsNew();
  }

  /* ---------- Total number of itineraries (home page globe text) ---------- */
  document.querySelectorAll("[data-trip-total]").forEach((el) => { el.textContent = Object.keys(TRIP_CATALOG).length; });

  /* ---------- Seasonal tiles: keep the trip counts in step with SEASON_PICKS ---------- */
  document.querySelectorAll("[data-season-count]").forEach((el) => {
    const pick = SEASON_PICKS[el.dataset.seasonCount];
    if (pick) el.textContent = pick.ids.length + (pick.ids.length === 1 ? " trip" : " trips");
  });

  /* ---------- Remember which itinerary was opened (feeds Surprise Me) ---------- */
  const viewedId = currentPageId().replace(/\.html$/, "");
  if (TRIP_CATALOG[viewedId]) recordTaste("view", viewedId);

  /* ---------- Christmas market trips get a red accent on their cards ---------- */
  (function markChristmasCards() {
    const ids = new Set(SEASON_PICKS.christmas.ids);
    if (ids.has(currentPageId().replace(/.html$/, ""))) document.body.classList.add("is-christmas-page");
    const onHub = /christmas-markets/.test(window.location.pathname);
    document.querySelectorAll(".trip-card").forEach((card) => {
      const id = (card.querySelector(".trip-meta a")?.getAttribute("href") || "").replace(/^\/+/, "").replace(/\.html$/, "");
      if (!ids.has(id)) return;
      card.classList.add("is-christmas");
      if (onHub) card.classList.add("no-chip");
    });
  })();

  /* ---------- Self-drive trips get a badge on their cards ---------- */
  (function markSelfDriveCards() {
    const ids = new Set(SEASON_PICKS["self-drive"].ids);
    document.querySelectorAll(".trip-card").forEach((card) => {
      const id = (card.querySelector(".trip-meta a")?.getAttribute("href") || "").replace(/^\/+/, "").replace(/\.html$/, "");
      if (!ids.has(id)) return;
      card.classList.add("is-selfdrive");
      const tags = card.querySelector(".trip-tags");
      if (tags && !tags.querySelector(".tag-drive")) {
        const t = document.createElement("span");
        t.className = "tag tag-drive";
        t.textContent = "Self-drive";
        tags.appendChild(t);
      }
    });
  })();

  /* ---------- Card titles are clamped to 2 lines; keep the full title on hover ---------- */
  document.querySelectorAll(".trip-card h3").forEach((h) => { h.title = h.textContent.trim(); });

  /* ---------- Hero search: routes to the real browse/filter page ---------- */
  const searchForm = document.getElementById("searchForm");
  if (searchForm) {
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const dest = document.getElementById("destInput").value.trim();
      recordTaste("query", dest);
      window.location.href = dest ? `/browse?q=${encodeURIComponent(dest)}` : "/browse";
    });
    attachTripAutocomplete(document.getElementById("destInput"));
  }

  /* ---------- 404 page search: same destination as the hero search ---------- */
  const notfoundSearchForm = document.getElementById("notfoundSearchForm");
  if (notfoundSearchForm) {
    notfoundSearchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const dest = document.getElementById("notfoundDestInput").value.trim();
      recordTaste("query", dest);
      window.location.href = dest ? `/browse?q=${encodeURIComponent(dest)}` : "/browse";
    });
    attachTripAutocomplete(document.getElementById("notfoundDestInput"));
  }

  /* ---------- FAQ accordion ---------- */
  const faqList = document.getElementById("faqList");
  if (faqList) {
    faqList.addEventListener("click", (e) => {
      const question = e.target.closest(".faq-question");
      if (!question) return;
      question.closest(".faq-item").classList.toggle("open");
    });
  }

  /* ---------- Itinerary detail: top-level tabs ---------- */
  const tabNav = document.getElementById("tabNav");
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");
  const tabIndicator = document.getElementById("tabIndicator");

  function moveIndicatorTo(btn) {
    if (!tabIndicator || !btn) return;
    tabIndicator.style.width = `${btn.offsetWidth}px`;
    tabIndicator.style.transform = `translateX(${btn.offsetLeft}px)`;
  }

  function activateTab(tabName) {
    let activeBtn = null;
    tabButtons.forEach(b => {
      const isActive = b.dataset.tab === tabName;
      b.classList.toggle("active", isActive);
      if (isActive) activeBtn = b;
    });
    tabPanels.forEach(p => p.classList.toggle("active", p.id === `panel-${tabName}`));
    moveIndicatorTo(activeBtn);
  }

  if (tabNav) {
    tabNav.addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      activateTab(btn.dataset.tab);
      history.replaceState(null, "", `#${btn.dataset.tab}`);
    });

    // Deep-link support from header nav ("Packing Guides" / "Culture Tips")
    const hash = window.location.hash.replace("#", "");
    if (hash && document.getElementById(`panel-${hash}`)) {
      activateTab(hash);
    } else {
      moveIndicatorTo(document.querySelector(".tab-btn.active"));
    }

    window.addEventListener("resize", () => moveIndicatorTo(document.querySelector(".tab-btn.active")));
  }

  /* ---------- Nav quick-links to a tab ("Packing Guides" / "Culture Tips") ---------- */
  document.querySelectorAll("a[data-tab]").forEach((link) => {
    link.addEventListener("click", (e) => {
      const targetTab = link.dataset.tab;
      if (document.getElementById(`panel-${targetTab}`)) {
        // Tab lives on this page — switch instantly instead of a full navigation.
        e.preventDefault();
        activateTab(targetTab);
        history.replaceState(null, "", `#${targetTab}`);
        tabNav.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
      }
      // Otherwise (e.g. clicked from the homepage) let the link navigate to the page that has it.
    });
  });

  /* ---------- Day-by-day accordion ---------- */
  const dayList = document.getElementById("dayList");
  if (dayList) {
    dayList.addEventListener("click", (e) => {
      const header = e.target.closest(".day-header");
      if (!header) return;
      const item = header.closest(".day-item");
      item.classList.toggle("open");
    });

    // Deep link to one specific day (from a search result elsewhere on the
    // site, e.g. wander-list.com/waitomo.html#day-2): open and scroll to it.
    const dayHashMatch = window.location.hash.match(/^#day-(\d+)$/);
    if (dayHashMatch) {
      const targetDay = dayList.querySelectorAll(".day-item")[parseInt(dayHashMatch[1], 10) - 1];
      if (targetDay) {
        targetDay.classList.add("open", "highlight");
        // Scroll after the accordion's expand transition settles, so the
        // final (open) height is what the scroll position is based on —
        // scrolling immediately would measure the still-collapsed height.
        setTimeout(() => {
          targetDay.scrollIntoView({ behavior: "auto", block: "start" });
        }, 360);
        setTimeout(() => targetDay.classList.remove("highlight"), 2600);
      }
    }
  }

  /* ---------- Packing checklist progress (persisted per trip) ---------- */
  const packingGrid = document.getElementById("packingGrid");
  const progressFill = document.getElementById("progressFill");
  const progressLabel = document.getElementById("progressLabel");

  function updatePackingProgress() {
    const boxes = packingGrid.querySelectorAll('input[type="checkbox"]');
    const checked = packingGrid.querySelectorAll('input[type="checkbox"]:checked');
    const pct = boxes.length ? Math.round((checked.length / boxes.length) * 100) : 0;
    progressFill.style.width = `${pct}%`;
    progressLabel.textContent = `${checked.length} / ${boxes.length} packed`;
  }

  if (packingGrid && progressFill && progressLabel) {
    const packingStorageKey = `wanderlist_packing_${currentPageId()}`;
    const checkboxes = Array.from(packingGrid.querySelectorAll('input[type="checkbox"]'));

    // Restore previously checked items from this browser session's storage.
    try {
      const savedIndices = JSON.parse(localStorage.getItem(packingStorageKey)) || [];
      checkboxes.forEach((box, i) => { if (savedIndices.includes(i)) box.checked = true; });
    } catch (e) {}

    packingGrid.addEventListener("change", () => {
      const checkedIndices = checkboxes.reduce((acc, box, i) => {
        if (box.checked) acc.push(i);
        return acc;
      }, []);
      try { localStorage.setItem(packingStorageKey, JSON.stringify(checkedIndices)); } catch (e) {}
      updatePackingProgress();
    });

    updatePackingProgress();
  }

  /* ---------- Live weather widget in the itinerary meta-bar ---------- */
  const metaActions = document.querySelector(".itinerary-meta-bar .meta-actions");
  const destInfo = TRIP_CATALOG[currentPageId()];
  if (metaActions && destInfo && typeof destInfo.lat === "number") {
    const weatherItem = document.createElement("div");
    weatherItem.className = "meta-item";
    weatherItem.innerHTML = '<span class="label">Right Now</span><span class="value temp-hover" id="weatherValue">Loading…</span>';
    metaActions.parentNode.insertBefore(weatherItem, metaActions);

    const weatherValueEl = document.getElementById("weatherValue");
    let tempF = null;
    let weatherIcon = "🌡️";
    let weatherLabel = "Current conditions";

    function renderTemp(unit) {
      if (tempF === null) return;
      const displayTemp = unit === "C" ? Math.round((tempF - 32) * 5 / 9) : tempF;
      weatherValueEl.innerHTML = `${weatherIcon} ${displayTemp}°${unit} <span style="font-size:.7rem;font-weight:500;color:var(--charcoal-soft);display:block;">${weatherLabel}</span>`;
    }

    // Hovering the temperature smoothly cross-fades it from °F to °C; moving
    // the cursor away fades it back. No buttons, just a live hover reveal.
    // Touch devices have no hover state, so they get a tap-to-toggle instead.
    const supportsHover = window.matchMedia("(hover: hover)").matches;
    let currentUnit = "F";

    if (supportsHover) {
      weatherValueEl.addEventListener("mouseenter", () => {
        weatherValueEl.classList.add("is-fading");
        setTimeout(() => {
          renderTemp("C");
          weatherValueEl.classList.remove("is-fading");
        }, 150);
      });
      weatherValueEl.addEventListener("mouseleave", () => {
        weatherValueEl.classList.add("is-fading");
        setTimeout(() => {
          renderTemp("F");
          weatherValueEl.classList.remove("is-fading");
        }, 150);
      });
    } else {
      weatherValueEl.setAttribute("tabindex", "0");
      weatherValueEl.setAttribute("role", "button");
      weatherValueEl.setAttribute("aria-label", "Tap to toggle Fahrenheit and Celsius");
      const toggleUnit = () => {
        currentUnit = currentUnit === "F" ? "C" : "F";
        weatherValueEl.classList.add("is-fading");
        setTimeout(() => {
          renderTemp(currentUnit);
          weatherValueEl.classList.remove("is-fading");
        }, 150);
      };
      weatherValueEl.addEventListener("click", toggleUnit);
      weatherValueEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleUnit();
        }
      });
    }

    fetchDestinationWeather(destInfo.lat, destInfo.lon)
      .then(({ temp, icon, label }) => {
        tempF = temp;
        weatherIcon = icon;
        weatherLabel = label;
        renderTemp("F");
      })
      .catch((err) => {
        console.error("TripToCost weather fetch failed:", err);
        weatherValueEl.textContent = "Unavailable";
      });
  }

  /* ---------- Save trip button (persisted to localStorage) ---------- */
  const saveBtn = document.getElementById("saveBtn");
  const navHeart = document.querySelector('.icon-btn[aria-label="Saved Trips"]');

  function syncNavHeart() {
    if (navHeart) navHeart.classList.toggle("is-saved", getSavedTrips().length > 0);
  }

  function syncSaveBtn(saved) {
    saveBtn.classList.toggle("is-saved", saved);
    saveBtn.textContent = saved ? "♥ Saved" : "♥ Save Trip";
  }

  if (saveBtn) {
    syncSaveBtn(isTripSaved(currentPageId()));
    saveBtn.addEventListener("click", () => {
      const saved = toggleTripSaved(currentPageId());
      syncSaveBtn(saved);
      syncNavHeart();
    });
  }
  syncNavHeart();

  /* ---------- Export / download buttons (demo: trigger print) ---------- */
  const printBtn = document.getElementById("printBtn");
  const downloadPacking = document.getElementById("downloadPacking");
  [printBtn, downloadPacking].forEach(btn => {
    if (btn) btn.addEventListener("click", () => window.print());
  });

  /* ---------- Share button ---------- */
  const shareBtn = document.getElementById("shareBtn");
  if (shareBtn) {
    function flashShareBtn(label) {
      const original = shareBtn.textContent;
      shareBtn.textContent = label;
      shareBtn.disabled = true;
      setTimeout(() => {
        shareBtn.textContent = original;
        shareBtn.disabled = false;
      }, 2000);
    }

    function legacyCopy(text) {
      const input = document.createElement("textarea");
      input.value = text;
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.focus();
      input.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (err) {
        ok = false;
      }
      document.body.removeChild(input);
      return ok;
    }

    shareBtn.addEventListener("click", async () => {
      const shareData = {
        title: document.title,
        text: `Check out this itinerary on TripToCost: ${document.title}`,
        url: window.location.href,
      };

      if (navigator.share) {
        try {
          await navigator.share(shareData);
        } catch (err) {
          /* user cancelled the native share sheet — nothing to do */
        }
        return;
      }

      if (navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(shareData.url);
          flashShareBtn("✓ Link Copied");
          return;
        } catch (err) {
          /* fall through to legacy copy */
        }
      }

      flashShareBtn(legacyCopy(shareData.url) ? "✓ Link Copied" : "Copy failed — copy from address bar");
    });
  }

}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initWanderList);
} else {
  initWanderList();
}
