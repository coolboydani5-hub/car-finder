// Example data for the mock-up. None of these are real adverts.
// Plates use "00", which is not a real UK age number.
const CARS = [
  { id: 'golf', make: 'VW', name: 'VW Golf GTI', engine: '2.0 TSI petrol turbo', year: 2010, shape: 'hatch', colour: '#b3141c',
    price: 5495, miles: 98000, away: 12, fuel: 'Petrol', gearbox: 'Manual', euro: 5, bhp: 207, torque: 207, mpg: 38, size: 'Medium',
    plate: 'EX00 CAA', mot: '14 Aug 2027', tax: 345, group: 33, theft: 1.7, insurance: 980, servicing: 260,
    why: 'Quick, practical and easy to tune.',
    faults: [
      { name: 'Timing chain tensioner', level: 'High', text: 'Can fail and damage the engine. Ask for proof it was changed.' },
      { name: 'Uses engine oil', level: 'Medium', text: 'Check the oil level when you view it.' },
      { name: 'Water pump leak', level: 'Medium', text: 'Look for pink crust near the pump.' }],
    motNotes: [['Pass', '2026', 'Advisory: front tyres worn close to the limit'], ['Fail', '2025', 'Rear brake pads too thin. Fixed and passed']],
    jobs: [['Timing chain and tensioner', 1023], ['Water pump', 480], ['Clutch', 670]],
    rating: 'Good', ratingText: 'Turbo engine. Lots of proven parts.',
    stages: [
      { n: 1, what: 'Software only', bhp: 255, torque: 289, cost: 436, mpg: 'About the same in gentle driving', trust: 'Tuner’s claim' },
      { n: 2, what: 'Software, intake, downpipe and intercooler', bhp: 280, torque: 310, cost: 1700, mpg: 'No real test found', trust: 'Estimate' },
      { n: 3, what: 'Bigger turbo, fuel pump and clutch', bhp: 370, torque: 350, cost: 5200, mpg: 'No real test found', trust: 'Estimate' }],
    parts: [['Intercooler', '£350 to £600'], ['Cat-back exhaust', '£450 to £900'], ['Coilovers', '£400 to £1,000'], ['Uprated clutch', '£500 to £800']],
    mods: [['Clean street build', 'Stage 1, coilovers and 18 inch wheels', 'About £1,600'], ['Track day build', 'Stage 2, big brakes and bucket seats', 'About £4,500']] },

  { id: 'bmw', make: 'BMW', name: 'BMW 320i', engine: '2.0 petrol, no turbo', year: 2008, shape: 'saloon', colour: '#8d969e',
    price: 3000, miles: 112000, away: 8, fuel: 'Petrol', gearbox: 'Manual', euro: 4, bhp: 168, torque: 155, mpg: 42, size: 'Medium',
    plate: 'EX00 CAB', mot: '2 Mar 2027', tax: 225, group: 25, theft: 1.5, insurance: 820, servicing: 280,
    why: 'Rear-wheel drive and good to drive.',
    faults: [
      { name: 'Timing chain wear', level: 'High', text: 'Listen for a rattle when it starts cold.' },
      { name: 'Ignition coils', level: 'Medium', text: 'Can cause a misfire and a warning light.' },
      { name: 'Oil leaks', level: 'Low', text: 'Look under the engine for fresh oil.' }],
    motNotes: [['Pass', '2026', 'Advisory: light oil leak'], ['Pass', '2025', 'No problems listed']],
    jobs: [['Timing chain', 1232], ['Clutch', 670], ['Front coil spring', 284]],
    rating: 'Little or none', ratingText: 'No turbo. Not worth tuning for power.',
    stages: [
      { n: 1, what: 'Software only', bhp: 176, torque: 161, cost: 350, mpg: 'No real test found', trust: 'Estimate' }],
    parts: [['Coilovers', '£350 to £900'], ['Short shifter', '£80 to £200'], ['Brake upgrade', '£300 to £900']],
    mods: [['Better handling', 'Coilovers, bushes and good tyres', 'About £1,200']] },

  { id: 'fiesta', make: 'Ford', name: 'Ford Fiesta', engine: '1.0 EcoBoost petrol turbo', year: 2014, shape: 'small', colour: '#1d69b3',
    price: 4250, miles: 71000, away: 21, fuel: 'Petrol', gearbox: 'Manual', euro: 5, bhp: 99, torque: 125, mpg: 52, size: 'Small',
    plate: 'EX00 CAC', mot: '19 Nov 2027', tax: 20, group: 11, theft: 2.7, insurance: 640, servicing: 200,
    why: 'Cheap to run and easy to park.',
    faults: [
      { name: 'Timing belt runs in oil', level: 'High', text: 'The belt can break down and block the oil supply. Ask when it was changed.' },
      { name: 'Coolant loss', level: 'High', text: 'Can overheat the engine. Check for past coolant repairs.' }],
    motNotes: [['Pass', '2026', 'Advisory: rear tyre worn'], ['Pass', '2025', 'No problems listed']],
    jobs: [['Timing belt in oil', 1100], ['Clutch', 670]],
    rating: 'Limited', ratingText: 'Some gain, but the engine needs careful upkeep first.',
    stages: [
      { n: 1, what: 'Software only', bhp: 125, torque: 148, cost: 350, mpg: 'About the same in gentle driving', trust: 'Tuner’s claim' },
      { n: 2, what: 'Software, intake and intercooler', bhp: 140, torque: 160, cost: 950, mpg: 'No real test found', trust: 'Estimate' }],
    parts: [['Intercooler', '£250 to £450'], ['Lowering springs', '£120 to £220'], ['Exhaust back box', '£200 to £450']],
    mods: [['Tidy first car', 'Lowering springs and 17 inch wheels', 'About £700']] },

  { id: 'octavia', make: 'Skoda', name: 'Skoda Octavia vRS', engine: '2.0 TDI diesel turbo', year: 2011, shape: 'estate', colour: '#1f6a4b',
    price: 4695, miles: 124000, away: 34, fuel: 'Diesel', gearbox: 'Manual', euro: 5, bhp: 168, torque: 258, mpg: 49, size: 'Large',
    plate: 'EX00 CAD', mot: '7 Jun 2027', tax: 225, group: 26, theft: 1.2, insurance: 790, servicing: 260,
    why: 'Huge boot, strong pull and good on fuel.',
    faults: [
      { name: 'Diesel filter blocks', level: 'High', text: 'Short trips can block it. Best for longer drives.' },
      { name: 'Flywheel wear', level: 'Medium', text: 'Listen for a rattle when the engine stops.' }],
    motNotes: [['Pass', '2026', 'Advisory: front brake discs worn'], ['Fail', '2024', 'Broken front spring. Fixed and passed']],
    jobs: [['Clutch and flywheel', 1050], ['Diesel filter', 900], ['Cambelt and water pump', 572]],
    rating: 'Good', ratingText: 'Turbo diesel. Big gain in pull.',
    stages: [
      { n: 1, what: 'Software only', bhp: 205, torque: 310, cost: 380, mpg: 'About the same in gentle driving', trust: 'Tuner’s claim' },
      { n: 2, what: 'Software, intake and intercooler', bhp: 220, torque: 330, cost: 1300, mpg: 'No real test found', trust: 'Estimate' }],
    parts: [['Intercooler', '£350 to £600'], ['Uprated clutch', '£600 to £950'], ['Rear anti-roll bar', '£150 to £250']],
    mods: [['Fast family car', 'Stage 1 and lowering springs', 'About £650']] },

  { id: 'mx5', make: 'Mazda', name: 'Mazda MX-5', engine: '1.8 petrol, no turbo', year: 2009, shape: 'roadster', colour: '#c4581b',
    price: 3895, miles: 83000, away: 27, fuel: 'Petrol', gearbox: 'Manual', euro: 4, bhp: 124, torque: 123, mpg: 39, size: 'Small',
    plate: 'EX00 CAE', mot: '25 May 2027', tax: 325, group: 24, theft: 0.8, insurance: 610, servicing: 190,
    why: 'Light, simple and fun on back roads.',
    faults: [
      { name: 'Rust underneath', level: 'High', text: 'Check the sills, arches and rear underside.' },
      { name: 'Roof drains block', level: 'Low', text: 'Feel for damp carpets.' }],
    motNotes: [['Pass', '2026', 'Advisory: surface rust underneath'], ['Pass', '2025', 'Advisory: exhaust corroded']],
    jobs: [['Rust repair', 800], ['Clutch', 670], ['Brakes', 129]],
    rating: 'Limited', ratingText: 'Little gain without a turbo kit. Great for handling parts.',
    stages: [
      { n: 1, what: 'Software and intake', bhp: 135, torque: 130, cost: 550, mpg: 'No real test found', trust: 'Estimate' },
      { n: 3, what: 'Turbo or supercharger kit', bhp: 210, torque: 190, cost: 5000, mpg: 'No real test found', trust: 'Estimate' }],
    parts: [['Coilovers', '£450 to £1,100'], ['Roll hoop', '£250 to £450'], ['Sports exhaust', '£300 to £600']],
    mods: [['Back road build', 'Coilovers, alignment and sticky tyres', 'About £1,300']] },

  { id: 'civic', make: 'Honda', name: 'Honda Civic', engine: '1.8 i-VTEC petrol, no turbo', year: 2012, shape: 'hatch', colour: '#e4e7e8',
    price: 5250, miles: 89000, away: 44, fuel: 'Petrol', gearbox: 'Automatic', euro: 5, bhp: 140, torque: 128, mpg: 44, size: 'Medium',
    plate: 'EX00 CAF', mot: '30 Sep 2027', tax: 225, group: 17, theft: 0.7, insurance: 590, servicing: 210,
    why: 'Few big faults and lots of room inside.',
    faults: [
      { name: 'Air con fault', level: 'Medium', text: 'Check that it blows cold.' },
      { name: 'Rear brakes stick', level: 'Low', text: 'Check for uneven brake disc wear.' }],
    motNotes: [['Pass', '2026', 'No problems listed'], ['Pass', '2025', 'Advisory: brake pipe light corrosion']],
    jobs: [['Air con repair', 450], ['Brakes', 129]],
    rating: 'Little or none', ratingText: 'No turbo. Not worth tuning for power.',
    stages: [],
    parts: [['Lowering springs', '£130 to £250'], ['Brake pads and discs', '£120 to £300']],
    mods: [['Simple refresh', 'New wheels and fresh brakes', 'About £600']] }
];

