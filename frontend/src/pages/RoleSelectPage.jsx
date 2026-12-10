import { Link, useNavigate } from 'react-router-dom'
import { Baby, Stethoscope, Shield, ArrowLeft } from 'lucide-react'

const roles = [
  {
    id: 'mother',
    title: 'Expectant Mother',
    description: 'View your ultrasound reports, book consultations, and chat with FADA AI assistant.',
    icon: Baby,
    color: 'sky',
    path: '/register?role=mother',
  },
  {
    id: 'clinician',
    title: 'Clinician',
    description: 'Upload and analyze fetal ultrasound scans, generate reports, and manage patients.',
    icon: Stethoscope,
    color: 'emerald',
    path: '/register?role=clinician',
  },
  {
    id: 'admin',
    title: 'Administrator',
    description: 'Manage accounts, view audit logs, and oversee platform payments.',
    icon: Shield,
    color: 'violet',
    path: '/login?role=admin',
  },
]

export default function RoleSelectPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#0f1c32] to-[#1a2744] text-white flex flex-col">
      <div className="px-6 py-5">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-16">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">Who are you?</h1>
          <p className="text-slate-400 max-w-md">
            Select your role to continue. Mothers and clinicians can create an account; admins sign in with existing credentials.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full">
          {roles.map((role) => {
            const Icon = role.icon
            const colorMap = {
              sky: 'from-sky-500/20 to-sky-600/10 border-sky-400/30 hover:border-sky-400',
              emerald: 'from-emerald-500/20 to-emerald-600/10 border-emerald-400/30 hover:border-emerald-400',
              violet: 'from-violet-500/20 to-violet-600/10 border-violet-400/30 hover:border-violet-400',
            }
            const iconColor = {
              sky: 'text-sky-400 bg-sky-500/20',
              emerald: 'text-emerald-400 bg-emerald-500/20',
              violet: 'text-violet-400 bg-violet-500/20',
            }
            return (
              <Link
                key={role.id}
                to={role.path}
                className={`group bg-gradient-to-br ${colorMap[role.color]} border rounded-2xl p-8 text-left transition-all duration-300 hover:scale-[1.02] hover:shadow-xl`}
              >
                <div className={`w-14 h-14 rounded-xl ${iconColor[role.color]} flex items-center justify-center mb-5`}>
                  <Icon className="w-7 h-7" />
                </div>
                <h2 className="text-xl font-semibold mb-2 group-hover:text-white">{role.title}</h2>
                <p className="text-slate-400 text-sm leading-relaxed">{role.description}</p>
                <div className="mt-6 text-sm font-medium text-slate-300 group-hover:text-white flex items-center gap-1">
                  Continue
                  <span className="group-hover:translate-x-1 transition-transform">→</span>
                </div>
              </Link>
            )
          })}
        </div>

        <p className="mt-10 text-slate-500 text-sm">
          Already have an account?{' '}
          <Link to="/login" className="text-sky-400 hover:text-sky-300 underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
