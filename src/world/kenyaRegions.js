
/* ==========================================
   KENYA BUS SIMULATOR
   KENYA REGIONS & DESTINATIONS DATABASE
========================================== */

export const KENYA_REGIONS = {
  nairobi: {
    id: 'nairobi',
    name: 'Nairobi',
    county: 'Nairobi County',
    type: 'capital-city',
    climate: 'highland-tropical',

    destinations: [
      {
        id: 'nairobi-cbd',
        name: 'Nairobi CBD',
        description: 'Busy city streets, matatus, offices and shops',
        roadType: 'urban',
        difficulty: 3
      },
      {
        id: 'westlands',
        name: 'Westlands',
        description: 'Modern buildings, shopping centres and nightlife',
        roadType: 'urban',
        difficulty: 2
      },
      {
        id: 'thika-road',
        name: 'Thika Road',
        description: 'Major highway with busy traffic and interchanges',
        roadType: 'highway',
        difficulty: 3
      },
      {
        id: 'eastlands',
        name: 'Eastlands',
        description: 'Busy residential neighbourhoods and matatu routes',
        roadType: 'urban',
        difficulty: 4
      },
      {
        id: 'karen',
        name: 'Karen',
        description: 'Green neighbourhoods, estates and wider roads',
        roadType: 'suburban',
        difficulty: 1
      },
      {
        id: 'ngong-road',
        name: 'Ngong Road',
        description: 'Commercial buildings and busy junctions',
        roadType: 'urban',
        difficulty: 3
      },
      {
        id: 'mombasa-road',
        name: 'Mombasa Road',
        description: 'Industrial areas, trucks and highway traffic',
        roadType: 'highway',
        difficulty: 4
      },
      {
        id: 'rongai',
        name: 'Ongata Rongai',
        description: 'Residential streets and busy commuter routes',
        roadType: 'suburban',
        difficulty: 2
      },
      {
        id: 'langata',
        name: 'Langata',
        description: 'Urban roads and green surroundings',
        roadType: 'suburban',
        difficulty: 2
      }
    ]
  },

  central: {
    id: 'central',
    name: 'Central Kenya',
    counties: [
      'Kiambu',
      'Murang’a',
      'Nyeri',
      'Kirinyaga',
      'Nyandarua'
    ],

    destinations: [
      {
        id: 'thika',
        name: 'Thika',
        description: 'Industrial town and busy highway connections',
        roadType: 'highway',
        difficulty: 2
      },
      {
        id: 'kiambu',
        name: 'Kiambu',
        description: 'Hilly roads and growing residential estates',
        roadType: 'regional',
        difficulty: 2
      },
      {
        id: 'muranga',
        name: 'Murang’a',
        description: 'Highland roads, farms and trading centres',
        roadType: 'rural',
        difficulty: 3
      },
      {
        id: 'nyeri',
        name: 'Nyeri',
        description: 'Highland town with scenic mountain surroundings',
        roadType: 'regional',
        difficulty: 3
      },
      {
        id: 'karatina',
        name: 'Karatina',
        description: 'Busy market town and regional transport hub',
        roadType: 'regional',
        difficulty: 2
      },
      {
        id: 'nanyuki',
        name: 'Nanyuki',
        description: 'Scenic highland destination near Mount Kenya',
        roadType: 'regional',
        difficulty: 3
      }
    ]
  },

  riftValley: {
    id: 'rift-valley',
    name: 'Rift Valley',
    counties: [
      'Nakuru',
      'Uasin Gishu',
      'Kericho',
      'Baringo',
      'Narok',
      'Kajiado',
      'Laikipia',
      'Nandi',
      'Bomet',
      'Elgeyo-Marakwet',
      'West Pokot',
      'Samburu',
      'Trans Nzoia',
      'Turkana'
    ],

    destinations: [
      {
        id: 'nakuru',
        name: 'Nakuru',
        description: 'Large town with busy roads and urban traffic',
        roadType: 'urban',
        difficulty: 3
      },
      {
        id: 'naivasha',
        name: 'Naivasha',
        description: 'Lake scenery, tourist traffic and highway roads',
        roadType: 'regional',
        difficulty: 2
      },
      {
        id: 'eldoret',
        name: 'Eldoret',
        description: 'Major western Kenya transport and commercial centre',
        roadType: 'urban',
        difficulty: 3
      },
      {
        id: 'kericho',
        name: 'Kericho',
        description: 'Green tea plantations and rolling highland roads',
        roadType: 'rural',
        difficulty: 3
      },
      {
        id: 'narok',
        name: 'Narok',
        description: 'Open landscapes and long-distance highway driving',
        roadType: 'highway',
        difficulty: 2
      },
      {
        id: 'kitale',
        name: 'Kitale',
        description: 'Agricultural town with regional roads',
        roadType: 'regional',
        difficulty: 2
      }
    ]
  },

  coast: {
    id: 'coast',
    name: 'Coast Region',
    counties: [
      'Mombasa',
      'Kilifi',
      'Kwale',
      'Tana River',
      'Lamu',
      'Taita-Taveta'
    ],

    destinations: [
      {
        id: 'mombasa',
        name: 'Mombasa',
        description: 'Coastal city streets, port traffic and palm trees',
        roadType: 'urban',
        difficulty: 4
      },
      {
        id: 'nyali',
        name: 'Nyali',
        description: 'Coastal neighbourhoods and modern roads',
        roadType: 'suburban',
        difficulty: 2
      },
      {
        id: 'diani',
        name: 'Diani',
        description: 'Beach roads, tropical scenery and tourist traffic',
        roadType: 'coastal',
        difficulty: 1
      },
      {
        id: 'malindi',
        name: 'Malindi',
        description: 'Coastal town with tourist and local traffic',
        roadType: 'coastal',
        difficulty: 2
      },
      {
        id: 'kilifi',
        name: 'Kilifi',
        description: 'Coastal roads and beautiful creek surroundings',
        roadType: 'coastal',
        difficulty: 2
      },
      {
        id: 'voi',
        name: 'Voi',
        description: 'Highway stop with dry landscapes',
        roadType: 'highway',
        difficulty: 2
      },
      {
        id: 'lamu',
        name: 'Lamu',
        description: 'Historic coastal destination',
        roadType: 'coastal',
        difficulty: 1
      }
    ]
  },

  western: {
    id: 'western',
    name: 'Western Kenya',
    counties: [
      'Kakamega',
      'Vihiga',
      'Bungoma',
      'Busia'
    ],

    destinations: [
      {
        id: 'kakamega',
        name: 'Kakamega',
        description: 'Green landscapes and busy regional roads',
        roadType: 'regional',
        difficulty: 2
      },
      {
        id: 'bungoma',
        name: 'Bungoma',
        description: 'Busy agricultural and commercial town',
        roadType: 'urban',
        difficulty: 3
      },
      {
        id: 'busia',
        name: 'Busia',
        description: 'Border town with cross-border traffic',
        roadType: 'regional',
        difficulty: 3
      },
      {
        id: 'mumias',
        name: 'Mumias',
        description: 'Agricultural town and rural roads',
        roadType: 'rural',
        difficulty: 2
      }
    ]
  },

  nyanza: {
    id: 'nyanza',
    name: 'Nyanza Region',
    counties: [
      'Kisumu',
      'Siaya',
      'Homa Bay',
      'Migori',
      'Kisii',
      'Nyamira'
    ],

    destinations: [
      {
        id: 'kisumu',
        name: 'Kisumu',
        description: 'Lakeside city with busy urban roads',
        roadType: 'urban',
        difficulty: 3
      },
      {
        id: 'kisii',
        name: 'Kisii',
        description: 'Hilly roads and a busy town centre',
        roadType: 'urban',
        difficulty: 4
      },
      {
        id: 'homa-bay',
        name: 'Homa Bay',
        description: 'Lakeside destination and regional roads',
        roadType: 'regional',
        difficulty: 2
      },
      {
        id: 'migori',
        name: 'Migori',
        description: 'Busy town and cross-border transport routes',
        roadType: 'regional',
        difficulty: 3
      },
      {
        id: 'siaya',
        name: 'Siaya',
        description: 'Rural landscapes and regional roads',
        roadType: 'rural',
        difficulty: 2
      }
    ]
  },

  eastern: {
    id: 'eastern',
    name: 'Eastern Kenya',
    counties: [
      'Meru',
      'Tharaka-Nithi',
      'Embu',
      'Machakos',
      'Makueni',
      'Kitui',
      'Isiolo',
      'Marsabit'
    ],

    destinations: [
      {
        id: 'meru',
        name: 'Meru',
        description: 'Highland town and scenic regional roads',
        roadType: 'regional',
        difficulty: 3
      },
      {
        id: 'embu',
        name: 'Embu',
        description: 'Hilly town and agricultural surroundings',
        roadType: 'regional',
        difficulty: 3
      },
      {
        id: 'machakos',
        name: 'Machakos',
        description: 'Hilly landscapes and busy town roads',
        roadType: 'regional',
        difficulty: 2
      },
      {
        id: 'kitui',
        name: 'Kitui',
        description: 'Dry countryside and long regional roads',
        roadType: 'rural',
        difficulty: 3
      },
      {
        id: 'isiolo',
        name: 'Isiolo',
        description: 'Northern transport corridor and open landscapes',
        roadType: 'highway',
        difficulty: 3
      },
      {
        id: 'marsabit',
        name: 'Marsabit',
        description: 'Northern Kenya landscapes and long-distance routes',
        roadType: 'rural',
        difficulty: 4
      }
    ]
  },

  northEastern: {
    id: 'north-eastern',
    name: 'North Eastern Kenya',
    counties: [
      'Garissa',
      'Wajir',
      'Mandera'
    ],

    destinations: [
      {
        id: 'garissa',
        name: 'Garissa',
        description: 'Hot climate, open terrain and regional roads',
        roadType: 'rural',
        difficulty: 3
      },
      {
        id: 'wajir',
        name: 'Wajir',
        description: 'Arid landscapes and long-distance driving',
        roadType: 'rural',
        difficulty: 4
      },
      {
        id: 'mandera',
        name: 'Mandera',
        description: 'Remote northern destination',
        roadType: 'rural',
        difficulty: 4
      }
    ]
  }
};

