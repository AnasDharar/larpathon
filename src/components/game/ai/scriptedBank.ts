import type { AIDecision, BrotherTrigger, DirectorTrigger, GameSnapshot } from './types';

const recentLineHistory: string[] = [];

function pickFresh(candidates: string[]): string {
  const fresh = candidates.filter((line) => !recentLineHistory.includes(line));
  const pool = fresh.length > 0 ? fresh : candidates;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  recentLineHistory.push(chosen);
  if (recentLineHistory.length > 6) {
    recentLineHistory.shift();
  }
  return chosen;
}

/**
 * Smart, context-aware offline dialogue & event bank.
 * Reacts genuinely to the player's search history, throws, worn backup glasses,
 * room location, time pressure, and patience—even when no external AI is configured.
 */
export function getLocalMomHint(snapshot: GameSnapshot): AIDecision {
  const { actualRoom, actualIsHidden, searchedZones, equippedSpectacles, throwsCount } = snapshot;

  const opener =
    throwsCount >= 3
      ? 'Stop chucking things first! '
      : equippedSpectacles === 'old_spectacles'
        ? 'Those scratched old ones help a bit, right? '
        : '';

  if (actualRoom === 'bathroom') {
    const lines = searchedZones.includes('bathroom')
      ? [
          `${opener}You already went into the bathroom—look higher up or inside the cabinet!`,
          `${opener}Check the bathroom again slowly. Shelves and mirrors love hiding things.`,
        ]
      : [
          `${opener}Did you even check the bathroom? You washed up before breakfast!`,
          `${opener}Think! Where did you leave them right before showering?`,
        ];
    return { speaker: 'MOM', line: pickFresh(lines), suggestedEvent: 'none', source: 'local' };
  }

  if (actualRoom === 'hallway') {
    const lines = [
      `${opener}I swear I caught a glint in the hallway when I walked past.`,
      `${opener}Have you checked the hallway table yet? Stop staring at the rug!`,
    ];
    return { speaker: 'MOM', line: pickFresh(lines), suggestedEvent: 'none', source: 'local' };
  }

  if (actualRoom === 'kitchen') {
    return {
      speaker: 'MOM',
      line: pickFresh([
        `${opener}Did you leave them in the kitchen while making toast?`,
        `${opener}Check the kitchen counter and dining table!`,
      ]),
      suggestedEvent: 'none',
      source: 'local',
    };
  }

  if (actualRoom === 'living') {
    return {
      speaker: 'MOM',
      line: pickFresh([
        `${opener}You were lounging on the living room sofa earlier—check around there!`,
        `${opener}Try looking in the living hall near the coffee table.`,
      ]),
      suggestedEvent: 'none',
      source: 'local',
    };
  }

  if (actualRoom === 'yard') {
    return {
      speaker: 'MOM',
      line: pickFresh([
        `${opener}Did you step outside earlier? Check the garden bench or patio table!`,
        `${opener}Open the front door—I have a feeling they ended up in the yard.`,
      ]),
      suggestedEvent: 'none',
      source: 'local',
    };
  }

  if (actualIsHidden) {
    const lines = [
      `${opener}They’re still in your room—actually open drawers, doors, or lift pillows!`,
      `${opener}Just glancing at tabletops won’t cut it. Rummage around the bedroom!`,
    ];
    return { speaker: 'MOM', line: pickFresh(lines), suggestedEvent: 'none', source: 'local' };
  }

  const bedroomLines = [
    `${opener}Pretty sure they’re right in your bedroom. Walk closer and look carefully!`,
    `${opener}Try checking the bed, desk, and shelves again—you’re walking right past them.`,
  ];
  return { speaker: 'MOM', line: pickFresh(bedroomLines), suggestedEvent: 'none', source: 'local' };
}

export function getLocalBrotherReaction(
  snapshot: GameSnapshot,
  trigger: BrotherTrigger,
): AIDecision {
  const wearingOld = snapshot.equippedSpectacles === 'old_spectacles';

  if (trigger === 'mischief') {
    const canMoveActual = !snapshot.actualHeldOrUnlocked && !snapshot.actualIsHidden;
    const moveActual = canMoveActual && Math.random() < 0.45;
    if (moveActual) {
      return {
        speaker: 'BROTHER',
        line: pickFresh([
          'Oops… did something just slide across the house? Probably the wind.',
          'Nothing to see here! Just… reorganizing your morning.',
        ]),
        suggestedEvent: 'relocate_actual',
        source: 'local',
      };
    }

    return {
      speaker: 'BROTHER',
      line: pickFresh([
        'Don’t mind me—just adding a little extra challenge!',
        'Wait, did you check THAT spot again? Haha, totally innocent!',
      ]),
      suggestedEvent: 'relocate_decoy',
      source: 'local',
    };
  }

  if (trigger === 'decoy_mistake') {
    return {
      speaker: 'BROTHER',
      line: pickFresh([
        'Did you seriously think THAT was your glasses? Iconic.',
        'Ooh, hot tip—try the desk. Or maybe definitely not the desk.',
        'Nice try, Sherlock! Wait till Mom sees you inspecting scissors.',
      ]),
      suggestedEvent: 'taunt',
      source: 'local',
    };
  }

  const nearbyLines = wearingOld
    ? [
        'Whoa, rocking the scratched antiques! Still missing the real ones though.',
        'Cute backup frames. Does that scratch come with a warranty?',
      ]
    : [
        "I'm just standing here! Totally innocent!",
        'Cold! Very cold! Wait—no, lukewarm!',
        'Tick-tock, zero-eyes. Need me to draw you a map?',
      ];

  return {
    speaker: 'BROTHER',
    line: pickFresh(nearbyLines),
    suggestedEvent: 'taunt',
    source: 'local',
  };
}

export function getLocalDirectorLine(
  snapshot: GameSnapshot,
  trigger: DirectorTrigger,
): AIDecision {
  if (trigger === 'task_tap') {
    return {
      speaker: 'MOM',
      line: pickFresh([
        'Did you leave the bathroom tap running?! Go turn it off!',
        'I hear water running in the bathroom! Handle that right now!',
      ]),
      suggestedEvent: 'assign_tap',
      source: 'local',
    };
  }

  if (trigger === 'task_stove') {
    return {
      speaker: 'MOM',
      line: pickFresh([
        'The stove buzzer is going off! Flip the switch in the hallway!',
        'Hey! The stove switch is blinking—shut it off before breakfast burns!',
      ]),
      suggestedEvent: 'assign_stove',
      source: 'local',
    };
  }

  if (trigger === 'throw_prop') {
    if (snapshot.patience < 40) {
      return {
        speaker: 'MOM',
        line: pickFresh([
          'ONE more flying object and you’re walking out blind!',
          'That’s it! Stop throwing things—my patience is hanging by a thread!',
        ]),
        suggestedEvent: 'none',
        source: 'local',
      };
    }
    return {
      speaker: 'MOM',
      line: pickFresh([
        'Stop throwing things! I just cleaned that floor!',
        'Put that down carefully! We’re late enough already!',
      ]),
      suggestedEvent: 'none',
      source: 'local',
    };
  }

  return {
    speaker: 'MOM',
    line: pickFresh([
      'One minute left! Are you even looking?!',
      'We are running out of time—please hurry!',
    ]),
    suggestedEvent: 'none',
    source: 'local',
  };
}
