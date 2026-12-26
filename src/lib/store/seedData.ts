import { seedPasswordHash } from "@/lib/auth/password";
import { computeCompatibilityBreakdown } from "@/lib/matching/scoring";
import { answersToVector, defaultAnswers } from "@/lib/quiz/questions";
import type {
  AppNotification,
  BlockRecord,
  Chat,
  DateBooking,
  Drop,
  GroupTable,
  Intent,
  Match,
  Message,
  Payment,
  PostDateFeedback,
  Profile,
  ProfileLifestyle,
  QuizResponse,
  SafetyReport,
  StoreSnapshot,
  TableBooking,
  TableReconnectVote,
  UserConsent,
  Venue,
  VerificationMethod,
} from "@/types/domain";

function makeHash(seed: string): string {
  let h = 2166136261;
  let out = "";
  for (let round = 0; round < 8; round++) {
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i) + round * 31;
      h = Math.imul(h, 16777619);
    }
    out += (h >>> 0).toString(16).padStart(8, "0");
  }
  return out;
}

function isoHoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

export const DEMO_ACCOUNT_IDS = {
  ananya: "demo-ananya",
  rohan: "demo-rohan",
  admin: "demo-admin",
} as const;

export const SEED_EMAILS = {
  ananya: "ananya@commontable.in",
  rohan: "rohan@commontable.in",
  meera: "meera@commontable.in",
  vikram: "vikram@commontable.in",
  admin: "admin@commontable.in",
} as const;

export function buildSlotOptions(): Array<{ iso: string; label: string; day: string }> {
  const base = new Date();
  const makeSlot = (
    daysAhead: number,
    hourIST: number,
    minuteIST: number,
    dayLabel: string,
    timeLabel: string
  ) => {
    const d = new Date(base);
    d.setUTCDate(d.getUTCDate() + daysAhead);
    const utcMinutes = hourIST * 60 + minuteIST - 330;
    d.setUTCHours(Math.floor(utcMinutes / 60), ((utcMinutes % 60) + 60) % 60, 0, 0);
    return {
      iso: d.toISOString(),
      day: dayLabel,
      label: `${dayLabel} · ${timeLabel}`,
    };
  };

  return [
    makeSlot(2, 11, 0, "Sat", "11:00 AM"),
    makeSlot(2, 16, 30, "Sat", "4:30 PM"),
    makeSlot(2, 19, 0, "Sat", "7:00 PM"),
    makeSlot(3, 10, 30, "Sun", "10:30 AM"),
    makeSlot(3, 16, 0, "Sun", "4:00 PM"),
    makeSlot(5, 19, 30, "Tue", "7:30 PM"),
  ];
}

const DEFAULT_INTERESTS = [
  ["Specialty Coffee", "Running", "Books", "Indie Cinema"],
  ["Pottery", "Sourdough", "Badminton", "Board Games"],
  ["Hiking", "Vinyl", "Photography", "Filter Kaapi"],
  ["Cooking", "Podcasts", "Cycling", "Museums"],
];

function makeLifestyle(idx: number, gender: "woman" | "man", hometown: string): ProfileLifestyle {
  return {
    height: gender === "woman" ? ["5'3\"", "5'4\"", "5'5\"", "5'6\""][idx % 4] : ["5'8\"", "5'9\"", "5'10\"", "5'11\""][idx % 4],
    languages: [["English", "Hindi"], ["English", "Kannada", "Hindi"], ["English", "Tamil"], ["English", "Malayalam", "Hindi"]][idx % 4],
    drinking: ["Social", "Rarely", "Never", "Social"][idx % 4],
    smoking: "Never",
    diet: ["Vegetarian", "Omnivore", "Eggetarian", "Vegetarian"][idx % 4],
    hometown,
    work_mode: (["Hybrid", "On-site", "Hybrid", "Remote"] as const)[idx % 4],
    interests: DEFAULT_INTERESTS[idx % DEFAULT_INTERESTS.length],
  };
}

function avatarGalleryUrls(
  id: string,
  gender: "woman" | "man" | "non_binary",
  neighbourhood: string,
  variant: number
): string[] {
  const h = encodeURIComponent(neighbourhood);
  return [
    `/api/avatar/${id}/0?g=${gender}&h=${h}&v=${variant}`,
    `/api/avatar/${id}/1?g=${gender}&h=${h}&v=${variant}`,
    `/api/avatar/${id}/2?g=${gender}&h=${h}&v=${variant}`,
  ];
}