/* ALL DESTINATIONS IN ONE ARRAY */

export const ALL_DESTINATIONS = Object.values(
  KENYA_REGIONS
).flatMap(region =>
  region.destinations.map(destination => ({
    ...destination,
    regionId: region.id,
    regionName: region.name
  }))
);

/* FIND A REGION */

export function getRegion(regionId) {
  return KENYA_REGIONS[regionId] || null;
}

/* FIND A DESTINATION */

export function getDestination(destinationId) {
  return ALL_DESTINATIONS.find(
    destination => destination.id === destinationId
  ) || null;
}

/* DESTINATIONS BY REGION */

export function getDestinationsByRegion(regionId) {
  const region = getRegion(regionId);

  return region ? region.destinations : [];
}

/* SEARCH DESTINATIONS */

export function searchDestinations(searchTerm) {
  const query = searchTerm
    .trim()
    .toLowerCase();

  if (!query) return [];

  return ALL_DESTINATIONS.filter(destination =>
    destination.name.toLowerCase().includes(query) ||
    destination.description.toLowerCase().includes(query) ||
    destination.regionName.toLowerCase().includes(query)
  );
}

/* ROAD DIFFICULTY LABEL */

export function getDifficultyLabel(level) {
  const labels = {
    1: 'Easy',
    2: 'Normal',
    3: 'Challenging',
    4: 'Hard',
    5: 'Expert'
  };

  return labels[level] || 'Unknown';
}

