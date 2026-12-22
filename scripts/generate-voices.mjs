import fs from 'node:fs';
import path from 'node:path';

const API_KEY = process.env.SARVAM_API_KEY;
if (!API_KEY) {
  console.error('Missing SARVAM_API_KEY environment variable.');
  process.exit(1);
}

const OUT_DIR = path.resolve('public/audio/voices');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SPEAKERS = {
  MOM: 'priya',
  BROTHER: 'rahul',
  YOU: 'aditya',
};

// Expressive acoustic profiles per emotional beat!
const MOODS = {
  mom_wake: { pace: 1.15, temperature: 0.92, pitch: 0.14, loudness: 1.38 },
  mom_scold: { pace: 1.18, temperature: 0.95, pitch: 0.18, loudness: 1.48 },
  mom_furious: { pace: 1.24, temperature: 0.98, pitch: 0.24, loudness: 1.65 },
  mom_panic: { pace: 1.22, temperature: 0.94, pitch: 0.2, loudness: 1.5 },
  mom_warm: { pace: 1.05, temperature: 0.85, pitch: 0.08, loudness: 1.2 },
  mom_hint: { pace: 1.08, temperature: 0.9, pitch: 0.1, loudness: 1.25 },
  bro_smug: { pace: 1.08, temperature: 0.95, pitch: 0.12, loudness: 1.3 },
  bro_laugh: { pace: 1.16, temperature: 0.98, pitch: 0.2, loudness: 1.42 },
  bro_bonk: { pace: 1.26, temperature: 0.99, pitch: 0.28, loudness: 1.62 },
  you_relieved: { pace: 1.04, temperature: 0.95, pitch: -0.02, loudness: 1.35 },
};

