import type { Metadata } from "next";
import { getSiteConfigSafe } from "@/studio/lib/helpers";
import "./privacy.css";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How this website uses visitor data.",
  alternates: { canonical: "/privacy" },
  robots: { index: false, follow: true },
};

export default async function PrivacyPage() {
  const siteConfig = await getSiteConfigSafe();
  const email = siteConfig?.email;

  return (
    <div className="pv-page">
      <h1 className="pv-h1">Privacy Policy</h1>
      <p className="pv-date">Effective December 2026</p>
      <p>
        This Privacy Policy sets out how information is collected, used and disclosed when you access
        robertamascotto.com (the &ldquo;Site&rdquo;), operated by Roberta Mascotto.
      </p>

      <h2>1. Usage data and analytics</h2>
      <p>
        The Site uses Microsoft Clarity, a behavioral analytics service, to record information about your interaction with
        it, including pages viewed, clicks, scrolling activity and session replays, together with device and browser
        information. Such data may be collected by means of cookies and similar tracking technologies, and is used to
        analyze and improve the Site. Text entered into the contact form is masked from this service.
      </p>
      <p>
        Microsoft may also process such data for its own purposes, including advertising, in accordance with the{" "}
        <a href="https://privacy.microsoft.com/privacystatement" target="_blank" rel="noopener noreferrer">
          Microsoft Privacy Statement
        </a>
        .
      </p>

      <h2>2. Information you submit</h2>
      <p>
        Information you provide through the contact form is transmitted by email through Formspree, a third-party form
        processor, and is used solely to respond to and manage your inquiry.
      </p>

      <h2>3. Your choices</h2>
      <p>
        You may restrict or delete cookies through your browser settings. You may also request access to, or deletion of,
        any correspondence you have sent.
      </p>

      <h2>4. Contact</h2>
      {email && (
        <p>
          Inquiries regarding this Policy may be directed to <a href={`mailto:${email}`}>{email}</a>.
        </p>
      )}
    </div>
  );
}
