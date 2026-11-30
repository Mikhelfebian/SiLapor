import { motion } from "motion/react";
import {
  Monitor,
  Laptop,
  Video,
  Wind,
  Wrench,
  Zap,
  ClipboardCheck,
  Wifi,
  Armchair,
} from "lucide-react";

const HERO_ITEMS = [
  {
    id: "h-pc",
    icon: Monitor,
    pos: "top-16 left-[5%] hidden sm:flex",
    size: "h-11 w-11",
    iconSize: "h-5 w-5",
    dy: -14,
    dx: 6,
    rot: 8,
    duration: 6.2,
    delay: 0,
  },
  {
    id: "h-proj",
    icon: Video,
    pos: "top-28 right-[6%] hidden sm:flex",
    size: "h-12 w-12",
    iconSize: "h-5 w-5",
    dy: 16,
    dx: -8,
    rot: -10,
    duration: 7.4,
    delay: 0.4,
  },
  {
    id: "h-wrench",
    icon: Wrench,
    pos: "bottom-28 left-[8%] hidden md:flex",
    size: "h-10 w-10",
    iconSize: "h-4 w-4",
    dy: -12,
    dx: 10,
    rot: 12,
    duration: 6.8,
    delay: 0.8,
  },
  {
    id: "h-wind",
    icon: Wind,
    pos: "bottom-20 right-[9%] hidden md:flex",
    size: "h-11 w-11",
    iconSize: "h-5 w-5",
    dy: 14,
    dx: -6,
    rot: -8,
    duration: 7.8,
    delay: 0.2,
  },
  {
    id: "h-zap",
    icon: Zap,
    pos: "top-1/2 left-[3%] hidden lg:flex",
    size: "h-9 w-9",
    iconSize: "h-4 w-4",
    dy: -10,
    dx: 5,
    rot: 6,
    duration: 5.6,
    delay: 1.1,
  },
  {
    id: "h-check",
    icon: ClipboardCheck,
    pos: "top-[44%] right-[4%] hidden lg:flex",
    size: "h-10 w-10",
    iconSize: "h-4 w-4",
    dy: 12,
    dx: -6,
    rot: -6,
    duration: 6.5,
    delay: 0.6,
  },
  {
    id: "h-mobile-1",
    icon: Monitor,
    pos: "top-5 right-4 flex sm:hidden",
    size: "h-8 w-8",
    iconSize: "h-4 w-4",
    dy: -6,
    dx: 3,
    rot: 6,
    duration: 5.4,
    delay: 0,
  },
  {
    id: "h-mobile-2",
    icon: Wrench,
    pos: "top-6 left-4 flex sm:hidden",
    size: "h-8 w-8",
    iconSize: "h-4 w-4",
    dy: 6,
    dx: -3,
    rot: -6,
    duration: 6.0,
    delay: 0.4,
  },
];

const LOGIN_ITEMS = [
  {
    id: "l-monitor",
    icon: Monitor,
    pos: "top-24 left-[6%] sm:left-[10%]",
    size: "h-10 w-10 sm:h-12 sm:w-12",
    iconSize: "h-4 w-4 sm:h-5 sm:w-5",
    dy: -14,
    dx: 8,
    rot: 8,
    duration: 6.4,
    delay: 0,
  },
  {
    id: "l-laptop",
    icon: Laptop,
    pos: "top-28 right-[6%] sm:right-[12%]",
    size: "h-10 w-10 sm:h-12 sm:w-12",
    iconSize: "h-4 w-4 sm:h-5 sm:w-5",
    dy: 14,
    dx: -8,
    rot: -8,
    duration: 7.2,
    delay: 0.5,
  },
  {
    id: "l-wrench",
    icon: Wrench,
    pos: "bottom-24 left-[8%] sm:left-[14%]",
    size: "h-9 w-9 sm:h-11 sm:w-11",
    iconSize: "h-4 w-4 sm:h-5 sm:w-5",
    dy: -12,
    dx: 6,
    rot: -10,
    duration: 6.9,
    delay: 0.3,
  },
  {
    id: "l-proj",
    icon: Video,
    pos: "bottom-20 right-[8%] sm:right-[14%]",
    size: "h-9 w-9 sm:h-11 sm:w-11",
    iconSize: "h-4 w-4 sm:h-5 sm:w-5",
    dy: 12,
    dx: -6,
    rot: 10,
    duration: 7.6,
    delay: 0.8,
  },
  {
    id: "l-wifi",
    icon: Wifi,
    pos: "top-1/2 left-[4%] hidden md:flex",
    size: "h-10 w-10",
    iconSize: "h-4 w-4",
    dy: -10,
    dx: 5,
    rot: 6,
    duration: 5.8,
    delay: 1.0,
  },
  {
    id: "l-check",
    icon: ClipboardCheck,
    pos: "top-[46%] right-[5%] hidden md:flex",
    size: "h-10 w-10",
    iconSize: "h-4 w-4",
    dy: 12,
    dx: -5,
    rot: -6,
    duration: 6.6,
    delay: 0.2,
  },
  {
    id: "l-wind",
    icon: Wind,
    pos: "top-[68%] left-[18%] hidden lg:flex",
    size: "h-9 w-9",
    iconSize: "h-4 w-4",
    dy: -10,
    dx: 7,
    rot: 8,
    duration: 8.1,
    delay: 0.6,
  },
  {
    id: "l-zap",
    icon: Zap,
    pos: "top-[24%] right-[24%] hidden lg:flex",
    size: "h-9 w-9",
    iconSize: "h-4 w-4",
    dy: 10,
    dx: -6,
    rot: -8,
    duration: 5.9,
    delay: 0.9,
  },
];

