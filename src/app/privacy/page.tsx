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
  title: "Privacy Policy",
  description:
    "Learn how Greetty collects, uses, stores, and protects your account information, greeting cards, and uploaded assets.",
  alternates: getCanonicalAlternates("/privacy"),
  openGraph: {
    title: "Privacy Policy | Greetty",
    description:
      "Learn how Greetty collects, uses, stores, and protects your account information, greeting cards, and uploaded assets.",
    type: "website",
  },
};

export default function PrivacyPolicyPage() {
  const contactEmail = getContactEmail();

  const sections: LegalSectionItem[] = [
    {
      id: "information-we-collect",
      title: "Information We Collect",
      content: (
        <>
          <p>
            {SITE_NAME} collects only the information needed to operate our
            greeting card design studio, keep your account secure, and let you
            save, preview, export, and share your designs.
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong className="text-foreground">Authentication details:</strong>{" "}
              Managed through Clerk, including your user identifier, email
              address (used for sign-in, verification codes, and password
              resets), sign-in method, and username.
            </li>
            <li>
              <strong className="text-foreground">Profile data synced to our database:</strong>{" "}
              Your Clerk user ID, chosen username, optional display name,
              optional profile picture URL, and account creation timestamp.{" "}
              {SITE_NAME}&apos;s application database does not store your email
              address.
            </li>
            <li>
              <strong className="text-foreground">Designs and social interactions:</strong>{" "}
              Greeting card titles, fold layouts, dimensions, page design data,
              visibility settings, share slugs, saved template favorites, and
              any sharing invitations, notifications, likes, or comments created
              through supported features.
            </li>
            <li>
              <strong className="text-foreground">Uploaded media metadata:</strong>{" "}
              Files you upload (images and audio) plus associated metadata such
              as file type, storage key, byte size, owner ID, and upload time.
            </li>
            <li>
              <strong className="text-foreground">Optional AI prompt input:</strong>{" "}
              If you explicitly invoke the greeting text assistant, we process
              only the occasion, tone, and optional recipient name you submit to
              generate text.
            </li>
          </ul>
          <p>
            We do not integrate third-party advertising networks, sell personal
            information, or build behavioral ad profiles.
          </p>
        </>
      ),
    },
    {
      id: "account-registration-and-auth",
      title: "Account Registration and Authentication",
      content: (
        <p>
          Creating an account is required to save personal greeting cards,
          upload media, favorite templates, and manage your profile. You can
          browse the public homepage, public template gallery, and legal pages
          without signing in. Authentication is handled by Clerk, which issues
          and verifies secure session tokens and supports email + password login
          as well as usernames.
        </p>
      ),
    },
    {
      id: "google-oauth-and-providers",
      title: "Google OAuth and Third-Party Authentication Providers",
      content: (
        <>
          <p>
            You may choose to sign in using Google, Facebook, or GitHub through
            Clerk. Depending on the permissions you grant during authorization,
            those providers may share basic profile information with Clerk, such
            as your name, email address, and profile picture.
          </p>
          <p>
            When your account is synced to {SITE_NAME}&apos;s application
            database via Clerk webhooks or on first sign-in, we store only your
            Clerk user ID, username, display name, and avatar URL—never your
            email address or OAuth passwords. We request only standard identity
            scopes needed to authenticate your account and do not request access
            to Google Drive, Gmail, contacts, or other unrelated Google data.
          </p>
        </>
      ),
    },
    {
      id: "profile-and-account-info",
      title: "Profile and Account Information",
      content: (
        <p>
          You can view and manage your authentication methods, display name,
          username, and profile photo through your account settings on{" "}
          <Link href="/profile" className="font-medium text-primary hover:underline">
            /profile
          </Link>
          . When your profile changes in Clerk, updated non-email profile fields
          are synchronized to our database so your designs and any shared items
          reflect your current username and avatar.
        </p>
      ),
    },
    {
      id: "cards-assets-and-designs",
      title: "User-Created Greeting Cards, Uploaded Assets, and Designs",
      content: (
        <>
          <p>
            Cards you create are stored as structured JSON documents (layouts,
            shapes, text, styling, backgrounds, and animations) associated with
            your account. Cards are private by default unless you choose to make
            a card public or share it with another user.
          </p>
          <p>
            Uploaded files (PNG, JPEG, WebP, or GIF images, and MP3, WAV, or OGG
            audio, currently limited to 5 MB per file) are stored in a private
            object storage bucket and accessed via short-lived presigned URLs.
            Image and PDF exports are generated in your browser rather than
            stored on our servers.
          </p>
        </>
      ),
    },
    {
      id: "how-we-use-information",
      title: "How We Use Collected Information",
      content: (
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Authenticate you and maintain secure sign-in sessions.</li>
          <li>
            Store, autosave, render (in 2D and 3D), export, and restore your
            greeting cards and uploaded assets.
          </li>
          <li>
            Enforce server-side ownership, access control, upload validation,
            and administrative permissions.
          </li>
          <li>
            Support template favorites, sharing permissions, and optional
            in-app notifications or greetings you explicitly request.
          </li>
          <li>
            Detect abuse, diagnose technical errors, and maintain platform
            reliability.
          </li>
        </ul>
      ),
    },
    {
      id: "data-storage-and-security",
      title: "Data Storage and Security",
      content: (
        <>
          <p>
            Application records are stored in PostgreSQL hosted on Neon, and
            uploaded assets are stored in Neon Object Storage (an S3-compatible
            private bucket). Communications between your browser, {SITE_NAME},
            and our providers use HTTPS/TLS encryption in transit.
          </p>
          <p>
            We enforce server-side authentication and ownership checks on card
            reads, writes, uploads, and favorites; validate request payloads
            with strict schemas; verify Clerk webhook signatures; restrict file
            types and sizes; and never expose user email addresses in
            application search records. No internet service can guarantee
            absolute security, so please use a strong unique password or trusted
            OAuth provider.
          </p>
        </>
      ),
    },
    {
      id: "cookies-and-sessions",
      title: "Cookies and Authentication Sessions",
      content: (
        <p>
          {SITE_NAME} relies on strictly necessary cookies and tokens set by
          Clerk to maintain your authenticated session, protect against
          cross-site request forgery, and route authentication handshakes. On
          installable web app builds, a service worker caches static shell
          resources in your browser to improve responsiveness. We do not use
          advertising or cross-site tracking cookies.
        </p>
      ),
    },
    {
      id: "third-party-services",
      title: "Third-Party Services",
      content: (
        <>
          <p>
            {SITE_NAME} relies on the following infrastructure and platform
            services to deliver the application:
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong className="text-foreground">Clerk:</strong> Authentication,
              OAuth sign-in (Google, Facebook, GitHub), email verification and
              password reset codes, session management, and user profile syncing.
            </li>
            <li>
              <strong className="text-foreground">Neon:</strong> Managed
              PostgreSQL database, private S3-compatible object storage for
              uploads, and supporting platform infrastructure (including optional
              realtime synchronization, serverless functions, and optional AI
              gateway endpoints when enabled).
            </li>
            <li>
              <strong className="text-foreground">Hosting provider:</strong>{" "}
              Serves the web application, static assets, and API routes over
              encrypted connections and processes standard server request logs
              (such as IP address, browser type, and request path).
            </li>
          </ul>
          <p>
            Each provider processes data under its own privacy terms and
            security practices.
          </p>
        </>
      ),
    },
    {
      id: "data-sharing-and-disclosure",
      title: "Data Sharing and Disclosure",
      content: (
        <>
          <p>We do not sell or rent your personal data. We share data only:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong className="text-foreground">At your direction:</strong>{" "}
              When you enable a public link or share a card with another user.
            </li>
            <li>
              <strong className="text-foreground">With service providers:</strong>{" "}
              Clerk, Neon, and our hosting provider strictly as needed to run
              the service.
            </li>
            <li>
              <strong className="text-foreground">For legal or safety reasons:</strong>{" "}
              If required by law or necessary to protect the security, rights,
              or integrity of {SITE_NAME} and its users.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "data-retention",
      title: "Data Retention",
      content: (
        <p>
          We keep your account profile, greeting cards, template favorites, and
          uploaded assets for as long as your account remains active or until
          you delete them. If you delete a card or your account, associated
          database records are removed immediately from the live database, and
          deleted items may remain temporarily in encrypted provider backups
          until those backups rotate out according to the provider&apos;s
          retention schedule.
        </p>
      ),
    },
    {
      id: "user-rights-and-deletion",
      title: "User Rights and Account Deletion",
      content: (
        <>
          <p>
            Depending on where you live, you may have rights to access, correct,
            export, or delete your personal information, or to withdraw consent
            for optional processing.
          </p>
          <p>
            You can update your profile or delete your account directly from{" "}
            <Link href="/profile" className="font-medium text-primary hover:underline">
              /profile
            </Link>
            . Deleting your Clerk account triggers a verified webhook that
            cascades deletion of your {SITE_NAME} profile, owned cards, pages,
            asset records, favorites, shares, likes, and comments. You can also
            revoke {SITE_NAME}&apos;s Google access at any time from your Google
            Account security settings.
          </p>
        </>
      ),
    },
    {
      id: "childrens-privacy",
      title: "Children's Privacy",
      content: (
        <p>
          {SITE_NAME} is not directed to children under the age of 13 (or the
          minimum age required by applicable local law to consent to online
          services), and we do not knowingly collect personal information from
          children. If you believe a child has created an account without
          appropriate consent, please contact us so we can remove the account
          and associated data.
        </p>
      ),
    },
    {
      id: "changes-to-policy",
      title: "Changes to This Policy",
      content: (
        <p>
          We may update this Privacy Policy as {SITE_NAME} adds features or
          changes infrastructure providers. When we make updates, we will revise
          the effective date at the top of this page (currently{" "}
          {LEGAL_EFFECTIVE_DATE}). Continued use of {SITE_NAME} after changes
          take effect indicates acceptance of the updated policy.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Contact Information",
      content: contactEmail ? (
        <p>
          For privacy questions, data access requests, or deletion inquiries,
          contact us at{" "}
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
          environment variable to display a verified support or privacy email
          address on this page.
        </p>
      ),
    },
  ];

  return (
    <LegalPageShell
      title="Privacy Policy"
      subtitle={`How ${SITE_NAME} handles account information, Google OAuth sign-in, greeting card designs, uploaded assets, and third-party services.`}
      currentPath="/privacy"
      sections={sections}
    />
  );
}
