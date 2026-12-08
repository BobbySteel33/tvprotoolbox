import type { ScreenplayDocument, ScriptTemplate } from '../types/screenplay'
import { createBlockId, DEFAULT_SETTINGS } from '../utils/screenplayEngine'

function makeBlankScript(): ScreenplayDocument {
  const now = Date.now()
  return {
    id: createBlockId(),
    title: 'Untitled Screenplay',
    createdAt: now,
    updatedAt: now,
    titlePage: {
      title: 'UNTITLED SCREENPLAY',
      credit: 'Written by',
      author: '',
      source: '',
      draftDate: 'Draft 1',
      contact: '',
    },
    blocks: [
      { id: createBlockId(), type: 'transition', text: 'FADE IN:' },
      { id: createBlockId(), type: 'scene', text: 'INT. ' },
      { id: createBlockId(), type: 'action', text: '' },
    ],
    notes: [],
    settings: { ...DEFAULT_SETTINGS },
  }
}

function makeDialogueExercise(): ScreenplayDocument {
  const now = Date.now()
  return {
    id: createBlockId(),
    title: 'Two-Character Dialogue Scene',
    createdAt: now,
    updatedAt: now,
    titlePage: {
      title: 'TWO-CHARACTER DIALOGUE SCENE',
      credit: 'Written by',
      author: 'Student Name',
      source: '',
      draftDate: 'Scene Exercise',
      contact: '',
    },
    blocks: [
      { id: createBlockId(), type: 'scene', text: 'INT. DINER BOOTH - NIGHT' },
      {
        id: createBlockId(),
        type: 'action',
        text: 'Rain streaks the neon-lit window. Two untouched mugs of cocoa sit between ALEX (18) and JORDAN (18). A sealed envelope rests dead center on the table.',
      },
      { id: createBlockId(), type: 'character', text: 'ALEX' },
      {
        id: createBlockId(),
        type: 'dialogue',
        text: 'You brought it. That means you already know what is inside.',
      },
      { id: createBlockId(), type: 'character', text: 'JORDAN' },
      { id: createBlockId(), type: 'parenthetical', text: '(sliding the envelope forward)' },
      {
        id: createBlockId(),
        type: 'dialogue',
        text: 'I brought it because you deserve to hear it from me first.',
      },
      {
        id: createBlockId(),
        type: 'action',
        text: 'Alex stares at the envelope, hand hovering just above the paper.',
      },
    ],
    notes: [],
    settings: { ...DEFAULT_SETTINGS },
  }
}

function makeThreeActTemplate(): ScreenplayDocument {
  const now = Date.now()
  const act1Id = createBlockId()
  const act2Id = createBlockId()
  const act3Id = createBlockId()

  return {
    id: createBlockId(),
    title: '3-Act Short Film',
    createdAt: now,
    updatedAt: now,
    titlePage: {
      title: 'MY SHORT FILM',
      credit: 'Written by',
      author: 'Student Name',
      source: '',
      draftDate: 'Draft 1',
      contact: 'Film Production Class',
    },
    blocks: [
      { id: createBlockId(), type: 'transition', text: 'FADE IN:' },
      { id: act1Id, type: 'scene', text: 'INT. ORDINARY WORLD - MORNING' },
      {
        id: createBlockId(),
        type: 'action',
        text: 'ACT I - SETUP: Introduce your protagonist in their everyday routine. Show what they want through a clear visual action.',
      },
      { id: createBlockId(), type: 'character', text: 'PROTAGONIST' },
      {
        id: createBlockId(),
        type: 'dialogue',
        text: 'State the goal or react to the inciting incident that disrupts the day.',
      },
      { id: act2Id, type: 'scene', text: 'EXT. THE OBSTACLE - AFTERNOON' },
      {
        id: createBlockId(),
        type: 'action',
        text: 'ACT II - CONFRONTATION: Raise the stakes. Your protagonist tries to solve the problem, faces resistance, and must make a tough choice.',
      },
      { id: createBlockId(), type: 'character', text: 'OPPONENT' },
      {
        id: createBlockId(),
        type: 'dialogue',
        text: 'Push back against the protagonist and force them to adapt.',
      },
      { id: act3Id, type: 'scene', text: 'INT. RESOLUTION SPACE - EVENING' },
      {
        id: createBlockId(),
        type: 'action',
        text: 'ACT III - RESOLUTION: Deliver the climax and show how your character has changed in one memorable final image.',
      },
      { id: createBlockId(), type: 'transition', text: 'FADE OUT.' },
    ],
    notes: [
      {
        id: createBlockId(),
        blockId: act1Id,
        author: 'Assignment Guide',
        text: 'Act I should take roughly 25% of your runtime (about 1 page for a 4-minute short).',
        createdAt: now,
        resolved: false,
      },
      {
        id: createBlockId(),
        blockId: act2Id,
        author: 'Assignment Guide',
        text: 'Act II is the heart of the story (~50% of pages). Build tension before the turning point.',
        createdAt: now,
        resolved: false,
      },
      {
        id: createBlockId(),
        blockId: act3Id,
        author: 'Assignment Guide',
        text: 'Act III resolves the central conflict cleanly (~25% of pages).',
        createdAt: now,
        resolved: false,
      },
    ],
    settings: { ...DEFAULT_SETTINGS },
  }
}

