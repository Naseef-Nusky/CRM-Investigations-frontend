import { useEffect, useState } from 'react'
import { apiDownload, apiViewBlob } from '../lib/api'
import { Loading, btnSecondary, btnSmall } from './ui'

function canPreview(contentType = '', filename = '') {
  const type = contentType.toLowerCase()
  const name = filename.toLowerCase()
  if (type.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/.test(name)) return 'image'
  if (type.includes('pdf') || name.endsWith('.pdf')) return 'pdf'
  if (type.startsWith('text/') || type.includes('json') || /\.(txt|csv|json|md|log)$/.test(name)) return 'text'
  return null
}

export default function FilePreview({ open, title, path, filename, onClose }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)

  useEffect(() => {
    if (!open || !path) return undefined
    let revoked = false
    let objectUrl = null

    setLoading(true)
    setError('')
    setPreview(null)

    apiViewBlob(path, filename || title || 'file')
      .then(async (file) => {
        if (revoked) {
          URL.revokeObjectURL(file.objectUrl)
          return
        }
        objectUrl = file.objectUrl
        const kind = canPreview(file.contentType, file.filename)
        let text = ''
        if (kind === 'text') {
          text = await file.blob.text()
        }
        setPreview({ ...file, kind, text })
      })
      .catch((err) => {
        if (!revoked) setError(err.message || 'Could not open file')
      })
      .finally(() => {
        if (!revoked) setLoading(false)
      })

    return () => {
      revoked = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [open, path, filename, title])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button type="button" className="absolute inset-0 bg-black/50" aria-label="Close preview" onClick={onClose} />
      <div className="relative z-10 w-full sm:max-w-4xl max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-xl bg-white shadow-xl overflow-hidden">
        <div className="shrink-0 flex items-center gap-3 border-b border-slate-200 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-wide text-slate-500">Uploaded file</p>
            <p className="text-sm font-semibold truncate">{title || preview?.filename || 'Preview'}</p>
          </div>
          <button
            type="button"
            className={btnSmall}
            onClick={() => apiDownload(path, filename || title || 'download')}
          >
            Download
          </button>
          <button type="button" className={btnSecondary} onClick={onClose}>
            Close
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto bg-slate-50 p-3 sm:p-4">
          {loading && <Loading label="Loading preview…" size="lg" center className="min-h-[50vh]" />}
          {error && <p className="text-sm text-red-600">{error}</p>}
          {!loading && !error && preview?.kind === 'image' && (
            <img src={preview.objectUrl} alt={preview.filename} className="max-w-full max-h-[75vh] mx-auto rounded-lg shadow" />
          )}
          {!loading && !error && preview?.kind === 'pdf' && (
            <iframe title={preview.filename} src={preview.objectUrl} className="w-full h-[75vh] rounded-lg border border-slate-200 bg-white" />
          )}
          {!loading && !error && preview?.kind === 'text' && (
            <pre className="text-xs sm:text-sm whitespace-pre-wrap break-words bg-white border border-slate-200 rounded-lg p-4 overflow-auto max-h-[75vh]">
              {preview.text}
            </pre>
          )}
          {!loading && !error && preview && !preview.kind && (
            <div className="rounded-lg border border-slate-200 bg-white p-6 text-center space-y-3">
              <p className="text-sm text-slate-700">Preview is not available for this file type.</p>
              <p className="text-xs text-slate-500">{preview.contentType || 'Unknown type'}</p>
              <button
                type="button"
                className={btnSecondary}
                onClick={() => apiDownload(path, filename || title || 'download')}
              >
                Download to view
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
