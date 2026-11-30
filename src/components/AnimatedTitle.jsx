import { Fragment, useLayoutEffect, useRef } from "react";
import { gsap } from "../lib/gsap";
import { prefersReducedMotion } from "../lib/smoothScroll";

/**
 * Splits heading text into word masks and animates each word in sequence on scroll using GSAP + ScrollTrigger.
 */
export default function AnimatedTitle({
  as: Tag = "h2",
  text,
  className = "",
  id,
  delay = 0,
  start = "top 92%",
}) {
  const titleRef = useRef(null);
  const words = text.split(" ");

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;

    const context = gsap.context(() => {
      gsap.from(".animated-word", {
        yPercent: 115,
        opacity: 0,
        duration: 0.75,
        delay,
        ease: "power3.out",
        stagger: 0.065,
        scrollTrigger: {
          trigger: titleRef.current,
          start,
          once: true,
        },
      });
    }, titleRef);

    return () => context.revert();
  }, [text, delay, start]);

  return (
    <Tag ref={titleRef} id={id} className={className} aria-label={text}>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          <span className="word-mask" aria-hidden="true">
            <span className="animated-word">{word}</span>
          </span>
          {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
