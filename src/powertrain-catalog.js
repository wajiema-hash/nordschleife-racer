import { engineTuneMultiplier } from './engine-tuning.js';

const engineRows = [
  ['toyota-2jz-gte', 'Toyota 2JZ-GTE', 'Inline-6', 3, 320, 315, 230, 650, 22, '1991–2002', 'Japan', 18000],
  ['toyota-1jz-gte', 'Toyota 1JZ-GTE', 'Inline-6', 2.5, 280, 268, 215, 550, 20, '1990–2007', 'Japan', 14500],
  ['toyota-7m-gte', 'Toyota 7M-GTE', 'Inline-6', 3, 232, 254, 225, 450, 16, '1986–1992', 'Japan', 9500],
  ['toyota-3s-gte', 'Toyota 3S-GTE', 'Inline-4', 2, 260, 239, 170, 450, 24, '1986–2007', 'Japan', 10500],
  ['toyota-g16e-gts', 'Toyota G16E-GTS Rally', 'Inline-3', 1.6, 280, 300, 135, 500, 22, '2020–present', 'Japan', 14000],
  ['toyota-4a-ge', 'Toyota 4A-GE 20V', 'Inline-4', 1.6, 160, 119, 125, 260, 10, '1983–2002', 'Japan', 7000],
  ['toyota-4e-fte', 'Toyota 4E-FTE', 'Inline-4', 1.3, 133, 116, 115, 250, 18, '1990–1999', 'Japan', 6500],
  ['toyota-1uz-fe', 'Toyota 1UZ-FE', 'V8', 4, 250, 260, 225, 500, 8, '1989–2002', 'Japan', 11000],
  ['toyota-2uz-fe', 'Toyota 2UZ-FE', 'V8', 4.7, 235, 320, 255, 500, 8, '1998–2007', 'Japan', 10000],
  ['toyota-3uz-fe', 'Toyota 3UZ-FE', 'V8', 4.3, 290, 320, 230, 550, 8, '2000–2010', 'Japan', 13500],
  ['nissan-rb26dett', 'Nissan RB26DETT', 'Inline-6', 2.6, 276, 260, 225, 600, 22, '1989–2002', 'Japan', 19000],
  ['nissan-rb25det', 'Nissan RB25DET', 'Inline-6', 2.5, 250, 235, 215, 500, 20, '1993–2004', 'Japan', 13000],
  ['nissan-rb20det', 'Nissan RB20DET', 'Inline-6', 2, 212, 195, 205, 400, 18, '1985–1993', 'Japan', 9500],
  ['nissan-sr20det', 'Nissan SR20DET', 'Inline-4', 2, 250, 203, 165, 400, 20, '1989–2002', 'Japan', 10500],
  ['nissan-ca18det', 'Nissan CA18DET', 'Inline-4', 1.8, 166, 166, 155, 320, 18, '1985–1994', 'Japan', 7500],
  ['nissan-vq35de', 'Nissan VQ35DE', 'V6', 3.5, 287, 274, 190, 500, 8, '2000–2007', 'Japan', 12000],
  ['nissan-vr38dett', 'Nissan VR38DETT', 'V6', 3.8, 480, 430, 225, 700, 22, '2007–present', 'Japan', 26000],
  ['honda-b18c', 'Honda B18C Type R', 'Inline-4', 1.8, 197, 130, 130, 300, 10, '1995–2001', 'Japan', 9000],
  ['honda-k20a', 'Honda K20A', 'Inline-4', 2, 220, 152, 145, 420, 12, '2001–2011', 'Japan', 11500],
  ['honda-k24a', 'Honda K24A', 'Inline-4', 2.4, 200, 171, 155, 400, 12, '2002–2012', 'Japan', 10500],
  ['honda-f20c', 'Honda F20C', 'Inline-4', 2, 240, 162, 150, 400, 12, '1999–2009', 'Japan', 15000],
  ['honda-c30a', 'Honda C30A NSX', 'V6', 3, 270, 210, 230, 450, 8, '1990–2005', 'Japan', 26000],
  ['mitsubishi-4g63t', 'Mitsubishi 4G63T', 'Inline-4', 2, 276, 260, 175, 550, 24, '1987–2007', 'Japan', 14500],
  ['mitsubishi-6g74', 'Mitsubishi 6G74 MIVEC', 'V6', 3.5, 276, 348, 230, 450, 8, '1999–2006', 'Japan', 12500],
  ['mitsubishi-4b11t', 'Mitsubishi 4B11T', 'Inline-4', 2, 291, 300, 165, 500, 22, '2007–2015', 'Japan', 14000],
  ['subaru-ej20', 'Subaru EJ20 Turbo', 'Flat-4', 2, 276, 260, 155, 420, 20, '1989–2019', 'Japan', 12000],
  ['subaru-ej22', 'Subaru EJ22T', 'Flat-4', 2.2, 280, 270, 165, 500, 22, '1991–1996', 'Japan', 14000],
  ['mazda-13b-rew', 'Mazda 13B-REW', 'Twin-rotor', 1.3, 255, 217, 150, 400, 18, '1992–2002', 'Japan', 14500],
  ['mazda-20b-rew', 'Mazda 20B-REW', 'Triple-rotor', 2, 280, 300, 190, 650, 20, '1990–1995', 'Japan', 32000],
  ['mazda-13b-bridge', 'Mazda 13B Bridgeport', 'Twin-rotor', 1.3, 250, 170, 145, 380, 8, '1970s–2000s', 'Japan', 11000],
  ['lexus-2gr-fe', 'Toyota/Lexus 2GR-FE', 'V6', 3.5, 268, 248, 180, 500, 10, '2004–present', 'Japan', 12500],
  ['vw-1.8t', 'Volkswagen 1.8T 20V', 'Inline-4', 1.8, 225, 207, 145, 400, 20, '1993–2010', 'Germany', 8000],
  ['vw-vr6-2.8', 'Volkswagen VR6 2.8', 'VR6', 2.8, 174, 177, 175, 350, 8, '1991–2005', 'Germany', 8000],
  ['vw-vr6-3.2', 'Volkswagen VR6 3.2', 'VR6', 3.2, 250, 236, 190, 420, 8, '2001–2009', 'Germany', 12000],
  ['audi-2.2t-i5', 'Audi 2.2T 20V', 'Inline-5', 2.2, 230, 258, 190, 500, 22, '1989–1997', 'Germany', 15000],
  ['audi-5.0-v10tt', 'Audi 5.0L V10 Twin-Turbo (C6 RS6)', 'V10', 5, 572, 479, 278, 780, 18, '2008–2010', 'Germany', 24000],
  ['audi-4.2-v8', 'Audi 4.2 V8', 'V8', 4.2, 340, 310, 220, 600, 10, '1994–2010', 'Germany', 17000],
  ['mclaren-m838t', 'McLaren M838T Twin-Turbo V8', 'V8', 3.8, 592, 443, 205, 800, 22, '2011–present', 'United Kingdom', 48000],
  ['cosworth-v12', 'Cosworth 6.5L Naturally Aspirated V12', 'V12', 6.5, 670, 516, 235, 850, 8, '2021–present', 'United Kingdom', 68000],
  ['audi-2.5-tfsi', 'Audi 2.5 TFSI', 'Inline-5', 2.5, 340, 332, 185, 600, 25, '2009–present', 'Germany', 21000],
  ['bmw-m20b25', 'BMW M20B25', 'Inline-6', 2.5, 168, 164, 180, 350, 8, '1985–1993', 'Germany', 8500],
  ['bmw-m30b35', 'BMW M30B35', 'Inline-6', 3.5, 208, 225, 215, 450, 10, '1978–1994', 'Germany', 9500],
  ['bmw-s50b32', 'BMW S50B32', 'Inline-6', 3.2, 321, 258, 210, 500, 10, '1995–2000', 'Germany', 19000],
  ['bmw-s54b32', 'BMW S54B32', 'Inline-6', 3.2, 333, 262, 215, 550, 12, '2000–2006', 'Germany', 22000],
  ['bmw-s62b50', 'BMW S62B50', 'V8', 4.9, 394, 369, 240, 600, 10, '1998–2003', 'Germany', 20000],
  ['bmw-s85b50', 'BMW S85B50', 'V10', 5, 500, 384, 240, 650, 8, '2005–2010', 'Germany', 28000],
  ['bmw-n54b30', 'BMW N54B30 Twin-Turbo', 'Inline-6', 3, 300, 300, 195, 600, 22, '2006–2016', 'Germany', 15000],
  ['bmw-s65b40', 'BMW S65B40', 'V8', 4, 414, 295, 200, 600, 10, '2007–2013', 'Germany', 23500],
  ['mercedes-m104', 'Mercedes-Benz M104', 'Inline-6', 3.2, 217, 229, 205, 450, 10, '1989–1999', 'Germany', 10500],
  ['mercedes-m113', 'Mercedes-Benz M113', 'V8', 5, 302, 339, 225, 600, 10, '1997–2006', 'Germany', 12500],
  ['mercedes-m113k', 'AMG M113K Supercharged', 'V8', 5.4, 493, 516, 245, 750, 12, '2002–2011', 'Germany', 24000],
  ['mercedes-m156', 'AMG M156', 'V8', 6.2, 451, 443, 235, 700, 10, '2006–2015', 'Germany', 26000],
  ['porsche-mezger', 'Porsche Mezger Flat-6', 'Flat-6', 3.6, 415, 300, 220, 650, 18, '1998–2011', 'Germany', 32000],
  ['porsche-aircooled-32', 'Porsche Air-Cooled Flat-6', 'Flat-6', 3.2, 231, 209, 205, 420, 8, '1978–1989', 'Germany', 24000],
  ['gm-ls1', 'Chevrolet LS1', 'V8', 5.7, 350, 365, 205, 650, 10, '1997–2004', 'United States', 12000],
  ['gm-ls3', 'Chevrolet LS3', 'V8', 6.2, 430, 424, 205, 750, 10, '2008–2017', 'United States', 16500],
  ['gm-ls7', 'Chevrolet LS7', 'V8', 7, 505, 470, 210, 750, 8, '2006–2015', 'United States', 26000],
  ['gm-ls9', 'Chevrolet LS9 Supercharged', 'V8', 6.2, 638, 604, 225, 850, 12, '2009–2013', 'United States', 42000],
  ['gm-lt1-gen2', 'Chevrolet LT1 Gen II', 'V8', 5.7, 300, 340, 205, 600, 10, '1992–1997', 'United States', 11000],
  ['gm-lt1-gen5', 'Chevrolet LT1 Gen V', 'V8', 6.2, 455, 455, 210, 700, 10, '2014–present', 'United States', 19000],
  ['ford-302-windsor', 'Ford 302 Windsor', 'V8', 5, 225, 300, 215, 550, 10, '1968–2001', 'United States', 10500],
  ['ford-351-cleveland', 'Ford 351 Cleveland', 'V8', 5.8, 300, 380, 245, 650, 8, '1969–1974', 'United States', 15000],
  ['ford-427-fe', 'Ford 427 FE Big Block', 'V8', 7, 425, 480, 300, 700, 8, '1963–1976', 'United States', 25000],
  ['ford-4.6-modular', 'Ford 4.6 Modular V8', 'V8', 4.6, 300, 320, 220, 600, 10, '1991–2014', 'United States', 12000],
  ['ford-yb-cosworth', 'Ford Cosworth YB', 'Inline-4', 2, 227, 304, 160, 400, 20, '1986–1996', 'United Kingdom', 12000],
  ['ford-5.0-coyote', 'Ford 5.0 Coyote', 'V8', 5, 412, 390, 205, 750, 12, '2011–present', 'United States', 19000],
  ['ford-5.8-trinity', 'Ford 5.8 Trinity Supercharged', 'V8', 5.8, 662, 631, 245, 850, 14, '2013–2014', 'United States', 36000],
  ['dodge-426-hemi', 'Chrysler 426 Hemi', 'V8', 7, 425, 490, 315, 700, 8, '1964–1971', 'United States', 30000],
  ['dodge-440-magnum', 'Chrysler 440 Magnum', 'V8', 7.2, 375, 480, 310, 650, 8, '1966–1978', 'United States', 18000],
  ['dodge-5.7-hemi', 'Chrysler 5.7 HEMI', 'V8', 5.7, 345, 375, 235, 650, 10, '2003–present', 'United States', 13000],
  ['dodge-6.4-hemi', 'Chrysler 6.4 HEMI', 'V8', 6.4, 485, 475, 245, 750, 10, '2011–present', 'United States', 20000],
  ['dodge-viper-v10', 'Dodge Viper V10', 'V10', 8, 450, 490, 295, 750, 8, '1992–2017', 'United States', 27000],
  ['buick-3800-s2', 'Buick 3800 Series II Supercharged', 'V6', 3.8, 240, 280, 205, 500, 12, '1995–2005', 'United States', 8000],
  ['ford-2.3-ecoboost', 'Ford 2.3 EcoBoost', 'Inline-4', 2.3, 310, 320, 155, 500, 24, '2015–present', 'United States', 12500],
  ['ferrari-f136', 'Ferrari F136 V8', 'V8', 4.3, 483, 343, 195, 650, 8, '2004–2015', 'Italy', 38000],
  ['ferrari-f154', 'Ferrari F154 Twin-Turbo V8', 'V8', 3.9, 660, 561, 205, 850, 22, '2015–present', 'Italy', 52000],
  ['ferrari-f140', 'Ferrari F140 V12', 'V12', 6, 660, 485, 265, 850, 8, '2002–present', 'Italy', 65000],
  ['lamborghini-v10', 'Lamborghini 5.2 V10', 'V10', 5.2, 602, 413, 220, 750, 8, '2003–present', 'Italy', 48000],
  ['lamborghini-v12', 'Lamborghini 6.5 V12', 'V12', 6.5, 631, 487, 275, 850, 8, '2001–present', 'Italy', 62000],
  ['alfa-busso-v6', 'Alfa Romeo Busso V6', 'V6', 3, 237, 202, 190, 450, 8, '1979–2005', 'Italy', 14500],
  ['lancia-delta-16v', 'Lancia Delta Integrale 16V', 'Inline-4', 2, 200, 220, 165, 400, 18, '1989–1994', 'Italy', 21000],
  ['maserati-f136', 'Maserati F136 V8', 'V8', 4.2, 390, 333, 205, 600, 10, '2001–2016', 'Italy', 26000],
  ['renault-f7r', 'Renault F7R 16V', 'Inline-4', 2, 150, 136, 145, 300, 8, '1994–1999', 'France', 7000],
  ['renault-f4rt', 'Renault F4Rt Turbo', 'Inline-4', 2, 225, 221, 155, 400, 18, '2002–2010', 'France', 9500],
  ['peugeot-xu9j4', 'Peugeot XU9J4 Mi16', 'Inline-4', 1.9, 160, 132, 145, 300, 8, '1987–1992', 'France', 7500],
  ['peugeot-ep6dts', 'Peugeot EP6DTS Turbo', 'Inline-4', 1.6, 175, 177, 135, 320, 18, '2006–2015', 'France', 8000],
  ['renault-prv-v6', 'Renault/Peugeot PRV V6', 'V6', 3, 200, 195, 195, 400, 8, '1974–1998', 'France', 10000],
  ['jaguar-aj-v8', 'Jaguar AJ-V8', 'V8', 4, 290, 290, 215, 550, 10, '1996–2009', 'United Kingdom', 14500],
  ['rover-v8-3.5', 'Rover 3.5 V8', 'V8', 3.5, 155, 200, 175, 380, 8, '1967–2004', 'United Kingdom', 8000],
  ['volvo-b230ft', 'Volvo B230FT Turbo', 'Inline-4', 2.3, 162, 195, 165, 400, 18, '1985–1998', 'Sweden', 7500],
  ['saab-b235r', 'Saab B235R Turbo', 'Inline-4', 2.3, 250, 258, 175, 450, 20, '1998–2009', 'Sweden', 9000],
  ['koenigsegg-tfg-2.0-i3', 'Koenigsegg TFG Freevalve Twin-Turbo', 'Inline-3', 2, 600, 443, 120, 850, 30, '2020–present', 'Sweden', 85000],
  ['koenigsegg-5.0-v8-agera', 'Koenigsegg 5.0L Twin-Turbo V8 (Agera RS)', 'V8', 5, 1160, 944, 250, 1500, 30, '2011–2018', 'Sweden', 115000],
  ['koenigsegg-5.0-v8-jesko', 'Koenigsegg 5.0L Twin-Turbo V8 (Jesko)', 'V8', 5, 1280, 1106, 250, 1700, 30, '2019–present', 'Sweden', 135000],
  ['bugatti-w16-8.0-veyron', 'Bugatti 8.0L Quad-Turbo W16 (Veyron)', 'W16', 8, 1001, 922, 400, 1300, 24, '2005–2015', 'France', 125000],
  ['bugatti-w16-8.0-chiron', 'Bugatti 8.0L Quad-Turbo W16 (Chiron)', 'W16', 8, 1479, 1180, 400, 1800, 28, '2016–2022', 'France', 175000],
  ['bugatti-w16-8.0-ss300', 'Bugatti 8.0L Quad-Turbo W16 (Chiron Super Sport)', 'W16', 8, 1578, 1180, 400, 1900, 30, '2021–2024', 'France', 195000],
  ['vw-ea888-gen3', 'Volkswagen EA888 Gen 3 Turbo', 'Inline-4', 2, 220, 258, 145, 420, 22, '2012–2021', 'Germany', 10500],
  ['vw-ea888-evo4', 'Volkswagen EA888 Evo 4 Turbo', 'Inline-4', 2, 315, 295, 150, 500, 24, '2020–present', 'Germany', 14500],
  ['vw-vr6-3.6-fsi', 'Volkswagen VR6 3.6 FSI', 'VR6', 3.6, 276, 265, 190, 450, 10, '2005–2018', 'Germany', 15000],
  ['vw-w8-4.0', 'Volkswagen W8 4.0', 'W8', 4, 275, 273, 240, 420, 8, '2001–2004', 'Germany', 18000],
  ['vw-w12-6.0', 'Volkswagen W12 6.0', 'W12', 6, 444, 413, 300, 650, 8, '2001–2016', 'Germany', 27000],
  ['vaz-2106-1.6', 'VAZ 2106 1.6', 'Inline-4', 1.6, 75, 87, 120, 180, 8, '1976–2006', 'Russia', 2800],
  ['vaz-21126-1.6', 'VAZ 21126 1.6 16V', 'Inline-4', 1.6, 98, 107, 110, 220, 8, '2007–2013', 'Russia', 3500],
  ['vaz-21179-1.8', 'VAZ 21179 1.8 16V', 'Inline-4', 1.8, 122, 125, 115, 250, 8, '2016–present', 'Russia', 4300],
  ['zmz-406-2.3', 'ZMZ-406 2.3 16V', 'Inline-4', 2.3, 130, 147, 160, 280, 8, '1996–2008', 'Russia', 5200],
  ['zmz-405-2.5', 'ZMZ-405 2.5 16V', 'Inline-4', 2.5, 152, 159, 165, 300, 8, '2000–2010', 'Russia', 5800],
  ['zmz-409-2.7', 'ZMZ-409 2.7', 'Inline-4', 2.7, 128, 155, 175, 280, 8, '2003–present', 'Russia', 6200],
  ['gaz-53-4.25-v8', 'GAZ-53 4.25 V8', 'V8', 4.25, 115, 210, 330, 220, 8, '1966–1993', 'Russia', 7500],
  ['zil-130-6.0-v8', 'ZIL-130 6.0 V8', 'V8', 6, 150, 260, 380, 280, 8, '1962–1994', 'Russia', 9800],
  ['bmw-s58-3.0', 'BMW S58 3.0 Twin-Turbo', 'Inline-6', 3, 503, 479, 210, 750, 24, '2019–present', 'Germany', 39000],
  ['bmw-s63-4.4', 'BMW S63 4.4 Twin-Turbo', 'V8', 4.4, 617, 553, 240, 900, 24, '2009–present', 'Germany', 45000],
  ['toyota-v35a-3.4', 'Toyota V35A-FTS 3.4 Twin-Turbo', 'V6', 3.4, 409, 479, 220, 650, 22, '2017–present', 'Japan', 28500],
  ['honda-k20c1-2.0', 'Honda K20C1 2.0 Turbo', 'Inline-4', 2, 306, 295, 150, 500, 24, '2015–present', 'Japan', 19500],
  ['subaru-fa24f-2.4', 'Subaru FA24F 2.4 Turbo', 'Flat-4', 2.4, 260, 277, 170, 420, 20, '2022–present', 'Japan', 18500],
  ['nissan-vr30ddtt-3.0', 'Nissan VR30DDTT 3.0 Twin-Turbo', 'V6', 3, 400, 350, 205, 620, 22, '2016–present', 'Japan', 26000],
  ['porsche-ma1-4.0-gt3', 'Porsche MA1 4.0 Flat-6 (GT3)', 'Flat-6', 4, 502, 346, 205, 650, 8, '2019–present', 'Germany', 52000],
  ['gm-lt2-6.2', 'Chevrolet LT2 6.2', 'V8', 6.2, 495, 470, 215, 750, 10, '2020–present', 'United States', 24500],
  ['ford-3.5-ecoboost', 'Ford 3.5 EcoBoost Twin-Turbo', 'V6', 3.5, 450, 510, 215, 700, 22, '2017–present', 'United States', 22000],
  ['audi-ea839-2.9', 'Audi EA839 2.9 Twin-Turbo V6', 'V6', 2.9, 444, 442, 195, 700, 22, '2017–present', 'Germany', 32000]
];

