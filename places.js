window.CATS = [
  { id: 'temple', name: 'Temples & heritage', color: '#C97A0A' },
  { id: 'nature', name: 'Nature & wildlife', color: '#2E7A4C' },
  { id: 'beach', name: 'Beaches & islands', color: '#1A86A3' },
  { id: 'city', name: 'Towns & culture', color: '#B93E74' },
  { id: 'food', name: 'Markets & food', color: '#B5402A' }
];

// [id, name, category, province, lat, lon, time needed, description]
window.PLACES = [
  ['angkor-wat', 'Angkor Wat', 'temple', 'Siem Reap', 13.4125, 103.867, 'Half a day', 'The largest religious monument on earth, built in the 12th century for the god Vishnu. Arrive before dawn to watch the five towers turn gold behind the reflecting pools.'],
  ['bayon', 'Bayon, Angkor Thom', 'temple', 'Siem Reap', 13.4412, 103.859, '2–3 hours', 'More than 200 serene stone faces look out from 54 towers at the heart of the walled city of Angkor Thom. Walk on to the Terrace of the Elephants.'],
  ['ta-prohm', 'Ta Prohm', 'temple', 'Siem Reap', 13.435, 103.889, '1–2 hours', 'Silk-cotton and strangler fig roots split the walls of this jungle temple, left much as the French explorers found it.'],
  ['banteay-srei', 'Banteay Srei', 'temple', 'Siem Reap', 13.599, 103.963, '1–2 hours', 'A small 10th-century temple in pink sandstone with the finest carving in the Angkor region. Combine it with Phnom Kulen on the same day.'],
  ['beng-mealea', 'Beng Mealea', 'temple', 'Siem Reap', 13.477, 104.238, 'Half a day', 'A huge collapsed temple swallowed by forest, crossed on wooden walkways. Feels like discovering Angkor for the first time.'],
  ['koh-ker', 'Koh Ker', 'temple', 'Preah Vihear', 13.784, 104.537, 'Full day', 'A short-lived 10th-century capital with a seven-tier pyramid, Prasat Thom, rising out of the forest. A UNESCO site since 2023 and rarely crowded.'],
  ['preah-vihear', 'Preah Vihear Temple', 'temple', 'Preah Vihear', 14.391, 104.68, 'Full day', 'A temple stepped up a 525-metre clifftop on the Dângrêk escarpment, with views far across the northern plains.'],
  ['sambor-prei-kuk', 'Sambor Prei Kuk', 'temple', 'Kampong Thom', 12.871, 105.043, 'Half a day', 'Brick towers of the pre-Angkorian capital Isanapura, around 1,400 years old, scattered through shady forest.'],
  ['banteay-chhmar', 'Banteay Chhmar', 'temple', 'Banteay Meanchey', 14.073, 103.098, 'Full day', 'A remote Jayavarman VII temple with long bas-reliefs. The village runs community homestays and ox-cart rides.'],
  ['preah-khan-kompong-svay', 'Preah Khan of Kompong Svay', 'temple', 'Preah Vihear', 13.417, 104.804, 'Full day', 'The largest enclosure built in the Angkor era, deep in the countryside. Only for travellers who like long, empty roads.'],
  ['wat-banan', 'Wat Banan', 'temple', 'Battambang', 12.952, 103.238, '2 hours', 'Five weathered towers at the top of 358 steps, often called a small Angkor Wat. Pair it with the bat caves of Phnom Sampov at dusk.'],
  ['phnom-chisor', 'Phnom Chisor', 'temple', 'Takeo', 11.209, 104.813, '2–3 hours', 'An 11th-century hilltop temple reached by a long stairway, with wide views over the rice plains south of Phnom Penh.'],
  ['phnom-da', 'Phnom Da', 'temple', 'Takeo', 10.972, 104.801, 'Half a day', 'A 6th-century sanctuary on a hill reached by boat through flooded fields in the wet season. One of the oldest temples in the country.'],
  ['oudong', 'Oudong', 'temple', 'Kandal', 11.816, 104.743, 'Half a day', 'The royal capital before Phnom Penh. Stupas holding the remains of kings line a ridge above the countryside.'],
  ['choeung-ek', 'Choeung Ek Genocidal Center', 'temple', 'Phnom Penh', 11.484, 104.902, '2 hours', 'A memorial at the site of mass graves from the Khmer Rouge years. The audio guide is essential. Visit with Tuol Sleng Museum in the city.'],

  ['kampong-phluk', 'Kampong Phluk', 'nature', 'Siem Reap', 13.214, 103.963, 'Half a day', 'A village on stilts up to 10 metres high at the edge of Tonle Sap lake. Paddle through the flooded mangrove forest in a small boat.'],
  ['prek-toal', 'Prek Toal Bird Sanctuary', 'nature', 'Battambang', 13.15, 103.635, 'Full day', 'The largest breeding colony of large waterbirds in Southeast Asia, including storks, pelicans and ibises. Best from December to March.'],
  ['phnom-kulen', 'Phnom Kulen', 'nature', 'Siem Reap', 13.565, 104.108, 'Full day', 'The sacred mountain where the Khmer empire was declared in 802. Riverbed carvings, a reclining Buddha and a waterfall to swim under.'],
  ['kratie-dolphins', 'Irrawaddy dolphins, Kampi', 'nature', 'Kratie', 12.614, 106.021, '2 hours', 'One of the last places to see rare freshwater Irrawaddy dolphins. Boats cut their engines and drift; late afternoon is calmest.'],
  ['mekong-trail', 'Mekong Discovery Trail', 'nature', 'Stung Treng', 13.52, 105.97, '2–3 days', 'Cycle and stay in homestays on islands in the Mekong between Kratie and Stung Treng, through braided channels and flooded forest.'],
  ['bokor', 'Bokor National Park', 'nature', 'Kampot', 10.62, 104.025, 'Full day', 'A cool plateau above Kampot with a haunted 1920s hill station, Popokvil falls and views to the Gulf of Thailand.'],
  ['chi-phat', 'Chi Phat, Cardamom Mountains', 'nature', 'Koh Kong', 11.416, 103.55, '2–3 days', 'A community ecotourism village used as a base for jungle treks, river trips and mountain biking in one of Asia’s largest rainforests.'],
  ['tatai', 'Tatai River', 'nature', 'Koh Kong', 11.58, 103.1, '1–2 days', 'Floating eco-lodges on a quiet jungle river, with kayaking up to the Tatai waterfall.'],
  ['peam-krasop', 'Peam Krasop mangroves', 'nature', 'Koh Kong', 11.59, 103.0, '2 hours', 'A boardwalk through one of the largest mangrove forests in the region, with a tall lookout tower over the estuary.'],
  ['kirirom', 'Kirirom National Park', 'nature', 'Kampong Speu', 11.32, 104.05, '1–2 days', 'Pine forests, waterfalls and cool air two hours from Phnom Penh. A favourite weekend escape for city families.'],
  ['ream', 'Ream National Park', 'nature', 'Preah Sihanouk', 10.545, 103.645, 'Full day', 'Mangroves, quiet beaches and a boat trip down the Prek Toek Sap river near Sihanoukville.'],
  ['bou-sra', 'Bou Sra Waterfall', 'nature', 'Mondulkiri', 12.446, 107.383, 'Half a day', 'A two-tier waterfall in the rolling green hills of Mondulkiri, home of the Bunong people.'],
  ['elephant-valley', 'Elephant sanctuaries, Sen Monorom', 'nature', 'Mondulkiri', 12.457, 107.195, 'Full day', 'Walk alongside elephants retired from logging and tourism. Choose a sanctuary with no riding and no bathing shows.'],
  ['yeak-laom', 'Yeak Laom crater lake', 'nature', 'Ratanakiri', 13.732, 107.005, 'Half a day', 'A perfectly round volcanic lake about 700,000 years old, ringed by forest near Banlung. Clear and good for swimming.'],
  ['virachey', 'Virachey National Park', 'nature', 'Ratanakiri', 14.15, 106.95, '3–8 days', 'Cambodia’s wildest park, on the Lao and Vietnamese borders. Visit only on a guided multi-day trek with rangers.'],

  ['koh-rong', 'Koh Rong', 'beach', 'Preah Sihanouk', 10.717, 103.237, '2–4 days', 'The country’s second-largest island, with long white beaches, jungle trails and glowing plankton at night.'],
  ['koh-rong-sanloem', 'Koh Rong Sanloem', 'beach', 'Preah Sihanouk', 10.605, 103.32, '2–4 days', 'The quieter sister island. Saracen Bay has a long curve of soft sand and calm water for swimming.'],
  ['koh-ta-kiev', 'Koh Ta Kiev', 'beach', 'Preah Sihanouk', 10.52, 103.51, '1–2 days', 'A small undeveloped island with a few rustic bungalows and hammocks. No roads and little electricity.'],
  ['otres', 'Otres Beach', 'beach', 'Preah Sihanouk', 10.57, 103.56, '1–2 days', 'The calmest stretch of the Sihanoukville coast, and the jumping-off point for boats to the islands.'],
  ['kep-beach', 'Kep', 'beach', 'Kep', 10.483, 104.315, '1–2 days', 'A sleepy seaside town of crumbling 1960s villas, a national park walk and sunsets over the gulf.'],
  ['koh-tonsay', 'Koh Tonsay (Rabbit Island)', 'beach', 'Kep', 10.455, 104.31, 'Full day', 'A 20-minute boat ride from Kep to a strip of sand, palm-thatch huts and grilled seafood.'],
  ['koh-kong-krao', 'Koh Kong Krao', 'beach', 'Koh Kong', 11.38, 102.98, 'Full day', 'Cambodia’s largest island, with empty beaches and clear water. Reached by boat tour from Koh Kong town.'],

  ['phnom-penh', 'Phnom Penh', 'city', 'Phnom Penh', 11.564, 104.931, '2–3 days', 'The capital, where the Mekong meets the Tonle Sap. See the Royal Palace and Silver Pagoda, the National Museum and the riverside at dusk.'],
  ['siem-reap', 'Siem Reap', 'city', 'Siem Reap', 13.354, 103.855, '3–4 days', 'The gateway to Angkor, with a lively old market, Phare circus, craft workshops and a riverside full of cafés.'],
  ['battambang', 'Battambang', 'city', 'Battambang', 13.096, 103.202, '2 days', 'Colonial shophouses, an art scene born from the Phare Ponleu Selpak school and a famous bamboo train ride.'],
  ['kampot', 'Kampot', 'city', 'Kampot', 10.61, 104.181, '2–3 days', 'A slow riverside town of French-era buildings, kayaking at sunset and pepper and salt farms nearby.'],
  ['kampong-cham', 'Kampong Cham', 'city', 'Kampong Cham', 11.993, 105.463, '1 day', 'A Mekong town known for the bamboo bridge to Koh Paen island, rebuilt by hand each dry season, and the temple of Wat Nokor.'],
  ['kampong-chhnang', 'Kampong Chhnang pottery villages', 'city', 'Kampong Chhnang', 12.26, 104.67, 'Half a day', 'Villages where clay pots are still shaped by hand on wooden paddles, near floating villages on the Tonle Sap river.'],
  ['kratie', 'Kratie', 'city', 'Kratie', 12.488, 106.019, '1–2 days', 'A riverside town with fine sunsets, and the base for dolphin watching and cycling on Koh Trong island.'],

  ['central-market', 'Central Market (Phsar Thmei)', 'food', 'Phnom Penh', 11.57, 104.921, '2 hours', 'An Art Deco dome from 1937 full of jewellery stalls, fresh fruit and noodle counters. Try kuy teav for breakfast.'],
  ['russian-market', 'Russian Market (Phsar Toul Tom Poung)', 'food', 'Phnom Penh', 11.541, 104.917, '2 hours', 'A crowded covered market for silks, crafts and cheap eats. Locals come for num banh chok rice noodles in green curry.'],
  ['kep-crab', 'Kep Crab Market', 'food', 'Kep', 10.493, 104.324, '1–2 hours', 'Crabs pulled from bamboo traps in the sea and cooked on the spot with fresh green Kampot pepper.'],
  ['kampot-pepper', 'Kampot pepper farms', 'food', 'Kampot', 10.52, 104.37, 'Half a day', 'Tour farms growing Kampot pepper, which has protected origin status. Taste green, black, red and white pepper side by side.'],
  ['skuon', 'Skuon spider market', 'food', 'Kampong Cham', 12.06, 105.04, '30 minutes', 'A roadside stop famous for fried tarantulas, crickets and other snacks, on the road north from Phnom Penh.'],
  ['siem-reap-old-market', 'Phsar Chas, Siem Reap', 'food', 'Siem Reap', 13.352, 103.856, '1–2 hours', 'The old market for amok, lok lak and fresh sugarcane juice, with a night market nearby.']
].map(([id, name, cat, prov, lat, lon, time, desc]) => ({ id, name, cat, prov, lat, lon, time, desc }));

// Places most visitors already know. Everything else is marked as a hidden gem.
window.POPULAR = new Set(['angkor-wat', 'bayon', 'ta-prohm', 'banteay-srei', 'kampong-phluk', 'phnom-kulen', 'kratie-dolphins', 'bokor', 'choeung-ek',
  'koh-rong', 'koh-rong-sanloem', 'otres', 'kep-beach', 'koh-tonsay', 'phnom-penh', 'siem-reap', 'battambang', 'kampot',
  'central-market', 'russian-market', 'kep-crab', 'kampot-pepper', 'siem-reap-old-market']);
window.PLACES.forEach(p => { p.gem = !window.POPULAR.has(p.id); });
