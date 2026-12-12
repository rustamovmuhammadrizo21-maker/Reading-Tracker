import { ArrowUpRight } from "lucide-react";

const OWNER_NAME = "Muhammadrizo Rustamov";
const PORTFOLIO_URL = "https://mukhamamdrizos-portfolio.web.app/";

/** "Site owner" block: the owner's animated name and a link to his portfolio. */
export default function OwnerCredit({ compact = false }) {
  let index = 0;

  return (
    <div className={`owner-credit${compact ? " is-compact" : ""}`}>
      <span className="owner-label">Site owner</span>
      <div className="owner-row">
        <span className="owner-name" aria-label={OWNER_NAME}>
          {OWNER_NAME.split(" ").map((word) => (
            <span key={word} className="owner-word" aria-hidden="true">
              {[...word].map((char) => {
                const i = index++;
                return (
                  <span key={i} className="owner-letter" style={{ "--i": i }}>
                    {char}
                  </span>
                );
              })}
            </span>
          ))}
        </span>
        <a
          className="owner-link"
          href={PORTFOLIO_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          About him <ArrowUpRight size={14} />
        </a>
      </div>
    </div>
  );
}
