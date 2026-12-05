import { useEffect, useState } from 'react'
import { ArrowLeft, CalendarCheck, Clock3, Eye } from 'lucide-react'
import LoadingOverlay from '../components/LoadingOverlay.jsx'
import * as api from '../data/attendance.js'
import { today } from '../data/constants.js'
import { listSites } from '../data/sites.js'
import { getWorkerForUser, listWorkers } from '../data/workers.js'

export default function Attendance({ profile }) {
  return profile.role === 'admin'
    ? <AdminAttendance />
    : <WorkerAttendance profile={profile} />
}

function getSelectedWorkerIdFromHash() {
  const hash = window.location.hash.slice(1)
  const [, query = ''] = hash.split('?')
  return new URLSearchParams(query).get('worker')
}

function setSelectedWorkerHash(workerId) {
  const params = new URLSearchParams()
  if (workerId) params.set('worker', workerId)
  const query = params.toString()
  window.location.hash = query ? `attendance?${query}` : 'attendance'
}

function AdminAttendance() {
  const [workers, setWorkers] = useState([])
  const [sites, setSites] = useState([])
  const [records, setRecords] = useState([])
  const [search, setSearch] = useState('')
  const [selectedWorkerId, setSelectedWorkerId] = useState(() => getSelectedWorkerIdFromHash())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const syncFromHash = () => setSelectedWorkerId(getSelectedWorkerIdFromHash())
    window.addEventListener('hashchange', syncFromHash)
    return () => window.removeEventListener('hashchange', syncFromHash)
  }, [])

  useEffect(() => {
    let active = true

    async function load() {
      setError('')
      try {
        const [workerRows, siteRows, attendanceRows] = await Promise.all([
          listWorkers(),
          listSites(),
          api.list(),
        ])
        if (!active) return
        setWorkers(workerRows)
        setSites(siteRows)
        setRecords(attendanceRows)
      } catch (loadError) {
        if (active) setError(loadError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => { active = false }
  }, [])

  const siteById = Object.fromEntries(sites.map(site => [site.id, site.name]))
  const recordsByWorker = records.reduce((map, record) => {
    if (!map[record.worker_id]) map[record.worker_id] = []
    map[record.worker_id].push(record)
    return map
  }, {})

  const workerRows = workers.map(worker => {
    const workerRecords = recordsByWorker[worker.id] ?? []
    const latest = workerRecords[0] ?? null
    return {
      worker,
      latest,
      total: workerRecords.length,
      siteName: siteById[worker.site_id] ?? (latest ? siteById[latest.site_id] : '-') ?? '-',
    }
  }).filter(({ worker, siteName }) => {
    const searchValue = search.toLowerCase().trim()
    if (!searchValue) return true
    return [worker.full_name, worker.worker_type, worker.phone, siteName]
      .filter(Boolean)
      .some(value => String(value).toLowerCase().includes(searchValue))
  })

  const selectedWorker = selectedWorkerId ? workers.find(worker => worker.id === selectedWorkerId) ?? null : null
  const selectedWorkerRecords = selectedWorker ? (recordsByWorker[selectedWorker.id] ?? []) : []

  if (selectedWorker) {
    return (
      <section className="page-body">
        {loading && <LoadingOverlay label="Loading attendance..." />}
        <div className="page-heading worker-detail-heading">
          <div>
            <h1>{selectedWorker.full_name}</h1>
            <p>Attendance details for this worker.</p>
          </div>
          <button className="btn secondary" onClick={() => setSelectedWorkerHash(null)}><ArrowLeft size={15} /> Back to workers</button>
        </div>
        {error && <p className="notice error-text" role="alert">{error}</p>}
        <section className="panel table-panel">
          <div className="table-header">
            <div><h4>Attendance history</h4><span className="record-count">{selectedWorkerRecords.length} records</span></div>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Site</th><th>Status</th><th>Check-in</th></tr></thead>
              <tbody>
                {loading
                  ? <tr><td colSpan="4">Loading records...</td></tr>
                  : selectedWorkerRecords.length === 0
                    ? <tr><td colSpan="4">No attendance records for this worker.</td></tr>
                    : selectedWorkerRecords.map(record => <tr key={record.id}><td>{record.work_date}</td><td>{siteById[record.site_id] ?? '-'}</td><td>{record.status}</td><td>{record.check_in || '-'}</td></tr>)}
              </tbody>
            </table>
          </div>
        </section>
      </section>
    )
  }

  return (
    <section className="page-body">
      {loading && <LoadingOverlay label="Loading attendance..." />}
      <div className="page-heading">
        <div><h1>Attendance</h1><p>Show each worker once. Click a worker to view full attendance details.</p></div>
        <button className="btn primary" onClick={() => setSelectedWorkerHash(workerRows[0]?.worker.id ?? null)} disabled={workerRows.length === 0}><Eye size={15} /> Open first worker</button>
      </div>
      {error && <p className="notice error-text" role="alert">{error}</p>}
      <section className="panel table-panel">
        <div className="table-header">
          <div><h4>Workers attendance</h4><span className="record-count">{workerRows.length} workers</span></div>
          <label className="search"><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search worker" /></label>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Worker</th><th>Site</th><th>Latest date</th><th>Latest status</th><th>Total records</th><th>Actions</th></tr></thead>
            <tbody>
              {loading
                ? <tr><td colSpan="6">Loading workers...</td></tr>
                : workerRows.length === 0
                  ? <tr><td colSpan="6">No workers found.</td></tr>
                  : workerRows.map(({ worker, siteName, latest, total }) => (
                    <tr key={worker.id}>
                      <td><button className="table-link" onClick={() => setSelectedWorkerHash(worker.id)}>{worker.full_name}</button></td>
                      <td>{siteName}</td>
                      <td>{latest?.work_date ?? '-'}</td>
                      <td>{latest?.status ?? '-'}</td>
                      <td>{total}</td>
                      <td><div className="row-actions"><button title="View attendance" aria-label={`View attendance of ${worker.full_name}`} onClick={() => setSelectedWorkerHash(worker.id)}><Eye size={15} /></button></div></td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  )
}

function WorkerAttendance({ profile }) {
  const [worker, setWorker] = useState(null)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const workDate = today()
  const todayRecord = records.find(record => record.work_date === workDate)

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const linkedWorker = await getWorkerForUser(profile.id)
        const attendance = linkedWorker
          ? await api.list({ filters: { worker_id: linkedWorker.id } })
          : []
        if (active) {
          setWorker(linkedWorker)
          setRecords(attendance)
        }
      } catch (loadError) {
        if (active) setError(loadError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => { active = false }
  }, [profile.id])

  async function markPresent() {
    setSaving(true)
    setError('')
    setMessage('')
    const now = new Date()
    const checkIn = [now.getHours(), now.getMinutes(), now.getSeconds()]
      .map(value => String(value).padStart(2, '0'))
      .join(':')

    try {
      const attendance = await api.create({
        worker_id: worker.id,
        site_id: worker.site_id,
        work_date: workDate,
        status: 'Present',
        check_in: checkIn,
      })
      setRecords(current => [attendance, ...current])
      setMessage('Attendance marked for today.')
    } catch (saveError) {
      setError(saveError.code === '23505' ? 'Attendance has already been marked for today.' : saveError.message)
    } finally {
      setSaving(false)
    }
  }

  return <section className="page-body">
    {(loading || saving) && <LoadingOverlay label={saving ? 'Saving your attendance...' : 'Loading attendance...'} />}
    <div className="page-heading"><div><h1>My attendance</h1><p>Mark today’s attendance and review your previous records.</p></div></div>
    {error && <p className="notice error-text" role="alert">{error}</p>}
    {loading ? <p className="muted">Loading attendance...</p> : !worker ? <p className="notice">Your login is not linked to a worker profile. Ask an administrator to link your account.</p> : !worker.site_id ? <p className="notice">You do not have an assigned site yet. Ask an administrator to assign one before marking attendance.</p> : (
      <section className="panel worker-checkin">
        <div className="checkin-icon"><CalendarCheck size={20} /></div>
        <div className="checkin-copy"><span className="eyebrow">{workDate}</span><h2>{todayRecord ? 'Attendance marked' : 'Mark today present'}</h2><p>{todayRecord ? `Checked in at ${todayRecord.check_in || 'time not recorded'}` : 'Your check-in will be saved against your assigned site.'}</p></div>
        {todayRecord ? <span className="status-badge present">Present</span> : <button className="btn primary" onClick={markPresent} disabled={saving || worker.status !== 'Active'}><Clock3 size={16} />{saving ? 'Saving...' : 'Mark present'}</button>}
        {worker.status !== 'Active' && !todayRecord && <p className="error-text">Your worker profile is inactive.</p>}
        {message && <p className="success-text">{message}</p>}
      </section>
    )}
    <section className="panel table-panel">
      <div className="table-header"><div><h4>Attendance history</h4><span className="record-count">{records.length} records</span></div></div>
      <div className="table-wrap"><table><thead><tr><th>Date</th><th>Status</th><th>Check-in</th></tr></thead><tbody>
        {loading ? <tr><td colSpan="3">Loading records...</td></tr> : records.length === 0 ? <tr><td colSpan="3">No attendance records yet.</td></tr> : records.map(record => <tr key={record.id}><td>{record.work_date}</td><td>{record.status}</td><td>{record.check_in || '-'}</td></tr>)}
      </tbody></table></div>
    </section>
  </section>
}

