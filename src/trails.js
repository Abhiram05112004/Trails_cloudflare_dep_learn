// Sample data for the demo, including illustrative ratings and hiking times.
export const trails = [
  {
    id: "valley-loop", name: "Yosemite Valley Loop",
    park: "Yosemite", state: "California", code: "CA",
    difficulty: "Moderate", miles: 7.2, time: "3h 30m", gain: 320, rating: 4.9,
    description: "Follow the Merced River past open meadows and ponderosa pines on a shorter loop through Yosemite Valley. Look up through the trees for views of the granite walls."
  },
  {
    id: "angels-landing", name: "Angels Landing",
    park: "Zion", state: "Utah", code: "UT",
    difficulty: "Hard", miles: 5.4, time: "4h 15m", gain: 1488, rating: 4.8,
    description: "A steep climb from the Virgin River leads to a narrow sandstone ridge above Zion Canyon. The exposed chain section beyond Scout Lookout requires a permit."
  },
  {
    id: "emerald-lake", name: "Emerald Lake Trail",
    park: "Rocky Mountain", state: "Colorado", code: "CO",
    difficulty: "Moderate", miles: 3.6, time: "2h 10m", gain: 650, rating: 4.9,
    description: "Wind past Nymph Lake and Dream Lake on the way to a clear alpine basin beneath the peaks of the Continental Divide."
  },
  {
    id: "andrews-bald", name: "Andrews Bald",
    park: "Great Smoky Mountains", state: "North Carolina", code: "NC",
    difficulty: "Moderate", miles: 3.6, time: "2h 30m", gain: 900, rating: 4.7,
    description: "Walk through cool spruce and fir forest to a high grassy clearing with wide views over layers of blue ridges and seasonal wildflowers."
  },
  {
    id: "delicate-arch", name: "Delicate Arch Trail",
    park: "Arches", state: "Utah", code: "UT",
    difficulty: "Moderate", miles: 3.2, time: "2h", gain: 480, rating: 4.8,
    description: "Cross open slickrock and follow the rock ledge to an amphitheater with a freestanding sandstone arch. The exposed route offers little shade."
  },
  {
    id: "hall-of-mosses", name: "Hall of Mosses",
    park: "Olympic", state: "Washington", code: "WA",
    difficulty: "Easy", miles: 0.8, time: "30m", gain: 100, rating: 4.7,
    description: "A short loop through the Hoh Rain Forest passes beneath moss-covered maples and giant conifers, with ferns lining the forest floor."
  }
];

const distances = {
  short: miles => miles < 3,
  medium: miles => miles >= 3 && miles <= 5,
  long: miles => miles > 5
};

export function searchTrails(params) {
  const query = (params.get("q") || "").trim().toLowerCase();
  const difficulty = params.get("difficulty");
  const distance = params.get("distance");

  if (query.length > 80) return { error: "Use at most 80 characters for search." };
  if (difficulty && !["Easy", "Moderate", "Hard"].includes(difficulty)) {
    return { error: "Unknown difficulty." };
  }
  if (distance && !Object.hasOwn(distances, distance)) {
    return { error: "Unknown distance." };
  }

  const matches = trails.filter(trail => {
    const text = [trail.name, trail.park + " National Park", trail.state].join(" ").toLowerCase();
    return (!query || text.includes(query) || trail.code.toLowerCase() === query)
      && (!difficulty || difficulty === trail.difficulty)
      && (!distance || distances[distance](trail.miles));
  });
  return { trails: matches };
}
