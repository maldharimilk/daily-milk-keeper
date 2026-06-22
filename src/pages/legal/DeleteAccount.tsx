import { Link } from "react-router-dom";
import LegalPageShell from "@/components/legal/LegalPageShell";

const DeleteAccount = () => (
  <LegalPageShell title="Delete Your Account" lastUpdated="17 June 2026">
    <p>
      This page explains how Maldhari users can request deletion of their account and associated
      data. You can use this page to submit a deletion request for accounts created in the Maldhari
      mobile app or at{" "}
      <a href="https://maldhari.in" className="text-primary hover:underline">
        maldhari.in
      </a>
      .
    </p>

    <h2>1. How to request account deletion</h2>
    <p>To delete your Maldhari account, email us from the mobile number registered on your account:</p>
    <ol className="list-decimal pl-6 space-y-2 text-muted-foreground">
      <li>
        Send an email to{" "}
        <a href="mailto:maldhari.in@gmail.com" className="text-primary hover:underline">
          maldhari.in@gmail.com
        </a>{" "}
        with the subject line <strong className="text-foreground">Delete my Maldhari account</strong>.
      </li>
      <li>
        Include your registered <strong className="text-foreground">mobile number</strong> and, if
        available, your business name so we can verify ownership.
      </li>
      <li>
        We will confirm your request by reply email, usually within <strong className="text-foreground">1–2 business days</strong>.
      </li>
      <li>
        After verification, we delete your account and associated data within{" "}
        <strong className="text-foreground">30 days</strong>, unless a shorter period is required by
        law.
      </li>
    </ol>

    <h2>2. What data is deleted</h2>
    <p>When your account is deleted, we remove or anonymize data linked to your account, including:</p>
    <ul>
      <li>Your login profile (mobile number, name, language, PIN hash).</li>
      <li>Customer records you created (names, phone numbers, addresses, prices).</li>
      <li>Daily milk entries, payments, bill items, and billing summaries.</li>
      <li>Income and expense records stored under your account.</li>
      <li>Subscription status and payment records tied to your user ID.</li>
      <li>Shareable customer bill links generated for your customers.</li>
    </ul>

    <h2>3. Data that may be retained</h2>
    <p>We may keep limited information only when required for legal, tax, or fraud-prevention purposes, such as:</p>
    <ul>
      <li>
        App-store purchase records already held by Google Play or Apple (managed under their
        policies).
      </li>
      <li>
        Aggregated or anonymized analytics that cannot identify you or your customers.
      </li>
      <li>
        Backup copies for up to <strong className="text-foreground">90 days</strong> before they are
        permanently purged from our systems.
      </li>
    </ul>

    <h2>4. Google Play subscriptions</h2>
    <p>
      Deleting your Maldhari account does not automatically cancel a Google Play or Apple
      subscription. Cancel the subscription in Google Play or App Store settings if you no longer
      want to be billed.
    </p>

    <h2>5. Customer bill links</h2>
    <p>
      After account deletion, previously shared bill links will stop working. Customers will no
      longer be able to open those links.
    </p>

    <h2>6. Questions</h2>
    <p>
      For privacy or data-export requests before deletion, see our{" "}
      <Link to="/privacy" className="text-primary hover:underline">
        Privacy Policy
      </Link>{" "}
      or{" "}
      <Link to="/contact" className="text-primary hover:underline">
        Contact page
      </Link>
      .
    </p>
  </LegalPageShell>
);

export default DeleteAccount;