export const engines = Object.fromEntries(engineRows.map(([
  id, name, layout, displacement, power, torque, mass, safePower, safeBoostPsi, years, origin, cost
]) => [id, {
  id, name, layout, displacement, power, torque, mass, safePower, safeBoostPsi, years, origin, cost
}]));

Object.assign(engines, {
  'i4-2.0': { name: '2.0L Inline-4 (generic)', power: 200, torque: 190, mass: 145, cost: 0, safePower: 350, safeBoostPsi: 14, layout: 'Inline-4', displacement: 2, origin: 'Generic', years: '1990s–2010s' },
  'i4-2.5': { name: '2.5L Inline-4 (generic)', power: 245, torque: 235, mass: 165, cost: 3500, safePower: 400, safeBoostPsi: 14, layout: 'Inline-4', displacement: 2.5, origin: 'Generic', years: '1990s–2010s' },
  'i6-3.0': { name: '3.0L Inline-6 (generic)', power: 310, torque: 300, mass: 205, cost: 6500, safePower: 500, safeBoostPsi: 14, layout: 'Inline-6', displacement: 3, origin: 'Generic', years: '1990s–2010s' },
  'i6-4.0': { name: '4.0L Inline-6 (generic)', power: 390, torque: 355, mass: 235, cost: 11500, safePower: 600, safeBoostPsi: 14, layout: 'Inline-6', displacement: 4, origin: 'Generic', years: '1990s–2010s' },
  'v8-5.0': { name: '5.0L V8 (generic)', power: 430, torque: 410, mass: 245, cost: 14000, safePower: 650, safeBoostPsi: 10, layout: 'V8', displacement: 5, origin: 'Generic', years: '1990s–2010s' },
  'v8-6.2': { name: '6.2L V8 (generic)', power: 500, torque: 455, mass: 285, cost: 19000, safePower: 750, safeBoostPsi: 10, layout: 'V8', displacement: 6.2, origin: 'Generic', years: '1990s–2010s' },
  'v12-6.0': { name: '6.0L V12 (generic)', power: 560, torque: 440, mass: 315, cost: 28000, safePower: 800, safeBoostPsi: 8, layout: 'V12', displacement: 6, origin: 'Generic', years: '1990s–2010s' },
  'vr6-3.2': { name: '3.2L VR6 (generic)', power: 290, torque: 236, mass: 195, cost: 8000, safePower: 450, safeBoostPsi: 12, layout: 'VR6', displacement: 3.2, origin: 'Generic', years: '1990s–2010s' },
  'vr8-4.0': { name: '4.0L VR8 (generic)', power: 390, torque: 310, mass: 235, cost: 14500, safePower: 550, safeBoostPsi: 10, layout: 'VR8', displacement: 4, origin: 'Generic', years: '1990s–2010s' }
});

