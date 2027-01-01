export const LANGUAGES = [
  { code: 'en', name: 'English', speech: 'en-IN', ask: 'How are you feeling?' },
  { code: 'hi', name: 'हिन्दी', speech: 'hi-IN', ask: 'आप कैसा महसूस कर रहे हैं?' },
  { code: 'ta', name: 'தமிழ்', speech: 'ta-IN', ask: 'நீங்கள் எப்படி உணர்கிறீர்கள்?' },
  { code: 'bn', name: 'বাংলা', speech: 'bn-IN', ask: 'আপনি কেমন বোধ করছেন?' },
  { code: 'te', name: 'తెలుగు', speech: 'te-IN', ask: 'మీకు ఎలా అనిపిస్తోంది?' },
  { code: 'mr', name: 'मराठी', speech: 'mr-IN', ask: 'तुम्हाला कसं वाटतंय?' },
  { code: 'gu', name: 'ગુજરાતી', speech: 'gu-IN', ask: 'તમને કેવું લાગે છે?' },
  { code: 'kn', name: 'ಕನ್ನಡ', speech: 'kn-IN', ask: 'ನಿಮಗೆ ಹೇಗನಿಸುತ್ತಿದೆ?' },
  { code: 'ml', name: 'മലയാളം', speech: 'ml-IN', ask: 'നിങ്ങൾക്ക് എങ്ങനെ തോന്നുന്നു?' },
  { code: 'pa', name: 'ਪੰਜਾਬੀ', speech: 'pa-IN', ask: 'ਤੁਸੀਂ ਕਿਵੇਂ ਮਹਿਸੂਸ ਕਰ ਰਹੇ ਹੋ?' },
  { code: 'ur', name: 'اردو', speech: 'ur-IN', ask: 'آپ کیسا محسوس کر رہے ہیں؟', rtl: true },
];
export const language = (code) => LANGUAGES.find((l) => l.code === code);

/** Voices Asha can use. Previews are in public/voice. */
export const VOICES = [
  ['vaidehi', 'Calm and gentle'], ['jahnavi', 'Warm and friendly'], ['nivedita', 'Natural and conversational'], ['malini', 'Mature and steady'],
];

export function opening(code) {
  if (code === 'hi') return 'नमस्ते, मैं आशा हूँ। मैं एक एआई साथी हूँ, इंसान नहीं। आराम से बताइए, आज आप कैसा महसूस कर रहे हैं?';
  const match = language(code);
  if (match && code !== 'en') return match.ask;
  return "Hi, I'm Asha. I'm an AI companion, not a person, and there's no rush here. How are you feeling today?";
}

export const REGIONS = {
  IN: { label: 'India', name: 'Tele MANAS', number: '14416', emergency: '112', note: 'Free, 24 hours, in about 20 Indian languages' },
  US: { label: 'United States', name: '988 Suicide & Crisis Lifeline', number: '988', emergency: '911', note: 'Free, 24 hours, call or text' },
  GB: { label: 'United Kingdom', name: 'Samaritans', number: '116 123', emergency: '999', note: 'Free, 24 hours' },
};

export const MOODS = [
  { value: 1, label: 'Very low' }, { value: 2, label: 'Low' }, { value: 3, label: 'In between' },
  { value: 4, label: 'Good' }, { value: 5, label: 'Very good' },
];

const FREQUENCY = ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'];
export const SCREENINGS = {
  phq9: {
    title: 'Low mood check (PHQ-9)', about: 'Nine questions about low mood over the last two weeks.', max: 27, options: FREQUENCY,
    items: [
      'Little interest or pleasure in doing things', 'Feeling down, depressed, or hopeless',
      'Trouble falling or staying asleep, or sleeping too much', 'Feeling tired or having little energy',
      'Poor appetite or overeating',
      'Feeling bad about yourself, or that you are a failure or have let yourself or your family down',
      'Trouble concentrating on things, such as reading the newspaper or watching television',
      'Moving or speaking so slowly that other people could have noticed? Or the opposite, being so fidgety or restless that you have been moving around a lot more than usual',
      'Thoughts that you would be better off dead, or of hurting yourself in some way',
    ],
    bands: [[4, 'Minimal'], [9, 'Mild'], [14, 'Moderate'], [19, 'Moderately severe'], [27, 'Severe']],
  },
  gad7: {
    title: 'Worry check (GAD-7)', about: 'Seven questions about anxiety over the last two weeks.', max: 21, options: FREQUENCY,
    items: [
      'Feeling nervous, anxious, or on edge', 'Not being able to stop or control worrying', 'Worrying too much about different things',
      'Trouble relaxing', 'Being so restless that it is hard to sit still', 'Becoming easily annoyed or irritable',
      'Feeling afraid, as if something awful might happen',
    ],
    bands: [[4, 'Minimal'], [9, 'Mild'], [14, 'Moderate'], [21, 'Severe']],
  },
};
export const band = (kind, score) => SCREENINGS[kind].bands.find(([top]) => score <= top)[1];

export const TOOLS = {
  breathing: { title: 'Slow breathing', about: 'Longer breaths out tell your body it can settle. About two minutes.' },
  grounding: { title: 'Come back to the room', about: 'Use your five senses when your mind is racing or far away.' },
  thought_record: { title: 'Look at a thought', about: 'Write down a harsh thought and find a fairer way to see it.' },
  activity: { title: 'One small thing', about: 'Pick something tiny to do today. Action can come before motivation.' },
  mood_log: { title: 'Note your mood', about: 'A quick note you can look back on.' },
  phq9: { title: SCREENINGS.phq9.title, about: SCREENINGS.phq9.about },
  gad7: { title: SCREENINGS.gad7.title, about: SCREENINGS.gad7.about },
};

export const PLAN_STEPS = [
  ['signs', 'Signs that things are getting hard', 'Thoughts, feelings or situations that tell you to open this plan'],
  ['alone', 'Things I can do on my own', 'A walk, a shower, a song, prayer'],
  ['places', 'People and places that take my mind off it', 'A friend to sit with, a park, a tea stall'],
  ['people', 'People I can ask for help', 'Names and phone numbers'],
  ['professionals', 'Professionals and services', 'Your doctor, counsellor or clinic, with phone numbers'],
  ['safer', 'Making my space safer', 'What to lock away, or give to someone else for now'],
  ['reasons', 'What matters most to me', 'People, hopes, promises'],
];
