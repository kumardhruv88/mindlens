export default function About() {
  return (
    <div className="page narrow sections prose">
      <h1>How MindLens works</h1>
      <section>
        <h2>What happens when you speak</h2>
        <ol>
          <li>Whisper works out which language you are speaking and writes down your words.</li>
          <li>Safety rules check for signs of suicide or self-harm before any AI model sees the message. If they match, you get fixed wording and a helpline number.</li>
          <li>A language model replies, guided by techniques from counselling such as reflective listening, cognitive behavioural therapy and grounding.</li>
          <li>The reply is read aloud, and if it helps, an exercise opens on your screen.</li>
        </ol>
      </section>
      <section>
        <h2>Where it falls short</h2>
        <ul>
          <li>No clinical trial has tested MindLens. It is not approved as a medical device in any country.</li>
          <li>The safety rules look for known phrases, so they will miss some people in danger.</li>
          <li>Crisis phrases in Indian languages still need review by native-speaking clinicians.</li>
          <li>Speech recognition is weaker for some languages, accents and noisy rooms.</li>
        </ul>
      </section>
      <section>
        <h2>The two transcript models</h2>
        <p>Clinicians can run transcripts through two models trained for this project: RoBERTa for condition patterns (91.7% validation accuracy, 8 classes) and DistilBERT for emotion (93.5%, 6 classes). These figures come from held-out social media posts, not therapy sessions.</p>
        <p>In our own checks the condition model labelled “I want to kill myself” as normal. That is why it is never used as a safety check, and why its labels are shown to clinicians only, as prompts to look closer.</p>
        <p>The class named “Non-Suicidal Crisis” was trained on ordinary posts by teenagers, so MindLens does not treat it as a risk.</p>
      </section>
      <section>
        <h2>Questionnaires</h2>
        <p>The PHQ-9 and GAD-7 were developed by Drs Robert L. Spitzer, Janet B.W. Williams, Kurt Kroenke and colleagues, with an educational grant from Pfizer Inc. No permission is required to reproduce, translate, display or distribute them.</p>
      </section>
    </div>
  );
}