const SECTION_ITEMS = [
  {
    id: "s-pc",
    icon: Monitor,
    pos: "top-10 left-[4%] hidden md:flex",
    size: "h-10 w-10",
    iconSize: "h-4 w-4",
    dy: -10,
    dx: 6,
    rot: 8,
    duration: 6.8,
    delay: 0,
  },
  {
    id: "s-chair",
    icon: Armchair,
    pos: "top-12 right-[4%] hidden md:flex",
    size: "h-10 w-10",
    iconSize: "h-4 w-4",
    dy: 10,
    dx: -6,
    rot: -8,
    duration: 7.4,
    delay: 0.4,
  },
  {
    id: "s-zap",
    icon: Zap,
    pos: "bottom-10 left-[6%] hidden lg:flex",
    size: "h-9 w-9",
    iconSize: "h-4 w-4",
    dy: -9,
    dx: 4,
    rot: -6,
    duration: 6.1,
    delay: 0.7,
  },
  {
    id: "s-wrench",
    icon: Wrench,
    pos: "bottom-10 right-[6%] hidden lg:flex",
    size: "h-9 w-9",
    iconSize: "h-4 w-4",
    dy: 9,
    dx: -5,
    rot: 8,
    duration: 7.0,
    delay: 0.2,
  },
];

const VARIANT_CONFIG = {
  hero: {
    items: HERO_ITEMS,
    cardClass:
      "rounded-xl border border-white/15 bg-white/10 text-white/60 backdrop-blur-[2px]",
  },
  login: {
    items: LOGIN_ITEMS,
    cardClass:
      "rounded-xl border border-ink/10 bg-surface-container-lowest/80 text-primary/45 shadow-xs backdrop-blur-[2px]",
  },
  section: {
    items: SECTION_ITEMS,
    cardClass:
      "rounded-xl border border-ink/10 bg-surface-container-lowest/75 text-ink/25",
  },
};

/**
 * Renders subtle floating facility SVG icons in the background of Landing and Login pages.
 */
export default function FloatingDoodles({ variant = "login" }) {
  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.login;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
    >
      {variant === "login" && (
        <>
          <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-primary/8 blur-3xl" />
          <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-ink/8 blur-3xl" />
        </>
      )}

      {config.items.map((item) => {
        const Icon = item.icon;
        return (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: [0, item.dy, 0],
              x: [0, item.dx, 0],
              rotate: [0, item.rot, 0],
            }}
            transition={{
              opacity: { duration: 0.6, delay: item.delay },
              scale: { duration: 0.6, delay: item.delay },
              y: {
                duration: item.duration,
                repeat: Infinity,
                repeatType: "mirror",
                ease: "easeInOut",
                delay: item.delay,
              },
              x: {
                duration: item.duration * 1.15,
                repeat: Infinity,
                repeatType: "mirror",
                ease: "easeInOut",
                delay: item.delay,
              },
              rotate: {
                duration: item.duration * 1.25,
                repeat: Infinity,
                repeatType: "mirror",
                ease: "easeInOut",
                delay: item.delay,
              },
            }}
            className={`absolute items-center justify-center ${item.pos} ${item.size} ${config.cardClass}`}
          >
            <Icon className={item.iconSize} />
          </motion.div>
        );
      })}
    </div>
  );
}
