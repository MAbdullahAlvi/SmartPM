import api from './axios'

export const authAPI = {
  register:       (d)    => api.post('/register', d),
  login:          (d)    => api.post('/login', d),
  logout:         ()     => api.post('/logout'),
  me:             ()     => api.get('/me'),
  updateProfile:  (d)    => api.post('/profile', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  changePassword: (d)    => api.put('/password', d),
}

export const dashboardAPI = {
  get: () => api.get('/dashboard'),
}

export const teamsAPI = {
  list:         ()           => api.get('/teams'),
  create:       (d)          => api.post('/teams', d),
  get:          (id)         => api.get(`/teams/${id}`),
  update:       (id, d)      => api.put(`/teams/${id}`, d),
  remove:       (id)         => api.delete(`/teams/${id}`),
  addMember:    (id, d)      => api.post(`/teams/${id}/members`, d),
  removeMember: (id, userId) => api.delete(`/teams/${id}/members/${userId}`),
}

export const projectsAPI = {
  list:        (p)     => api.get('/projects', { params: p }),
  create:      (d)     => api.post('/projects', d),
  get:         (id)    => api.get(`/projects/${id}`),
  update:      (id, d) => api.put(`/projects/${id}`, d),
  remove:      (id)    => api.delete(`/projects/${id}`),
  addMember:   (id, d) => api.post(`/projects/${id}/members`, d),
  searchUsers: (id, q) => api.get(`/projects/${id}/search-users`, { params: { q } }),
}

export const tasksAPI = {
  list:       (pid)          => api.get(`/projects/${pid}/tasks`),
  create:     (pid, d)       => api.post(`/projects/${pid}/tasks`, d),
  get:        (pid, tid)     => api.get(`/projects/${pid}/tasks/${tid}`),
  update:     (pid, tid, d)  => api.put(`/projects/${pid}/tasks/${tid}`, d),
  remove:     (pid, tid)     => api.delete(`/projects/${pid}/tasks/${tid}`),
  reorder:    (pid, tasks)   => api.post(`/projects/${pid}/tasks/reorder`, { tasks }),
  addComment: (pid, tid, d)  => api.post(`/projects/${pid}/tasks/${tid}/comments`, d),
  uploadFile: (pid, tid, fd) => api.post(`/projects/${pid}/tasks/${tid}/files`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
}

export const timerAPI = {
  start:      (taskId)         => api.post(`/tasks/${taskId}/timer/start`),
  stop:       (taskId, d)      => api.post(`/tasks/${taskId}/timer/stop`, d),
  forTask:    (taskId)         => api.get(`/tasks/${taskId}/timers`),
  active:     ()               => api.get('/timer/active'),
  endOfDay:   ()               => api.post('/timer/end-of-day'),
  getConfig:  ()               => api.get('/work-config'),
  saveConfig: (d)              => api.post('/work-config', d),
  timesheet:  (period, date)   => api.get('/timesheet', { params: { period, date } }),
}

export const notificationsAPI = {
  list:        () => api.get('/notifications'),
  markRead:    (id) => api.post(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
  remove:      (id) => api.delete(`/notifications/${id}`),
}

export const activitiesAPI = {
  list:       () => api.get('/activities'),
  forProject: (pid) => api.get(`/projects/${pid}/activities`),
}
