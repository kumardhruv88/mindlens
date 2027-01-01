import { PageHead, Section } from '../ui/kit';

export default function About() {
  return (
    <>
      <PageHead chip="How it works" title="What happens when you speak to Asha" lead="Asha is a chain of open models, with safety rules that run before any of them." />
      <div className="grid gap-3 lg:grid-cols-2">
      <Section title="What happens when you speak">
        <ol className="prose-list">
          <li>Whisper works out which language you are speaking and writes down your words.</li>
          <li>Safety rules check for signs of suicide or self-harm before any AI model sees the message. If they match, you get fixed wording and a helpline number.</li>
          <li>A language model replies, guided by techniques from counselling such as reflective listening, cognitive behavioural therapy and grounding.</li>
          <li>The reply is spoken sentence by sentence, each in its own tone. If it helps, an exercise opens on your screen.</li>
        </ol>
      </Section>
      <Section title="Where it falls short">
        <ul className="prose-list">
          <li>No clinical trial has tested MindLens. It is not approved as a medical device in any country.</li>
          <li>The safety rules look for known phrases, so they will miss some people in danger.</li>
          <li>Crisis phrases in Indian languages still need review by native-speaking clinicians.</li>
          <li>Speech recognition is weaker for some languages, accents and noisy rooms.</li>
        </ul>
      </Section>
      <Section title="The two transcript models">
        <p className="text-ink-2 text-[15px] leading-relaxed">Clinicians can run transcripts through two models trained for this project: RoBERTa for condition patterns (91.7% validation accuracy, 8 classes) and DistilBERT for emotion (93.5%, 6 classes). These figures come from held-out social media posts, not therapy sessions.</p>
        <p className="text-ink-2 text-[15px] leading-relaxed">In our own checks the condition model labelled “I want to kill myself” as normal. That is why it is never used as a safety check, and why its labels are shown to clinicians only, as prompts to look closer.</p>
        <p className="text-ink-2 text-[15px] leading-relaxed">The class named “Non-Suicidal Crisis” was trained on ordinary posts by teenagers, so MindLens does not treat it as a risk.</p>
      </Section>
      <Section title="Questionnaires">
        <p className="text-ink-2 text-[15px] leading-relaxed">The PHQ-9 and GAD-7 were developed by Drs Robert L. Spitzer, Janet B.W. Williams, Kurt Kroenke and colleagues, with an educational grant from Pfizer Inc. No permission is required to reproduce, translate, display or distribute them.</p>
      </Section>
      <Section title="Asha’s voice">
        <p className="text-ink-2 text-[15px] leading-relaxed">The language model picks a tone for each sentence, such as gentle, calm or hopeful. Maya 2 Native, an open speech model by Maya Research, speaks it in 11 Indian languages and English. Tempo, loudness and the pause afterwards follow the tone. In a crisis the tone is always steady.</p>
        <p className="text-ink-2 text-[15px] leading-relaxed">The voice is synthetic and is not a recording of a real person. It decodes sound with Mimi by Kyutai, used under CC BY 4.0. Urdu, which Maya does not speak, uses your device’s voice.</p>
      </Section>
      </div>
    </>
  );
}