export const inductionTypes = {
  na: { name: 'Naturally aspirated', multiplier: 1, lag: 0 },
  turbo: { name: 'Turbocharged', multiplier: 1, lag: 0.24 },
  supercharger: { name: 'Supercharged', multiplier: 1, lag: 0.03 },
  'compressed-air': { name: 'Compressed-air injected', multiplier: 1, lag: 0 }
};

const inductionRows = [
  ['na', 'Naturally aspirated', 'na', 0, 0, 0, 1, 0, 0, 2200],
  ['legacy-turbo', 'Legacy turbo setup', 'turbo', 9000, 24, 0.009, 1.42, 0.3, 45, 1500],
  ['legacy-supercharger', 'Legacy supercharger setup', 'supercharger', 7500, 24, 0.004, 1.28, 0.04, 32, 1500],
  ['turbo-small', 'Street turbo · 450 hp class', 'turbo', 5500, 18, 0.027, 1, 0.22, 38, 600],
  ['turbo-medium', 'Street turbo · 650 hp class', 'turbo', 8500, 28, 0.026, 1, 0.27, 38, 850],
  ['turbo-large', 'Big single turbo · 900 hp class', 'turbo', 13000, 38, 0.025, 1, 0.38, 40, 1150],
  ['turbo-xxlarge', 'Large-frame turbo · 1200 hp class', 'turbo', 19000, 48, 0.024, 1, 0.5, 42, 1500],
  ['turbo-twin-scroll', 'Twin-scroll turbo', 'turbo', 11500, 32, 0.027, 1.01, 0.18, 39, 1000],
  ['turbo-twin-kit', 'Twin-turbo street kit', 'turbo', 22000, 42, 0.026, 1, 0.22, 40, 1500],
  ['turbo-sequential', 'Sequential turbo system', 'turbo', 26000, 40, 0.027, 1.02, 0.14, 42, 1500],
  ['turbo-hybrid', 'Hybrid ball-bearing turbo', 'turbo', 16000, 36, 0.026, 1.01, 0.16, 40, 1200],
  ['turbo-race', 'Motorsport turbo system', 'turbo', 32000, 52, 0.024, 1.03, 0.42, 46, 1900],
  ['roots-6-71', 'Roots supercharger · 6-71', 'supercharger', 12500, 18, 0.022, 1, 0.04, 42, 850],
  ['roots-8-71', 'Roots supercharger · 8-71', 'supercharger', 17500, 24, 0.021, 1, 0.05, 44, 1200],
  ['twin-screw-street', 'Twin-screw supercharger · street', 'supercharger', 14500, 22, 0.022, 1.01, 0.03, 44, 1050],
  ['twin-screw-race', 'Twin-screw supercharger · race', 'supercharger', 24000, 32, 0.021, 1.02, 0.04, 46, 1550],
  ['centrifugal-s', 'Centrifugal supercharger · compact', 'supercharger', 10500, 22, 0.022, 1, 0.07, 38, 800],
  ['centrifugal-m', 'Centrifugal supercharger · street', 'supercharger', 16500, 32, 0.022, 1.01, 0.09, 42, 1150],
  ['centrifugal-l', 'Centrifugal supercharger · race', 'supercharger', 26000, 42, 0.021, 1.02, 0.12, 46, 1600],
  ['centrifugal-procharger', 'ProCharger-style centrifugal · P-1 class', 'supercharger', 19500, 34, 0.022, 1.02, 0.1, 43, 1300],
  ['centrifugal-procharger-race', 'ProCharger-style centrifugal · race class', 'supercharger', 34000, 48, 0.021, 1.03, 0.13, 47, 1850],
  ['centrifugal-vortech', 'Vortech-style centrifugal system', 'supercharger', 18500, 34, 0.022, 1.01, 0.1, 43, 1250]
];

