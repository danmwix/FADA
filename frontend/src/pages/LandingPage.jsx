import { Link } from 'react-router-dom'
import { Baby, Shield, Brain, Heart, ArrowRight, Upload, Sparkles, FileText, Users } from 'lucide-react'
import FetusImage from '../components/FetusImage'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#0f1c32] to-[#1a2744] text-white relative overflow-hidden">
      {/* Decorative floating elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-sky-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-sky-400/5 rounded-full blur-3xl"></div>
      </div>

      <FetusImage />

      {/* Navbar */}
      <nav className="relative z-10 flex items-center justify-between px-6 md:px-12 py-5">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-sky-500/20 flex items-center justify-center">
            <Baby className="w-6 h-6 text-sky-400" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight">FADA</span>
            <p className="text-[10px] text-sky-300/70 uppercase tracking-widest -mt-0.5">
              Fetal Anomaly Detection
            </p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm text-slate-300">
          <a href="#about" className="hover:text-white transition">About</a>
          <a href="#how" className="hover:text-white transition">How It Works</a>
          <a href="#objectives" className="hover:text-white transition">Objectives</a>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-sm text-slate-300 hover:text-white transition px-3 py-2">
            Sign In
          </Link>
          <Link
            to="/role"
            className="bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition shadow-lg shadow-sky-500/25"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10 flex flex-col items-center justify-center text-center px-6 pt-16 pb-16 md:pt-24">
        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-medium px-3 py-1 rounded-full">
            <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-pulse"></span>
            AI-Powered Prenatal Care Platform
          </span>
        </div>

        <h1 className="text-4xl md:text-6xl font-bold leading-tight max-w-4xl mb-6">
          Revolutionizing Prenatal Care
          <br />
          <span className="text-sky-400">Across the MENA Region</span>
        </h1>

        <p className="text-slate-300 text-lg max-w-2xl mb-10 leading-relaxed">
          Using AI trained on 3,000+ annotated fetal brain ultrasound images to detect
          abnormalities in the CSP and Lateral Ventricles — enabling early, accurate prenatal diagnosis.
        </p>

        <div className="flex flex-col sm:flex-row gap-4">
          <Link
            to="/role"
            className="inline-flex items-center justify-center gap-2 bg-sky-500 hover:bg-sky-400 text-white font-semibold px-8 py-3.5 rounded-xl transition shadow-lg shadow-sky-500/30"
          >
            Access Platform
            <ArrowRight className="w-5 h-5" />
          </Link>
          <a
            href="#how"
            className="inline-flex items-center justify-center gap-2 border border-slate-500 hover:border-sky-400 text-slate-200 hover:text-white font-medium px-8 py-3.5 rounded-xl transition"
          >
            Learn More
          </a>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 max-w-4xl w-full">
          <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6 text-left hover:bg-white/10 transition">
            <div className="w-12 h-12 rounded-xl bg-sky-500/20 flex items-center justify-center mb-4">
              <Brain className="w-6 h-6 text-sky-400" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Fetal Brain Analysis</h3>
            <p className="text-slate-400 text-sm">
              Detect CSP and lateral ventricle abnormalities with high confidence AI models.
            </p>
          </div>
          <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6 text-left hover:bg-white/10 transition">
            <div className="w-12 h-12 rounded-xl bg-rose-500/20 flex items-center justify-center mb-4">
              <Heart className="w-6 h-6 text-rose-400" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Congenital Heart</h3>
            <p className="text-slate-400 text-sm">
              Screen for congenital heart defects from fetal heart ultrasound scans.
            </p>
          </div>
          <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6 text-left hover:bg-white/10 transition">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center mb-4">
              <Shield className="w-6 h-6 text-emerald-400" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Clinician Trusted</h3>
            <p className="text-slate-400 text-sm">
              AI-assisted results for informational purposes — always consult a qualified clinician.
            </p>
          </div>
        </div>
      </main>

      {/* ABOUT */}
      <section id="about" className="relative z-10 scroll-mt-24 px-6 md:px-12 py-20 border-t border-white/5">
        <div className="max-w-4xl mx-auto">
          <p className="text-sky-400 text-sm font-medium uppercase tracking-wider mb-2">About FADA</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-6">What is FADA?</h2>
          <div className="space-y-4 text-slate-300 leading-relaxed">
            <p>
              <strong className="text-white">FADA (Fetal Anomaly Detection Algorithm)</strong> is an
              AI-powered prenatal care platform built to support clinicians and expectant mothers
              with early screening of selected fetal conditions from ultrasound images.
            </p>
            <p>
              The system focuses on two high-impact areas: <strong className="text-white">fetal brain</strong> structures
              (including CSP and lateral ventricles) and <strong className="text-white">congenital heart</strong> patterns,
              using models trained on annotated clinical ultrasound data.
            </p>
            <p>
              FADA is designed as a <strong className="text-white">decision-support tool</strong> — not a replacement for
              specialist judgment. Every result is informational and should be reviewed by a qualified clinician
              before any clinical decision is made.
            </p>
            <p>
              Mothers can view reports sent by their clinician, request consultations, and ask FADA’s assistant
              simple questions in plain language. Clinicians can upload scans, run analysis, review attention maps
              for brain studies, and share structured reports using a mother’s registration number.
            </p>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="relative z-10 scroll-mt-24 px-6 md:px-12 py-20 border-t border-white/5 bg-black/20">
        <div className="max-w-4xl mx-auto">
          <p className="text-sky-400 text-sm font-medium uppercase tracking-wider mb-2">How it works</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-10">From scan to report in four steps</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <div className="w-10 h-10 rounded-lg bg-sky-500/20 flex items-center justify-center mb-4">
                <Users className="w-5 h-5 text-sky-400" />
              </div>
              <h3 className="font-semibold text-lg mb-2">1. Create your account</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Mothers and clinicians register with their role. Mothers set a unique registration number
                so clinicians can find them when sending reports.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <div className="w-10 h-10 rounded-lg bg-sky-500/20 flex items-center justify-center mb-4">
                <Upload className="w-5 h-5 text-sky-400" />
              </div>
              <h3 className="font-semibold text-lg mb-2">2. Upload the ultrasound</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                The clinician chooses Fetal Brain or Fetal Heart, then uploads a 2D ultrasound image
                (PNG or JPG) from their computer.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <div className="w-10 h-10 rounded-lg bg-sky-500/20 flex items-center justify-center mb-4">
                <Sparkles className="w-5 h-5 text-sky-400" />
              </div>
              <h3 className="font-semibold text-lg mb-2">3. Run AI analysis</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                FADA runs the matching model. Brain scans can include a Grad-CAM attention map showing
                which regions most influenced the prediction. Heart scans return CHD vs Non-CHD probabilities.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <div className="w-10 h-10 rounded-lg bg-sky-500/20 flex items-center justify-center mb-4">
                <FileText className="w-5 h-5 text-sky-400" />
              </div>
              <h3 className="font-semibold text-lg mb-2">4. Share a clear report</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                The clinician generates a report with findings and a simple explanation, then sends it to
                the mother using her registration number. The mother views it in her portal.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* OBJECTIVES */}
      <section id="objectives" className="relative z-10 scroll-mt-24 px-6 md:px-12 py-20 border-t border-white/5">
        <div className="max-w-4xl mx-auto">
          <p className="text-sky-400 text-sm font-medium uppercase tracking-wider mb-2">Objectives</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-8">What we aim to achieve</h2>

          <ul className="space-y-4">
            {[
              {
                title: 'Earlier detection support',
                text: 'Help clinicians flag possible fetal brain and congenital heart findings earlier in the care pathway.',
              },
              {
                title: 'Accessible AI for clinics',
                text: 'Provide a practical web platform that works with routine 2D ultrasound images, without replacing specialist expertise.',
              },
              {
                title: 'Clear communication with mothers',
                text: 'Deliver reports and chatbot guidance in plain language so families understand results without unnecessary fear.',
              },
              {
                title: 'Traceable clinical workflow',
                text: 'Link scans, analysis, registration numbers, and reports so care teams can track what was reviewed and shared.',
              },
              {
                title: 'Responsible use of AI',
                text: 'Keep strong disclaimers, clinician oversight, and decision-support framing at every step of the product.',
              },
            ].map((item) => (
              <li
                key={item.title}
                className="bg-white/5 border border-white/10 rounded-xl p-5 flex gap-4"
              >
                <span className="mt-1.5 w-2 h-2 rounded-full bg-sky-400 shrink-0"></span>
                <div>
                  <h3 className="font-semibold text-white mb-1">{item.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-12 text-center">
            <Link
              to="/role"
              className="inline-flex items-center justify-center gap-2 bg-sky-500 hover:bg-sky-400 text-white font-semibold px-8 py-3.5 rounded-xl transition shadow-lg shadow-sky-500/30"
            >
              Get Started
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="relative z-10 text-center text-slate-500 text-xs py-8 border-t border-white/5">
        Results are AI-assisted. Always consult a qualified clinician for diagnosis.
      </footer>
    </div>
  )
}