/* REGION SUMMARY */

export function getRegionSummary() {
  return Object.values(KENYA_REGIONS).map(region => ({
    id: region.id,
    name: region.name,
    destinationCount: region.destinations.length,
    destinations: region.destinations.map(place => place.name)
  }));
}

/* ROUTE DESTINATION PAIRS */

export const STARTER_ROUTES = [
  {
    id: 'nairobi-thika',
    from: 'nairobi-cbd',
    to: 'thika',
    name: 'Nairobi - Thika',
    distanceKm: 42,
    reward: 4500,
    difficulty: 2
  },
  {
    id: 'nairobi-nakuru',
    from: 'nairobi-cbd',
    to: 'nakuru',
    name: 'Nairobi - Nakuru',
    distanceKm: 160,
    reward: 12000,
    difficulty: 3
  },
  {
    id: 'nairobi-mombasa',
    from: 'nairobi-cbd',
    to: 'mombasa',
    name: 'Nairobi - Mombasa',
    distanceKm: 480,
    reward: 35000,
    difficulty: 4
  },
  {
    id: 'nairobi-kisumu',
    from: 'nairobi-cbd',
    to: 'kisumu',
    name: 'Nairobi - Kisumu',
    distanceKm: 350,
    reward: 26000,
    difficulty: 4
  },
  {
    id: 'nairobi-nyeri',
    from: 'nairobi-cbd',
    to: 'nyeri',
    name: 'Nairobi - Nyeri',
    distanceKm: 150,
    reward: 11000,
    difficulty: 3
  }
];

console.log(
  `Kenya destination database loaded: ${ALL_DESTINATIONS.length} destinations`
);
