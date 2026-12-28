/**
 * Curated destinations. Coordinates, currency and festival months are facts;
 * `day` and `food` are editorial estimates, so tune them freely.
 *
 * day:   USD per person per day, sharing a simple private room, eating local,
 *        using public transport and paying for a sight or two.
 * food:  1 to 5, how much the food alone is worth the trip.
 * fests: [name, months (1 to 12), true if the date moves each year].
 *        Moving festivals use their 2027 months. Refresh them once a year.
 */
export type Festival = [name: string, months: number[], moves?: boolean];

export type Destination = {
  id: string;
  city: string;
  country: string;
  iso2: string;
  iso3: string;
  lat: number;
  lon: number;
  currency: string;
  day: number;
  food: number;
  dish: string;
  draw: string;
  fests: Festival[];
};

const d = (
  city: string, country: string, iso2: string, iso3: string,
  lat: number, lon: number, currency: string,
  day: number, food: number, dish: string, draw: string,
  fests: Festival[] = [],
): Destination => ({
  id: `${city}-${iso2}`.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ø/g, "o").replace(/[^a-z]+/g, "-"),
  city, country, iso2, iso3, lat, lon, currency, day, food, dish, draw, fests,
});

const CNY = (label = "Lunar New Year"): Festival => [label, [2], true];

