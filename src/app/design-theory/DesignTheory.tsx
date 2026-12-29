import Link from "next/link";
import { EndNote } from "@/components/beachmag/interior-parts";
import { COLOR_GROUPS } from "@/data/design-system";
import { CHAPTERS, IDEA_COUNT, type Idea } from "@/data/design-theory";
import { ColorChart } from "./ColorChart";
import { IdeaDemo } from "./IdeaDemo";
import { OpenAll } from "./OpenAll";
import "@/components/beachmag/design-theory.css";

/* /design-theory: why the site looks the way it does. /design-system lists the
 * parts; this page gives the reasons. It replaced /color-guide, which
 * documented the earlier site's blue palette. The words are in
 * src/data/design-theory.ts. */

const COLOR_COUNT = COLOR_GROUPS.reduce((sum, group) => sum + group.tokens.length, 0);
const ORDER = CHAPTERS.flatMap((chapter) => chapter.ideas.map((idea) => idea.id));

function IdeaRow({ idea, open }: { idea: Idea; open: boolean }) {
  return (
    <details className="dt-idea" open={open}>
      <summary>
        <span className="dt-idea__num" aria-hidden="true">{String(ORDER.indexOf(idea.id) + 1).padStart(2, "0")}</span>
        <h3>{idea.title}</h3>
        <span className="dt-idea__name">{idea.name}</span>
        <span className="dt-idea__mark" aria-hidden="true" />
      </summary>
      <div className="dt-idea__body">
        <IdeaDemo id={idea.id} />
        <p className="dt-try"><b>Try it:</b> {idea.tryIt}</p>
        <dl>
          <div><dt>Why</dt><dd>{idea.why}</dd></div>
          <div><dt>Here</dt><dd>{idea.here}</dd></div>
          <div><dt>Rule</dt><dd>{idea.rule}</dd></div>
        </dl>
      </div>
    </details>
  );
}

export default function DesignTheory() {
  return (
    <div className="dt">
      <header className="dt-top">
        <div>
          <p className="page-kicker">Design theory · {IDEA_COUNT} ideas</p>
          <h1>Why it looks <em>like this.</em></h1>
        </div>
        <aside className="dt-note" aria-label="The short version">
          <p>The short version</p>
          <p>Quiet paper, dark ink, one loud color, and nothing you have to squint at.</p>
        </aside>
      </header>

      <div className="dt-layout">
        <nav className="dt-box dt-index" aria-label="Chapters">
          <p className="dt-box__label">{CHAPTERS.length} chapters</p>
          <ul>
            <li><a href="#chart"><b>Chart</b><span>Pick a color</span><i>{COLOR_COUNT}</i></a></li>
            {CHAPTERS.map((chapter) => (
              <li key={chapter.id}>
                <a href={`#${chapter.id}`}><b>{chapter.title}</b><span>{chapter.note}</span><i>{chapter.ideas.length}</i></a>
              </li>
            ))}
          </ul>
          <p>Click a square to meet a color. Click a line to open an idea.</p>
        </nav>

        <div className="dt-main">
          <section id="chart" aria-labelledby="chart-h">
            <div className="dt-head">
              <h2 id="chart-h">The <em>paint.</em></h2>
              <p>{COLOR_COUNT} colors · {COLOR_GROUPS.length} families · 1 accent</p>
            </div>
            <ColorChart />
            <p className="dt-caption">These are the real colors, read from the site&rsquo;s stylesheet. The parts they paint are in the <Link href="/design-system">design system</Link>.</p>
          </section>

          <div className="dt-all"><OpenAll count={IDEA_COUNT} /></div>

          {CHAPTERS.map((chapter) => (
            <section key={chapter.id} id={chapter.id} className="dt-chapter" aria-labelledby={`${chapter.id}-h`}>
              <div className="dt-head">
                <h2 id={`${chapter.id}-h`}>{chapter.title}</h2>
                <p>{chapter.ideas.length} ideas · {chapter.note}</p>
              </div>
              {chapter.ideas.map((idea, index) => <IdeaRow key={idea.id} idea={idea} open={index === 0} />)}
            </section>
          ))}
        </div>
      </div>
      <EndNote line="That's the why. Here's the what." href="/design-system" label="See the design system" />
    </div>
  );
}
