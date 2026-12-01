import { useState } from 'react'
import { useStore } from '../context/StoreContext'

/**
 * Ed — editable text. Admin double-click → inline edit → saves to /api/content.
 * Non-admin sees plain text.
 */
export function Ed({ k, children, className = '', as: Tag = 'span' }) {
  const { user, content, saveContent } = useStore()
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState('')
  const isAdmin = user?.role === 'admin'
  const display = content[k] ?? children

  if (!isAdmin || editing) {
    if (editing) {
      return (
        <input
          autoFocus
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onBlur={() => { saveContent(k, val); setEditing(false) }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { saveContent(k, val); setEditing(false) }
            if (e.key === 'Escape') setEditing(false)
          }}
          className="bg-yellow-50 border border-yellow-400 rounded px-1 outline-none text-inherit font-inherit w-full"
        />
      )
    }
    return <Tag className={className}>{display}</Tag>
  }

  return (
    <Tag
      className={`${className} cursor-text hover:outline hover:outline-1 hover:outline-dashed hover:outline-gray-400 rounded`}
      title="Double-click to edit"
      onDoubleClick={() => { setVal(String(display ?? '')); setEditing(true) }}
    >
      {display}
    </Tag>
  )
}

/**
 * EdImg — editable image. Admin double-click → prompt for new image URL.
 */
export function EdImg({ k, src, alt = '', className = '', imgClassName = '' }) {
  const { user, content, saveContent } = useStore()
  const isAdmin = user?.role === 'admin'
  const url = content[k] ?? src

  return (
    <img
      src={url}
      alt={alt}
      className={`${imgClassName} ${isAdmin ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-dashed hover:outline-gray-500' : ''}`}
      title={isAdmin ? 'Double-click to change image' : undefined}
      onDoubleClick={isAdmin ? () => {
        const next = window.prompt('Image URL দিন:', url)
        if (next !== null) saveContent(k, next)
      } : undefined}
    />
  )
}
