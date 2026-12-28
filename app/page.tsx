import Link from "next/link";
import { Phone, MessageSquare, Calendar, CheckCircle, ArrowRight, Zap, Shield, Clock } from "lucide-react";
import { branding } from "@/lib/branding";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="border-b border-slate-100 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-blue-600" />
            <span className="font-bold text-slate-900">{branding.fullProductName}</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-sm text-slate-600 hover:text-slate-900 font-medium">
              Dashboard
            </Link>
            <Link
              href="/dashboard"
              className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              {branding.ctaSecondary}
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-6 py-24 max-w-6xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-medium mb-6">
          <Zap className="w-3.5 h-3.5" />
          Built for plumbers, by people who understand the trade
        </div>
        <h1 className="text-5xl md:text-6xl font-bold text-slate-900 mb-6 leading-tight">
          {branding.headline}
        </h1>
        <p className="text-xl text-slate-500 max-w-2xl mx-auto mb-10">
          {branding.subheadline}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-lg text-base font-semibold hover:bg-blue-700 transition-colors"
          >
            {branding.ctaSecondary}
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/conversations"
            className="inline-flex items-center justify-center gap-2 border border-slate-300 text-slate-700 px-8 py-4 rounded-lg text-base font-semibold hover:bg-slate-50 transition-colors"
          >
            {branding.ctaPrimary}
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-slate-50 py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-4">How it works</h2>
          <p className="text-slate-500 text-center mb-12 max-w-xl mx-auto">
            Three steps from missed call to booked job. No staff required.
          </p>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                icon: Phone,
                title: "You miss a call",
                description: "A potential customer calls while you're on the job. CallCatcher detects the missed call instantly.",
              },
              {
                step: "02",
                icon: MessageSquare,
                title: "We text them back",
                description: "Within seconds, they get a professional SMS. We ask what they need, classify the job, and offer real booking slots.",
              },
              {
                step: "03",
                icon: Calendar,
                title: "The job is booked",
                description: "They pick a time. It goes straight to your calendar. You get notified. No back-and-forth, no lost leads.",
              },
            ].map(({ step, icon: Icon, title, description }) => (
              <div key={step} className="bg-white rounded-xl p-8 border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-4xl font-bold text-slate-100">{step}</span>
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <Icon className="w-5 h-5 text-blue-600" />
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">Built for service businesses</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                icon: Zap,
                title: "Responds in seconds",
                description: "Automatic SMS within seconds of a missed call. Customers expect fast — we deliver it.",
              },
              {
                icon: Calendar,
                title: "Real booking slots",
                description: "We check your actual calendar and offer only real available times. No double-booking.",
              },
              {
                icon: Shield,
                title: "Knows when to hand off",
                description: "Emergency? Angry customer? The system escalates immediately and notifies you.",
              },
              {
                icon: Clock,
                title: "Works while you're working",
                description: "On a job site, in a crawl space, driving — missed calls become booked jobs automatically.",
              },
              {
                icon: CheckCircle,
                title: "Smart job classification",
                description: "Leak, clog, water heater, sewer — we qualify the job type before you even call back.",
              },
              {
                icon: Phone,
                title: "No voice AI. No robots.",
                description: "Just professional SMS. Clear, calm, and practical — exactly how a real dispatcher would handle it.",
              },
            ].map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex gap-4 p-6 rounded-lg hover:bg-slate-50 transition-colors">
                <div className="flex-shrink-0 p-2 bg-blue-50 rounded-lg h-fit">
                  <Icon className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 mb-1">{title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-slate-900 py-20 px-6 text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-4">
            Stop leaving money on the table.
          </h2>
          <p className="text-slate-400 mb-8">
            Every missed call is a missed job. CallCatcher recovers it automatically.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-lg font-semibold hover:bg-blue-500 transition-colors"
          >
            View Dashboard
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-8 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-slate-400" />
            <span className="text-sm text-slate-500">{branding.fullProductName}</span>
          </div>
          <p className="text-xs text-slate-400">© {new Date().getFullYear()} {branding.companyName}. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
