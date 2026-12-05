import { createTableApi } from './tableApi.js'
import { requireSupabase } from './supabase.js'

const projects = createTableApi('project_showcases')

export const listProjectsAdmin = options => projects.list({ orderBy: 'display_order', ascending: true, ...options })

export async function listPublishedProjects() {
  const { data, error } = await requireSupabase()
    .from('project_showcases')
    .select('*')
    .eq('is_published', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

export const createProject = values => projects.create(values)
export const updateProject = (id, values) => projects.update(id, values)
export const deleteProject = id => projects.remove(id)

export async function uploadProjectMedia(file, mediaType) {
  if (!file) throw new Error('Select a file to upload.')
  const bucket = requireSupabase().storage.from('project-media')
  const extension = file.name.split('.').pop()?.toLowerCase() || (mediaType === 'video' ? 'mp4' : 'jpg')
  const fileName = `${mediaType}/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${extension}`

  const { error: uploadError } = await bucket.upload(fileName, file, {
    upsert: false,
    contentType: file.type || undefined,
  })
  if (uploadError) throw uploadError

  const { data } = bucket.getPublicUrl(fileName)
  return data.publicUrl
}
