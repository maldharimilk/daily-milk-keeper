import { Link } from "react-router-dom";
import { Milk } from "lucide-react";

const MarketingFooter = () => (
  <footer className="border-t border-border bg-card/50 py-10 mt-auto">
    <div className="container px-4">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-8 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Milk className="h-5 w-5" />
              </div>
              <span className="font-heading text-xl font-bold">Maldhari</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-xs">
              Milk delivery and dairy billing software for Indian vendors.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-sm">
            <div>
              <p className="font-semibold mb-3">Product</p>
              <ul className="space-y-2 text-muted-foreground">
                <li>
                  <Link to="/login" className="hover:text-foreground transition-colors">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/#pricing" className="hover:text-foreground transition-colors">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-foreground transition-colors">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="font-semibold mb-3">Legal</p>
              <ul className="space-y-2 text-muted-foreground">
                <li>
                  <Link to="/privacy" className="hover:text-foreground transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-foreground transition-colors">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/cookies" className="hover:text-foreground transition-colors">
                    Cookie Policy
                  </Link>
                </li>
                <li>
                  <Link to="/delete-account" className="hover:text-foreground transition-colors">
                    Delete account
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-border pt-6 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Maldhari. All rights reserved.</p>
        </div>
      </div>
    </div>
  </footer>
);

export default MarketingFooter;
