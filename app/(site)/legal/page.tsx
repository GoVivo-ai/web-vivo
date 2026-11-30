import type { Metadata } from "next";
import Link from "next/link";
import { getSiteContent } from "@/lib/content/store";
import { isPublished, LEGAL_CENTER, LEGAL_DOCS, legalLastUpdated } from "@/lib/legal";
import { SITE_URL } from "@/lib/seo";
import { SiteChrome } from "@/components/site/SiteChrome";
import { PrivacyChoicesButton } from "@/components/site/PrivacyChoicesButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Legal Center",
  description: "Every policy and set of terms for Go Vivo Inc. (govivo.ai) in one place.",
  alternates: { canonical: `${SITE_URL}/legal` },
};

export default async function Page() {
  const content = await getSiteContent();
  const groups = await Promise.all(
    LEGAL_CENTER.map(async (g) => ({
      heading: g.heading,
      docs: await Promise.all(
        g.docs
          .filter((d) => isPublished(d.slug))
          .map(async (d) => ({ ...d, title: LEGAL_DOCS[d.slug], updated: await legalLastUpdated(d.slug) })),
      ),
    })),
  );

  return (
    <SiteChrome settings={content.settings} activeGroup={null}>
      <section className="section section--navy on-dark legal-hero">
        <div className="container narrow">
          <span className="eyebrow">Legal</span>
          <h1>Legal Center</h1>
          <p className="legal-hero-lead">
            Every policy and set of terms that applies to govivo.ai and the Vivo platform. Questions about privacy go to{" "}
            <a href="mailto:privacy@govivo.ai">privacy@govivo.ai</a>.
          </p>
        </div>
      </section>
      <section className="section legal-section">
        <div className="container narrow">
          {groups.map((g) => (
            <div className="legal-group" key={g.heading}>
              <h2>{g.heading}</h2>
              <ul className="legal-list">
                {g.docs.map((d) => (
                  <li key={d.slug}>
                    <Link href={`/${d.slug}`}>
                      <span className="legal-list-title">{d.title}</span>
                      <span className="legal-list-summary">{d.summary}</span>
                      {d.updated && <span className="legal-list-date">Updated {d.updated}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="legal-group">
            <h2>Your choices</h2>
            <p className="legal-choices">
              Change your cookie choices at any time.{" "}
              <PrivacyChoicesButton label="Cookie Settings" />
            </p>
          </div>
        </div>
      </section>
    </SiteChrome>
  );
}
