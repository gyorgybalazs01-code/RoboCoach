export type Job = {
  id: string;
  title: { hu: string; en: string };
  agency: string;
  pay: string;
  type: { hu: string; en: string };
  area: string;
  postedDaysAgo: number;
  url: string;
};

export const JOBS: Job[] = [
  {
    id: "1",
    title: { hu: "Raktári dolgozó", en: "Warehouse Operative" },
    agency: "Swift Temps",
    pay: "£12.40 / hr",
    type: { hu: "Műszakos, teljes munkaidő", en: "Shift, full-time" },
    area: "Redditch, Washford",
    postedDaysAgo: 1,
    url: "https://www.swifttemps.co.uk/",
  },
  {
    id: "2",
    title: { hu: "Targoncavezető (Reach)", en: "Reach Forklift Driver" },
    agency: "Pertemps",
    pay: "£14.10 / hr",
    type: { hu: "Heti fizetés, hosszú távú", en: "Weekly pay, long term" },
    area: "Redditch, Park Farm",
    postedDaysAgo: 2,
    url: "https://www.pertemps.co.uk/",
  },
  {
    id: "3",
    title: { hu: "CNC gépkezelő", en: "CNC Machine Operator" },
    agency: "Gi Group",
    pay: "£13.80 / hr",
    type: { hu: "Éjszakai műszak", en: "Night shift" },
    area: "Redditch, Moons Moat",
    postedDaysAgo: 3,
    url: "https://www.gigroup.co.uk/",
  },
  {
    id: "4",
    title: { hu: "Ápolói asszisztens", en: "Care Assistant" },
    agency: "Indeed",
    pay: "£12.00–13.50 / hr",
    type: { hu: "Részmunkaidős, hétvégék", en: "Part-time, weekends" },
    area: "Redditch központ",
    postedDaysAgo: 1,
    url: "https://uk.indeed.com/q-redditch-jobs.html",
  },
  {
    id: "5",
    title: { hu: "Élelmiszer-csomagoló", en: "Food Production Packer" },
    agency: "Meridian Business Support",
    pay: "£11.80 / hr",
    type: { hu: "Hajnali kezdés", en: "Early start" },
    area: "Bromsgrove (15 perc Redditchtől)",
    postedDaysAgo: 4,
    url: "https://www.meridianbs.co.uk/",
  },
  {
    id: "6",
    title: { hu: "Kiskereskedelmi eladó", en: "Retail Sales Assistant" },
    agency: "Reed",
    pay: "£11.50 / hr",
    type: { hu: "Heti 32 óra", en: "32 hours / week" },
    area: "Kingfisher Shopping Centre",
    postedDaysAgo: 2,
    url: "https://www.reed.co.uk/jobs/in-redditch",
  },
];
