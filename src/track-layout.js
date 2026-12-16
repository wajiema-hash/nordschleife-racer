export const tracks = {
  nordschleife: {
    name: 'Nürburgring Nordschleife',
    length: 20_800,
    startGateProgress: 0.599375,
    banking: 52,
    elevation: { base: 24, long: 25, medium: 11, short: 3.4, ripple: 1.2, crest: 14, dip: 12, rise: 10 },
    controlPoints: [
      [-120, 0], [-112, 20], [-96, 38], [-78, 48], [-58, 42], [-43, 27], [-25, 20],
      [-8, 32], [8, 52], [29, 62], [49, 55], [64, 37], [72, 14], [91, 7],
      [110, 15], [126, 7], [134, -10], [126, -27], [106, -33], [89, -22],
      [75, -15], [64, -31], [55, -53], [36, -65], [16, -58], [2, -42],
      [-16, -35], [-33, -43], [-51, -61], [-70, -69], [-88, -58], [-102, -42],
      [-114, -23]
    ]
  },
  alpine: {
    name: 'Alpine Ring',
    length: 8_400,
    startGateProgress: 0.67625,
    banking: 68,
    elevation: { base: 18, long: 15, medium: 8, short: 2.8, ripple: 0.8, crest: 11, dip: 8, rise: 6 },
    controlPoints: [
      [-70, 0], [-64, 19], [-47, 31], [-27, 30], [-13, 20], [-3, 5],
      [11, 0], [25, 11], [42, 17], [56, 8], [62, -8], [52, -21],
      [35, -24], [20, -14], [8, -23], [-7, -35], [-28, -34], [-48, -25],
      [-63, -13]
    ]
  },
  coast: {
    name: 'Coastal Grand Prix',
    length: 12_600,
    startGateProgress: 0.4825,
    banking: 36,
    elevation: { base: 8, long: 11, medium: 5, short: 1.8, ripple: 0.5, crest: 5, dip: 3, rise: 4 },
    controlPoints: [
      [-105, 0], [-96, 24], [-75, 38], [-50, 36], [-32, 24], [-11, 23],
      [10, 39], [35, 44], [57, 34], [67, 16], [84, 11], [104, 18],
      [119, 8], [117, -10], [99, -19], [78, -13], [62, -28], [47, -48],
      [22, -53], [3, -40], [-17, -34], [-36, -45], [-60, -49], [-80, -37],
      [-97, -21]
    ]
  },
  highlands: {
    name: 'Highlands Sprint',
    length: 5_900,
    startGateProgress: 0.29125,
    banking: 75,
    elevation: { base: 32, long: 22, medium: 12, short: 4, ripple: 1.4, crest: 15, dip: 14, rise: 9 },
    controlPoints: [
      [-62, 0], [-58, 18], [-43, 28], [-25, 25], [-13, 12], [-2, 8],
      [12, 19], [28, 23], [42, 13], [45, -2], [33, -14], [19, -10],
      [8, -19], [-5, -31], [-23, -29], [-38, -20], [-52, -21], [-62, -10]
    ]
  },
  desert: {
    name: 'Desert Apex Raceway',
    length: 10_200,
    startGateProgress: 0.92625,
    banking: 44,
    elevation: { base: 12, long: 10, medium: 6, short: 2.2, ripple: 0.6, crest: 6, dip: 5, rise: 3 },
    controlPoints: [
      [-90, 0], [-84, 18], [-70, 31], [-50, 34], [-34, 24], [-22, 8],
      [-8, 3], [8, 10], [28, 25], [48, 30], [68, 20], [78, 4],
      [72, -12], [56, -19], [39, -11], [26, -20], [14, -37], [-6, -45],
      [-27, -39], [-41, -25], [-56, -18], [-72, -24], [-86, -15]
    ]
  },
  pacific: {
    name: 'Pacific Ridge Circuit',
    length: 16_400,
    startGateProgress: 0.55625,
    banking: 59,
    elevation: { base: 28, long: 19, medium: 10, short: 3.1, ripple: 1, crest: 12, dip: 9, rise: 8 },
    controlPoints: [
      [-118, 0], [-110, 22], [-92, 40], [-70, 45], [-52, 33], [-37, 17],
      [-20, 20], [-4, 39], [18, 53], [42, 48], [58, 30], [73, 25],
      [91, 37], [111, 32], [124, 13], [117, -6], [99, -15], [82, -6],
      [65, -16], [53, -37], [32, -50], [10, -45], [-7, -30], [-25, -28],
      [-42, -43], [-63, -54], [-84, -46], [-100, -29], [-116, -20]
    ]
  },
  forest: {
    name: 'Black Forest GP',
    length: 6_700,
    startGateProgress: 0.54125,
    banking: 82,
    elevation: { base: 35, long: 23, medium: 13, short: 4.2, ripple: 1.5, crest: 16, dip: 13, rise: 10 },
    controlPoints: [
      [-66, 0], [-59, 20], [-43, 32], [-25, 28], [-15, 13], [-5, 5],
      [9, 12], [25, 28], [43, 29], [56, 16], [52, 2], [40, -6],
      [43, -19], [33, -32], [15, -34], [2, -22], [-10, -13],
      [-25, -21], [-40, -34], [-57, -26], [-66, -12]
    ]
  },
  endurance: {
    name: 'Grand Endurance Circuit',
    length: 24_500,
    startGateProgress: 0.5075,
    banking: 28,
    elevation: { base: 16, long: 18, medium: 9, short: 2.5, ripple: 0.8, crest: 9, dip: 8, rise: 7 },
    controlPoints: [
      [-132, 0], [-125, 22], [-106, 36], [-83, 34], [-63, 18], [-44, 13],
      [-27, 24], [-13, 44], [8, 55], [31, 51], [48, 35], [67, 33],
      [88, 46], [111, 43], [130, 27], [137, 8], [126, -8], [105, -13],
      [84, -4], [66, -13], [55, -34], [35, -45], [14, -41], [-2, -27],
      [-22, -24], [-42, -37], [-64, -48], [-87, -44], [-106, -29], [-126, -20]
    ]
  },
  rallycross: {
    name: 'Forest Rallycross Park',
    category: 'RALLYCROSS',
    surface: 'gravel',
    surfaceGrip: 0.78,
    roadWidth: 13.5,
    roadColor: 0x766a53,
    shoulderColor: 0x62563f,
    groundColor: 0x4d5539,
    length: 2_800,
    startGateProgress: 0.27,
    banking: 18,
    elevation: { base: 5, long: 3, medium: 2, short: 1.4, ripple: 0.7, crest: 3, dip: 2, rise: 1 },
    controlPoints: [
      [-58, -8], [-54, -26], [-38, -38], [-19, -39], [-8, -31], [-10, -18],
      [4, -13], [24, -21], [43, -17], [53, -3], [47, 13], [31, 22],
      [13, 21], [4, 12], [-7, 10], [-15, 22], [-34, 25], [-49, 15], [-58, 0]
    ]
  },
  raid: {
    name: 'Highland Rally Raid Loop',
    category: 'RALLY RAID',
    surface: 'dirt',
    surfaceGrip: 0.72,
    roadWidth: 16,
    roadColor: 0x776b50,
    shoulderColor: 0x66573c,
    groundColor: 0x625a3e,
    length: 32_000,
    startGateProgress: 0.934,
    banking: 24,
    elevation: { base: 26, long: 29, medium: 15, short: 5.2, ripple: 2.2, crest: 19, dip: 17, rise: 14 },
    controlPoints: [
      [-112, -5], [-102, -34], [-75, -50], [-45, -42], [-24, -26], [-2, -33],
      [20, -49], [52, -44], [83, -30], [105, -5], [94, 20], [72, 39],
      [50, 32], [35, 14], [18, 10], [3, 28], [-22, 43], [-49, 39],
      [-71, 21], [-89, 15], [-106, 28], [-118, 13]
    ]
  },
  'haruna-uphill': {
    name: 'Haruna Touge · Uphill Loop',
    category: 'TOUGE UPHILL',
    surface: 'asphalt',
    surfaceGrip: 0.94,
    roadWidth: 9.5,
    roadColor: 0x656864,
    shoulderColor: 0x525b45,
    groundColor: 0x384b35,
    length: 7_100,
    startGateProgress: 0.356,
    banking: 29,
    elevation: { base: 22, long: 29, medium: 14, short: 4.5, ripple: 1.5, crest: 18, dip: 12, rise: 16 },
    controlPoints: [
      [-82, 0], [-74, 18], [-60, 30], [-48, 27], [-44, 14], [-33, 8],
      [-22, 14], [-13, 29], [0, 34], [12, 26], [10, 10], [18, 2],
      [32, 0], [44, -11], [47, -27], [36, -40], [21, -41], [10, -28],
      [-2, -17], [-17, -19], [-31, -34], [-47, -37], [-62, -28], [-76, -14]
    ]
  },
  'haruna-downhill': {
    name: 'Haruna Touge · Descent Loop',
    category: 'TOUGE DOWNHILL',
    surface: 'asphalt',
    surfaceGrip: 0.94,
    roadWidth: 9.5,
    roadColor: 0x656864,
    shoulderColor: 0x525b45,
    groundColor: 0x384b35,
    length: 6_800,
    startGateProgress: 0.826,
    banking: 34,
    elevation: { base: 22, long: 29, medium: 14, short: 4.5, ripple: 1.5, crest: 18, dip: 12, rise: 16 },
    controlPoints: [
      [-76, -14], [-62, -28], [-47, -37], [-31, -34], [-17, -19], [-2, -17],
      [10, -28], [21, -41], [36, -40], [47, -27], [44, -11], [32, 0],
      [18, 2], [10, 10], [12, 26], [0, 34], [-13, 29], [-22, 14],
      [-33, 8], [-44, 14], [-48, 27], [-60, 30], [-74, 18], [-82, 0]
    ]
  },
  irohazaka: {
    name: 'Irohazaka-Inspired Switchback Loop',
    category: 'TOUGE SWITCHBACKS',
    surface: 'asphalt',
    surfaceGrip: 0.92,
    roadWidth: 8.5,
    roadColor: 0x656864,
    shoulderColor: 0x525b45,
    groundColor: 0x384b35,
    length: 9_600,
    startGateProgress: 0.7225,
    banking: 31,
    elevation: { base: 24, long: 27, medium: 16, short: 5.4, ripple: 1.8, crest: 19, dip: 15, rise: 13 },
    controlPoints: [
      [-96, -2], [-90, -28], [-70, -46], [-45, -52], [-22, -42], [-14, -28],
      [-24, -17], [-12, -8], [6, -13], [28, -11], [51, 0], [64, 20],
      [57, 39], [35, 47], [12, 39], [6, 26], [18, 18], [1, 11],
      [-20, 18], [-40, 12], [-59, 23], [-78, 16], [-89, 7]
    ]
  },
  hakone: {
    name: 'Hakone Skyline-Inspired Touge Loop',
    category: 'TOUGE SKYLINE',
    surface: 'asphalt',
    surfaceGrip: 0.93,
    roadWidth: 9,
    roadColor: 0x656864,
    shoulderColor: 0x525b45,
    groundColor: 0x384b35,
    length: 11_300,
    startGateProgress: 0.22875,
    banking: 27,
    elevation: { base: 27, long: 24, medium: 15, short: 4.8, ripple: 1.6, crest: 17, dip: 13, rise: 12 },
    controlPoints: [
      [-104, 0], [-96, 24], [-78, 42], [-54, 45], [-35, 31], [-29, 13],
      [-40, -1], [-30, -15], [-10, -21], [10, -14], [18, 2], [34, 8],
      [56, 1], [76, 11], [91, 30], [107, 24], [112, 5], [98, -12],
      [78, -21], [58, -16], [39, -28], [19, -43], [-7, -47],
      [-33, -39], [-58, -43], [-81, -30], [-99, -16]
    ]
  }
};
