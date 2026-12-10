import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { reportsAPI, chatbotAPI } from '../../services/api'
import {
  FileText, Calendar, MessageSquare, LogOut, Send, Loader2,
  Baby, ChevronRight, Download, RefreshCw, Smartphone
} from 'lucide-react'

function triggerBlobDownload(blob, fallbackFilename) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', fallbackFilename)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

const FEE_OPTIONS = [
  { id: 'test', label: 'Sandbox Test Payment', amount: 1 },
  { id: 'followup', label: 'Scan Review / Follow-Up', amount: 500 },
  { id: 'standard', label: 'Standard Antenatal Consultation', amount: 1000 },
  { id: 'specialist', label: 'Specialist / Anomaly Review', amount: 2500 },
]

export default function MotherDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('reports') // reports | book | chat
  const [reports, setReports] = useState([])
  const [selectedReport, setSelectedReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  const [bookings, setBookings] = useState([])
  const [bookingForm, setBookingForm] = useState({
    preferred_date: '',
    preferred_time: '',
    reason: '',
    fee_tier: 'standard',
    phone_number: user?.phone_number || '',
  })
  const [bookingMsg, setBookingMsg] = useState('')
  const [bookingErr, setBookingErr] = useState(false)
  const [submittingBooking, setSubmittingBooking] = useState(false)

  const [chatMessages, setChatMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I'm FADA, your AI assistant. You can ask me general questions about prenatal care or your reports. Remember: I provide information only — always follow your clinician's advice."
    }
  ])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const chatEndRef = useRef(null)

  useEffect(() => {
    loadReports()
    loadBookings()
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const loadReports = async () => {
    setLoading(true)
    try {
      const res = await reportsAPI.motherReports()
      setReports(res.data.results || res.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const loadBookings = async () => {
    try {
      const res = await reportsAPI.bookings()
      setBookings(res.data.results || res.data)
    } catch (e) {
      console.error(e)
    }
  }

  const openReport = async (id) => {
    try {
      const res = await reportsAPI.motherReport(id)
      setSelectedReport(res.data)
    } catch (e) {
      alert('Could not load report.')
    }
  }

  const handleDownloadPdf = async (report) => {
    if (!report?.id) return
    setDownloadingPdf(true)
    try {
      const res = await reportsAPI.downloadPdf(report.id)
      const reg = report.registration_number || user?.registration_number || report.id
      triggerBlobDownload(res.data, `FADA_Report_${reg}.pdf`)
    } catch (e) {
      alert('Could not download PDF.')
    } finally {
      setDownloadingPdf(false)
    }
  }

  const handleBooking = async (e) => {
    e.preventDefault()
    setBookingMsg('')
    setBookingErr(false)
    setSubmittingBooking(true)

    const selectedTier = FEE_OPTIONS.find((f) => f.id === bookingForm.fee_tier) || FEE_OPTIONS[1]

    try {
      const createRes = await reportsAPI.createBooking({
        preferred_date: bookingForm.preferred_date,
        preferred_time: bookingForm.preferred_time || null,
        reason: bookingForm.reason,
        amount: selectedTier.amount,
      })

      const payRes = await reportsAPI.payBooking(createRes.data.id, {
        fee_tier: bookingForm.fee_tier,
        phone_number: bookingForm.phone_number,
      })

      setBookingMsg(payRes.data.message || 'M-Pesa prompt sent! Enter your PIN on your phone.')
      setBookingForm((prev) => ({ ...prev, preferred_date: '', preferred_time: '', reason: '' }))
      await loadBookings()
    } catch (err) {
      setBookingErr(true)
      setBookingMsg(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        'Could not initiate M-Pesa payment. Please verify your phone number and try again.'
      )
      await loadBookings()
    } finally {
      setSubmittingBooking(false)
    }
  }

  const retryPayment = async (booking) => {
    const phone = prompt('Enter M-Pesa phone number (e.g. 0712345678):', bookingForm.phone_number || user?.phone_number || '')
    if (!phone) return
    setBookingMsg('')
    setBookingErr(false)
    try {
      const res = await reportsAPI.payBooking(booking.id, {
        amount: Number(booking.amount) || 1000,
        phone_number: phone,
      })
      setBookingMsg(res.data.message || 'M-Pesa prompt sent!')
      await loadBookings()
    } catch (err) {
      setBookingErr(true)
      setBookingMsg(err.response?.data?.error || 'Failed to resend M-Pesa prompt.')
    }
  }

  const handleChatSend = async () => {
    if (!chatInput.trim()) return
    const msg = chatInput.trim()
    setChatInput('')
    setChatMessages((prev) => [...prev, { role: 'user', content: msg }])
    setChatLoading(true)
    try {
      const res = await chatbotAPI.send(msg)
      setChatMessages((prev) => [...prev, { role: 'assistant', content: res.data.reply }])
    } catch (e) {
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Sorry, I could not process your request right now.' }
      ])
    } finally {
      setChatLoading(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navbar */}
      <header className="bg-[#0a1628] text-white px-6 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-sky-500/20 flex items-center justify-center">
            <Baby className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <span className="font-bold text-lg">FADA</span>
            <span className="text-slate-400 text-sm ml-2 hidden sm:inline">| Mother Portal</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-300 hidden sm:inline">{user?.email}</span>
          <button onClick={handleLogout} className="text-slate-400 hover:text-white transition flex items-center gap-1 text-sm">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </header>

      {/* Welcome */}
      <div className="bg-white border-b border-slate-100 px-6 py-4">
        <h1 className="text-xl font-semibold text-slate-800">
          Welcome, {user?.full_name || user?.first_name || 'Mother'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">Your prenatal care dashboard</p>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-56 bg-white border-r border-slate-100 p-4 hidden sm:block">
          <nav className="space-y-1">
            <button
              onClick={() => { setActiveTab('reports'); setSelectedReport(null) }}
              className={`sidebar-link w-full ${activeTab === 'reports' ? 'active' : ''}`}
            >
              <FileText className="w-5 h-5" /> My Reports
            </button>
            <button
              onClick={() => { setActiveTab('book'); loadBookings() }}
              className={`sidebar-link w-full ${activeTab === 'book' ? 'active' : ''}`}
            >
              <Calendar className="w-5 h-5" /> Book Consultation
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`sidebar-link w-full ${activeTab === 'chat' ? 'active' : ''}`}
            >
              <MessageSquare className="w-5 h-5" /> AI Chatbot
            </button>
          </nav>
        </aside>

        {/* Mobile tabs */}
        <div className="sm:hidden flex border-b border-slate-100 bg-white">
          {['reports', 'book', 'chat'].map((t) => (
            <button
              key={t}
              onClick={() => { setActiveTab(t); setSelectedReport(null) }}
              className={`flex-1 py-3 text-sm font-medium ${activeTab === t ? 'text-sky-600 border-b-2 border-sky-500' : 'text-slate-500'}`}
            >
              {t === 'reports' ? 'Reports' : t === 'book' ? 'Book' : 'Chat'}
            </button>
          ))}
        </div>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6">
          {activeTab === 'reports' && (
            <div>
              <h2 className="text-lg font-semibold text-slate-800 mb-4">Your Ultrasound Reports</h2>
              {loading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
                </div>
              ) : selectedReport ? (
                <div className="card max-w-2xl">
                  <div className="flex items-center justify-between mb-4">
                    <button onClick={() => setSelectedReport(null)} className="text-sm text-sky-600">← Back to list</button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(selectedReport)}
                      disabled={downloadingPdf}
                      className="btn-secondary text-sm inline-flex items-center gap-1.5"
                    >
                      {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      Download PDF
                    </button>
                  </div>
                  <h3 className="text-xl font-semibold text-slate-800">{selectedReport.title}</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    From Dr. {selectedReport.clinician_name} · {new Date(selectedReport.created_at).toLocaleDateString()}
                  </p>
                  <div className="mt-6 space-y-4">
                    <div>
                      <h4 className="text-sm font-medium text-slate-500 uppercase">Summary</h4>
                      <p className="mt-1 text-slate-700 whitespace-pre-wrap">{selectedReport.summary}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-slate-500 uppercase">Findings</h4>
                      <p className="mt-1 text-slate-700 whitespace-pre-wrap">{selectedReport.findings}</p>
                    </div>
                    {selectedReport.simple_explanation && (
                      <div>
                        <h4 className="text-sm font-medium text-slate-500 uppercase">In Simple Terms</h4>
                        <p className="mt-1 text-slate-700 whitespace-pre-wrap">{selectedReport.simple_explanation}</p>
                      </div>
                    )}
                    {selectedReport.recommendations && (
                      <div>
                        <h4 className="text-sm font-medium text-slate-500 uppercase">Recommendations</h4>
                        <p className="mt-1 text-slate-700 whitespace-pre-wrap">{selectedReport.recommendations}</p>
                      </div>
                    )}
                  </div>
                  <p className="mt-6 text-xs text-slate-400">
                    This report is AI-assisted and for informational purposes. Always discuss with your clinician.
                  </p>
                </div>
              ) : reports.length === 0 ? (
                <div className="card text-center py-12">
                  <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500">No reports yet.</p>
                  <p className="text-sm text-slate-400 mt-1">Your clinician will send reports here after analysis.</p>
                </div>
              ) : (
                <div className="space-y-3 max-w-2xl">
                  {reports.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => openReport(r.id)}
                      className="card w-full text-left hover:shadow-md transition flex items-center justify-between group"
                    >
                      <div>
                        <p className="font-medium text-slate-800">{r.title}</p>
                        <p className="text-sm text-slate-500 mt-0.5">
                          Dr. {r.clinician_name} · {new Date(r.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-sky-500" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'book' && (
            <div className="max-w-xl space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-800 mb-1">Book Consultation & Pay via M-Pesa</h2>
                <p className="text-sm text-slate-500">
                  Select a consultation type, enter your M-Pesa number, and approve the STK prompt on your phone.
                </p>
              </div>

              <form onSubmit={handleBooking} className="card space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Consultation Package</label>
                  <select
                    value={bookingForm.fee_tier}
                    onChange={(e) => setBookingForm({ ...bookingForm, fee_tier: e.target.value })}
                    className="input-field"
                  >
                    {FEE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} — KES {opt.amount.toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">M-Pesa Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={bookingForm.phone_number}
                    onChange={(e) => setBookingForm({ ...bookingForm, phone_number: e.target.value })}
                    className="input-field"
                    placeholder="0712345678 or 254712345678"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Preferred Date</label>
                    <input
                      type="date"
                      required
                      value={bookingForm.preferred_date}
                      onChange={(e) => setBookingForm({ ...bookingForm, preferred_date: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Preferred Time (optional)</label>
                    <input
                      type="time"
                      value={bookingForm.preferred_time}
                      onChange={(e) => setBookingForm({ ...bookingForm, preferred_time: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Reason / Notes</label>
                  <textarea
                    value={bookingForm.reason}
                    onChange={(e) => setBookingForm({ ...bookingForm, reason: e.target.value })}
                    className="input-field min-h-[90px]"
                    placeholder="Briefly describe why you need a consultation..."
                  />
                </div>

                {bookingMsg && (
                  <p className={`text-sm ${bookingErr ? 'text-red-600' : 'text-emerald-600'}`}>
                    {bookingMsg}
                  </p>
                )}

                <button type="submit" disabled={submittingBooking} className="btn-primary w-full inline-flex items-center justify-center gap-2">
                  {submittingBooking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Smartphone className="w-4 h-4" />}
                  {submittingBooking ? 'Sending M-Pesa Prompt...' : 'Book & Pay with M-Pesa'}
                </button>
              </form>

              {/* My Bookings & Payment Status */}
              {bookings.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Your Bookings</h3>
                    <button
                      type="button"
                      onClick={loadBookings}
                      className="text-xs text-sky-600 inline-flex items-center gap-1 hover:underline"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Refresh Status
                    </button>
                  </div>
                  {bookings.map((b) => (
                    <div key={b.id} className="card flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-slate-800">
                          {b.preferred_date} {b.preferred_time ? `at ${b.preferred_time}` : ''} · KES {Number(b.amount || 0).toLocaleString()}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Ref: {b.payment_reference || 'Pending'} {b.reason ? `· ${b.reason}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${
                          b.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : b.status === 'failed'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          {b.status}
                        </span>
                        {b.status !== 'paid' && (
                          <button
                            type="button"
                            onClick={() => retryPayment(b)}
                            className="btn-secondary text-xs"
                          >
                            Pay Now
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="max-w-2xl h-[calc(100vh-220px)] flex flex-col">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">FADA AI Assistant</h2>
              <div className="flex-1 overflow-y-auto space-y-3 mb-4">
                {chatMessages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-sky-500 text-white rounded-br-md'
                        : 'bg-white border border-slate-100 text-slate-700 shadow-sm rounded-bl-md'
                    }`}>
                      {m.content}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white border rounded-2xl px-4 py-3 shadow-sm">
                      <Loader2 className="w-5 h-5 text-sky-500 animate-spin" />
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <div className="flex gap-3">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleChatSend()}
                  placeholder="Ask FADA anything..."
                  className="input-field flex-1"
                />
                <button onClick={handleChatSend} disabled={chatLoading} className="btn-primary !px-4">
                  <Send className="w-5 h-5" />
                </button>
              </div>
              <p className="text-[10px] text-slate-400 mt-2 text-center">
                FADA AI may make mistakes. Results are for informational purposes only.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}