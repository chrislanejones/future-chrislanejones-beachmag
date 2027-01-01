"use client";
import Link from "next/link";
import ContactForm from "@/components/page/contact-form";
import { ChristmasLights } from "@/components/beachmag/christmas-lights";
import { InkSketch } from "@/components/beachmag/ink-sketch";
import styles from "./contact.module.css";

const ELSEWHERE = [
  { href: "https://www.linkedin.com/in/chrislanejones", label: "LinkedIn" },
  { href: "https://github.com/chrislanejones", label: "GitHub" },
  { href: "https://x.com/cljwebdev", label: "X.com" },
  { href: "https://codeberg.org/chrislanejones", label: "Codeberg" },
  { href: "https://codepen.io/chrislanejones", label: "CodePen" },
];

// The design's letter, with the working form inside it, beside "Elsewhere".
export default function PageContactForm() {
  return (
    <>
      <div className="section-rule">
        <p>OPEN A CONVERSATION</p>
        <p>DESIGN / DEVELOPMENT / COLLABORATION</p>
      </div>
      <div className="contact-grid">
        <section className="contact-letter" aria-labelledby="contact-letter-title">
          <p className="page-kicker">TO: CHRIS LANE JONES</p>
          <h2 id="contact-letter-title">What are<br />you working on?</h2>
          <p>Tell me a little about your project, what you need help with, and any timing you have in mind.</p>
          <p>I consult, design, and develop web interfaces for businesses and government agencies.</p>
          <ContactForm variant="full" />
        </section>
        <aside className="contact-aside">
          <div className="contact-number" aria-hidden="true">Hello.</div>
          <h2>Elsewhere<br />on the internet.</h2>
          <p>Follow the work, explore the code, or connect.</p>
          {ELSEWHERE.map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label} ↗<span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
          {/* He only speaks up for the holidays (contact.module.css). */}
          <div className={`${styles.bubble} ${styles.christmasLine}`}>Merry Christmas unless you don&apos;t have my money then it is bah humbug!</div>
          <div className={`${styles.bubble} ${styles.newYearLine}`}>New year. Same number. You calling about a website?</div>
          <div className={styles.phoneGuy}>
            <InkSketch src="/art/phone-guy-beach.webp" width={1000} height={1250} />
            <svg className={styles.phoneLights} viewBox="0 0 144 180" aria-hidden="true">
              {/* Draped along the canopy's scalloped front edge, caught up at the rib tips, high above his head. */}
              <ChristmasLights points={[[19.3,36.7],[22.3,32.9],[26.9,31.5],[31.9,31.1],[36.9,30.7],[41.9,30.1],[46.9,28.9],[51.5,24.7],[54.8,27.9],[61.8,28.7],[69.8,28.9],[77.8,28.9],[85.8,28.9],[93.7,27.9],[97.1,26.7],[100.7,31.5],[107.7,33.1],[115.7,34.3],[123.7,35.3],[131.6,36.5]]} lit={[1, 3, 5, 9, 11, 13, 16, 18]} />
            </svg>
          </div>
        </aside>
      </div>
      <div className="contact-services">
        <Link href="/react-maintenance">
          <p className="page-kicker">01 / REACT SERVICES</p>
          <h3>Keep things moving. ↗</h3>
          <p>Explore my React maintenance services.</p>
        </Link>
        <Link href="/wordpress-maintenance">
          <p className="page-kicker">02 / WORDPRESS SERVICES</p>
          <h3>A little upkeep. ↗</h3>
          <p>Explore my WordPress maintenance services.</p>
        </Link>
      </div>
    </>
  );
}
