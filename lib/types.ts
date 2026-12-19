export type OptionKey = "A" | "B" | "C" | "D";

export type Question = {
  id: number;
  question: string;
  options: Record<OptionKey, string>;
  correctAnswer: OptionKey;
  // Papers this question appeared in (set only for the combined full mock).
  sources?: string[];
};