export const inductionKits = Object.fromEntries(inductionRows.map(([
  id, name, type, cost, maxBoostPsi, boostPerPsi, baseMultiplier, lag, mass, maxPower
]) => [id, { id, name, type, cost, maxBoostPsi, boostPerPsi, baseMultiplier, lag, mass, maxPower }]));

Object.assign(inductionKits, {
  'compressed-air-5l': {
    id: 'compressed-air-5l',
    name: 'Compressed-air injection · 5 L bottle',
    type: 'compressed-air',
    cost: 4200,
    maxBoostPsi: 8,
    boostPerPsi: 0.025,
    baseMultiplier: 1,
    lag: 0,
    mass: 12,
    maxPower: 500,
    capacitySeconds: 4,
    refillCost: 550
  },
  'compressed-air-10l': {
    id: 'compressed-air-10l',
    name: 'Compressed-air injection · 10 L bottle',
    type: 'compressed-air',
    cost: 7600,
    maxBoostPsi: 12,
    boostPerPsi: 0.027,
    baseMultiplier: 1,
    lag: 0,
    mass: 20,
    maxPower: 750,
    capacitySeconds: 8,
    refillCost: 900
  },
  'compressed-air-20l': {
    id: 'compressed-air-20l',
    name: 'Compressed-air injection · 20 L bottle',
    type: 'compressed-air',
    cost: 12800,
    maxBoostPsi: 16,
    boostPerPsi: 0.029,
    baseMultiplier: 1,
    lag: 0,
    mass: 34,
    maxPower: 1100,
    capacitySeconds: 14,
    refillCost: 1450
  }
});

