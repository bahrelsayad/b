import type { Config } from "tailwindcss";

/* ── Safelist: dynamic gradient + badge colors for store banners ── */
const gradientColors = [
  'red-500','red-600','rose-500','rose-600','pink-500','pink-600',
  'fuchsia-500','fuchsia-600','purple-500','purple-600','violet-500','violet-600','violet-700',
  'indigo-500','indigo-600','indigo-700','blue-500','blue-600','blue-700',
  'cyan-500','cyan-600','teal-500','teal-600','emerald-500','emerald-600',
  'green-500','green-600','lime-500','lime-600','yellow-500','yellow-600',
  'amber-400','amber-500','amber-600','orange-500','orange-600',
  'slate-600','slate-700','slate-800','gray-600','gray-700','gray-800',
  'zinc-600','zinc-700','zinc-800','neutral-600','neutral-700','neutral-800',
  'stone-600','stone-700',
];
const badgeBgColors = [
  'bg-red-500','bg-orange-500','bg-amber-400','bg-yellow-400',
  'bg-lime-400','bg-green-500','bg-emerald-500','bg-teal-500',
  'bg-cyan-500','bg-blue-500','bg-indigo-500','bg-violet-500',
  'bg-purple-500','bg-fuchsia-500','bg-pink-500','bg-rose-500',
  'bg-white','bg-gray-100','bg-gray-900',
];
const badgeTextColors = [
  'text-white','text-gray-100','text-gray-200','text-gray-800','text-gray-900',
  'text-red-900','text-orange-900','text-amber-900','text-yellow-900',
  'text-green-900','text-emerald-900','text-teal-900','text-cyan-900',
  'text-blue-900','text-indigo-900','text-violet-900','text-purple-900',
  'text-pink-900','text-rose-900',
];

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  safelist: [
    ...gradientColors.flatMap(c => [`from-${c}`, `via-${c}`, `to-${c}`, `bg-${c}`]),
    ...badgeBgColors,
    ...badgeTextColors,
    'bg-gradient-to-l', 'bg-gradient-to-br',
  ],
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        cairo: ["Cairo", "sans-serif"],
      },
      colors: {
        /* ── Admin Panel semantic tokens ── */
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },

        /* ── Store theme tokens (dynamic via StoreThemeProvider) ── */
        'store-bg': "hsl(var(--store-background))",
        'store-fg': "hsl(var(--store-foreground))",
        'store-primary': {
          DEFAULT: "hsl(var(--store-primary))",
          foreground: "hsl(var(--store-primary-foreground))",
          hover: "hsl(var(--store-primary-hover))",
        },
        'store-secondary': {
          DEFAULT: "hsl(var(--store-secondary))",
          foreground: "hsl(var(--store-secondary-foreground))",
        },
        'store-accent': {
          DEFAULT: "hsl(var(--store-accent))",
          foreground: "hsl(var(--store-accent-foreground))",
        },
        'store-card': {
          DEFAULT: "hsl(var(--store-card))",
          foreground: "hsl(var(--store-card-foreground))",
        },
        'store-muted': {
          DEFAULT: "hsl(var(--store-muted))",
          foreground: "hsl(var(--store-muted-foreground))",
        },
        'store-border': "hsl(var(--store-border))",
        'store-ring': "hsl(var(--store-ring))",

        /* ── Chart palette (8 semantic colors) ── */
        'chart-1': "hsl(var(--chart-1))",
        'chart-2': "hsl(var(--chart-2))",
        'chart-3': "hsl(var(--chart-3))",
        'chart-4': "hsl(var(--chart-4))",
        'chart-5': "hsl(var(--chart-5))",
        'chart-6': "hsl(var(--chart-6))",
        'chart-7': "hsl(var(--chart-7))",
        'chart-8': "hsl(var(--chart-8))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.3s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
