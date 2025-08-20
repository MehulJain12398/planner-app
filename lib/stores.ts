'use client'
import { create } from 'zustand'
import { Task } from './types'
import { sampleTasks } from './sampleData'

type State = {
  tasks: Task[]
  addTask: (t: Omit<Task, 'id'>) => void
  updateTask: (id: string, patch: Partial<Task>) => void
}

export const useTasks = create<State>((set) => ({
  tasks: sampleTasks,
  addTask: (t) => set((s) => ({ tasks: [{ id: crypto.randomUUID(), ...t }, ...s.tasks] })),
  updateTask: (id, patch) => set((s) => ({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
}))