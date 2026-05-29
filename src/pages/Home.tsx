import { Link, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { 
  Milk, 
  Users, 
  CalendarDays, 
  Receipt, 
  BarChart3, 
  Smartphone, 
  Cloud, 
  Shield, 
  Zap, 
  CheckCircle2, 
  ArrowRight,
  Droplets,
  Wallet,
  TrendingUp,
  FileText,
  Globe
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";

const Home = () => {
  const { isAuthenticated } = useAuth();

  // Redirect authenticated users to dashboard
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  const features = [
    {
      icon: CalendarDays,
      title: "Daily Milk Entry",
      description: "Record morning and evening milk collection with ease. Quick entry system saves time.",
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      icon: Users,
      title: "Customer Management",
      description: "Manage all your customers in one place. Track their milk consumption and payment history.",
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      icon: Receipt,
      title: "Automated Billing",
      description: "Generate bills automatically. Create professional PDF invoices in seconds.",
      color: "text-purple-600",
      bgColor: "bg-purple-50",
    },
    {
      icon: BarChart3,
      title: "Analytics & Reports",
      description: "Track income, expenses, and profits. Get insights into your dairy business performance.",
      color: "text-orange-600",
      bgColor: "bg-orange-50",
    },
    {
      icon: Smartphone,
      title: "Mobile Friendly",
      description: "Works seamlessly on mobile, tablet, and desktop. Access your data anywhere, anytime.",
      color: "text-pink-600",
      bgColor: "bg-pink-50",
    },
    {
      icon: Cloud,
      title: "Cloud Sync",
      description: "Your data is safely stored in the cloud. Never lose your records, access from any device.",
      color: "text-cyan-600",
      bgColor: "bg-cyan-50",
    },
  ];

  const benefits = [
    {
      icon: Zap,
      title: "Save Time",
      description: "Automate your daily tasks and focus on what matters most - your dairy business.",
    },
    {
      icon: Shield,
      title: "Secure & Reliable",
      description: "Your data is protected with enterprise-grade security. Regular backups ensure data safety.",
    },
    {
      icon: TrendingUp,
      title: "Grow Your Business",
      description: "Make informed decisions with detailed analytics and reports. Track your growth over time.",
    },
    {
      icon: Globe,
      title: "Multi-Language",
      description: "Available in multiple languages. Use the app in your preferred language.",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-primary/5">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
        <div className="container relative px-4 py-20 sm:py-28 lg:py-32">
          <div className="mx-auto max-w-4xl text-center">
            <Badge className="mb-6 px-4 py-1.5 text-sm font-semibold bg-primary/10 text-primary border-primary/20">
              <Milk className="mr-2 h-4 w-4" />
              Dairy Management Made Simple
            </Badge>
            
            <h1 className="mb-6 text-4xl font-heading font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
              <span className="bg-gradient-to-r from-primary via-primary/80 to-primary/60 bg-clip-text text-transparent">
                Maldhari Milk
              </span>
              <br />
              <span className="text-foreground">Management System</span>
            </h1>
            
            <p className="mb-10 text-lg text-muted-foreground sm:text-xl md:text-2xl max-w-2xl mx-auto leading-relaxed">
              Streamline your dairy operations with our comprehensive milk management platform. 
              Track customers, manage billing, and grow your business effortlessly.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <Button 
                asChild 
                size="lg" 
                className="text-base px-8 py-6 h-auto shadow-lg hover:shadow-xl transition-all"
              >
                <Link to="/login">
                  Get Started Free
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button 
                asChild 
                variant="outline" 
                size="lg" 
                className="text-base px-8 py-6 h-auto border-2"
              >
                <Link to="/login">
                  Sign In
                </Link>
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-2xl mx-auto mt-16">
              <div className="text-center">
                <div className="text-3xl sm:text-4xl font-bold text-primary mb-1">100%</div>
                <div className="text-sm text-muted-foreground">Free to Start</div>
              </div>
              <div className="text-center">
                <div className="text-3xl sm:text-4xl font-bold text-primary mb-1">24/7</div>
                <div className="text-sm text-muted-foreground">Cloud Access</div>
              </div>
              <div className="text-center">
                <div className="text-3xl sm:text-4xl font-bold text-primary mb-1">1000+</div>
                <div className="text-sm text-muted-foreground">Happy Users</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 sm:py-24 lg:py-28 bg-card/50">
        <div className="container px-4">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold mb-4">
              Everything You Need to Manage Your Dairy
            </h2>
            <p className="text-lg text-muted-foreground">
              Powerful features designed to simplify your daily operations and boost productivity
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {features.map((feature, index) => (
              <Card 
                key={index} 
                className="border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg group"
              >
                <CardHeader>
                  <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${feature.bgColor} mb-4 group-hover:scale-110 transition-transform`}>
                    <feature.icon className={`h-6 w-6 ${feature.color}`} />
                  </div>
                  <CardTitle className="text-xl font-heading">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 sm:py-24 lg:py-28">
        <div className="container px-4">
          <div className="mx-auto max-w-4xl">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold mb-4">
                Why Choose Maldhari?
              </h2>
              <p className="text-lg text-muted-foreground">
                Built for dairy farmers, by dairy farmers
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {benefits.map((benefit, index) => (
                <div 
                  key={index}
                  className="flex gap-4 p-6 rounded-xl bg-card border border-border hover:border-primary/50 transition-all group"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary flex-shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <benefit.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-heading font-semibold mb-2">{benefit.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{benefit.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 sm:py-24 lg:py-28 bg-card/50">
        <div className="container px-4">
          <div className="mx-auto max-w-4xl">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold mb-4">
                How It Works
              </h2>
              <p className="text-lg text-muted-foreground">
                Get started in minutes, not hours
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground text-2xl font-bold mb-4">
                  1
                </div>
                <h3 className="text-xl font-heading font-semibold mb-2">Sign Up</h3>
                <p className="text-muted-foreground">
                  Create your account in seconds. No credit card required.
                </p>
              </div>
              <div className="text-center">
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground text-2xl font-bold mb-4">
                  2
                </div>
                <h3 className="text-xl font-heading font-semibold mb-2">Add Customers</h3>
                <p className="text-muted-foreground">
                  Add your customers and set their default milk quantities.
                </p>
              </div>
              <div className="text-center">
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground text-2xl font-bold mb-4">
                  3
                </div>
                <h3 className="text-xl font-heading font-semibold mb-2">Start Managing</h3>
                <p className="text-muted-foreground">
                  Record daily entries, generate bills, and track your business.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 sm:py-24 lg:py-28">
        <div className="container px-4">
          <div className="mx-auto max-w-3xl">
            <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/10 via-primary/5 to-background p-8 sm:p-12 text-center">
              <CardHeader className="pb-4">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Milk className="h-8 w-8" />
                </div>
                <CardTitle className="text-3xl sm:text-4xl font-heading font-bold mb-4">
                  Ready to Transform Your Dairy Business?
                </CardTitle>
                <CardDescription className="text-lg">
                  Join thousands of dairy farmers who trust Maldhari for their daily operations.
                  Start your free trial today!
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Button 
                    asChild 
                    size="lg" 
                    className="text-base px-8 py-6 h-auto shadow-lg hover:shadow-xl transition-all"
                  >
                    <Link to="/login">
                      Start Free Trial
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                  <Button 
                    asChild 
                    variant="outline" 
                    size="lg" 
                    className="text-base px-8 py-6 h-auto border-2"
                  >
                    <Link to="/login">
                      Learn More
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card/50 py-12">
        <div className="container px-4">
          <div className="mx-auto max-w-4xl">
            <div className="flex flex-col items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Milk className="h-5 w-5" />
                </div>
                <span className="font-heading text-xl font-bold">Maldhari</span>
              </div>
              <p className="text-sm text-muted-foreground text-center">
                © {new Date().getFullYear()} Maldhari Milk Management. All rights reserved.
              </p>
              <p className="text-sm text-muted-foreground text-center">
                <span className="font-bold">Powered by</span> Jograna Ghanshyambhai Samtabhai
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
