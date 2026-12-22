/**
 * Maps exact/substring game dialogue lines to pre-generated expressive Sarvam AI (`bulbul:v3`)
 * voice clips in `/audio/voices/`. Zero runtime API key exposure and zero latency!
 */
const VOICE_ENTRIES: { match: string; file: string }[] = [
  // STORYMODE CUTSCENES (kept first so longer unique phrases take precedence over generic lines like 'wake up')
  { match: 'five more minutes', file: 'cs_wake_you.wav' },
  { match: 'morning, zero-eyes', file: 'cs_wake_bro.wav' },
  { match: 'misplaced them again', file: 'cs_wake_mom.wav' },
  { match: 'waiting outside brew and bloom', file: 'cs_bike_maya.wav' },
  { match: 'no turning back', file: 'cs_bike_you.wav' },
  { match: 'saved us the window table', file: 'cs_cafe_maya_clean.wav' },
  { match: 'traffic cone stuck to your scooter', file: 'cs_cafe_maya_bump.wav' },
  { match: 'bold fashion statement', file: 'cs_cafe_you.wav' },
  { match: 'best date i', file: 'cs_end_good_maya.wav' },
  { match: 'three backup pairs', file: 'cs_end_good_you.wav' },
  { match: 'complete disaster', file: 'cs_end_mid_maya.wav' },
  { match: 'read the text out loud', file: 'cs_end_mid_you.wav' },
  { match: 'water my plastic cactus', file: 'cs_end_bad_maya.wav' },
  { match: "didn't even get dessert", file: 'cs_end_bad_you.wav' },

  // MOM
  { match: 'wake up', file: 'mom_start.wav' },
  { match: 'stop throwing things! i just cleaned', file: 'mom_throw_1.wav' },
  { match: 'put that down carefully', file: 'mom_throw_2.wav' },
  { match: 'one more flying object', file: 'mom_throw_angry_1.wav' },
  { match: 'my patience is hanging by a thread', file: 'mom_throw_angry_2.wav' },
  { match: 'bathroom tap running', file: 'mom_task_tap_1.wav' },
  { match: 'hear water running', file: 'mom_task_tap_2.wav' },
  { match: 'stove buzzer', file: 'mom_task_stove_1.wav' },
  { match: 'stove switch is blinking', file: 'mom_task_stove_2.wav' },
  { match: 'thank you! now please find', file: 'mom_task_done_tap.wav' },
  { match: 'good catch! crisis averted', file: 'mom_task_done_stove.wav' },
  { match: "couldn't even turn that off", file: 'mom_task_fail.wav' },
  { match: 'one minute', file: 'mom_60s.wav' },
  { match: 'old scratched pair', file: 'mom_old_pair.wav' },
  { match: 'stop hitting your brother', file: 'mom_stop_hitting.wav' },

  // MOM — Contextual hints
  { match: 'did you even check the bathroom', file: 'mom_hint_bathroom_unvisited.wav' },
  { match: 'already went into the bathroom', file: 'mom_hint_bathroom_visited.wav' },
  { match: 'hallway table', file: 'mom_hint_hallway.wav' },
  { match: 'kitchen counter and dining table', file: 'mom_hint_kitchen.wav' },
  { match: 'living room sofa', file: 'mom_hint_living.wav' },
  { match: 'ended up in the yard', file: 'mom_hint_yard.wav' },
  { match: 'open drawers', file: 'mom_hint_bedroom_hidden.wav' },
  { match: 'in your bedroom', file: 'mom_hint_bedroom_open.wav' },

  // BROTHER
  { match: 'just standing here', file: 'bro_nearby_1.wav' },
  { match: 'draw you a map', file: 'bro_nearby_2.wav' },
  { match: 'rocking the scratched antiques', file: 'bro_nearby_old.wav' },
  { match: 'seriously think that was your glasses', file: 'bro_decoy_1.wav' },
  { match: 'inspecting scissors', file: 'bro_decoy_2.wav' },
  { match: 'slide across the house', file: 'bro_mischief_actual.wav' },
  { match: 'extra challenge', file: 'bro_mischief_decoy.wav' },
  { match: 'magnifying glass', file: 'bro_30s.wav' },
  { match: "now it's personal", file: 'bro_bonk_1.wav' },
  { match: 'full gremlin mode', file: 'bro_bonk_3.wav' },

  // YOU
  { match: 'walk past these twice', file: 'you_win.wav' },
];

export function resolveVoiceClip(text: string): string | null {
  const normalized = text.toLowerCase().replace(/[’‘]/g, "'");
  for (const entry of VOICE_ENTRIES) {
    if (normalized.includes(entry.match)) {
      return `/audio/voices/${entry.file}`;
    }
  }
  return null;
}
