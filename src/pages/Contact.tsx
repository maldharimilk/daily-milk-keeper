import { Link } from "react-router-dom";
import { Mail, MapPin, ArrowLeft, Milk } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import MarketingFooter from "@/components/MarketingFooter";

const Contact = () => (
  <div className="min-h-screen bg-background flex flex-col">
    <header className="border-b border-border bg-card/50">
      <div className="container flex items-center justify-between gap-4 px-4 py-4">
        <Link
          to="/"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>
        <Link to="/" className="flex items-center gap-2 font-heading font-bold">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Milk className="h-4 w-4" />
          </div>
          Maldhari
        </Link>
      </div>
    </header>

    <main className="container flex-1 px-4 py-10 sm:py-14 max-w-2xl">
      <h1 className="font-heading text-3xl sm:text-4xl font-bold mb-2">Contact</h1>
      <p className="text-muted-foreground mb-8">
        Support for Maldhari app, billing questions, privacy requests, and Play Store inquiries.
      </p>

      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              Email
            </CardTitle>
          </CardHeader>
          <CardContent>
            <a
              href="mailto:maldhari.in@gmail.com"
              className="text-primary font-medium hover:underline"
            >
              maldhari.in@gmail.com
            </a>
            <p className="text-sm text-muted-foreground mt-2">
              We usually reply within 1–2 business days.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              Business
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-1">
            <p className="font-medium text-foreground">Maldhari</p>
            <p>Gujarat, India</p>
            <p>
              Website:{" "}
              <a href="https://maldhari.in" className="text-primary hover:underline">
                maldhari.in
              </a>
            </p>
          </CardContent>
        </Card>
      </div>

      <p className="text-sm text-muted-foreground mt-8">
        For account deletion or data export requests, see our{" "}
        <Link to="/delete-account" className="text-primary hover:underline">
          Delete account page
        </Link>{" "}
        or email us from the mobile number registered on your account so we can verify ownership.
      </p>
    </main>

    <MarketingFooter />
  </div>
);

export default Contact;
