export const COURSE_CLASS_OPTIONS = Array.from(
  { length: 12 },
  (_, index) => `Class ${index + 1}`,
);

export const COURSE_BOARD_SUGGESTIONS = [
  "CBSE",
  "CISCE",
  "ICSE",
  "GSEB",
  "NIOS",
  "IB",
  "Cambridge",
  "Maharashtra State Board",
  "Uttar Pradesh Board",
  "Rajasthan Board",
  "West Bengal Board",
  "Madhya Pradesh Board",
  "Bihar Board",
  "Punjab School Education Board",
  "Haryana Board",
  "Karnataka State Board",
  "Tamil Nadu State Board",
  "Kerala State Board",
  "Andhra Pradesh Board",
  "Telangana Board",
  "Odisha Board",
  "Assam Board",
  "Jammu and Kashmir Board",
] as const;

export const COURSE_LANGUAGE_SUGGESTIONS = [
  "English",
  "Gujarati",
  "Hindi",
] as const;

export const COURSE_STREAM_SUGGESTIONS = [
  "Science A Group",
  "Science B Group",
  "Commerce",
  "Arts",
] as const;

export const COURSE_ENTRANCE_PREPARATION_OPTIONS = [
  "JEE",
  "NEET",
  "JEE + NEET",
] as const;

export interface AcademicClassPreset {
  academicClass: string;
  category: string;
  board: string;
  medium: string;
}

export const DEFAULT_ACADEMIC_CLASS_PRESETS: AcademicClassPreset[] = [
  ...Array.from({ length: 6 }, (_, index) =>
    ["Gujarati", "English"].map((medium) => ({
      academicClass: `Class ${index + 1}`,
      category: "",
      board: "",
      medium,
    })),
  ).flat(),
  ...Array.from({ length: 4 }, (_, index) =>
    ["GSEB", "CBSE"].flatMap((board) =>
      ["Gujarati", "English"].map((medium) => ({
        academicClass: `Class ${index + 7}`,
        category: "",
        board,
        medium,
      })),
    ),
  ).flat(),
  ...Array.from({ length: 2 }, (_, index) =>
    COURSE_STREAM_SUGGESTIONS.flatMap((category) =>
      ["Gujarati", "English"].map((medium) => ({
        academicClass: `Class ${index + 11}`,
        category,
        board: "",
        medium,
      })),
    ),
  ).flat(),
];

export function formatAcademicClassName(
  academicClass: string,
  category: string,
  board: string,
  medium: string,
) {
  const mediumLabel = medium.trim();
  return [
    academicClass.trim(),
    category.trim(),
    board.trim(),
    mediumLabel &&
    !/medium$/i.test(mediumLabel)
      ? `${mediumLabel} Medium`
      : mediumLabel,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function buildAcademicClassCode(
  academicClass: string,
  category: string,
  board: string,
  medium: string,
) {
  return [academicClass, category, board, medium]
    .filter(Boolean)
    .join("-")
    .toLocaleUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function validateAcademicClassDetails({
  academicClass,
  category,
  board,
  medium,
}: {
  academicClass: string;
  category: string;
  board: string;
  medium: string;
}) {
  if (!academicClass.trim()) {
    return "Enter a standard or custom class.";
  }
  if (!medium.trim()) {
    return "Enter a medium.";
  }

  const standard = /^class\s+(\d+)$/i.exec(academicClass.trim());
  const standardNumber = standard ? Number(standard[1]) : 0;
  if (standardNumber >= 7 && standardNumber <= 10 && !board.trim()) {
    return "Choose a board for Classes 7–10.";
  }
  if (standardNumber >= 11 && standardNumber <= 12 && !category.trim()) {
    return "Choose a category or group for Classes 11–12.";
  }
  return "";
}

export function formatCourseFeeSchedule(course: {
  monthlyFee?: number;
  yearlyFee?: number;
}) {
  const formatAmount = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  const rates = [
    course.monthlyFee !== undefined
      ? `${formatAmount(course.monthlyFee)} / month`
      : "",
    course.yearlyFee !== undefined
      ? `${formatAmount(course.yearlyFee)} / year`
      : "",
  ].filter(Boolean);

  return rates.length ? rates.join(" · ") : "No fee schedule set";
}