export const DESTINATIONS: Destination[] = [
  // Southeast Asia
  d("Bangkok", "Thailand", "TH", "THA", 13.75, 100.5, "THB", 45, 5, "boat noodles and mango sticky rice", "Temples by day, street food until late", [["Songkran water festival", [4]], ["Loy Krathong", [11], true]]),
  d("Chiang Mai", "Thailand", "TH", "THA", 18.79, 98.98, "THB", 36, 5, "khao soi", "Mountain temples and slow cafés", [["Songkran water festival", [4]], ["Yi Peng lantern festival", [11], true]]),
  d("Phuket", "Thailand", "TH", "THA", 7.88, 98.39, "THB", 55, 4, "Hokkien noodles", "Limestone islands and warm water", [["Songkran water festival", [4]], ["Phuket Vegetarian Festival", [10], true]]),
  d("Hanoi", "Vietnam", "VN", "VNM", 21.03, 105.85, "VND", 33, 5, "bún chả and egg coffee", "Old Quarter lanes, with Ha Long Bay close by", [CNY("Tet"), ["Mid-Autumn Festival", [9], true]]),
  d("Da Nang", "Vietnam", "VN", "VNM", 16.05, 108.2, "VND", 35, 5, "mì Quảng", "Beaches, with Hoi An's lanterns down the road", [["Da Nang fireworks festival", [6, 7]], CNY("Tet")]),
  d("Bali", "Indonesia", "ID", "IDN", -8.41, 115.19, "IDR", 42, 4, "babi guling and nasi campur", "Rice terraces, surf and temple ceremonies", [["Nyepi and the ogoh-ogoh parades", [3], true], ["Bali Arts Festival", [6, 7]]]),
  d("Yogyakarta", "Indonesia", "ID", "IDN", -7.8, 110.37, "IDR", 30, 4, "gudeg", "Borobudur at sunrise", [["Vesak at Borobudur", [5], true]]),
  d("Kuala Lumpur", "Malaysia", "MY", "MYS", 3.14, 101.69, "MYR", 42, 5, "nasi lemak and roti canai", "Three cuisines on every street", [["Thaipusam at Batu Caves", [1], true], CNY()]),
  d("Penang", "Malaysia", "MY", "MYS", 5.41, 100.33, "MYR", 38, 5, "char kway teow", "The best hawker food in Malaysia", [["Thaipusam", [1], true], ["George Town Festival", [7, 8]]]),
  d("Singapore", "Singapore", "SG", "SGP", 1.35, 103.82, "SGD", 105, 5, "chicken rice and chilli crab", "Gardens, hawker centres and easy transit", [CNY("Lunar New Year and Chingay parade"), ["National Day", [8]]]),
  d("Siem Reap", "Cambodia", "KH", "KHM", 13.36, 103.86, "KHR", 34, 3, "fish amok", "Angkor Wat at first light", [["Khmer New Year", [4]], ["Water Festival", [11], true]]),
  d("Luang Prabang", "Laos", "LA", "LAO", 19.89, 102.13, "LAK", 34, 3, "khao piak sen", "Waterfalls and riverside monasteries", [["Pi Mai, Lao New Year", [4]], ["Festival of Light boats", [10], true]]),
  d("Cebu", "Philippines", "PH", "PHL", 10.32, 123.89, "PHP", 42, 3, "lechon", "Canyoning, sardine runs and island hops", [["Sinulog", [1]]]),

  // South Asia
  d("Kandy", "Sri Lanka", "LK", "LKA", 7.29, 80.64, "LKR", 34, 4, "kottu and hoppers", "Tea hills and the prettiest train ride around", [["Esala Perahera", [8], true], ["Sinhala and Tamil New Year", [4]]]),
  d("Galle", "Sri Lanka", "LK", "LKA", 6.03, 80.22, "LKR", 40, 4, "rice and curry by the sea", "A fort town with surf either side", [["Vesak lanterns", [5], true]]),
  d("Kathmandu", "Nepal", "NP", "NPL", 27.71, 85.32, "NPR", 28, 3, "momos", "Himalayan treks and medieval squares", [["Indra Jatra", [9], true], ["Dashain", [10], true], ["Holi", [3], true]]),
  d("Paro", "Bhutan", "BT", "BTN", 27.43, 89.42, "BTN", 150, 3, "ema datshi", "Tiger's Nest and quiet valleys", [["Paro Tshechu", [3], true]]),
  d("Malé", "Maldives", "MV", "MDV", 4.18, 73.51, "MVR", 110, 2, "mas huni", "Reefs and guesthouse islands", [["Manta season at Hanifaru Bay", [8, 9, 10]]]),
  d("Jaipur", "India", "IN", "IND", 26.91, 75.79, "INR", 30, 5, "dal baati churma", "Forts, block prints and bazaars", [["Jaipur Literature Festival", [1]], ["Holi", [3], true], ["Diwali", [10], true]]),
  d("Goa", "India", "IN", "IND", 15.3, 74.08, "INR", 36, 4, "fish curry rice", "Beaches with Portuguese bones", [["Goa Carnival", [2], true]]),

  // East Asia
  d("Tokyo", "Japan", "JP", "JPN", 35.68, 139.69, "JPY", 90, 5, "ramen, sushi, everything", "Neon, shrines and perfect trains", [["Cherry blossom", [3, 4]], ["Sumida River fireworks", [7]]]),
  d("Kyoto", "Japan", "JP", "JPN", 35.01, 135.77, "JPY", 88, 5, "yudofu and matcha sweets", "Temples, moss and old wooden streets", [["Cherry blossom", [3, 4]], ["Gion Matsuri", [7]], ["Autumn leaves", [11]]]),
  d("Sapporo", "Japan", "JP", "JPN", 43.06, 141.35, "JPY", 82, 5, "miso ramen and soup curry", "Powder snow and cool summers", [["Sapporo Snow Festival", [2]], ["Lavender season in Furano", [7]]]),
  d("Seoul", "South Korea", "KR", "KOR", 37.57, 126.98, "KRW", 78, 5, "Korean barbecue and tteokbokki", "Palaces, night markets and mountain hikes", [["Lotus Lantern Festival", [5], true], ["Cherry blossom", [4]], ["Chuseok", [9], true]]),
  d("Taipei", "Taiwan", "TW", "TWN", 25.03, 121.57, "TWD", 60, 5, "beef noodle soup", "Night markets and hot springs", [["Pingxi sky lanterns", [2], true], ["Dragon Boat Festival", [6], true]]),
  d("Hong Kong", "Hong Kong", "HK", "HKG", 22.32, 114.17, "HKD", 100, 5, "dim sum and roast goose", "Skyline and hiking trails on one metro line", [CNY(), ["Dragon Boat Festival", [6], true], ["Mid-Autumn Festival", [9], true]]),
  d("Beijing", "China", "CN", "CHN", 39.9, 116.41, "CNY", 58, 5, "Peking duck", "The Great Wall and the Forbidden City", [CNY(), ["Mid-Autumn Festival", [9], true]]),
  d("Chengdu", "China", "CN", "CHN", 30.57, 104.07, "CNY", 48, 5, "mapo tofu and hotpot", "Pandas, teahouses and serious chilli", [CNY()]),
  d("Ulaanbaatar", "Mongolia", "MN", "MNG", 47.89, 106.91, "MNT", 50, 2, "khuushuur", "Steppe, horses and nights in a ger", [["Naadam", [7]]]),

  // Central Asia and the Caucasus
  d("Almaty", "Kazakhstan", "KZ", "KAZ", 43.24, 76.89, "KZT", 45, 3, "beshbarmak and lagman", "Alpine lakes an hour from the city", [["Nauryz", [3]]]),
  d("Samarkand", "Uzbekistan", "UZ", "UZB", 39.65, 66.96, "UZS", 36, 4, "plov", "Blue-tiled Silk Road squares", [["Navruz", [3]]]),
  d("Bishkek", "Kyrgyzstan", "KG", "KGZ", 42.87, 74.57, "KGS", 34, 3, "laghman", "Yurt stays and big mountains", [["Nooruz", [3]], ["Horse games season", [7, 8]]]),
  d("Tbilisi", "Georgia", "GE", "GEO", 41.72, 44.79, "GEL", 42, 5, "khachapuri and khinkali", "Wine country, sulphur baths and the Caucasus", [["Tbilisoba and the grape harvest", [10]], ["New Wine Festival", [5]]]),
  d("Yerevan", "Armenia", "AM", "ARM", 40.18, 44.51, "AMD", 42, 4, "khorovats", "Pink stone, cognac and cliffside monasteries", [["Vardavar water festival", [7], true], ["Areni Wine Festival", [10]]]),
  d("Baku", "Azerbaijan", "AZ", "AZE", 40.41, 49.87, "AZN", 48, 3, "plov and dushbara", "Old walled city, flame towers, mud volcanoes", [["Novruz", [3]]]),

  // Middle East and North Africa
  d("Istanbul", "Türkiye", "TR", "TUR", 41.01, 28.98, "TRY", 62, 5, "a full Turkish breakfast", "Two continents and a ferry between them", [["Tulip Festival", [4]], ["Istanbul Jazz Festival", [7]]]),
  d("Cappadocia", "Türkiye", "TR", "TUR", 38.64, 34.83, "TRY", 60, 4, "testi kebab", "Balloons over fairy chimneys", [["Peak balloon season", [4, 5, 9, 10]]]),
  d("Dubai", "United Arab Emirates", "AE", "ARE", 25.2, 55.27, "AED", 110, 4, "shawarma and karak chai", "Desert, towers and winter sun", [["Dubai Shopping Festival", [12, 1]]]),
  d("Muscat", "Oman", "OM", "OMN", 23.59, 58.41, "OMR", 85, 3, "shuwa", "Wadis, forts and empty beaches", [["Muscat Nights", [1, 2]]]),
  d("Petra", "Jordan", "JO", "JOR", 30.32, 35.44, "JOD", 75, 4, "mansaf", "The Treasury, then Wadi Rum", [["Jerash Festival", [7]]]),
  d("Cairo", "Egypt", "EG", "EGY", 30.04, 31.24, "EGP", 34, 4, "koshari", "The pyramids and the Grand Egyptian Museum", [["Abu Simbel Sun Festival", [2, 10]]]),
  d("Marrakech", "Morocco", "MA", "MAR", 31.63, -7.99, "MAD", 45, 5, "tagine and msemen", "Souks, riads and the Atlas mountains", [["Marrakech Popular Arts Festival", [7]], ["Rose Festival in the Dades Valley", [5]]]),
  d("Tunis", "Tunisia", "TN", "TUN", 36.81, 10.18, "TND", 38, 4, "brik and couscous", "Carthage, and blue-and-white Sidi Bou Said", [["Carthage Festival", [7, 8]]]),

  // Africa and the Indian Ocean
  d("Nairobi", "Kenya", "KE", "KEN", -1.29, 36.82, "KES", 75, 3, "nyama choma", "Safari from the city's edge", [["Great Migration in the Mara", [7, 8, 9]]]),
  d("Zanzibar", "Tanzania", "TZ", "TZA", -6.16, 39.19, "TZS", 58, 4, "Zanzibar pizza and octopus curry", "Spice farms and white sand", [["Sauti za Busara music festival", [2]]]),
  d("Cape Town", "South Africa", "ZA", "ZAF", -33.92, 18.42, "ZAR", 65, 4, "braai and Cape Malay curry", "Table Mountain, vineyards and penguins", [["Cape Town Minstrel Carnival", [1]], ["Namaqualand wildflowers", [8, 9]]]),
  d("Port Louis", "Mauritius", "MU", "MUS", -20.16, 57.5, "MUR", 68, 4, "dholl puri", "Lagoons, hikes and Indian-Creole food", [["Thaipusam", [1], true], ["Maha Shivaratri", [3], true]]),
  d("Mahé", "Seychelles", "SC", "SYC", -4.68, 55.49, "SCR", 125, 3, "grilled red snapper", "Granite boulders and quiet coves", [["Festival Kreol", [10]]]),
  d("Accra", "Ghana", "GH", "GHA", 5.6, -0.19, "GHS", 58, 4, "jollof and waakye", "Beaches, music and highlife bars", [["Chale Wote street art festival", [8]], ["Detty December", [12]]]),
  d("Windhoek", "Namibia", "NA", "NAM", -22.56, 17.08, "NAD", 80, 2, "kapana", "Red dunes and very dark skies", [["Best game viewing in Etosha", [7, 8, 9]]]),

  // Southern Europe
  d("Lisbon", "Portugal", "PT", "PRT", 38.72, -9.14, "EUR", 88, 5, "pastéis de nata and grilled sardines", "Hills, trams and Atlantic light", [["Santo António street parties", [6]]]),
  d("Porto", "Portugal", "PT", "PRT", 41.15, -8.61, "EUR", 78, 4, "francesinha", "Port cellars and the Douro valley", [["São João", [6]]]),
  d("Seville", "Spain", "ES", "ESP", 37.39, -5.99, "EUR", 88, 5, "tapas and salmorejo", "Orange trees, flamenco and the Alcázar", [["Semana Santa", [3], true], ["Feria de Abril", [4], true]]),
  d("Barcelona", "Spain", "ES", "ESP", 41.39, 2.17, "EUR", 108, 5, "pan con tomate and vermouth", "Gaudí and a city beach", [["La Mercè", [9]], ["Sant Jordi", [4]]]),
  d("Rome", "Italy", "IT", "ITA", 41.9, 12.5, "EUR", 105, 5, "cacio e pepe", "Two thousand years on one walk", [["Rome's birthday", [4]], ["Christmas and Epiphany", [12, 1]]]),
  d("Naples", "Italy", "IT", "ITA", 40.85, 14.27, "EUR", 85, 5, "pizza margherita", "Pompeii, Vesuvius and the islands", [["Maggio dei Monumenti", [5]]]),
  d("Venice", "Italy", "IT", "ITA", 45.44, 12.32, "EUR", 125, 4, "cicchetti", "A city with no cars and no straight lines", [["Venice Carnival", [1, 2], true], ["Regata Storica", [9]]]),
  d("Athens", "Greece", "GR", "GRC", 37.98, 23.73, "EUR", 80, 5, "souvlaki", "The Acropolis, then a ferry to anywhere", [["Athens Epidaurus Festival", [6, 7, 8]]]),
  d("Valletta", "Malta", "MT", "MLT", 35.9, 14.51, "EUR", 85, 3, "pastizzi", "Honey-stone forts and blue lagoons", [["Village festa season", [6, 7, 8, 9]], ["Malta Fireworks Festival", [4]]]),
  d("Limassol", "Cyprus", "CY", "CYP", 34.68, 33.04, "EUR", 85, 4, "meze", "Beaches and mountain wine villages", [["Limassol Carnival", [3], true], ["Limassol Wine Festival", [9, 10]]]),
  d("Dubrovnik", "Croatia", "HR", "HRV", 42.65, 18.09, "EUR", 105, 3, "black risotto", "City walls straight above the Adriatic", [["Dubrovnik Summer Festival", [7, 8]]]),
  d("Kotor", "Montenegro", "ME", "MNE", 42.42, 18.77, "EUR", 65, 3, "Njeguši ham and cheese", "A fjord-like bay without the fjord prices", [["Kotor Carnival", [2], true]]),
  d("Tirana", "Albania", "AL", "ALB", 41.33, 19.82, "ALL", 48, 3, "byrek and tavë kosi", "Alps and riviera, still a bargain", [["Summer Day", [3]]]),
  d("Belgrade", "Serbia", "RS", "SRB", 44.79, 20.45, "RSD", 55, 4, "ćevapi", "River clubs and grand old cafés"),
  d("Sofia", "Bulgaria", "BG", "BGR", 42.7, 23.32, "EUR", 52, 3, "banitsa", "Ski slopes and monasteries by local bus", [["Surva mask festival", [1]], ["Rose Festival in Kazanlak", [6]]]),
  d("Brașov", "Romania", "RO", "ROU", 45.66, 25.61, "RON", 55, 3, "sarmale", "Castles and bears in the Carpathians", [["Christmas market", [12]]]),

  // Central, western and northern Europe
  d("Budapest", "Hungary", "HU", "HUN", 47.5, 19.04, "HUF", 65, 4, "lángos and goulash", "Thermal baths and ruin bars", [["Sziget Festival", [8]], ["Christmas markets", [12]]]),
  d("Prague", "Czechia", "CZ", "CZE", 50.08, 14.44, "CZK", 75, 3, "svíčková", "Gothic spires and good beer", [["Prague Spring music festival", [5]], ["Christmas markets", [12]]]),
  d("Kraków", "Poland", "PL", "POL", 50.06, 19.94, "PLN", 58, 4, "pierogi", "Europe's biggest medieval square", [["Jewish Culture Festival", [6, 7]], ["Christmas market", [12]]]),
  d("Vienna", "Austria", "AT", "AUT", 48.21, 16.37, "EUR", 110, 4, "Sachertorte and schnitzel", "Coffee houses and concert halls", [["Ball season", [1, 2]], ["Christmas markets", [11, 12]]]),
  d("Munich", "Germany", "DE", "DEU", 48.14, 11.58, "EUR", 115, 3, "pretzels and weisswurst", "Beer gardens with the Alps behind", [["Oktoberfest", [9, 10]], ["Christmas markets", [12]]]),
  d("Berlin", "Germany", "DE", "DEU", 52.52, 13.4, "EUR", 98, 4, "döner and currywurst", "History, parks and very late nights", [["Festival of Lights", [10]], ["Berlinale", [2]]]),
  d("Paris", "France", "FR", "FRA", 48.86, 2.35, "EUR", 130, 5, "a very good baguette", "Museums, bridges and long lunches", [["Fête de la Musique", [6]], ["Bastille Day", [7]]]),
  d("Nice", "France", "FR", "FRA", 43.7, 7.27, "EUR", 112, 4, "socca", "The Riviera by regional train", [["Nice Carnival", [2]]]),
  d("Amsterdam", "Netherlands", "NL", "NLD", 52.37, 4.9, "EUR", 125, 3, "stroopwafels and rijsttafel", "Canals, bikes and Rembrandt", [["King's Day and tulip season", [4]]]),
  d("Interlaken", "Switzerland", "CH", "CHE", 46.69, 7.86, "CHF", 170, 3, "fondue", "The Alps, right there", [["Alpine cattle descents", [9]]]),
  d("London", "United Kingdom", "GB", "GBR", 51.51, -0.13, "GBP", 135, 4, "Sunday roast and curry", "Free museums and big parks", [["Notting Hill Carnival", [8]], ["Christmas lights", [12]]]),
  d("Edinburgh", "United Kingdom", "GB", "GBR", 55.95, -3.19, "GBP", 118, 3, "haggis, neeps and tatties", "A castle on a volcano", [["Edinburgh Fringe", [8]], ["Hogmanay", [12]]]),
  d("Dublin", "Ireland", "IE", "IRL", 53.35, -6.26, "EUR", 130, 3, "seafood chowder", "Pubs with music, cliffs with wind", [["St Patrick's Festival", [3]]]),
  d("Copenhagen", "Denmark", "DK", "DNK", 55.68, 12.57, "DKK", 145, 4, "smørrebrød", "Harbour swims and good design", [["Copenhagen Jazz Festival", [7]]]),
  d("Stockholm", "Sweden", "SE", "SWE", 59.33, 18.07, "SEK", 120, 3, "cardamom buns", "Fourteen islands and long summer light", [["Midsummer", [6]]]),
  d("Tromsø", "Norway", "NO", "NOR", 69.65, 18.96, "NOK", 160, 3, "Arctic cod", "Northern lights and whales", [["Northern lights season", [10, 11, 12, 1, 2, 3]]]),
  d("Rovaniemi", "Finland", "FI", "FIN", 66.5, 25.73, "EUR", 135, 2, "sautéed reindeer", "Snow, saunas and Santa", [["Northern lights season", [9, 10, 11, 12, 1, 2, 3]]]),
  d("Reykjavík", "Iceland", "IS", "ISL", 64.15, -21.94, "ISK", 175, 3, "lamb soup", "Glaciers, geysers and hot pools", [["Winter Lights Festival", [2]], ["Culture Night", [8]]]),
  d("Tallinn", "Estonia", "EE", "EST", 59.44, 24.75, "EUR", 80, 3, "black bread and smoked fish", "A storybook old town", [["Christmas market", [12]]]),
  d("Riga", "Latvia", "LV", "LVA", 56.95, 24.11, "EUR", 70, 3, "rye bread and grey peas", "Art nouveau and a giant market", [["Midsummer, Līgo", [6]]]),

  // The Americas
  d("Mexico City", "Mexico", "MX", "MEX", 19.43, -99.13, "MXN", 62, 5, "tacos al pastor", "Murals, markets and pyramids", [["Day of the Dead", [10, 11]]]),
  d("Oaxaca", "Mexico", "MX", "MEX", 17.07, -96.73, "MXN", 55, 5, "seven kinds of mole", "Mezcal, craft villages and food", [["Guelaguetza", [7]], ["Day of the Dead", [10, 11]]]),
  d("Antigua", "Guatemala", "GT", "GTM", 14.56, -90.73, "GTQ", 48, 3, "pepián", "Volcano hikes from a cobbled town", [["Semana Santa carpets", [3], true]]),
  d("La Fortuna", "Costa Rica", "CR", "CRI", 10.47, -84.64, "CRC", 80, 3, "gallo pinto", "Cloud forest, sloths and hot springs", [["Turtle nesting season", [7, 8, 9, 10]]]),
  d("Panama City", "Panama", "PA", "PAN", 8.98, -79.52, "USD", 75, 3, "ceviche", "The canal, plus islands on both coasts", [["Carnival", [2], true]]),
  d("Medellín", "Colombia", "CO", "COL", 6.25, -75.56, "COP", 48, 3, "bandeja paisa", "Spring weather all year", [["Flower Fair", [8]]]),
  d("Cusco", "Peru", "PE", "PER", -13.53, -71.97, "PEN", 50, 5, "ceviche and lomo saltado", "The way to Machu Picchu", [["Inti Raymi", [6]]]),
  d("Quito", "Ecuador", "EC", "ECU", -0.18, -78.47, "USD", 48, 3, "locro de papa", "Volcanoes and the equator", [["Fiestas de Quito", [12]]]),
  d("La Paz", "Bolivia", "BO", "BOL", -16.49, -68.12, "BOB", 38, 3, "salteñas", "Cable cars, and Uyuni's salt mirror", [["Salt flat mirror season", [1, 2, 3]], ["Gran Poder", [5], true]]),
  d("Rio de Janeiro", "Brazil", "BR", "BRA", -22.91, -43.17, "BRL", 65, 4, "feijoada", "Mountains, beaches and samba", [["Carnival", [2], true], ["New Year on Copacabana", [12]]]),
  d("Buenos Aires", "Argentina", "AR", "ARG", -34.6, -58.38, "ARS", 72, 4, "steak and empanadas", "Tango, bookshops and late dinners", [["Tango World Championship", [8]]]),
  d("Santiago", "Chile", "CL", "CHL", -33.45, -70.67, "CLP", 72, 3, "pastel de choclo", "The Andes on one side, wine on the other", [["Fiestas Patrias", [9]], ["Grape harvest festivals", [3, 4]]]),
  d("Montréal", "Canada", "CA", "CAN", 45.5, -73.57, "CAD", 110, 4, "bagels and poutine", "French, festive and very good at summer", [["Montréal Jazz Festival", [6, 7]], ["Igloofest", [1, 2]]]),
  d("New York", "United States", "US", "USA", 40.71, -74.01, "USD", 185, 5, "pizza by the slice", "You know why", [["Cherry blossom", [4]], ["Holiday season", [12]]]),
  d("New Orleans", "United States", "US", "USA", 29.95, -90.07, "USD", 135, 5, "gumbo and beignets", "Brass bands on the street", [["Mardi Gras", [2], true], ["Jazz Fest", [4, 5]]]),

  // Oceania
  d("Sydney", "Australia", "AU", "AUS", -33.87, 151.21, "AUD", 125, 4, "flat whites and Thai food", "Harbour ferries and ocean pools", [["Vivid Sydney", [5, 6]], ["Sydney Festival", [1]]]),
  d("Queenstown", "New Zealand", "NZ", "NZL", -45.03, 168.66, "NZD", 125, 3, "blue cod and pinot noir", "Lakes, peaks and jumping off things", [["Autumn colours in Arrowtown", [4]], ["Ski season", [7, 8]]]),
  d("Nadi", "Fiji", "FJ", "FJI", -17.8, 177.42, "FJD", 85, 3, "kokoda", "Reefs, villages and warm welcomes", [["Bula Festival", [7]]]),
];
