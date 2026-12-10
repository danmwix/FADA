import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Baby, Eye, EyeOff, ArrowLeft } from 'lucide-react'

export default function RegisterPage() {
  const [searchParams] = useSearchParams()
  const roleParam = searchParams.get('role') || 'mother'
  const [form, setForm] = useState({
    email: '',
    password: '',
    password2: '',
    first_name: '',
    last_name: '',
    role: roleParam,
    registration_number: '',
    phone_number: '',
    license_number: '',
    specialization: '',
    hospital_clinic: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (roleParam === 'admin') {
      navigate('/login?role=admin')
    }
    setForm((f) => ({ ...f, role: roleParam }))
  }, [roleParam, navigate])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.password2) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const data = await register(form)
      const role = data.user.role
      if (role === 'clinician') navigate('/clinician')
      else navigate('/mother')
    } catch (err) {
      const data = err.response?.data
      if (typeof data === 'object') {
        const msgs = Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
        setError(msgs.join(' | ') || 'Registration failed.')
      } else {
        setError('Registration failed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const isClinician = form.role === 'clinician'

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#0f1c32] to-[#1a2744] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <button
          onClick={() => navigate('/role')}
          className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition text-sm mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Change role
        </button>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-full bg-sky-100 flex items-center justify-center">
              <Baby className="w-6 h-6 text-sky-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">
                Create {isClinician ? 'Clinician' : 'Mother'} Account
              </h1>
              <p className="text-sm text-slate-500">Join the FADA platform</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">First Name</label>
                <input name="first_name" value={form.first_name} onChange={handleChange} className="input-field" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Last Name</label>
                <input name="last_name" value={form.last_name} onChange={handleChange} className="input-field" required />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <input type="email" name="email" value={form.email} onChange={handleChange} className="input-field" required />
            </div>

            {!isClinician && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Registration Number *
                </label>
                <input
                  name="registration_number"
                  value={form.registration_number}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="e.g. 333333"
                  required
                />
                <p className="text-xs text-slate-400 mt-1">
                  Create a unique number your clinician will use to find your reports.
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone (optional)</label>
              <input name="phone_number" value={form.phone_number} onChange={handleChange} className="input-field" />
            </div>

            {isClinician && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">License Number *</label>
                  <input name="license_number" value={form.license_number} onChange={handleChange} className="input-field" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Specialization</label>
                  <input name="specialization" value={form.specialization} onChange={handleChange} className="input-field" placeholder="e.g. Obstetrics & Gynecology" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Hospital / Clinic</label>
                  <input name="hospital_clinic" value={form.hospital_clinic} onChange={handleChange} className="input-field" />
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  className="input-field pr-11"
                  required
                  minLength={8}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Confirm Password</label>
              <input
                type="password"
                name="password2"
                value={form.password2}
                onChange={handleChange}
                className="input-field"
                required
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="text-sky-600 hover:text-sky-700 font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}