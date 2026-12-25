import { useEffect, useMemo, useRef, useState } from 'react'
import { GEAR, findGear, gearGroups } from '../art/gear'
import type { Relief3D, Side } from '../art/model'
import type { Art } from '../design'
import { useForge } from '../store'
import { GearPic } from './controls'

const OWN = 'Your own model'

/** Pick a sculpted piece, or bring your own 3D model. */
export function GearLibrary({ onPick, onClose, title, own: startOwn }: { onPick: (a: Art) => void; onClose: () => void; title: string; own?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null), file = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null)
  const [q, setQ] = useState(''), [shelf, setShelf] = useState(startOwn ? OWN : 'Everything'), [over, setOver] = useState(false), [busy, setBusy] = useState(false)
  const [model, setModel] = useState<{ name: string; sides: [Side, Relief3D][] } | null>(null)
  const say = useForge((s) => s.say)
  useEffect(() => { ref.current?.showModal() }, [])
  const groups = useMemo(() => {
    if (q.trim()) { const hits = new Set(findGear(q)); return gearGroups().map(([g, l]) => [g, l.filter((x) => hits.has(x))] as const).filter(([, l]) => l.length) }
    return gearGroups().filter(([g]) => shelf === 'Everything' || g === shelf)
  }, [q, shelf])
  const pick = (a: Art) => { onPick(a); onClose() }
  const choose = (s: string) => { setShelf(s); setQ(''); setModel(null); list.current?.scrollTo(0, 0) }
  const take = async (f?: File | null) => {
    if (!f) return
    choose(OWN)
    setBusy(true)
    try {
      const m = await import('../art/model'), tri = await m.readModel(f), sides: [Side, Relief3D][] = []
      for (const s of m.SIDES) { sides.push([s, m.seenFrom(tri, s)]); await new Promise((r) => setTimeout(r)) }
      setModel({ name: f.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'Model', sides })
    } catch (e) { say((e as Error).message, true) }
    setBusy(false)
  }
  const own = !q && shelf === OWN
  return (
    <dialog ref={ref} className="library" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose() }}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]) }}>
      <header>
        <h2>{title}</h2>
        <input type="search" autoFocus={matchMedia('(hover: hover)').matches} placeholder="Search: skull, dragon, viking, space…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search sculpts" />
        <button className="icon" onClick={onClose} aria-label="Close">✕</button>
      </header>
      <nav>{['Everything', OWN, ...gearGroups().map(([g]) => g)].map((s) => <button key={s} aria-current={!q && s === shelf} onClick={() => choose(s)}>{s}</button>)}</nav>
      <div className="shelf" ref={list}>
        {!own && groups.map(([g, l]) => <section key={g}>
          <h3>{g} <i>{l.length}</i></h3>
          <div className="grid gear">{l.map((x) => <button key={x.name} onClick={() => pick({ kind: 'gear', name: x.name })}><GearPic name={x.name} /><span>{x.label}</span></button>)}</div>
        </section>)}
        {!own && !groups.length && <p className="empty">Nothing matches “{q}”. Try a simpler word, or add your own model under <button className="link" onClick={() => choose(OWN)}>{OWN}</button>.</p>}
        {own && !model && <div className={`drop ${over ? 'over' : ''}`}>
          <p><b>{busy ? 'Reading your model…' : 'Drop an STL, OBJ, 3MF or GLB here'}</b></p>
          <p>One side is pressed into the plate and the side you choose faces out. Simple, chunky shapes print best.</p>
          <button className="primary" disabled={busy} onClick={() => file.current?.click()}>Choose a file</button>
          <input ref={file} type="file" accept=".stl,.obj,.3mf,.glb,.gltf" hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = '' }} />
          <p className="hint">Your model stays on this computer.</p>
        </div>}
        {own && model && <>
          <h3>Which side of “{model.name}” should face out?</h3>
          <div className="grid gear sides">{model.sides.map(([s, r]) => (
            <button key={s} onClick={() => void import('../art/model').then((m) => m.modelArt(model.name, r)).then(pick, () => say('That model could not be kept.', true))}><img src={r.thumb} alt="" /><span>{s}</span></button>
          ))}</div>
          <button className="more" onClick={() => setModel(null)}>Use a different file</button>
        </>}
      </div>
      <footer>{GEAR.length} pieces, all sculpted for this app and Pauldron Forge. You can also drop your own STL anywhere in this window.</footer>
    </dialog>
  )
}
