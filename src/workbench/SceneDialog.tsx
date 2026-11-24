import { useEffect, useRef, useState } from 'react'
import { Archive, Download, FolderOpen, Save, Trash2, X } from 'lucide-react'
import { decodeScene, encodeScene, maxSceneBytes } from '../storage/scenes'
import type { Scene } from '../storage/scenes'
import { sceneLibrary } from '../storage/library'
import type { SavedScene } from '../storage/library'
import { download } from './downloads'
import { templates } from './templates'
import type { TemplateId } from './templates'

export type ScenePanel = 'save' | 'open' | 'new'

export function SceneDialog({ mode, name, notes, create, onLoaded, onNew, onSaved, onClose }: {
  mode: ScenePanel
  name: string
  notes: string
  create: (name: string, notes: string) => Scene
  onLoaded: (scene: Scene) => boolean
  onNew: (template?: TemplateId) => boolean
  onSaved: (scene: Scene) => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [title, setTitle] = useState(name)
  const [memo, setMemo] = useState(notes)
  const [items, setItems] = useState<SavedScene[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    dialog.current?.showModal()
    let live = true
    if (mode !== 'new') {
      void sceneLibrary().then((store) => store.list()).then((entries) => {
        if (live) setItems((current) => {
          const seen = new Set(current.map(({ id }) => id))
          return [...current, ...entries.filter(({ id }) => !seen.has(id))].sort((a, b) => b.updated.localeCompare(a.updated))
        })
      }).catch(() => { if (live) setMessage('当前浏览器的本地存档不可用，请用文件导入或导出。') })
    }
    return () => { live = false }
  }, [mode])

  async function perform(action: () => void | Promise<void>) {
    setBusy(true)
    setMessage('')
    try {
      await action()
    } catch (error) {
      setMessage(error instanceof SyntaxError ? '无法读取场景文件，请检查 JSON 格式。' : error instanceof Error ? error.message : '存档操作未完成。')
    } finally {
      setBusy(false)
    }
  }

  function makeScene() {
    if (!title.trim()) throw new Error('请填写场景名称。')
    return create(title.trim(), memo)
  }

  function open(text: string) {
    const scene = decodeScene(text)
    if (onLoaded(scene)) onClose()
  }

  return (
    <dialog ref={dialog} className="settings-dialog scene-dialog" aria-labelledby="scene-dialog-title" onCancel={(event) => { if (busy) event.preventDefault() }} onClose={onClose}>
      <header className="settings-heading">
        <h2 id="scene-dialog-title"><Archive />{mode === 'save' ? '保存世界' : mode === 'open' ? '打开世界' : '新建世界'}</h2>
        <form method="dialog"><button type="submit" className="icon-button" disabled={busy} aria-label="关闭存档窗口"><X /></button></form>
      </header>
      <div className="scene-content">
        {mode === 'new' ? (
          <div className="scene-templates">
            <button type="button" onClick={() => { if (onNew()) onClose() }}><strong>空白世界</strong><small>从空画布开始</small></button>
            {templates.map(({ id, label, detail }) => <button type="button" key={id} onClick={() => { if (onNew(id)) onClose() }}><strong>{label}</strong><small>{detail}</small></button>)}
          </div>
        ) : (
          <>
            {mode === 'save' && <>
              <label className="scene-field">场景名称<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} /></label>
              <label className="scene-field">实验备注<textarea value={memo} onChange={(event) => setMemo(event.target.value)} maxLength={4000} rows={3} /></label>
              <div className="scene-actions">
                <button type="button" disabled={busy} onClick={() => void perform(async () => {
                  const scene = makeScene()
                  const entry = { id: crypto.randomUUID(), name: scene.name, updated: scene.updated, text: encodeScene(scene) }
                  const store = await sceneLibrary()
                  await store.save(entry)
                  setItems((previous) => [entry, ...previous])
                  onSaved(scene)
                  setMessage('已保存到此浏览器。')
                })}><Save /> 保存到本机</button>
                <button type="button" disabled={busy} onClick={() => void perform(() => {
                  const scene = makeScene()
                  download(new Blob([encodeScene(scene)], { type: 'application/json' }), scene.name + '.aetherlab.json')
                  onSaved(scene)
                  setMessage('已导出场景文件。')
                })}><Download /> 导出场景</button>
              </div>
            </>}
            {mode === 'open' && <label className="scene-field">导入场景文件
              <input type="file" accept=".json,application/json" disabled={busy} onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (!file) return
                void perform(async () => {
                  if (file.size > maxSceneBytes) throw new Error('场景文件超过大小限制。')
                  open(await file.text())
                })
              }} />
            </label>}
            <h3 className="section-label">本地存档</h3>
            {items.length === 0 ? <p>本地存档列表为空。</p> : (
              <ul className="scene-list">{items.map((item) => (
                <li key={item.id}>
                  <div><strong>{item.name}</strong><small>{new Date(item.updated).toLocaleString('zh-CN')}</small></div>
                  {mode === 'open' && <button type="button" className="icon-button" aria-label={`读取 ${item.name}`} disabled={busy} onClick={() => void perform(() => open(item.text))}><FolderOpen /></button>}
                  <button type="button" className="icon-button" aria-label={`导出 ${item.name}`} disabled={busy} onClick={() => download(new Blob([item.text], { type: 'application/json' }), item.name + '.aetherlab.json')}><Download /></button>
                  <button type="button" className="icon-button" aria-label={`删除 ${item.name}`} disabled={busy} onClick={() => {
                    if (!window.confirm(`删除存档“${item.name}”？`)) return
                    void perform(async () => {
                      await (await sceneLibrary()).remove(item.id)
                      setItems((previous) => previous.filter(({ id }) => id !== item.id))
                      setMessage('已删除本地存档。')
                    })
                  }}><Trash2 /></button>
                </li>
              ))}</ul>
            )}
          </>
        )}
        {message && <p className="scene-message" role="status">{message}</p>}
      </div>
    </dialog>
  )
}
