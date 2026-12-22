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
  YOU: 'aditya',
  MOM: 'priya',
  BROTHER: 'rahul',
  MAYA: 'shreya',
};

const MOODS = {
  you_groggy: { pace: 0.94, temperature: 0.92, pitch: -0.06, loudness: 1.28 },
  you_hype: { pace: 1.12, temperature: 0.96, pitch: 0.08, loudness: 1.38 },
  you_sad: { pace: 0.92, temperature: 0.94, pitch: -0.1, loudness: 1.22 },
  mom_wake: { pace: 1.18, temperature: 0.95, pitch: 0.18, loudness: 1.48 },
  bro_cheeky: { pace: 1.1, temperature: 0.96, pitch: 0.16, loudness: 1.36 },
  maya_sweet: { pace: 1.04, temperature: 0.92, pitch: 0.1, loudness: 1.32 },
  maya_shock: { pace: 1.18, temperature: 0.97, pitch: 0.2, loudness: 1.46 },
  maya_cold: { pace: 1.06, temperature: 0.88, pitch: 0.04, loudness: 1.25 },
};

const LINES = [
  // Wake-up intro
  { id: 'cs_wake_you', speaker: 'YOU', mood: 'you_groggy', text: 'Ugh… five more minutes… wait a second. Where are my glasses?!' },
  { id: 'cs_wake_bro', speaker: 'BROTHER', mood: 'bro_cheeky', text: 'Morning, zero-eyes! Good luck finding them before everyone leaves!' },
  { id: 'cs_wake_mom', speaker: 'MOM', mood: 'mom_wake', text: 'Wake up already! Do NOT tell me you misplaced them again!' },

  // Getting on bike for date
  { id: 'cs_bike_maya', speaker: 'MAYA', mood: 'maya_sweet', text: "Hey! I'm waiting outside Brew and Bloom—don't be late!" },
  { id: 'cs_bike_you', speaker: 'YOU', mood: 'you_hype', text: 'Okay… no turning back. Just steer straight and pray I miss the cars!' },

  // Arriving at restaurant after bike
  { id: 'cs_cafe_maya_clean', speaker: 'MAYA', mood: 'maya_sweet', text: 'Ooh, right on time! Come on in, I saved us the window table!' },
  { id: 'cs_cafe_maya_bump', speaker: 'MAYA', mood: 'maya_shock', text: 'Whoa… why is there a traffic cone stuck to your scooter wheel?!' },
  { id: 'cs_cafe_you', speaker: 'YOU', mood: 'you_hype', text: 'Totally meant to do that. It’s a bold fashion statement!' },

  // Dynamic ending based on Attachment Points
  { id: 'cs_end_good_maya', speaker: 'MAYA', mood: 'maya_sweet', text: "Honestly? That was the best date I've had all year! Same time tomorrow?" },
  { id: 'cs_end_good_you', speaker: 'YOU', mood: 'you_hype', text: "Yes! And next time I'm bringing THREE backup pairs of glasses!" },
  { id: 'cs_end_mid_maya', speaker: 'MAYA', mood: 'maya_sweet', text: "You're a complete disaster… and somehow really funny. Text me later?" },
  { id: 'cs_end_mid_you', speaker: 'YOU', mood: 'you_groggy', text: 'Deal! Just read the text out loud for me next time!' },
  { id: 'cs_end_bad_maya', speaker: 'MAYA', mood: 'maya_cold', text: 'So… I suddenly remembered I have to water my plastic cactus. Bye!' },
  { id: 'cs_end_bad_you', speaker: 'YOU', mood: 'you_sad', text: "Wait—we didn't even get dessert! Ugh… did my brother plan this?" },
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
    throw new Error(`${entry.id} failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  const base64 = data?.audios?.[0];
  if (!base64) throw new Error(`${entry.id} empty audio`);
  fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));
  console.log(`✓ ${entry.id}.wav (${entry.speaker}/${SPEAKERS[entry.speaker]})`);
}

let ok = 0;
for (const entry of LINES) {
  try {
    await generateOne(entry);
    ok++;
  } catch (err) {
    console.error(`✗ ${err.message}`);
  }
}
console.log(`Done: ${ok}/${LINES.length} cutscene voices generated.`);