const LINES = [
  // MOM
  { id: 'mom_start', speaker: 'MOM', mood: 'mom_wake', text: "Hey! Wake up already!! We're leaving soon—please tell me you didn't lose them AGAIN!" },
  { id: 'mom_throw_1', speaker: 'MOM', mood: 'mom_scold', text: 'Oi! Stop throwing things!! I JUST cleaned that floor!' },
  { id: 'mom_throw_2', speaker: 'MOM', mood: 'mom_scold', text: "Arrey, put that down carefully!! We're late enough already!" },
  { id: 'mom_throw_angry_1', speaker: 'MOM', mood: 'mom_furious', text: "ONE more flying object and you're walking out completely blind!! Try me!" },
  { id: 'mom_throw_angry_2', speaker: 'MOM', mood: 'mom_furious', text: "THAT'S IT!! Stop wrecking the house—my patience is hanging by a thread!" },
  { id: 'mom_task_tap_1', speaker: 'MOM', mood: 'mom_panic', text: 'Wait—did you leave the bathroom tap running?! Go turn it off right now!!' },
  { id: 'mom_task_tap_2', speaker: 'MOM', mood: 'mom_panic', text: 'Oh god, I hear water running in the bathroom! Go handle that!' },
  { id: 'mom_task_stove_1', speaker: 'MOM', mood: 'mom_panic', text: 'The stove! The kitchen stove is boiling over!! Turn it off!' },
  { id: 'mom_task_stove_2', speaker: 'MOM', mood: 'mom_panic', text: 'Hurry! The kitchen stove is still on—shut it off before breakfast burns!' },
  { id: 'mom_task_done_tap', speaker: 'MOM', mood: 'mom_warm', text: 'Phew, thank you! Now please go find those glasses!' },
  { id: 'mom_task_done_stove', speaker: 'MOM', mood: 'mom_warm', text: 'Good catch! Crisis averted—keep looking!' },
  { id: 'mom_task_fail', speaker: 'MOM', mood: 'mom_furious', text: "Seriously?! You couldn't even turn that off?!" },
  { id: 'mom_60s', speaker: 'MOM', mood: 'mom_scold', text: 'One minute already! Are you even looking or just bumping into chairs?!' },
  { id: 'mom_old_pair', speaker: 'MOM', mood: 'mom_warm', text: 'Aha! Found your old scratched pair? Way better than bumping into walls!' },
  { id: 'mom_stop_hitting', speaker: 'MOM', mood: 'mom_furious', text: "HEY!! STOP hitting your brother!! Oh great, now he's running for the kitchen!" },
  // MOM — Hints
  { id: 'mom_hint_bathroom_unvisited', speaker: 'MOM', mood: 'mom_hint', text: 'Wait—did you even check the bathroom?! You washed up before breakfast!' },
  { id: 'mom_hint_bathroom_visited', speaker: 'MOM', mood: 'mom_hint', text: 'You walked straight through the bathroom! Look higher up, or inside the mirror cabinet!' },
  { id: 'mom_hint_hallway', speaker: 'MOM', mood: 'mom_hint', text: 'Check the hallway table! Stop staring at the rug!' },
  { id: 'mom_hint_kitchen', speaker: 'MOM', mood: 'mom_hint', text: 'Try the kitchen counter and dining table! Did you make toast earlier?' },
  { id: 'mom_hint_living', speaker: 'MOM', mood: 'mom_hint', text: 'You were lounging on the living room sofa earlier—check around there!' },
  { id: 'mom_hint_yard', speaker: 'MOM', mood: 'mom_hint', text: 'Open the front door! I have a strong feeling they ended up in the yard!' },
  { id: 'mom_hint_bedroom_hidden', speaker: 'MOM', mood: 'mom_hint', text: "They're STILL in your room! Actually open drawers, doors, or lift the pillows!" },
  { id: 'mom_hint_bedroom_open', speaker: 'MOM', mood: 'mom_hint', text: "Pretty sure they're right inside your bedroom! Walk closer and look carefully!" },

  // BROTHER
  { id: 'bro_nearby_1', speaker: 'BROTHER', mood: 'bro_smug', text: "Relax, I'm just standing here! Totally innocent!" },
  { id: 'bro_nearby_2', speaker: 'BROTHER', mood: 'bro_laugh', text: 'Tick-tock, zero-eyes! Want me to draw you a giant map?' },
  { id: 'bro_nearby_old', speaker: 'BROTHER', mood: 'bro_laugh', text: 'Whoa, rocking the scratched antiques! Still missing the real ones though, haha!' },
  { id: 'bro_decoy_1', speaker: 'BROTHER', mood: 'bro_laugh', text: 'Haha! Did you seriously think THAT was your glasses?! Iconic!' },
  { id: 'bro_decoy_2', speaker: 'BROTHER', mood: 'bro_laugh', text: 'Nice try, Sherlock! Wait till Mom sees you inspecting scissors!' },
  { id: 'bro_mischief_actual', speaker: 'BROTHER', mood: 'bro_smug', text: 'Oops! Did something just slide across the house? Must be the wind!' },
  { id: 'bro_mischief_decoy', speaker: 'BROTHER', mood: 'bro_smug', text: "Don't mind me—just adding a little extra challenge!" },
  { id: 'bro_30s', speaker: 'BROTHER', mood: 'bro_laugh', text: 'Still looking?! Need a magnifying glass, zero-eyes?' },
  { id: 'bro_bonk_1', speaker: 'BROTHER', mood: 'bro_bonk', text: "OW!! Okay, NOW it's personal!! Good luck finding them now!" },
  { id: 'bro_bonk_3', speaker: 'BROTHER', mood: 'bro_bonk', text: 'FULL GREMLIN MODE!! You asked for this, zero-eyes!!' },

  // YOU
  { id: 'you_win', speaker: 'YOU', mood: 'you_relieved', text: 'OH finally! Yes!! Wait—did I really just walk past these twice?' },
];

async function generateOne(entry) {
  const outPath = path.join(OUT_DIR, `${entry.id}.wav`);
  const mood = MOODS[entry.mood];
  const res = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-subscription-key': API_KEY,
    },
    body: JSON.stringify({
      text: entry.text,
      target_language_code: 'en-IN',
      model: 'bulbul:v3',
      speaker: SPEAKERS[entry.speaker],
      speech_sample_rate: 24000,
      enable_preprocessing: true,
      pace: mood.pace,
      temperature: mood.temperature,
      pitch: mood.pitch,
      loudness: mood.loudness,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`${entry.id} failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const base64 = data?.audios?.[0];
  if (!base64) throw new Error(`${entry.id} returned no audio payload`);

  fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));
  console.log(`✓ ${entry.id}.wav (${entry.speaker}/${SPEAKERS[entry.speaker]} · ${entry.mood})`);
}

let ok = 0;
let fail = 0;
for (const entry of LINES) {
  try {
    await generateOne(entry);
    ok++;
  } catch (err) {
    fail++;
    console.error(`✗ ${err.message}`);
  }
}
console.log(`\nDone: ${ok} expressive clips generated, ${fail} failed.`);
if (fail > 0 && ok === 0) process.exit(1);