export function createSeedSnapshot(): StoreSnapshot {
  const now = new Date().toISOString();
  const slotOptions = buildSlotOptions();
  const memberPwHash = seedPasswordHash("Coffee@2026", "members-v2");
  const adminPwHash = seedPasswordHash("Admin@2026", "admin-v2");

  const venues: Venue[] = [
    {
      id: "venue-third-wave-ind",
      name: "Third Wave Coffee — 12th Main",
      neighbourhood: "Indiranagar",
      city: "Bengaluru",
      address: "12th Main Rd, HAL 2nd Stage, Indiranagar",
      vibe_tags: ["Quiet corners", "Specialty coffee", "Daylight"],
      date_pass_perk: "₹100 bill credit + reserved 2-top corner",
      maps_url: "https://maps.google.com/?q=Third+Wave+Coffee+Indiranagar+Bengaluru",
      accent_color: "#C85A32",
      is_active: true,
    },
    {
      id: "venue-araku-ind",
      name: "Araku Coffee",
      neighbourhood: "Indiranagar",
      city: "Bengaluru",
      address: "12th Main Rd, Indiranagar, Bengaluru",
      vibe_tags: ["Design-forward", "Slow pour-over", "Calm"],
      date_pass_perk: "₹100 bill credit + tasting note card",
      maps_url: "https://maps.google.com/?q=Araku+Coffee+Indiranagar+Bengaluru",
      accent_color: "#275840",
      is_active: true,
    },
    {
      id: "venue-blue-tokai-kora",
      name: "Blue Tokai Coffee Roasters",
      neighbourhood: "Koramangala",
      city: "Bengaluru",
      address: "1st A Cross, 5th Block, Koramangala",
      vibe_tags: ["Warm lighting", "Great pastries", "Talkable volume"],
      date_pass_perk: "₹100 bill credit + priority seating",
      maps_url: "https://maps.google.com/?q=Blue+Tokai+Koramangala+Bengaluru",
      accent_color: "#8A5A44",
      is_active: true,
    },
    {
      id: "venue-paper-pie-hsr",
      name: "Paper & Pie",
      neighbourhood: "HSR Layout",
      city: "Bengaluru",
      address: "27th Main Rd, Sector 1, HSR Layout",
      vibe_tags: ["Airy", "Bookish", "Weekend brunch"],
      date_pass_perk: "₹100 bill credit + cold brew upgrade",
      maps_url: "https://maps.google.com/?q=Paper+and+Pie+HSR+Layout+Bengaluru",
      accent_color: "#4A5D6E",
      is_active: true,
    },
    {
      id: "venue-matteo-church",
      name: "Matteo Coffea",
      neighbourhood: "Church Street",
      city: "Bengaluru",
      address: "Church St, Shanthala Nagar, Bengaluru",
      vibe_tags: ["Walkable", "Near Blossom Books", "Classic"],
      date_pass_perk: "₹100 bill credit + window booth",
      maps_url: "https://maps.google.com/?q=Matteo+Coffea+Church+Street+Bengaluru",
      accent_color: "#7A4E6D",
      is_active: true,
    },
    {
      id: "venue-subko-ind",
      name: "Subko Specialty Coffee",
      neighbourhood: "Indiranagar",
      city: "Bengaluru",
      address: "100 Feet Rd, Indiranagar, Bengaluru",
      vibe_tags: ["Artisan cacao", "Courtyard", "Evening vibe"],
      date_pass_perk: "₹100 bill credit + cacao sample pairing",
      maps_url: "https://maps.google.com/?q=Subko+Indiranagar+Bengaluru",
      accent_color: "#9C6B30",
      is_active: true,
    },
    {
      id: "venue-maverick-ulsoor",
      name: "Maverick & Farmer",
      neighbourhood: "Ulsoor",
      city: "Bengaluru",
      address: "Gangadhar Chetty Rd, Ulsoor",
      vibe_tags: ["Lake walk nearby", "Open-air", "Friendly"],
      date_pass_perk: "₹100 bill credit + group table reservation",
      maps_url: "https://maps.google.com/?q=Maverick+and+Farmer+Ulsoor+Bengaluru",
      accent_color: "#275840",
      is_active: true,
    },
    {
      id: "venue-humblebean-wf",
      name: "HumbleBean Coffee",
      neighbourhood: "Whitefield",
      city: "Bengaluru",
      address: "ITPL Main Rd, Brookefield, Whitefield",
      vibe_tags: ["Cozy", "Quiet work-to-date", "Easy parking"],
      date_pass_perk: "₹100 bill credit + reserved sofa nook",
      maps_url: "https://maps.google.com/?q=HumbleBean+Whitefield+Bengaluru",
      accent_color: "#C85A32",
      is_active: true,
    },
  ];

  const womenSeed: Array<{
    id: string;
    email?: string;
    name: string;
    age: number;
    hood: string;
    hometown: string;
    role: string;
    company: string;
    intent: Intent;
    method: VerificationMethod;
    bio: string;
    prompts: Array<{ question: string; answer: string }>;
    score: number;
    ansVariant: number;
    voiceTranscript?: string;
  }> = [
    {
      id: DEMO_ACCOUNT_IDS.ananya,
      email: SEED_EMAILS.ananya,
      name: "Ananya Sharma",
      age: 25,
      hood: "Indiranagar",
      hometown: "Jaipur",
      role: "Product Analyst",
      company: "Fintech Startup",
      intent: "serious",
      method: "elitmus_id",
      bio: "Moved to Bengaluru from Jaipur two years ago. Big on Sunday filter coffee, half-marathons at Cubbon Park, and skipping endless small talk.",
      prompts: [
        {
          question: "A green flag I actually notice",
          answer: "You pick a café where we can hear each other talk and show up on time.",
        },
        {
          question: "My ideal Sunday morning",
          answer: "An easy 5K around Cubbon Park followed by hot idli and filter coffee.",
        },
      ],
      score: 96,
      ansVariant: 0,
      voiceTranscript: "I'm a big believer in meeting over a quick Saturday pour-over rather than texting for three weeks. Also fiercely loyal to Indiranagar tree-lined streets.",
    },
    {
      id: "u-w-02",
      email: SEED_EMAILS.meera,
      name: "Meera Nair",
      age: 26,
      hood: "Koramangala",
      hometown: "Kochi",
      role: "UX Designer",
      company: "SaaS Product Co",
      intent: "serious",
      method: "work_email",
      bio: "Sketchbooks, pottery on Saturdays, and strong opinions about good masala dosa.",
      prompts: [
        {
          question: "My ideal first date",
          answer: "Afternoon pour-over, then browsing Blossom Book House without checking phones.",
        },
      ],
      score: 95,
      ansVariant: 0,
      voiceTranscript: "Trying to collect one great bookstore recommendation from every person I meet in Bengaluru.",
    },
    {
      id: "u-w-03",
      name: "Kavya Reddy",
      age: 24,
      hood: "HSR Layout",
      hometown: "Hyderabad",
      role: "Software Engineer",
      company: "Payments Platform",
      intent: "serious",
      method: "elitmus_id",
      bio: "Hyderabad → BLR. Runner, amateur sourdough baker, and tired of swipe loops.",
      prompts: [
        { question: "We'll get along if", answer: "You'd rather do a Saturday 5K + breakfast than reply 'hey' for three weeks." },
      ],
      score: 92,
      ansVariant: 0,
    },
    {
      id: "u-w-04",
      name: "Divya Iyer",
      age: 27,
      hood: "Whitefield",
      hometown: "Chennai",
      role: "Data Scientist",
      company: "HealthTech",
      intent: "serious",
      method: "elitmus_id",
      bio: "Calm energy, board game nights, and planning a slow trip to Coorg.",
      prompts: [
        { question: "Simple Sunday ritual", answer: "Long walk, homemade rasam rice, and a good history podcast." },
      ],
      score: 94,
      ansVariant: 1,
    },
    {
      id: "u-w-05",
      name: "Sneha Joshi",
      age: 25,
      hood: "Indiranagar",
      hometown: "Pune",
      role: "Frontend Engineer",
      company: "Developer Tools",
      intent: "open",
      method: "digilocker",
      bio: "Pune girl learning Kannada one auto ride at a time. Love indie gigs and cold brew.",
      prompts: [
        { question: "Best way to ask me out", answer: "Pick a time, pick a spot, and tell me why you liked my answer." },
      ],
      score: 90,
      ansVariant: 1,
    },
    {
      id: "u-w-06",
      name: "Riya Verma",
      age: 24,
      hood: "Koramangala",
      hometown: "Chandigarh",
      role: "Backend Developer",
      company: "B2B SaaS",
      intent: "serious",
      method: "elitmus_id",
      bio: "Here for genuine warmth, good humour, and building a real life in Bengaluru.",
      prompts: [
        { question: "I'm oddly proud of", answer: "Keeping 9 houseplants alive through two Bengaluru summers." },
      ],
      score: 93,
      ansVariant: 0,
    },
    {
      id: "u-w-07",
      name: "Pooja Menon",
      age: 26,
      hood: "Church Street",
      hometown: "Mumbai",
      role: "Brand Strategist",
      company: "D2C Consumer Brand",
      intent: "open",
      method: "work_email",
      bio: "Art galleries, theatre weekends, and quiet conversations over hot chocolate.",
      prompts: [
        { question: "Don't match if", answer: "You want to text endlessly for a month before grabbing one coffee." },
      ],
      score: 89,
      ansVariant: 1,
    },
    {
      id: "u-w-08",
      name: "Neha Deshmukh",
      age: 25,
      hood: "HSR Layout",
      hometown: "Nagpur",
      role: "ML Engineer",
      company: "AI Startup",
      intent: "serious",
      method: "elitmus_id",
      bio: "Badminton twice a week, sci-fi novels, and weekend treks around Skandagiri.",
      prompts: [
        { question: "My love language", answer: "Sending me a café spot because you remembered I like pistachio croissants." },
      ],
      score: 95,
      ansVariant: 0,
    },
    {
      id: "u-w-09",
      name: "Shreya Gupta",
      age: 23,
      hood: "Whitefield",
      hometown: "Indore",
      role: "Cloud Engineer",
      company: "Enterprise IT",
      intent: "friends_first",
      method: "elitmus_id",
      bio: "Just relocated! Looking to meet kind people for weekend brunches and treks first.",
      prompts: [
        { question: "New in town confession", answer: "Still figuring out which Darshini has the best idli near Brookefield." },
      ],
      score: 91,
      ansVariant: 2,
    },
    {
      id: "u-w-10",
      name: "Aishwarya Rao",
      age: 27,
      hood: "Jayanagar",
      hometown: "Bengaluru",
      role: "Product Manager",
      company: "EdTech",
      intent: "serious",
      method: "work_email",
      bio: "Old Bengaluru at heart. Carnatic vinyls, filter kaapi, and zero drama.",
      prompts: [
        { question: "Green flag", answer: "You have close friends you've kept for years and treat service staff kindly." },
      ],
      score: 97,
      ansVariant: 0,
    },
    {
      id: "u-w-11",
      name: "Tanvi Kulkarni",
      age: 24,
      hood: "Indiranagar",
      hometown: "Pune",
      role: "Security Analyst",
      company: "Cybersecurity Co",
      intent: "open",
      method: "elitmus_id",
      bio: "Mystery podcasts, cycling around Ulsoor Lake, and trying every ramen spot.",
      prompts: [
        { question: "A perfect Saturday", answer: "Morning cycle, afternoon nap, evening ramen with someone funny." },
      ],
      score: 88,
      ansVariant: 1,
    },
    {
      id: "u-w-12",
      name: "Nandini Bose",
      age: 26,
      hood: "Koramangala",
      hometown: "Kolkata",
      role: "Researcher",
      company: "Policy Think Tank",
      intent: "serious",
      method: "digilocker",
      bio: "Kolkata → BLR. Lover of literary fiction, slow dinners, and thoughtful debates.",
      prompts: [
        { question: "Let's debate", answer: "Whether Bangalore weather actually beats monsoon afternoons in Kolkata." },
      ],
      score: 94,
      ansVariant: 0,
    },
    {
      id: "u-w-13",
      name: "Ishita Malhotra",
      age: 25,
      hood: "HSR Layout",
      hometown: "Delhi",
      role: "Full-Stack Engineer",
      company: "Logistics Tech",
      intent: "serious",
      method: "elitmus_id",
      bio: "Gym mornings, calm evenings, and big fan of intentional dating.",
      prompts: [
        { question: "Two truths and a lie", answer: "Met Rahul Dravid at a café, ran a 10K, can cook butter chicken from scratch." },
      ],
      score: 91,
      ansVariant: 0,
    },
    {
      id: "u-w-14",
      name: "Kritika Singh",
      age: 23,
      hood: "Ulsoor",
      hometown: "Lucknow",
      role: "Business Analyst",
      company: "Consulting",
      intent: "friends_first",
      method: "elitmus_id",
      bio: "Here for Group Tables, Sunday runs, and finding my Bengaluru tribe.",
      prompts: [
        { question: "Bring me", answer: "Your best book recommendation and a quirky trivia fact." },
      ],
      score: 87,
      ansVariant: 2,
    },
    {
      id: "u-w-15",
      name: "Aditi Joshi",
      age: 28,
      hood: "Jayanagar",
      hometown: "Mysuru",
      role: "Engineering Lead",
      company: "FinTech",
      intent: "serious",
      method: "work_email",
      bio: "Warm, grounded, and done with endless swiping. Tell me your favourite hill station.",
      prompts: [
        { question: "What I value most", answer: "Emotional consistency and someone who laughs at their own jokes." },
      ],
      score: 96,
      ansVariant: 0,
    },
    {
      id: "u-w-16",
      name: "Sakshi Tiwari",
      age: 24,
      hood: "Whitefield",
      hometown: "Lucknow",
      role: "QA Automation Lead",
      company: "Global SaaS",
      intent: "open",
      method: "elitmus_id",
      bio: "Lucknow → BLR. Tea lover, Bollywood quiz champ, and weekend road-tripper.",
      prompts: [
        { question: "First date rule", answer: "Coffee at 4 PM so neither of us has to pretend we love loud clubs." },
      ],
      score: 90,
      ansVariant: 1,
    },
    {
      id: "u-w-17",
      name: "Bhavna Pillai",
      age: 26,
      hood: "Indiranagar",
      hometown: "Kochi",
      role: "Design Researcher",
      company: "Consumer App",
      intent: "serious",
      method: "work_email",
      bio: "People-watcher, ceramicist, and endlessly curious about how cities shape us.",
      prompts: [
        { question: "Ask me about", answer: "The tiny café in Kochi I still compare every coffee against." },
      ],
      score: 92,
      ansVariant: 0,
    },
    {
      id: "u-w-18",
      name: "Prerna Bansal",
      age: 25,
      hood: "Koramangala",
      hometown: "Jaipur",
      role: "Finance Associate",
      company: "VC Firm",
      intent: "open",
      method: "digilocker",
      bio: "Equal parts spreadsheet nerd and spontaneous weekend trekker.",
      prompts: [
        { question: "A surprising fact", answer: "I prefer morning Group Tables over Friday night rooftop bars." },
      ],
      score: 89,
      ansVariant: 1,
    },
  ];

  const menSeed: Array<{
    id: string;
    email?: string;
    name: string;
    age: number;
    hood: string;
    hometown: string;
    role: string;
    company: string;
    intent: Intent;
    method: VerificationMethod;
    bio: string;
    prompts: Array<{ question: string; answer: string }>;
    score: number;
    ansVariant: number;
    voiceTranscript?: string;
  }> = [
    {
      id: DEMO_ACCOUNT_IDS.rohan,
      email: SEED_EMAILS.rohan,
      name: "Rohan Kulkarni",
      age: 26,
      hood: "Koramangala",
      hometown: "Pune",
      role: "Software Engineer",
      company: "Developer Infra",
      intent: "serious",
      method: "elitmus_id",
      bio: "Pune → BLR. Saturday Cubbon Park runner, specialty coffee nerd, and big believer in meeting in person before overthinking text tone.",
      prompts: [
        {
          question: "My ideal first date",
          answer: "Filter coffee or a quiet pour-over in Indiranagar, then a walk if the conversation flows.",
        },
        {
          question: "We'll get along if",
          answer: "You enjoy honest conversations, easy silences, and discovering neighbourhood cafés.",
        },
      ],
      score: 94,
      ansVariant: 0,
      voiceTranscript: "I'm usually out for an early Saturday loop at Cubbon Park and spend the rest of the morning pretending I'm a coffee roaster. Excited to meet someone offline.",
    },
    {
      id: "u-m-02",
      email: SEED_EMAILS.vikram,
      name: "Vikram Menon",
      age: 27,
      hood: "Indiranagar",
      hometown: "Kozhikode",
      role: "Product Manager",
      company: "B2B Fintech",
      intent: "serious",
      method: "work_email",
      bio: "Built my weekend around badminton, indie films, and slow cooking pasta from scratch.",
      prompts: [
        {
          question: "Green flag",
          answer: "When someone says what they mean kindly instead of ghosting.",
        },
        {
          question: "My Sunday ritual",
          answer: "Farmer's market run, slow espresso, and cooking lunch while listening to jazz.",
        },
      ],
      score: 95,
      ansVariant: 0,
      voiceTranscript: "Life's too short for dry 'hey what's up' loops. Tell me your favourite rainy-day comfort dish and let's grab coffee near 12th Main.",
    },
    {
      id: "u-m-03",
      name: "Arjun Shetty",
      age: 26,
      hood: "HSR Layout",
      hometown: "Mangaluru",
      role: "ML Engineer",
      company: "Analytics Startup",
      intent: "serious",
      method: "elitmus_id",
      bio: "Mangalore roots, Bengaluru life. Cycling, history books, and great coastal food.",
      prompts: [
        { question: "We'll get along if", answer: "You like long walks where silence feels comfortable too." },
      ],
      score: 92,
      ansVariant: 0,
    },
    {
      id: "u-m-04",
      name: "Siddharth Rao",
      age: 25,
      hood: "Whitefield",
      hometown: "Hyderabad",
      role: "Systems Engineer",
      company: "Cloud Platform",
      intent: "open",
      method: "elitmus_id",
      bio: "Quietly competitive at board games, obsessed with good cinema and cold brew.",
      prompts: [
        { question: "My Sunday ritual", answer: "Podcast + making breakfast + zero Slack notifications." },
      ],
      score: 88,
      ansVariant: 1,
    },
    {
      id: "u-m-05",
      name: "Aditya Joshi",
      age: 28,
      hood: "Indiranagar",
      hometown: "Pune",
      role: "Staff Designer",
      company: "HealthTech",
      intent: "serious",
      method: "work_email",
      bio: "Architecture nerd who loves exploring old neighbourhoods and small jazz rooms.",
      prompts: [
        { question: "Ask me about", answer: "The coffee map of Indiranagar I maintain with way too much seriousness." },
      ],
      score: 93,
      ansVariant: 0,
    },
    {
      id: "u-m-06",
      name: "Karthik Iyer",
      age: 25,
      hood: "Koramangala",
      hometown: "Chennai",
      role: "Data Engineer",
      company: "E-Commerce",
      intent: "serious",
      method: "elitmus_id",
      bio: "Chennai → BLR. Guitar beginner, distance runner, and looking for a real partnership.",
      prompts: [
        { question: "Best compliment I got", answer: "That I'm genuinely easy to talk to and remember tiny details." },
      ],
      score: 91,
      ansVariant: 0,
    },
    {
      id: "u-m-07",
      name: "Nikhil Verma",
      age: 24,
      hood: "HSR Layout",
      hometown: "Jaipur",
      role: "Backend Engineer",
      company: "Mobility Startup",
      intent: "friends_first",
      method: "elitmus_id",
      bio: "New to Bengaluru! Looking to join Group Tables, trekking groups and great coffee chats.",
      prompts: [
        { question: "New in city", answer: "Open to recs for the best weekend trek under 2 hours away." },
      ],
      score: 89,
      ansVariant: 2,
    },
    {
      id: "u-m-08",
      name: "Pranav Deshmukh",
      age: 27,
      hood: "Jayanagar",
      hometown: "Mumbai",
      role: "Solutions Architect",
      company: "Enterprise Cloud",
      intent: "serious",
      method: "digilocker",
      bio: "South BLR loyalist. Morning runs at Lalbagh, cooking Marathi comfort food, good banter.",
      prompts: [
        { question: "Intentional dating means", answer: "Giving one person real attention instead of juggling 15 dry chats." },
      ],
      score: 96,
      ansVariant: 0,
      voiceTranscript: "Always happiest on a quiet Saturday morning walk around Lalbagh followed by a proper filter coffee.",
    },
    {
      id: "u-m-09",
      name: "Rahul Agarwal",
      age: 26,
      hood: "Whitefield",
      hometown: "Kolkata",
      role: "DevOps Engineer",
      company: "SaaS Co",
      intent: "open",
      method: "elitmus_id",
      bio: "Photographer on weekends, hopeless romantic disguised as an engineer.",
      prompts: [
        { question: "A perfect Saturday", answer: "Golden hour photo walk + hot South Indian filter coffee." },
      ],
      score: 87,
      ansVariant: 1,
    },
    {
      id: "u-m-10",
      name: "Devansh Kapoor",
      age: 25,
      hood: "Church Street",
      hometown: "Delhi",
      role: "Strategy Analyst",
      company: "Consumer Brand",
      intent: "open",
      method: "work_email",
      bio: "Delhi → BLR. Theatre nerd, avid reader, and actually enjoys replying in full sentences.",
      prompts: [
        { question: "Unpopular opinion", answer: "Bookstore dates beat rooftop bars every single time." },
      ],
      score: 90,
      ansVariant: 1,
    },
    {
      id: "u-m-11",
      name: "Varun Nair",
      age: 27,
      hood: "Indiranagar",
      hometown: "Thrissur",
      role: "Android Engineer",
      company: "Audio Tech",
      intent: "serious",
      method: "elitmus_id",
      bio: "Vinyl records, coastal Kerala food, and calm weekday evenings.",
      prompts: [
        { question: "You should message me if", answer: "You appreciate quiet confidence and a well-made playlist." },
      ],
      score: 93,
      ansVariant: 0,
    },
    {
      id: "u-m-12",
      name: "Harshvardhan Singh",
      age: 26,
      hood: "Koramangala",
      hometown: "Jaipur",
      role: "Frontend Lead",
      company: "Payments Tech",
      intent: "serious",
      method: "elitmus_id",
      bio: "Jaipur → BLR. Half-marathons, chai debates, and planning trips to Himachal.",
      prompts: [
        { question: "My green flag", answer: "Always confirms a day before and never leaves you guessing." },
      ],
      score: 95,
      ansVariant: 0,
    },
    {
      id: "u-m-13",
      name: "Akash Pandey",
      age: 24,
      hood: "Ulsoor",
      hometown: "Varanasi",
      role: "Data Analyst",
      company: "Health Analytics",
      intent: "friends_first",
      method: "elitmus_id",
      bio: "Just moved to Ulsoor. Football, trivia nights, and finding good weekday lunch buddies.",
      prompts: [
        { question: "Always up for", answer: "A morning run around Ulsoor Lake or a board game night." },
      ],
      score: 86,
      ansVariant: 2,
    },
    {
      id: "u-m-14",
      name: "Shubham Jain",
      age: 26,
      hood: "HSR Layout",
      hometown: "Bhopal",
      role: "Full-Stack Developer",
      company: "Logistics SaaS",
      intent: "serious",
      method: "elitmus_id",
      bio: "Balanced life, bad puns, great coffee recs, and zero interest in ghosting.",
      prompts: [
        { question: "Two things I value", answer: "Kindness under stress and showing up when you say you will." },
      ],
      score: 92,
      ansVariant: 0,
    },
    {
      id: "u-m-15",
      name: "Kunal Mishra",
      age: 28,
      hood: "Jayanagar",
      hometown: "Bengaluru",
      role: "Engineering Manager",
      company: "B2B Marketplace",
      intent: "serious",
      method: "work_email",
      bio: "Built my thirties mindset early: peace, curiosity, family, and great filter kaapi.",
      prompts: [
        { question: "Ideal first meetup", answer: "Saturday 11 AM café table — short, warm, zero pressure." },
      ],
      score: 94,
      ansVariant: 0,
    },
    {
      id: "u-m-16",
      name: "Tejas Patil",
      age: 25,
      hood: "Whitefield",
      hometown: "Nashik",
      role: "QA Engineer",
      company: "Enterprise Tech",
      intent: "open",
      method: "elitmus_id",
      bio: "Weekend cyclist, cricket stats nerd, and always hunting for good misal pav in BLR.",
      prompts: [
        { question: "If I cook for you", answer: "It's going to be spicy Maharashtrian pithla bhakri." },
      ],
      score: 88,
      ansVariant: 1,
    },
    {
      id: "u-m-17",
      name: "Saurabh Bhatia",
      age: 27,
      hood: "Indiranagar",
      hometown: "Delhi",
      role: "Growth Manager",
      company: "Climate Tech",
      intent: "open",
      method: "digilocker",
      bio: "Obsessed with clean energy, mountain trails, and meaningful dinner table talks.",
      prompts: [
        { question: "Ask me about", answer: "My failed attempt at making kombucha during monsoon." },
      ],
      score: 91,
      ansVariant: 1,
    },
    {
      id: "u-m-18",
      name: "Anirudh Krishnan",
      age: 26,
      hood: "Koramangala",
      hometown: "Coimbatore",
      role: "SDE-2",
      company: "Cloud Security",
      intent: "serious",
      method: "elitmus_id",
      bio: "Coffee roaster hobbyist, classical music appreciator, and fan of calm weekends.",
      prompts: [
        { question: "Why Common Table", answer: "Because one thoughtful Thursday intro beats 500 mindless swipes." },
      ],
      score: 93,
      ansVariant: 0,
    },
  ];

  const profiles: Profile[] = [];
  const quiz_responses: QuizResponse[] = [];
  const user_consents: UserConsent[] = [];

  womenSeed.forEach((w, idx) => {
    const ans = defaultAnswers(w.ansVariant);
    if (w.id === DEMO_ACCOUNT_IDS.ananya) {
      Object.assign(ans, {
        q1_timeline: "a",
        q2_weekend_pace: "a",
        q3_cafe_vs_nightlife: "a",
        q4_text_vs_irl: "a",
        q5_city_roots: "a",
        q6_work_life: "a",
        q7_conflict_style: "a",
        q8_sunday_ritual: "b",
        q9_social_energy: "a",
        q10_relationship_values: "a",
      });
    } else if (w.ansVariant === 0) {
      ans.q1_timeline = "a";
      ans.q3_cafe_vs_nightlife = "a";
      ans.q4_text_vs_irl = "a";
    }
    const gallery =
      w.id === DEMO_ACCOUNT_IDS.ananya
        ? [
            "/showcase/ananya-cafe.jpg",
            "/showcase/ananya-park.jpg",
            ...avatarGalleryUrls(w.id, "woman", w.hood, idx).slice(1),
          ]
        : avatarGalleryUrls(w.id, "woman", w.hood, idx);
    profiles.push({
      id: w.id,
      email: w.email ?? `${w.id}@commontable.in`,
      password_hash: memberPwHash,
      full_name: w.name,
      age: w.age,
      gender: "woman",
      interested_in: ["man"],
      city: "Bengaluru",
      neighbourhood: w.hood,
      role_title: w.role,
      company_type: w.company,
      bio: w.bio,
      intent: w.intent,
      prompts: w.prompts,
      avatar_url: gallery[0],
      photos: gallery,
      lifestyle: makeLifestyle(idx, "woman", w.hometown),
      voice_intro: w.voiceTranscript
        ? { transcript: w.voiceTranscript, duration_sec: 18 }
        : null,
      vouches:
        w.id === DEMO_ACCOUNT_IDS.ananya
          ? [
              {
                id: "v-ananya-1",
                author_name: "Megha R.",
                relation: "College friend · 6 yrs",
                quote: "The friend who actually picks great cafés, listens deeply, and never cancels last minute.",
                created_at: isoHoursFromNow(-96),
              },
            ]
          : [],
      vouch_token: `vouch-${w.id}`,
      verification_status: "verified",
      verification_method: w.method,
      verification_token_hash: makeHash(`verified:${w.id}:${w.method}`),
      waitlist_status: "active",
      women_first_visibility: true,
      responsiveness_score: w.score,
      no_show_count: 0,
      cooldown_until: null,
      commitment_credit_inr: w.id === DEMO_ACCOUNT_IDS.ananya ? 100 : 0,
      is_graduated: false,
      role: "user",
      created_at: now,
    });
    quiz_responses.push({
      user_id: w.id,
      answers: ans,
      vector: answersToVector(ans),
      updated_at: now,
    });
    user_consents.push(
      { id: `c-${w.id}-optin`, user_id: w.id, purpose: "elitmus_fresh_optin", granted: true, policy_version: "2026-v1", granted_at: now, revoked_at: null },
      { id: `c-${w.id}-match`, user_id: w.id, purpose: "matching", granted: true, policy_version: "2026-v1", granted_at: now, revoked_at: null },
      { id: `c-${w.id}-loc`, user_id: w.id, purpose: "location", granted: true, policy_version: "2026-v1", granted_at: now, revoked_at: null },
      { id: `c-${w.id}-ai`, user_id: w.id, purpose: "ai_assist", granted: true, policy_version: "2026-v1", granted_at: now, revoked_at: null }
    );
  });

  menSeed.forEach((m, idx) => {
    const ans = defaultAnswers(m.ansVariant);
    if (m.id === DEMO_ACCOUNT_IDS.rohan) {
      Object.assign(ans, {
        q1_timeline: "a",
        q2_weekend_pace: "a",
        q3_cafe_vs_nightlife: "a",
        q4_text_vs_irl: "a",
        q5_city_roots: "a",
        q6_work_life: "a",
        q7_conflict_style: "a",
        q8_sunday_ritual: "b",
        q9_social_energy: "a",
        q10_relationship_values: "a",
      });
    } else if (m.ansVariant === 0) {
      ans.q1_timeline = "a";
      ans.q3_cafe_vs_nightlife = "a";
      ans.q4_text_vs_irl = "a";
    }
    const gallery =
      m.id === DEMO_ACCOUNT_IDS.rohan
        ? [
            "/showcase/rohan-cafe.jpg",
            "/showcase/rohan-outdoor.jpg",
            ...avatarGalleryUrls(m.id, "man", m.hood, idx + 2).slice(1),
          ]
        : avatarGalleryUrls(m.id, "man", m.hood, idx + 2);
    profiles.push({
      id: m.id,
      email: m.email ?? `${m.id}@commontable.in`,
      password_hash: memberPwHash,
      full_name: m.name,
      age: m.age,
      gender: "man",
      interested_in: ["woman"],
      city: "Bengaluru",
      neighbourhood: m.hood,
      role_title: m.role,
      company_type: m.company,
      bio: m.bio,
      intent: m.intent,
      prompts: m.prompts,
      avatar_url: gallery[0],
      photos: gallery,
      lifestyle: makeLifestyle(idx + 1, "man", m.hometown),
      voice_intro: m.voiceTranscript
        ? { transcript: m.voiceTranscript, duration_sec: 16 }
        : null,
      vouches:
        m.id === DEMO_ACCOUNT_IDS.rohan
          ? [
              {
                id: "v-rohan-1",
                author_name: "Siddharth T.",
                relation: "Running club buddy",
                quote: "Zero ego, remembers every friend's birthday, and makes genuinely good pour-over.",
                created_at: isoHoursFromNow(-72),
              },
            ]
          : m.id === "u-m-02"
            ? [
                {
                  id: "v-vikram-1",
                  author_name: "Aditi S.",
                  relation: "Former teammate",
                  quote: "Kindest listener in the room and makes the best handmade aglio e olio in Indiranagar.",
                  created_at: isoHoursFromNow(-48),
                },
              ]
            : [],
      vouch_token: `vouch-${m.id}`,
      verification_status: "verified",
      verification_method: m.method,
      verification_token_hash: makeHash(`verified:${m.id}:${m.method}`),
      waitlist_status: "active",
      women_first_visibility: false,
      responsiveness_score: m.score,
      no_show_count: 0,
      cooldown_until: null,
      commitment_credit_inr: 0,
      is_graduated: false,
      role: "user",
      created_at: now,
    });
    quiz_responses.push({
      user_id: m.id,
      answers: ans,
      vector: answersToVector(ans),
      updated_at: now,
    });
    user_consents.push(
      { id: `c-${m.id}-optin`, user_id: m.id, purpose: "elitmus_fresh_optin", granted: true, policy_version: "2026-v1", granted_at: now, revoked_at: null },
      { id: `c-${m.id}-match`, user_id: m.id, purpose: "matching", granted: true, policy_version: "2026-v1", granted_at: now, revoked_at: null },
      { id: `c-${m.id}-loc`, user_id: m.id, purpose: "location", granted: true, policy_version: "2026-v1", granted_at: now, revoked_at: null },
      { id: `c-${m.id}-ai`, user_id: m.id, purpose: "ai_assist", granted: true, policy_version: "2026-v1", granted_at: now, revoked_at: null }
    );
  });

  // Admin account
  const adminGallery = avatarGalleryUrls(DEMO_ACCOUNT_IDS.admin, "woman", "Indiranagar", 1);
  profiles.push({
    id: DEMO_ACCOUNT_IDS.admin,
    email: SEED_EMAILS.admin,
    password_hash: adminPwHash,
    full_name: "Priya Kapoor",
    age: 29,
    gender: "woman",
    interested_in: ["man"],
    city: "Bengaluru",
    neighbourhood: "Indiranagar",
    role_title: "Head of Trust & Operations",
    company_type: "Common Table",
    bio: "Operations & Trust Lead monitoring Bengaluru Drop quality, ratio health, and IT Rules 2021 safety SLAs.",
    intent: "serious",
    prompts: [],
    avatar_url: adminGallery[0],
    photos: adminGallery,
    lifestyle: makeLifestyle(0, "woman", "Bengaluru"),
    voice_intro: null,
    vouches: [],
    vouch_token: "vouch-admin",
    verification_status: "verified",
    verification_method: "work_email",
    verification_token_hash: makeHash("admin:founder"),
    waitlist_status: "active",
    women_first_visibility: true,
    responsiveness_score: 100,
    no_show_count: 0,
    cooldown_until: null,
    commitment_credit_inr: 0,
    is_graduated: false,
    role: "admin",
    created_at: now,
  });

  const group_tables: GroupTable[] = [
    {
      id: "table-ind-espresso",
      venue_id: "venue-third-wave-ind",
      title: "Thursday Espresso & Books",
      description:
        "Six verified folks, one long table, zero awkward 1:1 pressure. Bring a book or podcast you loved this month.",
      host_name: "Hosted by Bhavna P.",
      icebreaker_menu: [
        "One book/film that changed how you think",
        "Your most controversial Bengaluru food opinion",
        "A trip you'd repeat tomorrow",
      ],
      neighbourhood: "Indiranagar",
      scheduled_at: slotOptions[1].iso,
      max_men: 3,
      max_women: 3,
      ticket_price_inr: 249,
      mode: "dating",
      status: "open",
    },
    {
      id: "table-cubbon-brunch",
      venue_id: "venue-maverick-ulsoor",
      title: "Run-Club Recovery Brunch",
      description:
        "Easy 2.5K around Ulsoor Lake followed by coffee and breakfast. Strictly balanced 3 women + 3 men.",
      host_name: "Hosted by Karthik I.",
      icebreaker_menu: [
        "Your favourite weekend outdoor trail",
        "Best post-run breakfast spot in town",
        "One habit you're proud of building",
      ],
      neighbourhood: "Ulsoor",
      scheduled_at: slotOptions[3].iso,
      max_men: 3,
      max_women: 3,
      ticket_price_inr: 199,
      mode: "dating",
      status: "open",
    },
    {
      id: "table-hsr-newcomers",
      venue_id: "venue-paper-pie-hsr",
      title: "New-in-Bengaluru Coffee Table",
      description:
        "Friends-first table for folks who moved here recently. Swap flat-hunt stories, weekend trek recs & hobbies.",
      host_name: "Hosted by Shreya G.",
      icebreaker_menu: [
        "Biggest surprise after moving to Bengaluru",
        "One skill or hobby you want to try this year",
        "Hometown dish you miss most",
      ],
      neighbourhood: "HSR Layout",
      scheduled_at: slotOptions[4].iso,
      max_men: 3,
      max_women: 3,
      ticket_price_inr: 199,
      mode: "friends",
      status: "open",
    },
    {
      id: "table-kora-sundowner",
      venue_id: "venue-blue-tokai-kora",
      title: "Koramangala Filter Coffee & Trivia",
      description:
        "Light pop-culture & travel trivia over specialty coffee. Men's seats are currently full to keep the 3+3 balance.",
      host_name: "Hosted by Meera N.",
      icebreaker_menu: [
        "Best live concert or show you attended",
        "Underrated Indian city worth visiting",
        "First song on your road-trip playlist",
      ],
      neighbourhood: "Koramangala",
      scheduled_at: slotOptions[2].iso,
      max_men: 3,
      max_women: 3,
      ticket_price_inr: 249,
      mode: "dating",
      status: "open",
    },
  ];

  const table_bookings: TableBooking[] = [
    { id: "tb-1", table_id: "table-ind-espresso", user_id: "u-w-05", gender_slot: "woman", dietary_pref: "No preference", voucher_code: "CT-TBL-841A", payment_id: "pay-seed-1", status: "confirmed", created_at: now },
    { id: "tb-2", table_id: "table-ind-espresso", user_id: "u-w-11", gender_slot: "woman", dietary_pref: "Vegetarian", voucher_code: "CT-TBL-227B", payment_id: "pay-seed-2", status: "confirmed", created_at: now },
    { id: "tb-3", table_id: "table-ind-espresso", user_id: "u-m-02", gender_slot: "man", dietary_pref: "No preference", voucher_code: "CT-TBL-551C", payment_id: "pay-seed-3", status: "confirmed", created_at: now },
    { id: "tb-4", table_id: "table-ind-espresso", user_id: "u-m-05", gender_slot: "man", dietary_pref: "Vegetarian", voucher_code: "CT-TBL-109D", payment_id: "pay-seed-4", status: "confirmed", created_at: now },
    { id: "tb-5", table_id: "table-cubbon-brunch", user_id: "u-w-03", gender_slot: "woman", dietary_pref: "Eggetarian", voucher_code: "CT-TBL-902E", payment_id: "pay-seed-5", status: "confirmed", created_at: now },
    { id: "tb-6", table_id: "table-cubbon-brunch", user_id: "u-m-13", gender_slot: "man", dietary_pref: "No preference", voucher_code: "CT-TBL-774F", payment_id: "pay-seed-6", status: "confirmed", created_at: now },
    { id: "tb-7", table_id: "table-hsr-newcomers", user_id: "u-w-09", gender_slot: "woman", dietary_pref: "Vegetarian", voucher_code: "CT-TBL-413G", payment_id: "pay-seed-7", status: "confirmed", created_at: now },
    { id: "tb-8", table_id: "table-hsr-newcomers", user_id: "u-m-07", gender_slot: "man", dietary_pref: "No preference", voucher_code: "CT-TBL-638H", payment_id: "pay-seed-8", status: "confirmed", created_at: now },
    { id: "tb-9", table_id: "table-hsr-newcomers", user_id: "u-m-14", gender_slot: "man", dietary_pref: "Vegetarian", voucher_code: "CT-TBL-525J", payment_id: "pay-seed-9", status: "confirmed", created_at: now },
    { id: "tb-10", table_id: "table-kora-sundowner", user_id: "u-w-02", gender_slot: "woman", dietary_pref: "No preference", voucher_code: "CT-TBL-319K", payment_id: "pay-seed-10", status: "confirmed", created_at: now },
    { id: "tb-11", table_id: "table-kora-sundowner", user_id: "u-w-06", gender_slot: "woman", dietary_pref: "Vegetarian", voucher_code: "CT-TBL-681L", payment_id: "pay-seed-11", status: "confirmed", created_at: now },
    { id: "tb-12", table_id: "table-kora-sundowner", user_id: "u-m-06", gender_slot: "man", dietary_pref: "No preference", voucher_code: "CT-TBL-904M", payment_id: "pay-seed-12", status: "confirmed", created_at: now },
    { id: "tb-13", table_id: "table-kora-sundowner", user_id: "u-m-12", gender_slot: "man", dietary_pref: "Vegetarian", voucher_code: "CT-TBL-771N", payment_id: "pay-seed-13", status: "confirmed", created_at: now },
    { id: "tb-14", table_id: "table-kora-sundowner", user_id: "u-m-18", gender_slot: "man", dietary_pref: "Vegetarian", voucher_code: "CT-TBL-114P", payment_id: "pay-seed-14", status: "confirmed", created_at: now },
  ];

  // Pre-seed a reconnect vote from Vikram so Ananya can immediately unlock a mutual table reconnect if she joins table-ind-espresso!
  const table_reconnect_votes: TableReconnectVote[] = [
    {
      id: "rv-seed-1",
      table_id: "table-ind-espresso",
      from_user_id: "u-m-02",
      to_user_id: DEMO_ACCOUNT_IDS.ananya,
      created_at: isoHoursFromNow(-1),
    },
  ];

  const drops: Drop[] = [
    {
      id: "drop-14",
      city: "Bengaluru",
      label: "Drop #14 — Thursday Edition",
      triggered_by: "cron",
      pair_count: 8,
      blocking_pairs: 0,
      status: "completed",
      created_at: isoHoursFromNow(-10),
    },
  ];

  const pById = (id: string) => profiles.find((p) => p.id === id)!;
  const qById = (id: string) => quiz_responses.find((q) => q.user_id === id);

  const mkBreakdown = (idA: string, idB: string) =>
    computeCompatibilityBreakdown(pById(idA), pById(idB), qById(idA), qById(idB));

  const matches: Match[] = [
    {
      id: "match-ananya-rohan",
      drop_id: "drop-14",
      user_a_id: DEMO_ACCOUNT_IDS.ananya,
      user_b_id: DEMO_ACCOUNT_IDS.rohan,
      compatibility_score: 96,
      breakdown: mkBreakdown(DEMO_ACCOUNT_IDS.ananya, DEMO_ACCOUNT_IDS.rohan),
      match_reasons: [
        "Both looking for something intentional & long-term",
        "Both around Indiranagar & Koramangala (short hop)",
        "Both prefer quiet specialty cafés over loud clubs",
      ],
      user_a_decision: "accepted",
      user_b_decision: "accepted",
      user_a_note: "Love that you do Saturday Cubbon runs — let's grab coffee near 12th Main!",
      women_first_gated: true,
      status: "date_booked",
      expires_at: isoHoursFromNow(62),
      closed_by: null,
      close_reason: null,
      created_at: isoHoursFromNow(-10),
    },
    {
      id: "match-ananya-vikram",
      drop_id: "drop-14",
      user_a_id: DEMO_ACCOUNT_IDS.ananya,
      user_b_id: "u-m-02",
      compatibility_score: 92,
      breakdown: mkBreakdown(DEMO_ACCOUNT_IDS.ananya, "u-m-02"),
      match_reasons: [
        "Both based in Indiranagar — easy café meetup",
        "Both looking for something intentional & long-term",
        "Both value consistency & emotional safety first",
      ],
      user_a_decision: "pending",
      user_b_decision: "pending",
      women_first_gated: true,
      status: "pending",
      expires_at: isoHoursFromNow(62),
      closed_by: null,
      close_reason: null,
      created_at: isoHoursFromNow(-10),
    },
    {
      id: "match-ananya-pranav",
      drop_id: "drop-14",
      user_a_id: DEMO_ACCOUNT_IDS.ananya,
      user_b_id: "u-m-08",
      compatibility_score: 89,
      breakdown: mkBreakdown(DEMO_ACCOUNT_IDS.ananya, "u-m-08"),
      match_reasons: [
        "Both love morning runs, walks & filter coffee",
        "Both prefer meeting IRL over endless texting",
        "Both have 90%+ show-up & responsiveness scores",
      ],
      user_a_decision: "pending",
      user_b_decision: "pending",
      women_first_gated: true,
      status: "pending",
      expires_at: isoHoursFromNow(62),
      closed_by: null,
      close_reason: null,
      created_at: isoHoursFromNow(-10),
    },
    {
      id: "match-meera-rohan",
      drop_id: "drop-14",
      user_a_id: "u-w-02",
      user_b_id: DEMO_ACCOUNT_IDS.rohan,
      compatibility_score: 91,
      breakdown: mkBreakdown("u-w-02", DEMO_ACCOUNT_IDS.rohan),
      match_reasons: [
        "Both based in Koramangala — easy café meetup",
        "Both looking for something intentional & long-term",
        "Both prefer quiet specialty cafés over loud clubs",
      ],
      user_a_decision: "accepted",
      user_b_decision: "pending",
      user_a_note: "Bookstore + pour-over sounds right up my alley.",
      women_first_gated: true,
      status: "pending",
      expires_at: isoHoursFromNow(62),
      closed_by: null,
      close_reason: null,
      created_at: isoHoursFromNow(-10),
    },
    {
      id: "match-kavya-arjun",
      drop_id: "drop-14",
      user_a_id: "u-w-03",
      user_b_id: "u-m-03",
      compatibility_score: 94,
      breakdown: mkBreakdown("u-w-03", "u-m-03"),
      match_reasons: [
        "Both based in HSR Layout — easy café meetup",
        "Both love morning runs, walks & filter coffee",
      ],
      user_a_decision: "accepted",
      user_b_decision: "accepted",
      women_first_gated: true,
      status: "date_booked",
      expires_at: isoHoursFromNow(40),
      closed_by: null,
      close_reason: null,
      created_at: isoHoursFromNow(-30),
    },
    {
      id: "match-aishwarya-kunal",
      drop_id: "drop-14",
      user_a_id: "u-w-10",
      user_b_id: "u-m-15",
      compatibility_score: 93,
      breakdown: mkBreakdown("u-w-10", "u-m-15"),
      match_reasons: [
        "Both based in Jayanagar — easy café meetup",
        "Both value consistency & emotional safety first",
      ],
      user_a_decision: "accepted",
      user_b_decision: "accepted",
      women_first_gated: true,
      status: "date_booked",
      expires_at: isoHoursFromNow(28),
      closed_by: null,
      close_reason: null,
      created_at: isoHoursFromNow(-40),
    },
  ];

  const date_bookings: DateBooking[] = [
    {
      id: "demo-date-1",
      match_id: "match-ananya-rohan",
      user_a_id: DEMO_ACCOUNT_IDS.ananya,
      user_b_id: DEMO_ACCOUNT_IDS.rohan,
      venue_id: "venue-third-wave-ind",
      user_a_slots: [slotOptions[0].iso, slotOptions[1].iso],
      user_b_slots: [slotOptions[1].iso, slotOptions[3].iso],
      confirmed_slot: slotOptions[1].iso,
      status: "confirmed",
      user_a_paid: true,
      user_b_paid: true,
      date_pass_price_inr: 149,
      voucher_code: "CT-TW12-4918",
      safety_share_token: "blru-ananya-rohan-4918",
      checked_in_by: [],
      created_at: isoHoursFromNow(-6),
      updated_at: isoHoursFromNow(-2),
    },
    {
      id: "seed-date-2",
      match_id: "match-kavya-arjun",
      user_a_id: "u-w-03",
      user_b_id: "u-m-03",
      venue_id: "venue-paper-pie-hsr",
      user_a_slots: [slotOptions[0].iso],
      user_b_slots: [slotOptions[0].iso],
      confirmed_slot: slotOptions[0].iso,
      status: "completed",
      user_a_paid: true,
      user_b_paid: true,
      date_pass_price_inr: 149,
      voucher_code: "CT-PP27-1029",
      safety_share_token: "seed-share-kavya-arjun",
      checked_in_by: ["u-w-03", "u-m-03"],
      created_at: isoHoursFromNow(-90),
      updated_at: isoHoursFromNow(-20),
    },
    {
      id: "seed-date-3",
      match_id: "match-aishwarya-kunal",
      user_a_id: "u-w-10",
      user_b_id: "u-m-15",
      venue_id: "venue-blue-tokai-kora",
      user_a_slots: [slotOptions[3].iso],
      user_b_slots: [slotOptions[3].iso],
      confirmed_slot: slotOptions[3].iso,
      status: "confirmed",
      user_a_paid: true,
      user_b_paid: true,
      date_pass_price_inr: 149,
      voucher_code: "CT-BT05-7742",
      safety_share_token: "seed-share-aishwarya-kunal",
      checked_in_by: [],
      created_at: isoHoursFromNow(-18),
      updated_at: isoHoursFromNow(-12),
    },
  ];

  const chats: Chat[] = [
    {
      id: "chat-ananya-rohan",
      type: "match",
      match_id: "match-ananya-rohan",
      table_id: null,
      participant_ids: [DEMO_ACCOUNT_IDS.ananya, DEMO_ACCOUNT_IDS.rohan],
      is_active: true,
      closed_by: null,
      closed_reason: null,
      created_at: isoHoursFromNow(-7),
    },
    {
      id: "chat-table-ind-espresso",
      type: "table",
      match_id: null,
      table_id: "table-ind-espresso",
      participant_ids: ["u-w-05", "u-w-11", "u-m-02", "u-m-05"],
      is_active: true,
      closed_by: null,
      closed_reason: null,
      created_at: isoHoursFromNow(-12),
    },
  ];

  const messages: Message[] = [
    {
      id: "msg-1",
      chat_id: "chat-ananya-rohan",
      sender_id: "system",
      body: "Mutual match unlocked! This thread counts toward your 3 active conversations max. Agree on a café & slot to take things offline.",
      kind: "system",
      created_at: isoHoursFromNow(-7),
    },
    {
      id: "msg-2",
      chat_id: "chat-ananya-rohan",
      sender_id: DEMO_ACCOUNT_IDS.ananya,
      body: "Hey Rohan! Saw you also run at Cubbon Park on Saturdays. Third Wave 12th Main works great for me.",
      kind: "text",
      reactions: { "☕": [DEMO_ACCOUNT_IDS.rohan] },
      read_by: [DEMO_ACCOUNT_IDS.ananya, DEMO_ACCOUNT_IDS.rohan],
      created_at: isoHoursFromNow(-6.5),
    },
    {
      id: "msg-3",
      chat_id: "chat-ananya-rohan",
      sender_id: DEMO_ACCOUNT_IDS.rohan,
      body: "Proposed coffee at Third Wave Coffee — 12th Main",
      kind: "date_proposal",
      proposal: {
        venue_id: "venue-third-wave-ind",
        venue_name: "Third Wave Coffee — 12th Main",
        slot_iso: slotOptions[1].iso,
        accepted_by: [DEMO_ACCOUNT_IDS.ananya, DEMO_ACCOUNT_IDS.rohan],
      },
      read_by: [DEMO_ACCOUNT_IDS.ananya, DEMO_ACCOUNT_IDS.rohan],
      created_at: isoHoursFromNow(-5.2),
    },
    {
      id: "msg-4",
      chat_id: "chat-ananya-rohan",
      sender_id: "system",
      body: "Date Confirmed: Third Wave Coffee — 12th Main (Voucher CT-TW12-4918 · ₹100 bill credit). Share-My-Date safety link is ready.",
      kind: "date_card",
      created_at: isoHoursFromNow(-2),
    },
    {
      id: "msg-t1",
      chat_id: "chat-table-ind-espresso",
      sender_id: "system",
      body: "Welcome to Thursday Espresso & Books (3+3 table). Host Bhavna P. will meet you at the reserved corner table.",
      kind: "system",
      created_at: isoHoursFromNow(-12),
    },
    {
      id: "msg-t2",
      chat_id: "chat-table-ind-espresso",
      sender_id: "u-w-05",
      body: "Hi everyone! Bringing 'Cobalt Blue' along — excited to meet folks offline.",
      kind: "text",
      reactions: { "🙌": ["u-m-02", "u-m-05"] },
      created_at: isoHoursFromNow(-4),
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: "notif-1",
      user_id: DEMO_ACCOUNT_IDS.ananya,
      title: "Date Confirmed · Third Wave 12th Main",
      body: "Your QR café voucher CT-TW12-4918 (₹100 credit) and Share-My-Date card are ready.",
      href: "/dates/demo-date-1",
      kind: "date",
      read: false,
      created_at: isoHoursFromNow(-2),
    },
    {
      id: "notif-2",
      user_id: DEMO_ACCOUNT_IDS.ananya,
      title: "Drop #14 is live",
      body: "2 new curated Indiranagar & Jayanagar intros are waiting for your review.",
      href: "/drop",
      kind: "drop",
      read: false,
      created_at: isoHoursFromNow(-10),
    },
    {
      id: "notif-3",
      user_id: DEMO_ACCOUNT_IDS.ananya,
      title: "Megha R. added a Wingperson Vouch",
      body: "Your profile now shows a trusted friend endorsement badge.",
      href: "/profile",
      kind: "vouch",
      read: true,
      created_at: isoHoursFromNow(-96),
    },
    {
      id: "notif-4",
      user_id: DEMO_ACCOUNT_IDS.rohan,
      title: "Meera Nair replied to your prompt",
      body: "91% match in Koramangala — review her note in your Drop.",
      href: "/drop",
      kind: "match",
      read: false,
      created_at: isoHoursFromNow(-4),
    },
    {
      id: "notif-5",
      user_id: DEMO_ACCOUNT_IDS.rohan,
      title: "Date Confirmed with Ananya",
      body: "Third Wave Coffee — 12th Main · Voucher CT-TW12-4918.",
      href: "/dates/demo-date-1",
      kind: "date",
      read: false,
      created_at: isoHoursFromNow(-2),
    },
  ];

  const payments: Payment[] = [
    {
      id: "pay-dp-ananya",
      user_id: DEMO_ACCOUNT_IDS.ananya,
      kind: "date_pass",
      reference_id: "demo-date-1",
      amount_inr: 149,
      credit_used_inr: 0,
      provider: "upi_intent",
      upi_vpa: "ananya@okhdfcbank",
      provider_order_id: "order_seed_dp_1",
      provider_payment_id: "upi_seed_dp_1",
      status: "paid",
      created_at: isoHoursFromNow(-2),
    },
    {
      id: "pay-dp-rohan",
      user_id: DEMO_ACCOUNT_IDS.rohan,
      kind: "date_pass",
      reference_id: "demo-date-1",
      amount_inr: 149,
      credit_used_inr: 0,
      provider: "upi_intent",
      upi_vpa: "rohan@okaxis",
      provider_order_id: "order_seed_dp_2",
      provider_payment_id: "upi_seed_dp_2",
      status: "paid",
      created_at: isoHoursFromNow(-2),
    },
    ...table_bookings.map((tb, idx) => ({
      id: `pay-seed-${idx + 1}`,
      user_id: tb.user_id,
      kind: "table_ticket" as const,
      reference_id: tb.table_id,
      amount_inr: group_tables.find((t) => t.id === tb.table_id)?.ticket_price_inr ?? 249,
      credit_used_inr: 0,
      provider: "upi_intent" as const,
      provider_order_id: `order_seed_tb_${idx + 1}`,
      provider_payment_id: `upi_seed_tb_${idx + 1}`,
      status: "paid" as const,
      created_at: now,
    })),
  ];

  const post_date_feedback: PostDateFeedback[] = [
    {
      id: "fb-seed-1",
      booking_type: "date",
      booking_id: "seed-date-2",
      reviewer_id: "u-w-03",
      reviewed_user_id: "u-m-03",
      showed_up: true,
      felt_safe: true,
      would_meet_again: true,
      private_note: "Warm conversation, right on time, already planning a Cubbon Park run.",
      created_at: isoHoursFromNow(-18),
    },
    {
      id: "fb-seed-2",
      booking_type: "date",
      booking_id: "seed-date-2",
      reviewer_id: "u-m-03",
      reviewed_user_id: "u-w-03",
      showed_up: true,
      felt_safe: true,
      would_meet_again: true,
      private_note: "Best first date I've had in months.",
      created_at: isoHoursFromNow(-17),
    },
  ];

  const safety_reports: SafetyReport[] = [
    {
      id: "rep-seed-1",
      reporter_id: "u-w-07",
      reported_user_id: "u-m-16",
      category: "harassment",
      details: "Asked repeatedly for personal phone number before agreeing to meet at a café.",
      status: "open",
      acknowledged_at: null,
      resolved_at: null,
      created_at: isoHoursFromNow(-3),
    },
    {
      id: "rep-seed-2",
      reporter_id: "u-w-12",
      reported_user_id: "u-m-09",
      category: "no_show",
      details: "Did not arrive for confirmed café slot; automatic Commitment Credit issued.",
      status: "resolved",
      acknowledged_at: isoHoursFromNow(-46),
      resolved_at: isoHoursFromNow(-36),
      created_at: isoHoursFromNow(-48),
    },
  ];

  const blocks: BlockRecord[] = [];

  return {
    version: 2,
    profiles,
    user_consents,
    quiz_responses,
    drops,
    matches,
    venues,
    date_bookings,
    group_tables,
    table_bookings,
    table_reconnect_votes,
    chats,
    messages,
    notifications,
    payments,
    post_date_feedback,
    safety_reports,
    blocks,
    settings: {
      simulate_ratio_gate_below_40: false,
      city: "Bengaluru",
      min_women_ratio_pct: 40,
    },
  };
}
