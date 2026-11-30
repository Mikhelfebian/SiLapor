import { motion } from "motion/react";

/**
 * Reusable animated card wrapper powered by Motion for entrance and hover transitions.
 */
export default function MotionCard({
  as = "div",
  children,
  className = "",
  delay = 0,
  hover = true,
  immediate = false,
  ...rest
}) {
  const Component = motion[as] || motion.div;

  const entranceProps = immediate
    ? {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
      }
    : {
        initial: { opacity: 0, y: 20 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.12 },
      };

  const hoverProps = hover
    ? {
        whileHover: { y: -4, transition: { duration: 0.2, ease: "easeOut" } },
      }
    : {};

  return (
    <Component
      {...entranceProps}
      {...hoverProps}
      transition={{
        duration: 0.45,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`${hover ? "transition-shadow duration-200 hover:shadow-md" : ""} ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
}
