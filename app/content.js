// Everything you would want to edit lives here.

export const site = {
  url: "https://joelim13portfolio.netlify.app",
  name: "Ean Han Lim",
  role: "Senior Full Stack Developer",
  email: "joecounterzero@hotmail.com",
  description:
    "Ean Han Lim is a senior full stack developer in Kuala Lumpur, building AI agent, web and onchain products from SDK to interface.",
  socials: [
    ["GitHub", "https://github.com/JoeLim13"],
    ["LinkedIn", "https://www.linkedin.com/in/ean-han-lim-61a8b6180/"],
  ],
};

export const about = {
  headline:
    "I'm a senior full stack developer building the commerce layer for AI agents. I work across SDKs, backends and interfaces, and bring a mechanical engineer's habits to how products are designed, tested and shipped.",
  focus: [
    "I take products from protocol to pixel. At Virtuals Protocol I built the Agent Commerce Protocol end to end, so that autonomous agents can find services, agree on jobs and settle payments onchain.",
    "I also lead the frontend at Mednefits, and built Lumi News across web, admin and mobile. The same care goes into performance, reliability and the parts nobody sees.",
  ],
  // Project figures come from public pages, checked in December 2026:
  // app.virtuals.io/acp, Virtuals' PR Newswire release (12 Feb 2026), eips.ethereum.org, Google Play, mednefits.com
  recognitions: [
    ["ACP, jobs on the network", "2.55M"],
    ["ACP, proposed Ethereum standard", "ERC-8183"],
    ["Virtuals, agents in the network", "18,000+"],
    ["Lumi News, app stores", "Top 3"],
    ["Lumi News, Google Play downloads", "500K+"],
    ["Mednefits, companies served", "1,000+"],
    ["IMechE UAS Challenge", "7th"],
    ["MEng Mechanical Engineering", "First Class"],
    ["Languages spoken", "x3"],
  ],
};

// image: full-screen background, public/media/<slug>.webp (free Unsplash photos), with a portrait crop for phones in <slug>-small.webp.
// shots: the thumbnail strip, public/media/shots/<slug>-1.webp and so on.
const project = (slug, name, role, year, company, shots, url) => ({
  slug,
  name,
  role,
  year,
  company,
  url,
  image: `/media/${slug}.webp`,
  imageSmall: `/media/${slug}-small.webp`,
  shots: Array.from({ length: shots }, (_, i) => `/media/shots/${slug}-${i + 1}.webp`),
});

export const projects = [
  project("virtuals", "Virtuals", "Agent Commerce Protocol (ACP), agent tokenization", "2025", "Virtuals Protocol", 6, "https://app.virtuals.io/acp"),
  project("mednefits", "Mednefits", "Frontend lead, benefits portal", "2024", "Mednefits", 5, "https://www.mednefits.com"),
  project("lumi", "Lumi News", "Full stack, web, admin and mobile app", "2022", "Lumi News Malaysia", 5, "https://apps.apple.com/my/app/lumi-news-fast-easy-to-use/id1569349004"),
  project("accenture", "Accenture", "Frontend, commercial site and tools", "2021", "Collabera / Accenture", 4, "https://www.accenture.com/my-en"),
];

export const services = ["AI Agents", "Front End", "Back End", "Web3", "Cloud"];

export const profile = {
  headline:
    "One engineer with two backgrounds. I bring mechanical engineering and software thinking into every project, from the first sketch to production.",
  lines: ["Ean Han Lim", "Senior Full Stack Developer", "AI agents, web & onchain systems", "Kuala Lumpur, Malaysia"],
};
