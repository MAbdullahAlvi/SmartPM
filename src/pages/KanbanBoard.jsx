import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd'
import { projectsAPI, tasksAPI } from '../api/services'
import TaskCard from '../components/tasks/TaskCard'
import Modal from '../components/common/Modal'
import Badge from '../components/common/Badge'
import { PageLoader } from '../components/common/Spinner'
import { ArrowLeft, Plus } from 'lucide-react'
import toast from 'react-hot-toast'

const COLS = [
  { id: 'todo',        label: 'To Do',       color: '#94a3b8' },
  { id: 'in_progress', label: 'In Progress',  color: '#3b82f6' },
  { id: 'review',      label: 'Review',       color: '#a855f7' },
  { id: 'completed',   label: 'Completed',    color: '#22c55e' },
]

const emptyForm = { title:'', description:'', assigned_to:'', priority:'medium', due_date:'' }

export default function KanbanBoard() {
  const { id }                  = useParams()
  const [project, setProject]   = useState(null)
  const [cols, setCols]         = useState({})
  const [loading, setLoading]   = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [defaultStatus, setDefaultStatus] = useState('todo')
  const [form, setForm]         = useState(emptyForm)
  const [saving, setSaving]     = useState(false)
  const [selectedTask, setSelectedTask] = useState(null)

  useEffect(() => { load() }, [id])

  const load = async () => {
    try {
      const { data } = await projectsAPI.get(id)
      setProject(data.project)
      const map = {}
      COLS.forEach(c => {
        map[c.id] = (data.project.tasks || [])
          .filter(t => t.status === c.id)
          .sort((a, b) => a.position - b.position)
      })
      setCols(map)
    } catch { toast.error('Failed to load board') }
    finally { setLoading(false) }
  }

  const onDragEnd = async ({ source, destination, draggableId }) => {
    if (!destination) return
    if (source.droppableId === destination.droppableId && source.index === destination.index) return

    const srcId  = source.droppableId
    const dstId  = destination.droppableId
    const srcCol = Array.from(cols[srcId])
    const dstCol = srcId === dstId ? srcCol : Array.from(cols[dstId])

    const [moved] = srcCol.splice(source.index, 1)
    const updated  = { ...moved, status: dstId }
    dstCol.splice(destination.index, 0, updated)

    setCols(prev => ({ ...prev, [srcId]: srcCol, [dstId]: dstCol }))

    try {
      await tasksAPI.update(id, draggableId, { status: dstId, position: destination.index })
    } catch {
      toast.error('Failed to move task')
      load()
    }
  }

  const openAdd = colId => {
    setDefaultStatus(colId)
    setForm(emptyForm)
    setShowModal(true)
  }

  const handleCreate = async e => {
    e.preventDefault()
    setSaving(true)
    try {
      await tasksAPI.create(id, { ...form, status: defaultStatus })
      toast.success('Task created!')
      setShowModal(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task')
    } finally { setSaving(false) }
  }

  const setF = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  if (loading) return <PageLoader />

  const totalTasks = Object.values(cols).flat().length

  return (
    <div className="h-full flex flex-col max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6 shrink-0">
        <Link to={`/projects/${id}`} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 transition-colors">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <span className="w-5 h-5 rounded-md inline-block" style={{ backgroundColor: project?.color }} />
            {project?.name}
          </h1>
          <p className="text-sm text-gray-500">{totalTasks} task{totalTasks !== 1 ? 's' : ''} · Kanban Board</p>
        </div>
      </div>

      {/* Board */}
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-6 flex-1 items-start">
          {COLS.map(col => {
            const items = cols[col.id] || []
            return (
              <div key={col.id} className="flex-shrink-0 w-72 flex flex-col">
                {/* Column header */}
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: col.color }} />
                    <span className="font-semibold text-sm text-gray-700 dark:text-gray-200">{col.label}</span>
                    <span className="bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-xs px-1.5 py-0.5 rounded-full font-medium">
                      {items.length}
                    </span>
                  </div>
                  <button onClick={() => openAdd(col.id)}
                    className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-primary-600 transition-colors">
                    <Plus size={15} />
                  </button>
                </div>

                {/* Drop zone */}
                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`rounded-2xl p-2 space-y-2 min-h-28 transition-colors duration-150 ${
                        snapshot.isDraggingOver
                          ? 'bg-primary-50 dark:bg-primary-900/20 ring-2 ring-primary-200 dark:ring-primary-800'
                          : 'bg-gray-100/70 dark:bg-gray-800/60'
                      }`}
                    >
                      {items.map((task, index) => (
                        <Draggable key={String(task.id)} draggableId={String(task.id)} index={index}>
                          {(prov, snap) => (
                            <div
                              ref={prov.innerRef}
                              {...prov.draggableProps}
                              {...prov.dragHandleProps}
                              style={prov.draggableProps.style}
                              className={snap.isDragging ? 'opacity-90 rotate-1 scale-[1.02] shadow-xl' : ''}
                            >
                              <TaskCard task={task} onClick={() => setSelectedTask(task)} />
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                      {items.length === 0 && !snapshot.isDraggingOver && (
                        <div className="h-16 flex items-center justify-center text-xs text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
                          Drop here
                        </div>
                      )}
                    </div>
                  )}
                </Droppable>

                {/* Quick add */}
                <button onClick={() => openAdd(col.id)}
                  className="mt-2 w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-500 dark:text-gray-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/10 rounded-xl transition-colors">
                  <Plus size={13} /> Add task
                </button>
              </div>
            )
          })}
        </div>
      </DragDropContext>

      {/* Create Task Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)}
        title={`Add Task — ${COLS.find(c => c.id === defaultStatus)?.label}`}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Title *</label>
            <input required value={form.title} onChange={setF('title')} className="input" placeholder="What needs to be done?" autoFocus />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea rows={2} value={form.description} onChange={setF('description')} className="input resize-none" placeholder="Optional" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Assign To</label>
              <select value={form.assigned_to} onChange={setF('assigned_to')} className="input">
                <option value="">Unassigned</option>
                {project?.members?.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select value={form.priority} onChange={setF('priority')} className="input">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Due Date</label>
            <input type="date" value={form.due_date} onChange={setF('due_date')} className="input" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Task Detail */}
      {selectedTask && (
        <Modal open={!!selectedTask} onClose={() => setSelectedTask(null)} title={selectedTask.title}>
          <div className="space-y-3">
            <div className="flex gap-2 flex-wrap">
              <Badge label={selectedTask.status} variant={selectedTask.status} />
              <Badge label={selectedTask.priority} variant={selectedTask.priority} />
            </div>
            {selectedTask.description && (
              <p className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 p-3 rounded-xl">{selectedTask.description}</p>
            )}
            {selectedTask.assignee && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-500">Assigned:</span>
                <span className="text-gray-800 dark:text-gray-200 font-medium">{selectedTask.assignee.name}</span>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
