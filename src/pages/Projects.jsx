import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import LoadingOverlay from '../components/LoadingOverlay.jsx'
import { listSites } from '../data/sites.js'
import {
  createProject,
  deleteProject,
  listProjectsAdmin,
  updateProject,
  uploadProjectMedia,
} from '../data/projects.js'

const emptyForm = {
  title: '',
  summary: '',
  details: '',
  site_id: '',
  media_type: 'image',
  media_url: '',
  completed_on: '',
  display_order: 0,
  is_published: false,
}

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [sites, setSites] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [uploadFile, setUploadFile] = useState(null)
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const siteById = useMemo(() => Object.fromEntries(sites.map(site => [site.id, site.name])), [sites])

  useEffect(() => {
    if (!uploadFile) {
      setUploadPreviewUrl('')
      return undefined
    }

    const url = URL.createObjectURL(uploadFile)
    setUploadPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [uploadFile])

  useEffect(() => {
    let active = true

    async function load() {
      setError('')
      try {
        const [projectRows, siteRows] = await Promise.all([listProjectsAdmin(), listSites()])
        if (!active) return
        setProjects(projectRows)
        setSites(siteRows)
      } catch (loadError) {
        if (active) setError(loadError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => { active = false }
  }, [])

  function openCreate() {
    setEditingId(null)
    setUploadFile(null)
    setForm({ ...emptyForm })
  }

  function openEdit(project) {
    setEditingId(project.id)
    setUploadFile(null)
    setForm({
      title: project.title || '',
      summary: project.summary || '',
      details: project.details || '',
      site_id: project.site_id || '',
      media_type: project.media_type || 'image',
      media_url: project.media_url || '',
      completed_on: project.completed_on || '',
      display_order: project.display_order || 0,
      is_published: Boolean(project.is_published),
    })
  }

  async function reloadProjects() {
    const rows = await listProjectsAdmin()
    setProjects(rows)
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')

    try {
      let mediaUrl = form.media_url.trim()
      if (uploadFile) {
        setUploading(true)
        mediaUrl = await uploadProjectMedia(uploadFile, form.media_type)
      }

      const payload = {
        title: form.title.trim(),
        summary: form.summary.trim(),
        details: form.details.trim(),
        site_id: form.site_id || null,
        media_type: form.media_type,
        media_url: mediaUrl,
        completed_on: form.completed_on || null,
        display_order: Number(form.display_order) || 0,
        is_published: Boolean(form.is_published),
      }
      if (!payload.title) throw new Error('Project title is required.')
      if (!payload.media_url) throw new Error('Please select and upload an image or video file.')

      if (editingId) await updateProject(editingId, payload)
      else await createProject(payload)

      setForm(null)
      setUploadFile(null)
      await reloadProjects()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setUploading(false)
      setSaving(false)
    }
  }

  async function remove(project) {
    if (!window.confirm(`Delete project showcase \"${project.title}\"?`)) return
    setError('')
    try {
      await deleteProject(project.id)
      await reloadProjects()
    } catch (removeError) {
      setError(removeError.message)
    }
  }

  const visibleProjects = projects.filter(project => {
    const term = search.trim().toLowerCase()
    if (!term) return true
    return [project.title, project.summary, project.details, siteById[project.site_id] || '', project.media_type]
      .some(value => String(value).toLowerCase().includes(term))
  })

  return (
    <section className="page-body">
      {(loading || saving || uploading) && <LoadingOverlay label={uploading ? 'Uploading media...' : saving ? 'Saving project...' : 'Loading projects...'} />}
      <div className="page-heading">
        <div>
          <h1>Project showcase</h1>
          <p>Upload and manage project photos, videos, and details visible on the client website.</p>
        </div>
        <button className="btn primary" onClick={openCreate}><Plus size={16} /> Add project</button>
      </div>

      {error && <p className="notice error-text" role="alert">{error}</p>}

      <section className="panel table-panel">
        <div className="table-header">
          <div><h4>Showcase items</h4><span className="record-count">{projects.length} total</span></div>
          <label className="search"><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search projects" /></label>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Title</th><th>Site</th><th>Type</th><th>Published</th><th>Order</th><th>Updated</th><th>Actions</th></tr></thead>
            <tbody>
              {loading
                ? <tr><td colSpan="7">Loading projects...</td></tr>
                : visibleProjects.length === 0
                  ? <tr><td colSpan="7">No projects found.</td></tr>
                  : visibleProjects.map(project => (
                    <tr key={project.id}>
                      <td>{project.title}</td>
                      <td>{siteById[project.site_id] || '-'}</td>
                      <td>{project.media_type}</td>
                      <td>{project.is_published ? 'Yes' : 'No'}</td>
                      <td>{project.display_order}</td>
                      <td>{new Date(project.updated_at).toLocaleDateString('en-IN')}</td>
                      <td>
                        <div className="row-actions">
                          <button title="Edit" aria-label={`Edit ${project.title}`} onClick={() => openEdit(project)}><Pencil size={15} /></button>
                          <button title="Delete" aria-label={`Delete ${project.title}`} onClick={() => remove(project)}><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </section>

      {form && (
        <div className="modal-wrap" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setForm(null) }}>
          <form className="modal" onSubmit={save}>
            <header className="modal-title">
              <div><p className="eyebrow">CLIENT SHOWCASE</p><h3>{editingId ? 'Edit project item' : 'Add project item'}</h3></div>
              <button type="button" className="icon-only" aria-label="Close" onClick={() => setForm(null)}><X size={17} /></button>
            </header>

            <div className="form-grid projects-form-grid">
              <label>Project title<input required value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} /></label>
              <label>Site<select value={form.site_id} onChange={event => setForm({ ...form, site_id: event.target.value })}><option value="">No site link</option>{sites.map(site => <option key={site.id} value={site.id}>{site.name}</option>)}</select></label>
              <label>Media type<select value={form.media_type} onChange={event => setForm({ ...form, media_type: event.target.value })}><option value="image">Image</option><option value="video">Video</option></select></label>
              <label>Display order<input type="number" min="0" value={form.display_order} onChange={event => setForm({ ...form, display_order: event.target.value })} /></label>
              <label>Completed on<input type="date" value={form.completed_on} onChange={event => setForm({ ...form, completed_on: event.target.value })} /></label>
              <label className="projects-checkbox"><input type="checkbox" checked={form.is_published} onChange={event => setForm({ ...form, is_published: event.target.checked })} /> Published on client website</label>
              <label className="projects-full-width">Summary<input value={form.summary} onChange={event => setForm({ ...form, summary: event.target.value })} /></label>
              <label className="projects-full-width">Details<textarea rows="4" value={form.details} onChange={event => setForm({ ...form, details: event.target.value })} /></label>
              <div className="projects-upload-row projects-full-width">
                <label>
                  Select media file
                  <input type="file" accept={form.media_type === 'video' ? 'video/*' : 'image/*'} onChange={event => setUploadFile(event.target.files?.[0] || null)} />
                </label>
                <span className="projects-upload-hint">{uploadFile ? `${uploadFile.name} selected` : editingId ? 'Keep empty to use existing media' : 'Choose a file before saving'}</span>
              </div>
              {(uploadPreviewUrl || form.media_url) && (
                <div className="projects-preview projects-full-width">
                  {form.media_type === 'video'
                    ? <video src={uploadPreviewUrl || form.media_url} controls preload="metadata" />
                    : <img src={uploadPreviewUrl || form.media_url} alt={form.title || 'Project preview'} />}
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button type="button" className="btn secondary" onClick={() => setForm(null)}>Cancel</button>
              <button className="btn primary" disabled={saving || uploading}>{saving ? 'Saving...' : 'Save project item'}</button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
