"""Short technique cards. The best matches are placed in the prompt for each turn."""
import re

CARDS = [
    {"id": "panic", "action": "breathing", "keys": "panic racing heart breathe breathing chest shaking dizzy ghabrahat saans घबराहट सांस साँस दिल धड़क",
     "text": "Acute anxiety: short sentences. Name that the surge peaks and passes. Offer paced breathing with a longer exhale, or feet-on-floor grounding. Do not analyse causes until they are calmer. New or severe chest pain or fainting: advise urgent medical care."},
    {"id": "grounding", "action": "grounding", "keys": "flashback unreal numb dissociate memories trauma nightmare spinning overwhelmed",
     "text": "Flashback or detachment: orient to the present (where they are, five things they can see). Never ask for trauma details. Suggest a trauma-trained professional."},
    {"id": "thoughts", "action": "thought_record", "keys": "always never failure worthless stupid hate everyone ruined fault loser should बेकार नाकाम bekaar nakaam",
     "text": "Harsh or absolute thoughts (CBT): first validate the feeling, then ask one Socratic question, such as what they would say to a friend. Never argue with or label the thought as wrong."},
    {"id": "low", "action": "activity", "keys": "empty tired bed energy motivation nothing matters sad hopeless drained udaas उदास थक मन नहीं",
     "text": "Low mood (behavioural activation): action can come before motivation. Agree one tiny, specific activity for today, small enough to feel almost too easy."},
    {"id": "sleep", "action": "breathing", "keys": "sleep insomnia awake night neend नींद",
     "text": "Poor sleep: fixed wake time, leave bed if awake about 20 minutes, move worry to a written list earlier in the evening. Lasting insomnia deserves a doctor's visit."},
    {"id": "grief", "action": "none", "keys": "died death lost funeral grief passed away guzar गुजर गुज़र",
     "text": "Grief: do not fix, reframe or hurry. Invite them to talk about the person. Say that waves of grief are normal."},
    {"id": "conflict", "action": "none", "keys": "fight partner husband wife boyfriend girlfriend parents family marriage shaadi jhagda झगड़ा शादी",
     "text": "Relationship strain: reflect the need under the anger. Help phrase one 'I feel, when, I need' sentence. If there is any sign of violence or control, ask privately about safety and do not suggest couple work."},
    {"id": "stress", "action": "activity", "keys": "exam work deadline boss job pressure stress studies padhai office burnout तनाव परीक्षा",
     "text": "Stress: separate what is in their control from what is not, then choose the next single step."},
    {"id": "addiction", "action": "none", "keys": "alcohol drinking drunk drugs smoking addiction sharab nasha नशा शराब",
     "text": "Substance use (motivational interviewing): no lecturing. Ask what they like about it and what worries them. Warn that stopping heavy alcohol use suddenly can be dangerous and needs medical help."},
]


def retrieve(text: str, limit: int = 2) -> list[dict]:
    low = (text or "").lower()
    words = set(re.findall(r"[a-z']+", low))

    def score(card):
        return sum((k in words) if k.isascii() else (k in low) for k in card["keys"].split())

    ranked = sorted(((score(c), c) for c in CARDS), key=lambda pair: -pair[0])
    return [card for points, card in ranked[:limit] if points]
