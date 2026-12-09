import Footer from "@/components/landing/Footer";
import Hero from "@/components/landing/Hero";
import Nav from "@/components/landing/Nav";
import RunSection from "@/components/landing/RunSection";
import SmoothScroll from "@/components/landing/SmoothScroll";
import World from "@/components/landing/World";
import { preload } from "react-dom";
import { builtOn, extras, problem, product, type Receipt } from "@/lib/landing";

function ReceiptCard({ label, status, amount, unit, rows }: Receipt) {
  return (
    <div className="receipt" aria-hidden="true">
      <p className="receipt-top">
        <span className="mono">{label}</span>
        <span>{status}</span>
      </p>
      <p className="receipt-amt mono">
        {amount} <span>{unit}</span>
      </p>
      {rows.map(([k, v]) => (
        <p key={k} className="receipt-row">
          <span>{k}</span>
          <span className="mono">{v}</span>
        </p>
      ))}
    </div>
  );
}

export default function Home() {
  // The hero photo is the largest thing on screen: start downloading it with the HTML, before the shader asks for it.
  preload("/brand/hero.jpg", { as: "image", fetchPriority: "high" });
  return (
    <div className="landing landing-home">
      <Nav />
      <main id="content">
        <Hero />
        <World />

        <div className="stack-strip">
          <p className="stack-label">Built on</p>
          <ul>
            {builtOn.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </div>

        <RunSection />

        <section id="why" className="section problem" aria-labelledby="problem-title">
          <p className="kicker">{problem.kicker}</p>
          <h2 id="problem-title" className="two-tone">
            {problem.title} <span>{problem.titleMuted}</span>
          </h2>
          <ul className="stats">
            {problem.stats.map((s) => (
              <li key={s.value}>
                <p className="stat-n">{s.value}</p>
                <p>{s.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="product" className="section features" aria-labelledby="features-title">
          <p className="kicker">{product.kicker}</p>
          <h2 id="features-title" className="two-tone">
            {product.title} <span>{product.titleMuted}</span>
          </h2>
          <ul className="feature-cards">
            {product.cards.map((card, i) => (
              <li
                key={card.title}
                className={`feature-card fc-${i}${card.receipt ? " fc-dots" : ""}`}
                style={card.image ? { backgroundImage: `url(${card.image})`, backgroundPosition: card.position } : undefined}
              >
                <h3>{card.title}</h3>
                {card.receipt && <ReceiptCard {...card.receipt} />}
                <p>{card.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="section" aria-labelledby="extras-title">
          <p className="kicker">{extras.kicker}</p>
          <h2 id="extras-title" className="two-tone">
            {extras.title} <span>{extras.titleMuted}</span>
          </h2>
          <dl className="feature-grid">
            {extras.items.map((f) => (
              <div key={f.title}>
                <dt>{f.title}</dt>
                <dd>{f.body}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <Footer />
      <SmoothScroll />
    </div>
  );
}
