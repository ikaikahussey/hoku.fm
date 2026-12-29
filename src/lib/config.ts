export const SITE = {
  name: 'Hoku.fm',
  title: "Hoku.fm — Hawai\u02BBi's Independent Media Network",
  tagline: "Hawai\u02BBi's Independent Media Network",
  description:
    "Hoku.fm is a digital-first native media network based in Kalihi, Honolulu, Hawai\u02BBi. Your curated source for Hawai\u02BBi news from across the islands.",
  url: 'https://hoku.fm',
  defaultOgImage: '/images/og-default.png',
  email: 'partnerships@hoku.fm',
  location: 'Kalihi Valley Station \u00B7 Honolulu, HI',
};

export const NAV_LINKS = [
  { label: 'Mobile', href: '/mobile' },
  { label: 'About', href: '/about' },
  { label: 'Partners', href: '/partners' },
];

export const CATEGORIES = [
  'all',
  'politics',
  'business',
  'environment',
  'community',
  'emergency',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const API = {
  storiesEndpoint: '/.netlify/functions/stories',
  refreshInterval: 300_000, // 5 minutes
};

export const SHOWS = [
  {
    name: 'The Briefing',
    tagline: 'Hard-hitting news and political analysis',
    description:
      'Deep dives on the issues legacy media skims. The essential show for the 2026 election cycle.',
    accentColor: 'gold',
    launchTarget: 'June 2026',
  },
  {
    name: 'The Lineup',
    tagline: "Hawai\u02BBi sports, unfiltered",
    description:
      "The only dedicated sports show covering all of Hawai\u02BBi\u2019s teams, athletes, and stories\u2014from UH to high school to the surf.",
    accentColor: 'gold',
    launchTarget: 'August 2026',
  },
  {
    name: 'Talk Story',
    tagline: 'Community voices, real conversations',
    description:
      "Long-form interviews and roundtable discussions with the people shaping Hawai\u02BBi\u2019s future.",
    accentColor: 'ocean',
    launchTarget: 'September 2026',
  },
] as const;

export const SPONSOR_TIERS = [
  {
    name: 'Hoku',
    price: '$50,000',
    period: '6 months',
    highlighted: true,
    features: [
      'Presenting sponsor of one flagship show',
      'Pre-roll + mid-roll on all episodes',
      'Homepage banner placement',
      'Newsletter sponsor feature (2x/month)',
      'Custom branded content segment (1x/month)',
      'Social media feature posts (4x/month)',
      'Event sponsorship rights',
      'Quarterly performance reports',
    ],
  },
  {
    name: 'Moku',
    price: '$25,000',
    period: '6 months',
    highlighted: false,
    features: [
      'Mid-roll on one flagship show',
      'Rotating homepage placement',
      'Newsletter mention (2x/month)',
      'Social media feature posts (2x/month)',
      'Quarterly performance reports',
    ],
  },
  {
    name: 'Kai',
    price: '$10,000',
    period: '6 months',
    highlighted: false,
    features: [
      'Pre-roll on one show',
      'Newsletter mention (1x/month)',
      'Social media mention (2x/month)',
      'Logo on partners page',
    ],
  },
] as const;

export const SOCIAL_LINKS = [
  { label: 'Instagram', href: '#', icon: 'instagram' },
  { label: 'YouTube', href: '#', icon: 'youtube' },
  { label: 'X / Twitter', href: '#', icon: 'twitter' },
] as const;
