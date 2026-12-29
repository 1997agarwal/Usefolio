// The five terms a beginner can "decode" on any company.
export type LessonId = "pe" | "debt" | "profit" | "revenue" | "roe";

export interface Lesson {
  id: LessonId;
  title: string;
  hook: string;
  body: string;
}

export const LESSONS: Lesson[] = [
  {
    id: "pe",
    title: "What is P/E?",
    hook: "The price tag on profit",
    body:
      "P/E is the share price divided by the profit the company made per share. It tells you how many rupees people pay for ₹1 of yearly profit. A high number can mean investors expect growth, or that the price is stretched. Never judge it from one number. Look at how it has moved and what the company's rivals look like.",
  },
  {
    id: "debt",
    title: "Debt-to-equity",
    hook: "How much they owe vs. what owners put in",
    body:
      "It compares what the company owes with what its owners put in. Lower usually means less borrowing risk. Banks and lenders always borrow more, so only compare companies in the same industry.",
  },
  {
    id: "profit",
    title: "Profit trend",
    hook: "One good year can be a fluke",
    body:
      "A single year of profit can be a one-off. Look at 3 to 5 years. Steady growth tells a stronger story than one big spike, and a fall needs a reason.",
  },
  {
    id: "revenue",
    title: "Revenue",
    hook: "Everything customers paid, before costs",
    body:
      "Revenue is the money a company takes in from selling its products in a year, before it pays for staff, materials, rent or tax. Profit is what is left after those costs. Read the two side by side: if revenue grows but profit jumps or falls sharply, a one-off item may be behind it. If revenue grows while profit stays flat, costs are eating more of each sale.",
  },
  {
    id: "roe",
    title: "Return on equity (ROE)",
    hook: "Profit made on the owners' money",
    body:
      "Return on equity shows how much yearly profit a company makes for every ₹100 its owners have in the business. An ROE of 15% means about ₹15 of profit for every ₹100. Be careful: a company that borrows heavily, or whose owners' equity is tiny or negative, can show an ROE that looks very high or makes no sense. Read it next to debt-to-equity.",
  },
];

export const LEVELS = [
  { at: 0, name: "Newbie", note: "Open a company and decode a number." },
  { at: 1, name: "Curious", note: "One down. Keep going." },
  { at: 2, name: "Learner", note: "Two terms in. Nice." },
  { at: 3, name: "Money Basics unlocked", note: "You've covered the core three." },
  { at: 4, name: "Digging deeper", note: "Four terms in. One to go." },
  { at: 5, name: "Number Reader", note: "You've decoded all five terms." },
];
