// All words in the game: crew, orders, goals, ship guide, places and journeys. Plain data, also read by tools/voices.py.
export const CREW = {
  vash: { name: 'Vash', role: 'Captain of Evermore', sid: 7, speed: 1.0 }, brandt: { name: 'Brandt', role: 'Flint, Interceptors', sid: 5, speed: 1.08 },
  ames: { name: 'Ames', role: 'Tinder, Interceptors', sid: 4, speed: 1.08 }, oduya: { name: 'Oduya', role: 'Wardens', sid: 10, speed: 1.02 },
  renn: { name: 'Renn', role: 'Lances', sid: 9, speed: .98 }, pike: { name: 'Pike', role: 'Haulers', sid: 6, speed: 1.02 },
  arregi: { name: 'Arregi', role: 'Engineer', sid: 1, speed: 1.02 }, ledger: { name: 'Ledger', role: 'Ship intelligence', sid: 8, speed: .98 },
};
// squad index -> who answers
export const PILOT = ['brandt', 'ames', 'oduya', 'renn', 'vash', 'pike'];
// what each pilot says when an order arrives
export const BARKS = {
  brandt: { select: ['Flint here.', 'Go ahead.', 'Flint, listening.'], move: ['Affirmative. Moving.', 'On our way.', 'Copy. Burning now.'], attack: ['Attacking.', 'Weapons free.', 'Going in.'], intercept: ['Intercepting.', 'Cutting them off.'], guard: ['Guarding.', 'Staying close.'], back: ['Returning.', 'Coming home.'], defend: ['Defending.', 'Holding here.'], cancel: ['Cancelled.', 'Order cancelled.'], leg: ['Waypoint added.'] },
  ames: { select: ['Tinder, ready.', 'Tinder here.', 'Yes, Commander?'], move: ['Confirmed. Moving.', 'Understood.', 'Course set.'], attack: ['Attacking now.', 'Target confirmed.', 'We have them.'], intercept: ['Intercepting.', 'Moving into their path.'], guard: ['Guarding.', 'We have you covered.'], back: ['Returning.', 'Heading back.'], defend: ['Defending.', 'Holding position.'], cancel: ['Cancelled.', 'Understood. Cancelled.'], leg: ['Next point set.'] },
  oduya: { select: ['Wardens, standing by.', 'Wardens here.', 'Wardens, go ahead.'], move: ['Affirmative.', 'Wardens moving.', 'Confirmed.'], attack: ['Attacking.', 'Turrets on target.', 'Engaging.'], intercept: ['Intercepting.', 'Blocking their way.'], guard: ['Guarding.', 'Nothing gets past us.'], back: ['Returning.', 'Falling back.'], defend: ['Defending.', 'This is our ground.'], cancel: ['Cancelled.', 'Standing down.'], leg: ['Waypoint confirmed.'] },
  renn: { select: ['Lances, ready.', 'Renn here.', 'Lances, awaiting orders.'], move: ['Understood. Coming about.', 'Confirmed. Moving.', 'Affirmative.'], attack: ['Attacking. Charging.', 'Target locked.', 'Firing solution ready.'], intercept: ['Intercepting.', 'Moving to block.'], guard: ['Guarding.', 'We will hold the line.'], back: ['Returning.', 'Coming back to you.'], defend: ['Defending.', 'Guns out. Holding.'], cancel: ['Cancelled.', 'Order withdrawn.'], leg: ['Next leg plotted.'] },
  vash: { select: ['Evermore.', 'Evermore here.', 'Bridge, listening.'], move: ['Confirmed. Helm, take us there.', 'Understood. Under way.', 'Affirmative.'], attack: ['Attacking.', 'All batteries, fire.'], intercept: ['Intercepting.', 'Bringing her across.'], guard: ['Guarding.', 'We will stay with them.'], back: ['Returning.'], defend: ['Defending.', 'Holding here.'], cancel: ['Cancelled.', 'Belay that. All stop.'], leg: ['Waypoint added.'] },
  pike: { select: ['Hauler crew, ready.', 'Pike. What do you need?'], move: ['Understood. Moving.', 'Confirmed.', 'Slow, but on our way.'], attack: ['We have no guns, Commander.'], intercept: ['We have no guns, Commander.'], guard: ['Following.'], back: ['Returning.'], defend: ['Holding.'], cancel: ['Cancelled.', 'Drills off.'], leg: ['Waypoint added.'], mine: ['Back to mining.', 'Mining again.', 'Drills on.'] },
};
export const LINES = {
  // journey one: Calder to Halden
  j1_go: ['ledger', 'Leaving Calder. Halden is eleven days out.'],
  j1_why: ['vash', 'Commander. Calder has heat for one more winter. At Halden there is ore, and a gate nobody has opened. We need both.'],
  j1_know: ['vash', 'We have eleven days. Use them to learn your ships.'],
  g_dart: ['brandt', 'Interceptors. The fastest thing we fly, and no shield at all. We slip under a big ship\'s beam and take it apart. Keep us away from turrets.'],
  g_ward: ['oduya', 'Wardens. Two turrets, a light shield, medium speed. Small fighters cannot outfly our guns. Heavy beams go straight through us.'],
  g_lance: ['renn', 'Lances. A ship built around one long gun, with a heavy shield. We break gunships, and we hurt the largest targets. We turn slowly. Give us an escort.'],
  g_haul: ['pike', 'Haulers. No guns. We cut ore and carry it to Evermore, and her yard turns it into ships. If we burn, you stop building.'],
  g_ever: ['vash', 'Evermore. Shipyard, home, and the only ship that can wake a gate. She slowly repairs everyone beside her. If we lose her, nobody goes home.'],
  j1_sh: ['arregi', 'One thing about shields. They stop gunfire, and they recover after five quiet seconds. A beam puts half its force straight through.'],
  j1_in: ['ledger', 'Halden in view. The gate has started to show us something.'],
  // journey two: through the gate
  j2_go: ['ledger', 'The gate is open. Distance to the other side, four thousand one hundred light years.'],
  j2_in: ['vash', 'All ships, close up. We go through together.'],
  j2_out: ['ledger', 'Transit complete. Elapsed time, zero. I have checked it three times.'],
  j2_sky: ['ames', 'I do not know a single one of these stars.'],
  j2_ice: ['arregi', 'That moon is ice down to the core. Ice is fuel. And there is something metal out here that is not ours.'],
  g_needle: ['ledger', 'What we met at Halden call themselves the Iru. The small ones are Motes. Fast and fragile. Wardens deal with them.', 'What we met at Halden call themselves the Eeroo. The small ones are Motes. Fast and fragile. Wardens deal with them.'],
  g_lurch: ['ledger', 'Shears are their gunships. They hunt Interceptors. Send Lances.'],
  g_cutter: ['ledger', 'Cleavers carry a heavy beam and turn slowly. Interceptors get inside their aim.'],
  g_sable: ['ledger', 'The Unmaker takes gates apart. Heavy hull, heavy beam. Lances hurt it most, but bring everyone.'],
  // short trips
  t_calder: ['ledger', 'Course for Calder. The council wants to know what we are bringing.'], t_halden: ['ledger', 'Course for Halden.'], t_harbour: ['ledger', 'Course for the gate, and Cold Harbour.'], t_in: ['ledger', 'Arriving.'],
  calder_0: ['ledger', 'Calder is dark on the night side. We sent nothing, and they have nothing to give us.'], calder_1: ['ledger', 'Calder is rationing. They gave us what ships they could spare.'], calder_2: ['ledger', 'The heat is on across Calder. The yard has filled our empty berths.'], calder_3: ['ledger', 'Calder is building again. The yard sent us more ships than we lost.'],
  // instructions
  c_0: ['ledger', 'Tap a squad in the list below.'], c_1: ['ledger', 'Now hold a finger on empty space, drag to where they should go, and release.'], c_2: ['ledger', 'Use the strip on the right to raise or lower that order.'], c_3: ['ledger', 'Good. Now select Evermore, and send her to the green marker.'], c_4: ['ledger', 'Contacts appear in the orange list. Tap one, tap your squads, then choose an order.'], c_5: ['ledger', 'Tap the ore counter to build ships.'],
  o_reach: ['ledger', 'First goal. Bring Evermore to the gate. Fly over the debris, not through it.'], o_hold: ['ledger', 'Second goal. Keep Evermore beside the gate until it is awake. Protect her.'],
  o_scan: ['ledger', 'First goal. Three signals, three green markers. Send your fastest ships to look at each one.'], o_core: ['ledger', 'The wreck is found. Bring Evermore beside it, and hold there while we cut out its core.'], o_fuel: ['ledger', 'We are short of fuel ice. Keep the Haulers working.'], o_exit: ['ledger', 'We have what we came for. Take Evermore back to the gate.'],
  // mission one
  m1_start: ['vash', 'There it is. Older than our sun, and nobody home. Haulers are out.'], m1_sentry: ['brandt', 'Movement on the ribs. Those are not ours. Those are not anybody\'s.'], m1_wake: ['arregi', 'It has noticed us. The ribs are turning to match our drive.'],
  m1_w1: ['brandt', 'Six contacts, behind and below. Exactly where it said. I hate that.'], m1_w2: ['vash', 'Cleavers and Shears under the gate, as shown. Interceptors on the Cleavers, Lances on the Shears.'], m1_w3: ['ledger', 'The large one, directly above, to the second. It came to take this gate apart.'], m1_wrong: ['ledger', 'The forecast was wrong. It said above. It was right until we acted on it.'],
  // mission two
  m2_start: ['vash', 'Cold Harbour. Haulers, get to the ice. Everyone else, find out what is calling us.'], m2_s1: ['ames', 'It is a buoy. Still transmitting. The markings look like the smooth ribs at Halden.'], m2_s2: ['brandt', 'Another buoy. These markings are different. Different hands made this one.'], m2_s3: ['arregi', 'This one is a grave marker, I think. It points at something large.'], m2_found: ['arregi', 'Oh. That is a ship. It is older than the gate, and it was not built by either of them. That makes three.'],
  m2_w1: ['oduya', 'Motes coming in from the ice. They followed the buoy signal too.'], m2_w2: ['renn', 'Shears and Cleavers between us and the wreck. They do not want us near it.'], m2_w3: ['ledger', 'An Unmaker, low, under the wreck. They would rather destroy it than let us read it.'], m2_core: ['arregi', 'Core is aboard. It is still counting something down.'],
  // events
  e_motes: ['ledger', 'New contact. Enemy Motes.'], e_lurch: ['ledger', 'New contact. Shears.'], e_cutter: ['ledger', 'New contact. Cleavers.'], e_sable: ['ledger', 'New contact. Unmaker.'], e_dust: ['vash', 'We are taking stone. Climb or dive, now.'], e_hull: ['vash', 'Evermore is taking damage. We need cover.'], e_crit: ['vash', 'Hull is critical. Everything back to Evermore, now.'],
  e_dart: ['arregi', 'New Interceptor launched.'], e_ward: ['arregi', 'New Warden launched.'], e_lance: ['arregi', 'New Lance launched.'], e_ore: ['arregi', 'Not enough ore for that.'], e_berth: ['arregi', 'There is no room for another ship.'], e_who: ['ledger', 'Choose the squads first, below.'],
  l_0: ['ledger', 'Flint is gone. I have the names.'], l_1: ['ledger', 'Tinder is gone. I have the names.'], l_2: ['ledger', 'The Wardens are gone. I have the names.'], l_3: ['ledger', 'The Lances are gone. I have the names.'], l_5: ['ledger', 'Both Haulers lost. No more ore.'],
  w_1: ['arregi', 'It is opening.'], w_2: ['vash', 'All ships home. Good work, Commander.'], x_1: ['ledger', 'Evermore is lost.'],
};
export const GUIDE = {
  dart: { name: 'Interceptors', line: 'g_dart', strong: 'Cleavers', weak: 'Shears', use: 'Scouting, chasing, killing Cleavers' }, ward: { name: 'Wardens', line: 'g_ward', strong: 'Motes', weak: 'Cleavers', use: 'Close escort for Evermore and Haulers' }, lance: { name: 'Lances', line: 'g_lance', strong: 'Shears, Unmaker', weak: 'Motes', use: 'Long range fire from behind an escort' }, haul: { name: 'Haulers', line: 'g_haul', strong: 'Nothing', weak: 'Everything', use: 'Ore, and so new ships' }, ever: { name: 'Evermore', line: 'g_ever', strong: 'No special target', weak: 'Several beams at once', use: 'Wakes gates, builds and repairs' },
  needle: { name: 'Motes', line: 'g_needle', strong: 'Lances', weak: 'Wardens', use: 'Iru fighters, always in swarms' }, lurch: { name: 'Shears', line: 'g_lurch', strong: 'Interceptors', weak: 'Lances', use: 'Iru gunships' }, cutter: { name: 'Cleavers', line: 'g_cutter', strong: 'Wardens', weak: 'Interceptors', use: 'Iru beam ships' }, sable: { name: 'Unmaker', line: 'g_sable', strong: 'Evermore', weak: 'Lances', use: 'Takes gates apart' },
};
export const PLACES = {
  calder: { name: 'Calder', kind: 'Home world', x: 62, y: 236, text: 'Your colony. 61,000 people, one failing heat grid.' },
  halden: { name: 'Halden', kind: 'Ringed giant and first gate', x: 150, y: 164, text: 'Eleven days from Calder. Ore in the rings, and a Forecaster nobody has opened.' },
  harbour: { name: 'Cold Harbour', kind: 'Ice moon, 4,100 light years away', x: 268, y: 214, text: 'The far side of the first gate. Fuel ice, unknown stars, and three signals nobody sent to us.', need: 'halden' },
  toll: { name: 'The Toll', kind: 'Ommar gate', x: 330, y: 122, text: 'A gate with an owner. This chapter is not built yet.', locked: 1 },
  far: { name: 'Another galaxy', kind: 'Beyond the last gate', x: 196, y: 48, text: 'One gate in the oldest records leads out of our galaxy. This chapter is not built yet.', locked: 1 },
};
export const ROUTES = [['calder', 'halden'], ['halden', 'harbour'], ['harbour', 'toll'], ['toll', 'far']];
export const MISSION = {
  halden: { title: 'The First Forecaster', about: 'Open the gate at Halden and bring home ore.', goals: { reach: 'Bring Evermore to the gate', hold: 'Keep Evermore beside it until it wakes', ore: 'Mine 250 ore for Calder' },
    why: ['Send Evermore over or under the debris to the green marker.', 'Stay beside the gate for 110 seconds. The Iru will attack three times.', 'Haulers mine on their own. Keep them alive, and spend ore on new ships.'],
    shows: [['Behind and below', 'Six Motes, soon after you arrive. Use Wardens.'], ['Under the gate', 'Two Cleavers and four Shears, once it starts to wake. Interceptors on Cleavers, Lances on Shears.'], ['Directly above', 'One Unmaker with nine escorts, when it is half awake.']] },
  harbour: { title: 'Cold Harbour', about: 'Find out what is calling, and bring back fuel.', goals: { scan: 'Investigate the three signals', core: 'Hold Evermore beside the wreck', fuel: 'Mine 200 fuel ice', exit: 'Return Evermore to the gate' },
    why: ['Send fast squads to the three green markers. Each needs six seconds.', 'The signals lead to a wreck. Hold Evermore beside it for 75 seconds.', 'Haulers need 200 ice for the way back. Then return to the gate.'],
    shows: [['From the ice', 'Seven Motes, after the first signal. Use Wardens.'], ['Between you and the wreck', 'Shears and Cleavers, after the last signal.'], ['Under the wreck', 'One Unmaker with escorts, while you work on the core.']] },
};
// journeys: lines, with the ship class to look at while they play
export const JOURNEY = {
  first: [['j1_go'], ['j1_why'], ['j1_know'], ['g_dart', 'dart'], ['g_ward', 'ward'], ['g_lance', 'lance'], ['g_haul', 'haul'], ['g_ever', 'ever'], ['j1_sh', 'ever'], ['j1_in']],
  gate: [['j2_go'], ['j2_in'], ['j2_out'], ['j2_sky'], ['g_needle', 'needle'], ['g_lurch', 'lurch'], ['g_cutter', 'cutter'], ['g_sable', 'sable'], ['j2_ice']],
};
// spoken text of every clip: id -> [voice, text]
export function clips() {
  const o = {}; for (const w in BARKS) for (const k in BARKS[w]) BARKS[w][k].forEach((t, i) => o[`${w}_${k}_${i}`] = [w, t]);
  for (const k in LINES) o[k] = [LINES[k][0], LINES[k][2] || LINES[k][1]]; return o;
}
