import type { ChildLanguage, StrengthId } from "../types";

export type ChallengeLevel = "younger" | "older";

type Prompt = Record<ChildLanguage, string>;

interface GuidedPrompt {
  strength: StrengthId;
  younger: Prompt;
  older: Prompt;
  followUp: Prompt;
}

export const GUIDED_PROMPTS: GuidedPrompt[] = [
  {
    strength: "cur",
    younger: { en: "The water wheel stopped. What would you look at first?", kn: "ನೀರಿನ ಚಕ್ರ ನಿಂತಿದೆ. ಮೊದಲು ಏನನ್ನು ನೋಡುತ್ತೀಯ?" },
    older: { en: "The water wheel only stops when the flow is strong. What would you investigate first?", kn: "ನೀರಿನ ಹರಿವು ಹೆಚ್ಚಾದಾಗ ಮಾತ್ರ ಚಕ್ರ ನಿಲ್ಲುತ್ತದೆ. ಮೊದಲು ಏನನ್ನು ಪರಿಶೀಲಿಸುತ್ತೀಯ?" },
    followUp: { en: "What else would you look at, and why?", kn: "ಇನ್ನೇನನ್ನು ನೋಡುತ್ತೀಯ? ಏಕೆ?" },
  },
  {
    strength: "pla",
    younger: { en: "Build a bridge for a toy using paper and cups. What would you do first, then next?", kn: "ಕಾಗದ ಮತ್ತು ಕಪ್‌ಗಳಿಂದ ಆಟಿಕೆಗೆ ಸೇತುವೆ ಮಾಡು. ಮೊದಲು ಏನು ಮಾಡುತ್ತೀಯ? ಆಮೇಲೆ ಏನು?" },
    older: { en: "Plan a paper bridge that can hold a full water bottle. How would you build and test it with just two sheets?", kn: "ತುಂಬಿದ ನೀರಿನ ಬಾಟಲಿಯನ್ನು ಹಿಡಿಯುವ ಕಾಗದದ ಸೇತುವೆಯನ್ನು ರೂಪಿಸು. ಎರಡೇ ಹಾಳೆಗಳಿಂದ ಅದನ್ನು ಹೇಗೆ ಕಟ್ಟಿ ಪರೀಕ್ಷಿಸುತ್ತೀಯ?" },
    followUp: { en: "How would you check that your plan worked?", kn: "ನಿನ್ನ ಯೋಜನೆ ಕೆಲಸ ಮಾಡಿತೇ ಎಂದು ಹೇಗೆ ಪರೀಕ್ಷಿಸುತ್ತೀಯ?" },
  },
  {
    strength: "dia",
    younger: { en: "A toy car won't roll. How would you find out what's stopping it?", kn: "ಆಟಿಕೆಯ ಕಾರು ಉರುಳುತ್ತಿಲ್ಲ. ಅದು ಏಕೆ ನಿಂತಿದೆ ಎಂದು ಹೇಗೆ ಕಂಡುಹಿಡಿಯುತ್ತೀಯ?" },
    older: { en: "A cart rolls on a table but stops when loaded. How would you test two possible causes?", kn: "ಗಾಡಿ ಮೇಜಿನ ಮೇಲೆ ಉರುಳುತ್ತದೆ, ಆದರೆ ಭಾರ ಹಾಕಿದಾಗ ನಿಲ್ಲುತ್ತದೆ. ಎರಡು ಸಾಧ್ಯ ಕಾರಣಗಳನ್ನು ಹೇಗೆ ಪರೀಕ್ಷಿಸುತ್ತೀಯ?" },
    followUp: { en: "What clue would help you tell the causes apart?", kn: "ಕಾರಣಗಳನ್ನು ಬೇರ್ಪಡಿಸಲು ಯಾವ ಸುಳಿವು ಸಹಾಯ ಮಾಡುತ್ತದೆ?" },
  },
  {
    strength: "per",
    younger: { en: "Stack some paper cups. If they fall, try a small change. Tell me what you did.", kn: "ಕೆಲವು ಕಾಗದದ ಕಪ್‌ಗಳನ್ನು ಒಂದರ ಮೇಲೊಂದು ಇಡು. ಅವು ಬಿದ್ದರೆ ಸಣ್ಣ ಬದಲಾವಣೆ ಮಾಡು. ನೀನು ಏನು ಮಾಡಿದೆ ಎಂದು ಹೇಳು." },
    older: { en: "Try balancing a few objects. If the first attempt fails, change one part of your setup and try again. Describe what happened.", kn: "ಕೆಲವು ವಸ್ತುಗಳನ್ನು ಸಮತೋಲನದಲ್ಲಿಡಲು ಪ್ರಯತ್ನಿಸು. ಮೊದಲ ಪ್ರಯತ್ನ ವಿಫಲವಾದರೆ ಒಂದು ಅಂಶವನ್ನು ಬದಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸು. ಏನಾಯಿತು ಎಂದು ಹೇಳು." },
    followUp: { en: "What happened on your next try?", kn: "ಮುಂದಿನ ಪ್ರಯತ್ನದಲ್ಲಿ ಏನಾಯಿತು?" },
  },
  {
    strength: "ide",
    younger: { en: "What are two different things you could make from an empty box?", kn: "ಖಾಲಿ ಪೆಟ್ಟಿಗೆಯಿಂದ ಯಾವ ಎರಡು ಬೇರೆ ವಸ್ತುಗಳನ್ನು ಮಾಡಬಹುದು?" },
    older: { en: "Imagine a classroom has six spare cardboard boxes and very little space. Suggest two different ways to reuse them.", kn: "ತರಗತಿಯಲ್ಲಿ ಆರು ಖಾಲಿ ರಟ್ಟಿನ ಪೆಟ್ಟಿಗೆಗಳು ಮತ್ತು ಬಹಳ ಕಡಿಮೆ ಜಾಗವಿದೆ. ಅವನ್ನು ಮರುಬಳಕೆ ಮಾಡಲು ಎರಡು ಬೇರೆ ವಿಧಾನಗಳನ್ನು ಸೂಚಿಸು." },
    followUp: { en: "How is your second idea different from the first?", kn: "ನಿನ್ನ ಎರಡನೇ ಆಲೋಚನೆ ಮೊದಲನೆಯದಕ್ಕಿಂತ ಹೇಗೆ ಭಿನ್ನವಾಗಿದೆ?" },
  },
  {
    strength: "col",
    younger: { en: "During Monsoon Rescue, a teammate hasn't had a turn. How could you include them?", kn: "ಮಳೆ ರಕ್ಷಣೆಯ ಆಟದಲ್ಲಿ ಒಬ್ಬ ಗೆಳೆಯನಿಗೆ ಇನ್ನೂ ಸರದಿ ಸಿಕ್ಕಿಲ್ಲ. ಅವರನ್ನು ಹೇಗೆ ಸೇರಿಸಿಕೊಳ್ಳುತ್ತೀಯ?" },
    older: { en: "Two teammates want to lead a rescue plan and a third has gone quiet. What would you say or do to involve all three?", kn: "ರಕ್ಷಣಾ ಯೋಜನೆಯನ್ನು ಇಬ್ಬರು ಮುನ್ನಡೆಸಲು ಬಯಸುತ್ತಾರೆ, ಮೂರನೆಯವರು ಸುಮ್ಮನಿದ್ದಾರೆ. ಮೂವರನ್ನೂ ಸೇರಿಸಿಕೊಳ್ಳಲು ನೀನು ಏನು ಹೇಳುತ್ತೀಯ ಅಥವಾ ಮಾಡುತ್ತೀಯ?" },
    followUp: { en: "Show me the first thing you would say to your team.", kn: "ನಿನ್ನ ತಂಡಕ್ಕೆ ಮೊದಲು ಏನು ಹೇಳುತ್ತೀಯ ಎಂಬುದನ್ನು ತೋರಿಸು." },
  },
  {
    strength: "com",
    younger: { en: "Talk me through how to fold a paper boat or make something you know.", kn: "ಕಾಗದದ ದೋಣಿ ಮಡಚುವುದು ಅಥವಾ ನಿನಗೆ ಗೊತ್ತಿರುವುದನ್ನು ಮಾಡುವುದು ಹೇಗೆ ಎಂದು ಹೇಳು." },
    older: { en: "Teach me a technique you know in three steps. Include a detail that would help a beginner.", kn: "ನಿನಗೆ ಗೊತ್ತಿರುವ ಒಂದು ವಿಧಾನವನ್ನು ಮೂರು ಹಂತಗಳಲ್ಲಿ ಕಲಿಸು. ಹೊಸಬರಿಗೆ ಸಹಾಯಕವಾಗುವ ಒಂದು ವಿವರ ಸೇರಿಸು." },
    followUp: { en: "How would you explain the tricky step another way?", kn: "ಕಷ್ಟವಾದ ಹಂತವನ್ನು ಇನ್ನೊಂದು ರೀತಿಯಲ್ಲಿ ಹೇಗೆ ವಿವರಿಸುತ್ತೀಯ?" },
  },
  {
    strength: "ada",
    younger: { en: "Your rescue route is blocked by water. How could you change your plan?", kn: "ನಿನ್ನ ರಕ್ಷಣಾ ದಾರಿ ನೀರಿನಿಂದ ಮುಚ್ಚಿದೆ. ನಿನ್ನ ಯೋಜನೆಯನ್ನು ಹೇಗೆ ಬದಲಿಸುತ್ತೀಯ?" },
    older: { en: "Your rescue team's route is blocked and its supplies are split between two groups. How would you revise the plan?", kn: "ರಕ್ಷಣಾ ತಂಡದ ದಾರಿ ಮುಚ್ಚಿದೆ ಮತ್ತು ಸಾಮಗ್ರಿಗಳು ಎರಡು ಗುಂಪುಗಳಲ್ಲಿ ಹಂಚಿವೆ. ಯೋಜನೆಯನ್ನು ಹೇಗೆ ಬದಲಿಸುತ್ತೀಯ?" },
    followUp: { en: "What would you keep from your first plan, and what would you change?", kn: "ಮೊದಲ ಯೋಜನೆಯಲ್ಲಿ ಏನನ್ನು ಉಳಿಸುತ್ತೀಯ ಮತ್ತು ಏನನ್ನು ಬದಲಿಸುತ್ತೀಯ?" },
  },
];