export const nitrousKits = {
  'nos-50': { name: 'Street wet shot · 50 hp', shotHp: 50, capacitySeconds: 10, cost: 2500 },
  'nos-100': { name: 'Progressive wet shot · 100 hp', shotHp: 100, capacitySeconds: 6, cost: 4500 },
  'nos-150': { name: 'Plate system · 150 hp', shotHp: 150, capacitySeconds: 7, cost: 7000 },
  'nos-250': { name: 'Direct-port system · 250 hp', shotHp: 250, capacitySeconds: 6, cost: 12000 },
  'nos-300': { name: 'Competition direct-port · 300 hp', shotHp: 300, capacitySeconds: 5, cost: 18000 }
};

export function legacyInductionKit(type) {
  return type === 'turbo'
    ? 'legacy-turbo'
    : type === 'supercharger'
      ? 'legacy-supercharger'
      : type === 'compressed-air'
        ? 'compressed-air-5l'
        : 'na';
}

export function powertrainInstallCost(currentEngineId, currentKitId, engineId, kitId) {
  const engine = engines[engineId];
  const kit = inductionKits[kitId];
  if (!engines[currentEngineId] || !inductionKits[currentKitId] || !engine || !kit) {
    throw new RangeError('Powertrain installation requires known engine and induction options.');
  }
  return (engineId === currentEngineId ? 0 : engine.cost) +
    (kitId === currentKitId ? 0 : kit.cost);
}