// ---------- More example cars, so the search has something to filter. Figures are made up to look sensible. ----------
// id, make, name, engine, year, shape, colour, price, miles, fuel, gearbox, euro, bhp, torque, mpg, size, turbo, group, theft
[
  ['polo', 'VW', 'VW Polo', '1.2 TSI petrol turbo', 2013, 'small', '#d8d9da', 4995, 64000, 'Petrol', 'Manual', 5, 89, 118, 55, 'Small', 1, 10, 1.1],
  ['corsa', 'Vauxhall', 'Vauxhall Corsa', '1.4 petrol, no turbo', 2012, 'small', '#2456a8', 2795, 72000, 'Petrol', 'Manual', 5, 99, 96, 48, 'Small', 0, 9, 1.3],
  ['yaris', 'Toyota', 'Toyota Yaris', '1.33 petrol, no turbo', 2014, 'small', '#a81f24', 5695, 58000, 'Petrol', 'Automatic', 5, 98, 92, 55, 'Small', 0, 11, 0.6],
  ['jazz', 'Honda', 'Honda Jazz', '1.4 petrol, no turbo', 2011, 'small', '#4a5663', 3995, 81000, 'Petrol', 'Manual', 5, 98, 94, 51, 'Small', 0, 12, 0.5],
  ['swift', 'Suzuki', 'Suzuki Swift Sport', '1.6 petrol, no turbo', 2013, 'small', '#e3b400', 5995, 67000, 'Petrol', 'Manual', 5, 134, 118, 44, 'Small', 0, 24, 0.9],
  ['focus', 'Ford', 'Ford Focus ST', '2.0 petrol turbo', 2013, 'hatch', '#e06a10', 8495, 79000, 'Petrol', 'Manual', 5, 247, 265, 39, 'Medium', 1, 34, 2.1],
  ['astra', 'Vauxhall', 'Vauxhall Astra', '1.6 CDTi diesel turbo', 2016, 'hatch', '#2b2f36', 6250, 88000, 'Diesel', 'Manual', 6, 134, 236, 68, 'Medium', 1, 17, 0.9],
  ['mazda3', 'Mazda', 'Mazda 3', '2.0 petrol, no turbo', 2015, 'hatch', '#8a1420', 7495, 61000, 'Petrol', 'Manual', 6, 118, 155, 55, 'Medium', 0, 18, 0.8],
  ['leon', 'SEAT', 'SEAT Leon FR', '2.0 TDI diesel turbo', 2015, 'hatch', '#cfd2d6', 7995, 92000, 'Diesel', 'Automatic', 6, 181, 280, 64, 'Medium', 1, 26, 1.4],
  ['a3', 'Audi', 'Audi A3', '1.4 TFSI petrol turbo', 2015, 'hatch', '#1f3a5f', 8995, 70000, 'Petrol', 'Automatic', 6, 148, 184, 57, 'Medium', 1, 21, 1.2],
  ['a4', 'Audi', 'Audi A4', '2.0 TDI diesel turbo', 2012, 'saloon', '#1b1d20', 5495, 118000, 'Diesel', 'Manual', 5, 141, 236, 60, 'Large', 1, 27, 1.0],
  ['c220', 'Mercedes', 'Mercedes C220', '2.1 CDI diesel turbo', 2013, 'saloon', '#aab0b6', 6995, 104000, 'Diesel', 'Automatic', 5, 168, 295, 64, 'Large', 1, 30, 1.6],
  ['mondeo', 'Ford', 'Ford Mondeo Estate', '2.0 TDCi diesel turbo', 2016, 'estate', '#243b6b', 6495, 109000, 'Diesel', 'Manual', 6, 148, 258, 67, 'Large', 1, 22, 0.9],
  ['v50', 'Volvo', 'Volvo V50', '1.6 D diesel turbo', 2011, 'estate', '#5b6470', 3495, 132000, 'Diesel', 'Manual', 5, 113, 199, 68, 'Large', 1, 20, 0.4],
  ['i30', 'Hyundai', 'Hyundai i30 Tourer', '1.6 petrol, no turbo', 2014, 'estate', '#7a2a2e', 5250, 74000, 'Petrol', 'Manual', 5, 118, 115, 48, 'Large', 0, 15, 0.5],
  ['z4', 'BMW', 'BMW Z4', '2.5 petrol, no turbo', 2007, 'roadster', '#16355f', 6750, 76000, 'Petrol', 'Manual', 4, 175, 170, 34, 'Small', 0, 35, 0.9],
  ['tt', 'Audi', 'Audi TT Roadster', '2.0 TFSI petrol turbo', 2009, 'roadster', '#b9bec4', 6495, 87000, 'Petrol', 'Manual', 4, 197, 207, 37, 'Small', 1, 36, 1.0],
  ['clio', 'Renault', 'Renault Clio', '1.5 dCi diesel turbo', 2015, 'small', '#c8432b', 4495, 83000, 'Diesel', 'Manual', 6, 89, 162, 78, 'Small', 1, 12, 0.7]
].forEach(([id, make, name, engine, year, shape, colour, price, miles, fuel, gearbox, euro, bhp, torque, mpg, size, turbo, group, theft], i) => {
  const diesel = fuel === 'Diesel', round = n => Math.round(n / 5) * 5;
  const faults = diesel ? [{ name: 'Diesel filter blocks', level: 'Medium', text: 'Short trips can block it. Ask what journeys it has done.' }, { name: 'Flywheel wear', level: 'Medium', text: 'Listen for a rattle when the engine stops.' }]
    : turbo ? [{ name: 'Turbo and boost leaks', level: 'Medium', text: 'Check it pulls cleanly and there is no smoke.' }, { name: 'Oil use', level: 'Low', text: 'Check the oil level and service records.' }]
      : [{ name: 'Clutch wear', level: 'Low', text: 'Check the clutch does not slip.' }, { name: 'Corrosion underneath', level: 'Low', text: 'Look under the car for rust.' }];
  CARS.push({
    id, make, name, engine, year, shape, colour, price, miles, fuel, gearbox, euro, bhp, torque, mpg, size, group, theft, faults,
    fun: ['swift', 'focus', 'z4', 'tt', 'leon'].includes(id), plate: 'EX00 C' + 'BCDEFGHJKLMNPRSTUV'[i] + 'A', mot: `${3 + i % 25} ${['Feb', 'Apr', 'Jun', 'Aug', 'Oct'][i % 5]} 2027`,
    tax: euro >= 6 ? 195 : diesel ? 225 : bhp > 180 ? 345 : 225, insurance: round(400 + group * 17), servicing: size === 'Large' || bhp > 180 ? 300 : 210,
    why: fuel === 'Diesel' ? 'Low fuel use. Suits longer trips.' : bhp > 170 ? 'Quick and fun, but costs more to run.' : 'Simple and affordable to run.',
    motNotes: [['Pass', '2026', i % 2 ? 'Advisory: a tyre worn near the limit' : 'No problems listed'], [i % 5 ? 'Pass' : 'Fail', '2025', i % 5 ? 'No problems listed' : 'Brake pipe corroded. Fixed and passed']],
    jobs: [...(diesel ? [['Clutch and flywheel', 1050]] : [['Clutch', 670]]), ['Cambelt or chain work', turbo ? 620 : 420], ['Brakes', 129]],
    rating: turbo && bhp < 240 ? 'Good' : turbo ? 'Limited' : 'Little or none',
    ratingText: turbo && bhp < 240 ? 'Turbo engine. Software gives a real gain.' : turbo ? 'Already strong. Gains need money spent first.' : 'No turbo. Not worth tuning for power.',
    stages: turbo ? [{ n: 1, what: 'Software only', bhp: round(bhp * 1.22), torque: round(torque * 1.2), cost: 380, mpg: 'About the same in gentle driving', trust: 'Estimate' }, { n: 2, what: 'Software, intake and intercooler', bhp: round(bhp * 1.34), torque: round(torque * 1.3), cost: 1300, mpg: 'No real test found', trust: 'Estimate' }] : [],
    parts: turbo ? [['Intercooler', '£300 to £600'], ['Uprated clutch', '£500 to £900']] : [['Lowering springs', '£130 to £250'], ['Brake pads and discs', '£120 to £300']],
    mods: [turbo ? ['Daily quick', 'Stage 1 and good tyres', 'About £700'] : ['Simple refresh', 'New wheels and fresh brakes', 'About £600']]
  });
});
for (const c of CARS) if (['golf', 'mx5', 'bmw'].includes(c.id)) c.fun = true;

