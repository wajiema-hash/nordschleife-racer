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
  }
};