export function calculateEngineOutput({ engine, kit, boostPsi = 0, tune = {}, condition = 100 }) {
  if (!engine || !kit || !Number.isFinite(boostPsi) || !Number.isFinite(condition)) {
    throw new RangeError('Engine output requires valid engine, induction kit, boost, and condition data.');
  }
  const boost = kit.type === 'na' ? 0 : Math.min(Math.max(0, boostPsi), kit.maxBoostPsi);
  const tuneMultiplier = engineTuneMultiplier(engine.id ?? engine.name, tune);
  const boostMultiplier = kit.type === 'na' ? 1 : kit.baseMultiplier + boost * kit.boostPerPsi;
  const conditionMultiplier = 0.55 + Math.min(100, Math.max(0, condition)) * 0.0045;
  const naturallyDeliveredPower = engine.power * tuneMultiplier * conditionMultiplier;
  const unrestrictedPeakPower = naturallyDeliveredPower * boostMultiplier;
  const peakPower = Math.min(kit.maxPower, unrestrictedPeakPower);
  const unrestrictedPower = kit.type === 'compressed-air' ? naturallyDeliveredPower : unrestrictedPeakPower;
  const power = Math.min(kit.maxPower, unrestrictedPower);
  const torque = engine.torque * (power / Math.max(1, engine.power));
  const peakTorque = engine.torque * (peakPower / Math.max(1, engine.power));
  const fuelSupport = Math.max(0, Number(tune.fuel) || 0) * 0.02;
  const coolingSupport = Math.max(0, (Number(tune.cooling) || 50) - 50) * 0.0015;
  const supportedPower = engine.safePower * (1 + fuelSupport + coolingSupport);
  const powerOverLimit = (kit.type === 'compressed-air' ? peakPower : power) > supportedPower;
  const boostOverLimit = boost > engine.safeBoostPsi;
  return {
    power: Math.round(power),
    torque: Math.round(torque),
    peakPower: Math.round(peakPower),
    peakTorque: Math.round(peakTorque),
    safePower: engine.safePower,
    supportedPower: Math.round(supportedPower),
    safeBoostPsi: engine.safeBoostPsi,
    maxBoostPsi: kit.maxBoostPsi,
    boostPsi: boost,
    powerOverLimit,
    boostOverLimit,
    overloaded: powerOverLimit || boostOverLimit
  };
}