// Rough centre of each UK postcode area: [latitude, longitude, main town].
const AREAS = {
  AB: [57.15, -2.1, 'Aberdeen'], B: [52.48, -1.9, 'Birmingham'], BA: [51.38, -2.36, 'Bath'], BH: [50.72, -1.88, 'Bournemouth'], BN: [50.83, -0.14, 'Brighton'], BS: [51.45, -2.59, 'Bristol'], BT: [54.6, -5.93, 'Belfast'],
  CB: [52.2, 0.12, 'Cambridge'], CF: [51.48, -3.18, 'Cardiff'], CH: [53.19, -2.89, 'Chester'], CM: [51.73, 0.47, 'Chelmsford'], CO: [51.89, 0.9, 'Colchester'], CR: [51.37, -0.1, 'Croydon'], CT: [51.28, 1.08, 'Canterbury'], CV: [52.41, -1.51, 'Coventry'],
  DE: [52.92, -1.48, 'Derby'], DN: [53.52, -1.13, 'Doncaster'], DY: [52.51, -2.09, 'Dudley'], E: [51.54, -0.03, 'East London'], EC: [51.52, -0.09, 'Central London'], EH: [55.95, -3.19, 'Edinburgh'], EN: [51.65, -0.08, 'Enfield'], EX: [50.72, -3.53, 'Exeter'],
  G: [55.86, -4.25, 'Glasgow'], GL: [51.86, -2.24, 'Gloucester'], GU: [51.24, -0.57, 'Guildford'], HA: [51.58, -0.34, 'Harrow'], HP: [51.75, -0.47, 'Hemel Hempstead'], HU: [53.74, -0.33, 'Hull'], IG: [51.56, 0.07, 'Ilford'], IP: [52.06, 1.16, 'Ipswich'],
  KT: [51.41, -0.3, 'Kingston'], L: [53.41, -2.98, 'Liverpool'], LE: [52.64, -1.13, 'Leicester'], LN: [53.23, -0.54, 'Lincoln'], LS: [53.8, -1.55, 'Leeds'], LU: [51.88, -0.42, 'Luton'], M: [53.48, -2.24, 'Manchester'], ME: [51.39, 0.5, 'Medway'], MK: [52.04, -0.76, 'Milton Keynes'],
  N: [51.57, -0.11, 'North London'], NE: [54.97, -1.61, 'Newcastle'], NG: [52.95, -1.15, 'Nottingham'], NN: [52.24, -0.9, 'Northampton'], NR: [52.63, 1.3, 'Norwich'], NW: [51.55, -0.2, 'North West London'], OX: [51.75, -1.26, 'Oxford'],
  PE: [52.57, -0.24, 'Peterborough'], PL: [50.37, -4.14, 'Plymouth'], PO: [50.8, -1.09, 'Portsmouth'], PR: [53.76, -2.7, 'Preston'], RG: [51.45, -0.97, 'Reading'], RM: [51.58, 0.18, 'Romford'], S: [53.38, -1.47, 'Sheffield'], SA: [51.62, -3.94, 'Swansea'], SE: [51.47, -0.05, 'South East London'],
  SG: [51.9, -0.2, 'Stevenage'], SL: [51.51, -0.59, 'Slough'], SM: [51.36, -0.19, 'Sutton'], SN: [51.56, -1.78, 'Swindon'], SO: [50.9, -1.4, 'Southampton'], SS: [51.54, 0.71, 'Southend'], ST: [53.0, -2.18, 'Stoke'], SW: [51.46, -0.17, 'South West London'], TN: [51.13, 0.26, 'Tunbridge Wells'],
  TW: [51.45, -0.34, 'Twickenham'], UB: [51.53, -0.42, 'Uxbridge'], W: [51.51, -0.2, 'West London'], WA: [53.39, -2.59, 'Warrington'], WC: [51.52, -0.12, 'Central London'], WD: [51.66, -0.4, 'Watford'], WF: [53.68, -1.5, 'Wakefield'], WR: [52.19, -2.22, 'Worcester'], WV: [52.59, -2.13, 'Wolverhampton'], YO: [53.96, -1.08, 'York']
};
// Where each example car is "for sale".
'B M LS S BS NG LE CV MK RG SE E N SW W CR WD LU OX CB NE L CF EH'.split(' ').forEach((a, i) => { if (CARS[i]) CARS[i].where = a; });
