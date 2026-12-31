import type { Metadata } from "next";
import Link from "next/link";
import {
  LegalPageShell,
  type LegalSectionItem,
} from "@/components/legal-page-shell";
import {
  LEGAL_EFFECTIVE_DATE,
  SITE_NAME,
  getCanonicalAlternates,
  getContactEmail,
} from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Read the terms governing your use of Greetty, including account responsibilities, user-generated designs, uploads, and acceptable use.",
  alternates: getCanonicalAlternates("/terms"),
  openGraph: {
    title: "Terms of Service | Greetty",
    description:
      "Read the terms governing your use of Greetty, including account responsibilities, user-generated designs, uploads, and acceptable use.",
    type: "website",
  },
};

export default function TermsOfServicePage() {
  const contactEmail = getContactEmail();

  const sections: LegalSectionItem[] = [
    {
      id: "acceptance-of-terms",
      title: "Acceptance of Terms",
      content: (
        <p>
          By accessing or using {SITE_NAME}, including browsing public templates,
          creating an account, designing greeting cards, uploading media, or
          exporting files, you agree to be bound by these Terms of Service and
          our{" "}
          <Link href="/privacy" className="font-medium text-primary hover:underline">
            Privacy Policy
          </Link>
          . If you do not agree to these terms, please do not use the service.
        </p>
      ),
    },
    {
      id: "description-of-service",
      title: "Description of Greetty",
      content: (
        <p>
          {SITE_NAME} is an online greeting card design studio where users can
          create, customize, animate, preview in 2D and 3D, export, and share
          foldable and flat digital greeting cards using built-in templates and
          user-supplied content.
        </p>
      ),
    },
    {
      id: "account-registration",
      title: "Account Registration and Responsibilities",
      content: (
        <>
          <p>
            Some features—such as saving cards, uploading assets, favoriting
            templates, and managing a profile—require an account authenticated
            through Clerk (via email and password or supported OAuth providers
            such as Google, Facebook, and GitHub).
          </p>
          <p>
            You are responsible for maintaining the confidentiality of your
            login credentials, selecting a respectful and lawful username, and
            all activity occurring under your account. Provide accurate account
            information and notify the operator promptly if you suspect
            unauthorized access.
          </p>
        </>
      ),
    },
    {
      id: "acceptable-use",
      title: "Acceptable Use",
      content: (
        <p>
          You agree to use {SITE_NAME} responsibly and in compliance with
          applicable laws. Cards, uploads, comments, and shared links must not
          harass, deceive, impersonate others, distribute malware, or infringe
          the privacy or legal rights of any person.
        </p>
      ),
    },
    {
      id: "user-generated-content",
      title: "User-Generated Content and Ownership",
      content: (
        <>
          <p>
            You retain ownership of the original text, layouts, and content you
            create in {SITE_NAME} (&ldquo;User Content&rdquo;). By uploading or
            saving User Content, you grant {SITE_NAME} a limited, non-exclusive,
            worldwide, royalty-free license solely to host, store, render,
            process, export, and—when you choose to share or make a card
            public—display that content as necessary to provide the service.
          </p>
          <p>
            Customizing a built-in template creates an independent copy under
            your account and does not modify the original template or transfer
            ownership of {SITE_NAME}&apos;s underlying template assets.
          </p>
        </>
      ),
    },
    {
      id: "uploaded-images-and-assets",
      title: "Uploaded Images and Third-Party Assets",
      content: (
        <p>
          When you upload images, audio, or other assets to {SITE_NAME}, you
          represent that you own the rights to use them or have obtained
          necessary permission from the rights holder. Uploads must conform to
          supported file types (PNG, JPEG, WebP, GIF, MP3, WAV, OGG) and size
          limits enforced by the platform (currently up to 5 MB per file). Do
          not upload confidential documents, sensitive personal records, or
          copyrighted material without authorization.
        </p>
      ),
    },
    {
      id: "intellectual-property",
      title: "Intellectual Property",
      content: (
        <p>
          The {SITE_NAME} web application, visual design, brand identity, logo,
          source code, software features, and built-in template designs (excluding
          your User Content and third-party open-source components under their
          respective licenses) remain the property of {SITE_NAME} and its
          contributors. You may not copy, resell, redistribute, or reverse
          engineer the platform except as permitted by applicable law or open
          source licenses.
        </p>
      ),
    },
    {
      id: "prohibited-activities",
      title: "Prohibited Activities",
      content: (
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Uploading unlawful, defamatory, sexually explicit, hateful, or
            abusive content, or material infringing intellectual property
            rights.
          </li>
          <li>
            Attempting to bypass authentication, server-side ownership checks,
            upload limits, rate limits, or administrator access controls.
          </li>
          <li>
            Accessing another user&apos;s private cards, uploads, or account
            without authorization, or tampering with share links.
          </li>
          <li>
            Probing, scraping, overloading, or disrupting {SITE_NAME} or its
            infrastructure providers (including Clerk, Neon, or hosting).
          </li>
          <li>
            Using {SITE_NAME} to send spam, phishing links, or malicious
            payloads.
          </li>
        </ul>
      ),
    },
    {
      id: "service-availability",
      title: "Service Availability and Limitations",
      content: (
        <p>
          {SITE_NAME} is provided on a continuous-improvement basis. Features,
          storage quotas, file limits, supported formats, export capabilities
          (including browser-based rendering and optional AI features), and
          templates may change, be temporarily interrupted, or be discontinued at
          any time. We recommend exporting or backing up copies of important
          greeting cards.
        </p>
      ),
    },
    {
      id: "suspension-and-termination",
      title: "Account Suspension and Termination",
      content: (
        <p>
          You may stop using {SITE_NAME} and delete your account at any time
          through{" "}
          <Link href="/profile" className="font-medium text-primary hover:underline">
            /profile
          </Link>
          . We reserve the right to restrict, suspend, or terminate accounts or
          remove content that violates these terms, creates security risks, or
          harms other users or the platform.
        </p>
      ),
    },
    {
      id: "disclaimer-of-warranties",
      title: "Disclaimer of Warranties",
      content: (
        <p>
          To the fullest extent permitted by law, {SITE_NAME} is provided
          &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties
          of any kind, whether express, implied, or statutory, including
          implied warranties of merchantability, fitness for a particular
          purpose, non-infringement, or uninterrupted error-free operation.
        </p>
      ),
    },
    {
      id: "limitation-of-liability",
      title: "Limitation of Liability",
      content: (
        <p>
          To the fullest extent permitted by applicable law, {SITE_NAME}, its
          operators, and contributors will not be liable for any indirect,
          incidental, special, consequential, or punitive damages, or any loss
          of data, content, profits, or goodwill arising out of or relating to
          your use of—or inability to use—the service.
        </p>
      ),
    },
    {
      id: "changes-to-terms",
      title: "Changes to Terms",
      content: (
        <p>
          We may revise these Terms of Service from time to time. Updated terms
          will be posted on this page with an updated effective date (currently{" "}
          {LEGAL_EFFECTIVE_DATE}). By continuing to use {SITE_NAME} after
          revisions are published, you agree to the updated terms.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Contact Information",
      content: contactEmail ? (
        <p>
          If you have questions about these Terms of Service, contact us at{" "}
          <a
            href={`mailto:${contactEmail}`}
            className="font-medium text-primary hover:underline"
          >
            {contactEmail}
          </a>
          .
        </p>
      ) : (
        <p className="rounded-xl border border-dashed border-border bg-muted/40 px-4 py-3 text-foreground">
          <strong>Configurable contact email:</strong> Set the{" "}
          <code className="font-mono text-xs">NEXT_PUBLIC_CONTACT_EMAIL</code>{" "}
          environment variable to display a verified support contact email on
          this page.
        </p>
      ),
    },
  ];

  return (
    <LegalPageShell
      title="Terms of Service"
      subtitle={`Rules, responsibilities, and content ownership terms for using ${SITE_NAME}.`}
      currentPath="/terms"
      notice={
        <>
          <strong>Notice:</strong> These terms are provided as a standard
          product draft tailored to {SITE_NAME}&apos;s current functionality and
          have not been reviewed by a licensed attorney. Update them with
          legal-counsel review and your operator details as needed before
          relying on them for formal legal compliance.
        </>
      }
      sections={sections}
    />
  );
}
