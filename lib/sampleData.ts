import { addMinutes, setHours, setMinutes } from 'date-fns'
import { Task } from './types'
import { toLocalIso } from './dateTime'

const now = new Date()
const nine = setMinutes(setHours(now, 9), 0)

export const sampleTasks: Task[] = [
  { id: 't1', title: 'Plan day', status: 'todo', start_local: toLocalIso(nine), duration_min: 30, priority: 2, tags: ['planning'] },
  { id: 't2', title: 'Deep work: feature spec', status: 'todo', start_local: toLocalIso(addMinutes(nine, 60)), duration_min: 90, priority: 3, tags: ['work'] },
  { id: 't3', title: 'Inbox zero', status: 'inbox', priority: 1 },
]