function makeCommercialTemplate(): ScreenplayDocument {
  const now = Date.now()
  return {
    id: createBlockId(),
    title: '30-Second PSA Spot',
    createdAt: now,
    updatedAt: now,
    titlePage: {
      title: '30-SECOND PSA',
      credit: 'Written by',
      author: 'Student Name',
      source: '',
      draftDate: 'Production Draft',
      contact: 'Broadcast / Commercial Unit',
    },
    blocks: [
      { id: createBlockId(), type: 'scene', text: 'EXT. CITY CROSSWALK - DAY' },
      {
        id: createBlockId(),
        type: 'action',
        text: 'HOOK (0:00-0:05): A teenager steps toward a busy intersection glued to a glowing phone screen. Brakes screech off-camera.',
      },
      { id: createBlockId(), type: 'character', text: 'NARRATOR (V.O.)' },
      {
        id: createBlockId(),
        type: 'dialogue',
        text: 'It takes two seconds to look down. It takes less than one to change everything.',
      },
      { id: createBlockId(), type: 'shot', text: 'CLOSE ON PHONE SCREEN' },
      {
        id: createBlockId(),
        type: 'action',
        text: 'PROBLEM AND SHIFT (0:06-0:20): The teenager locks the screen, slips the phone into a jacket pocket, and makes eye contact with the driver.',
      },
      { id: createBlockId(), type: 'character', text: 'NARRATOR (V.O.)' },
      {
        id: createBlockId(),
        type: 'dialogue',
        text: 'The message can wait. Look up before you step out.',
      },
      { id: createBlockId(), type: 'centered', text: 'HEADS UP. EYES FORWARD.' },
      { id: createBlockId(), type: 'transition', text: 'FADE OUT.' },
    ],
    notes: [],
    settings: { ...DEFAULT_SETTINGS },
  }
}

export const SCRIPT_TEMPLATES: ScriptTemplate[] = [
  {
    id: 'blank',
    name: 'Blank Screenplay',
    summary: 'Clean studio page starting with FADE IN: and your first scene heading.',
    category: 'Starter',
    create: makeBlankScript,
  },
  {
    id: 'dialogue-scene',
    name: 'Two-Character Dialogue Scene',
    summary: 'Subtext and conflict exercise set in a single location.',
    category: 'Exercise',
    create: makeDialogueExercise,
  },
  {
    id: 'three-act',
    name: '3-Act Short Film Outline',
    summary: 'Guided classroom scaffold with Act I, II, and III scene beats and pacing notes.',
    category: 'Classroom',
    create: makeThreeActTemplate,
  },
  {
    id: 'commercial-psa',
    name: '30-Second Commercial / PSA',
    summary: 'Tight visual hook, voice-over cues, and centered title card format.',
    category: 'Classroom',
    create: makeCommercialTemplate,
  },
]

export function createInitialScript(): ScreenplayDocument {
  return makeBlankScript()
}
