import { useState, useEffect, useRef } from 'react'
import { Routes, Route, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authAPI, ultrasoundAPI, reportsAPI, chatbotAPI } from '../../services/api'
import {
  Upload, FileText, Brain, Heart, LogOut, Send, Image as ImageIcon,
  Loader2, CheckCircle, AlertTriangle, MessageSquare, Download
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

function ClinicianLayout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-[#0a1628] text-white px-6 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-sky-500/20 flex items-center justify-center">
            <Brain className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight">FADA</span>
            <span className="text-slate-400 text-sm ml-2 hidden sm:inline">| Clinical Dashboard</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-xs bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>
            AI Active
          </span>
          <span className="text-sm text-slate-300 hidden sm:inline">{user?.email}</span>
          <button onClick={handleLogout} className="text-slate-400 hover:text-white transition flex items-center gap-1 text-sm">
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Welcome bar */}
      <div className="bg-white border-b border-slate-100 px-6 py-3">
        <p className="text-slate-700">
          Welcome, <span className="font-semibold text-sky-700">{user?.full_name || user?.first_name || 'Clinician'}</span>
        </p>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-72 bg-white border-r border-slate-100 flex flex-col hidden md:flex">
          <div className="p-5 border-b border-slate-100">
            <div className="flex items-center gap-2 text-slate-800 font-medium">
              <ImageIcon className="w-5 h-5 text-sky-500" />
              Ultrasound Analysis
            </div>
            <p className="text-xs text-slate-400 mt-1">Upload a 2D fetal scan to begin</p>
          </div>
          {children.sidebar}
        </aside>

        {/* Main content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {children.main}
        </main>
      </div>
    </div>
  )
}

function AnalysisWorkspace() {
  const [scans, setScans] = useState([])
  const [selectedScan, setSelectedScan] = useState(null)
  const [latestReport, setLatestReport] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [scanType, setScanType] = useState('brain')
  const [patientName, setPatientName] = useState('')
  const [notes, setNotes] = useState('')
  const [regSearch, setRegSearch] = useState('')
  const [foundMother, setFoundMother] = useState(null)
  const [sendingReport, setSendingReport] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [chatMessages, setChatMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I'm FADA, your AI-powered fetal anomaly detection assistant.\n\nTo get started, upload a fetal ultrasound scan using the panel on the left, then click Analyze Image or type your question below."
    }
  ])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const fileInputRef = useRef(null)
  const chatEndRef = useRef(null)

  useEffect(() => {
    loadScans()
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const loadScans = async () => {
    try {
      const res = await ultrasoundAPI.list()
      setScans(res.data.results || res.data)
    } catch (e) {
      console.error(e)
    }
  }

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('image', file)
    formData.append('scan_type', scanType)
    formData.append('patient_name', patientName || 'Unknown Patient')
    formData.append('notes', notes)

    setUploading(true)
    try {
      const res = await ultrasoundAPI.create(formData)
      setSelectedScan(res.data)
      setLatestReport(null)
      await loadScans()
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Scan uploaded successfully (${res.data.scan_type_display}). Click "Analyze Image" to run AI analysis, or ask me anything about the scan.`
        }
      ])
    } catch (err) {
      alert(err.response?.data?.detail || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleAnalyze = async () => {
    if (!selectedScan) {
      alert('Please upload a scan first.')
      return
    }
    setAnalyzing(true)
    try {
      const res = await ultrasoundAPI.analyze(selectedScan.id)
      const scan = res.data.scan
      const ar = scan.analysis_result || {}
      const findings =
        ar.findings ||
        scan.anomaly_details ||
        res.data.simple_explanation ||
        'No findings text returned.'

      const simple = res.data.simple_explanation || ar.simple_explanation || ''

      let body = 'Analysis complete\n\n'
      body += `Scan type: ${scan.scan_type_display || scan.scan_type}\n`
      body += `Anomalies detected: ${scan.anomalies_detected ? 'Yes' : 'No'}\n`

      if (scan.scan_type === 'heart') {
        const raw = ar.raw || {}
        const pChd = raw.probability_chd ?? scan.confidence_score ?? 0
        const pNon = raw.probability_non_chd ?? (1 - pChd)
        body += `CHD probability: ${(pChd * 100).toFixed(1)}%\n`
        body += `Non-CHD probability: ${(pNon * 100).toFixed(1)}%\n`
      } else {
        body += `Confidence: ${((scan.confidence_score ?? 0) * 100).toFixed(1)}%\n`
        if (ar.raw?.label) body += `Predicted label: ${ar.raw.label}\n`
        if (ar.raw?.status) body += `Model status: ${ar.raw.status}\n`
      }

      body += `\n${findings}\n`
      if (simple) body += `\nIn simple terms:\n${simple}\n`
      body += '\nResults are AI-assisted. Always consult a qualified clinician for diagnosis.'

      setChatMessages((prev) => [...prev, { role: 'assistant', content: body }])
      setSelectedScan(scan)
      await loadScans()
    } catch (err) {
      alert(err.response?.data?.error || 'Analysis failed.')
    } finally {
      setAnalyzing(false)
    }
  }

  const searchMother = async () => {
    if (!regSearch.trim()) return
    try {
      const res = await authAPI.motherByRegistration(regSearch.trim())
      setFoundMother(res.data)
    } catch (err) {
      setFoundMother(null)
      alert(err.response?.data?.error || 'Could not find mother with that registration number.')
    }
  }

  const createReportRecord = async () => {
    if (!selectedScan || selectedScan.status !== 'analyzed') return null
    if (selectedScan.report_id) {
      const existing = await reportsAPI.get(selectedScan.report_id)
      setLatestReport(existing.data)
      return existing.data
    }
    const ar = selectedScan.analysis_result || {}
    const createRes = await reportsAPI.create({
      scan: selectedScan.id,
      ...(foundMother ? { mother_id: foundMother.id, registration_number: foundMother.registration_number } : {}),
      title: `Ultrasound Report – ${selectedScan.scan_type_display || selectedScan.scan_type} – ${selectedScan.patient_name || foundMother?.full_name || 'Patient'}`,
      summary: ar.findings || selectedScan.anomaly_details || 'See findings.',
      findings: ar.findings || selectedScan.anomaly_details || 'Analysis completed.',
      simple_explanation: ar.simple_explanation || '',
      recommendations: 'Discuss with your clinician. AI results are informational only.',
    })
    setLatestReport(createRes.data)
    return createRes.data
  }

  const handleGenerateReportOnly = async () => {
    if (!selectedScan || selectedScan.status !== 'analyzed') return
    setSendingReport(true)
    try {
      const report = await createReportRecord()
      if (report) {
        alert(`Report #${report.id} ready. You can now download the PDF or send it to a mother.`)
      }
    } catch (err) {
      const existingId = err.response?.data?.report_id
      if (existingId) {
        const existing = await reportsAPI.get(existingId)
        setLatestReport(existing.data)
      } else {
        alert(err.response?.data?.error || err.response?.data?.detail || 'Failed to generate report.')
      }
    } finally {
      setSendingReport(false)
    }
  }

  const generateAndSendReport = async () => {
    if (!selectedScan || !foundMother) return
    setSendingReport(true)
    try {
      let report = latestReport
      if (!report || report.scan !== selectedScan.id) {
        try {
          report = await createReportRecord()
        } catch (err) {
          const existingId = err.response?.data?.report_id
          if (existingId) {
            const existing = await reportsAPI.get(existingId)
            report = existing.data
          } else {
            throw err
          }
        }
      }
      const sendRes = await reportsAPI.send(report.id, foundMother.id, foundMother.registration_number)
      setLatestReport(sendRes.data.report || report)
      alert(`Report sent to ${foundMother.full_name || foundMother.email}`)
    } catch (err) {
      alert(err.response?.data?.error || err.response?.data?.detail || 'Failed to generate and send report.')
    } finally {
      setSendingReport(false)
    }
  }

  const handleDownloadPdf = async () => {
    const reportId = latestReport?.id || selectedScan?.report_id
    if (!reportId) return
    setDownloadingPdf(true)
    try {
      const res = await reportsAPI.downloadPdf(reportId)
      const reg = latestReport?.registration_number || foundMother?.registration_number || reportId
      triggerBlobDownload(res.data, `FADA_Report_${reg}.pdf`)
    } catch (err) {
      alert('Failed to download PDF report.')
    } finally {
      setDownloadingPdf(false)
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
        { role: 'assistant', content: 'Sorry, I could not process your request right now. Please try again.' }
      ])
    } finally {
      setChatLoading(false)
    }
  }

  const activeReportId = latestReport?.id || selectedScan?.report_id

  const sidebar = (
    <div className="flex-1 flex flex-col p-4 gap-4 overflow-y-auto">
      {/* Scan type selector */}
      <div>
        <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Scan Type</label>
        <div className="mt-2 space-y-2">
          <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${scanType === 'brain' ? 'border-sky-400 bg-sky-50' : 'border-slate-200 hover:border-slate-300'}`}>
            <input type="radio" name="scanType" value="brain" checked={scanType === 'brain'} onChange={() => setScanType('brain')} className="sr-only" />
            <Brain className={`w-5 h-5 ${scanType === 'brain' ? 'text-sky-600' : 'text-slate-400'}`} />
            <div>
              <p className="text-sm font-medium text-slate-800">Fetal Brain</p>
              <p className="text-xs text-slate-400">CSP & Lateral Ventricles</p>
            </div>
          </label>
          <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${scanType === 'heart' ? 'border-rose-400 bg-rose-50' : 'border-slate-200 hover:border-slate-300'}`}>
            <input type="radio" name="scanType" value="heart" checked={scanType === 'heart'} onChange={() => setScanType('heart')} className="sr-only" />
            <Heart className={`w-5 h-5 ${scanType === 'heart' ? 'text-rose-600' : 'text-slate-400'}`} />
            <div>
              <p className="text-sm font-medium text-slate-800">Fetal Heart</p>
              <p className="text-xs text-slate-400">Congenital screening</p>
            </div>
          </label>
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Patient Name</label>
        <input
          value={patientName}
          onChange={(e) => setPatientName(e.target.value)}
          className="input-field mt-1.5 text-sm"
          placeholder="Optional"
        />
      </div>

      {/* Upload zone */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-slate-200 hover:border-sky-400 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition bg-slate-50 hover:bg-sky-50/50 group"
      >
        {uploading ? (
          <Loader2 className="w-10 h-10 text-sky-500 animate-spin" />
        ) : (
          <>
            <div className="w-12 h-12 rounded-full bg-sky-100 flex items-center justify-center mb-3 group-hover:bg-sky-200 transition">
              <Upload className="w-6 h-6 text-sky-600" />
            </div>
            <p className="text-sm font-medium text-slate-700">Upload Ultrasound Scan</p>
            <p className="text-xs text-slate-400 mt-1">Click to browse · PNG, JPG, DICOM</p>
          </>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.dcm"
          className="hidden"
          onChange={handleFileSelect}
        />
      </div>

      {/* Quick actions */}
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Quick Actions</p>
        <button
          onClick={handleAnalyze}
          disabled={!selectedScan || analyzing}
          className="w-full flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition"
        >
          {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
          Analyze Image
        </button>
        <button
          type="button"
          className="w-full flex items-center gap-2 px-4 py-2.5 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition mt-1"
          onClick={handleGenerateReportOnly}
          disabled={!selectedScan || selectedScan.status !== 'analyzed' || sendingReport}
        >
          <FileText className="w-4 h-4" />
          Generate Report
        </button>
        {activeReportId && (
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="w-full flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 text-sm font-medium transition mt-1"
          >
            {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Download PDF
          </button>
        )}
      </div>

      {/* Send report to mother */}
      <div className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/50">
        <p className="text-sm font-medium text-slate-800">Send report to mother</p>
        <input
          className="input-field text-sm"
          placeholder="Mother registration number"
          value={regSearch}
          onChange={(e) => setRegSearch(e.target.value)}
        />
        <button type="button" className="btn-secondary text-sm w-full" onClick={searchMother}>
          Find mother
        </button>
        {foundMother && (
          <p className="text-sm text-emerald-700">
            Found: {foundMother.full_name} ({foundMother.email})
          </p>
        )}
        <button
          type="button"
          className="btn-primary text-sm w-full"
          disabled={!selectedScan || selectedScan.status !== 'analyzed' || !foundMother || sendingReport}
          onClick={generateAndSendReport}
        >
          {sendingReport ? 'Sending...' : 'Generate & Send Report'}
        </button>
      </div>

      {/* Recent scans */}
      {scans.length > 0 && (
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Recent Scans</p>
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {scans.slice(0, 5).map((s) => (
              <button
                key={s.id}
                onClick={async () => {
                  const res = await ultrasoundAPI.get(s.id)
                  setSelectedScan(res.data)
                  setLatestReport(null)
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition ${selectedScan?.id === s.id ? 'bg-sky-50 text-sky-700' : 'hover:bg-slate-50 text-slate-600'}`}
              >
                <span className="font-medium">{s.patient_name || 'Patient'}</span>
                <span className="text-slate-400 ml-1">· {s.scan_type_display || s.scan_type}</span>
                {s.anomalies_detected && <AlertTriangle className="w-3 h-3 text-amber-500 inline ml-1" />}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="text-[10px] text-slate-400 mt-auto pt-4 leading-relaxed">
        Results are AI-assisted. Always consult a qualified clinician for diagnosis.
      </p>
    </div>
  )

  const main = (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden">
      {/* Chat header */}
      <div className="bg-white border-b border-slate-100 px-6 py-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-sky-100 flex items-center justify-center">
          <MessageSquare className="w-5 h-5 text-sky-600" />
        </div>
        <div>
          <h2 className="font-semibold text-slate-800">FADA Assistant</h2>
          <p className="text-xs text-slate-400">AI-powered clinical analysis</p>
        </div>
      </div>

      {/* Selected scan preview */}
      {selectedScan && (
        <div className="bg-white border-b border-slate-100 px-6 py-3 flex flex-wrap items-center gap-4">
          {selectedScan.image_url && (
            <img src={selectedScan.image_url} alt="Scan" className="w-16 h-16 object-cover rounded-lg border" />
          )}
          <div className="flex-1 min-w-[200px]">
            <p className="text-sm font-medium text-slate-800">{selectedScan.patient_name || 'Patient'}</p>
            <p className="text-xs text-slate-500">
              {selectedScan.scan_type_display} · Status: {selectedScan.status_display || selectedScan.status}
              {selectedScan.confidence_score != null && ` · Confidence: ${(selectedScan.confidence_score * 100).toFixed(1)}%`}
            </p>
          </div>
          {selectedScan.anomalies_detected ? (
            <span className="inline-flex items-center gap-1 text-xs bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full">
              <AlertTriangle className="w-3.5 h-3.5" /> Anomaly flagged
            </span>
          ) : selectedScan.status === 'analyzed' ? (
            <span className="inline-flex items-center gap-1 text-xs bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
              <CheckCircle className="w-3.5 h-3.5" /> No anomaly
            </span>
          ) : null}
          {activeReportId && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="btn-secondary text-xs inline-flex items-center gap-1.5"
            >
              {downloadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              PDF
            </button>
          )}
          {selectedScan?.analysis_result?.heatmap_base64 && (
            <div className="relative inline-block mt-2">
              <img
                src={`data:image/png;base64,${selectedScan.analysis_result.heatmap_base64}`}
                alt="Model attention heatmap"
                className="w-48 h-48 object-cover rounded-lg border"
              />
              {selectedScan.analysis_result.heat_peak && (
                <div
                  className="absolute w-4 h-4 border-2 border-red-500 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                  style={{
                    left: `${selectedScan.analysis_result.heat_peak.x_frac * 100}%`,
                    top: `${selectedScan.analysis_result.heat_peak.y_frac * 100}%`,
                  }}
                />
              )}
              <p className="text-xs text-slate-500 mt-1">
                Red areas = regions that most influenced the brain model prediction
              </p>
            </div>
          )}
        </div>
      )}

      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {chatMessages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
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
            <div className="bg-white border border-slate-100 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
              <Loader2 className="w-5 h-5 text-sky-500 animate-spin" />
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Chat input */}
      <div className="bg-white border-t border-slate-100 px-6 py-4">
        <div className="flex items-center gap-3">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleChatSend()}
            placeholder="Ask FADA about the scan results..."
            className="input-field flex-1"
          />
          <button
            onClick={handleChatSend}
            disabled={chatLoading || !chatInput.trim()}
            className="btn-primary !px-4 !py-2.5"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[10px] text-slate-400 mt-2 text-center">
          FADA AI may make mistakes. Results are for informational purposes only.
        </p>
      </div>
    </div>
  )

  return <ClinicianLayout>{{ sidebar, main }}</ClinicianLayout>
}

export default function ClinicianDashboard() {
  return (
    <Routes>
      <Route path="/*" element={<AnalysisWorkspace />} />
    </Routes>
  )
}