'use client';

import { createContext, use } from 'react';
import { deleteTodo, markSigned, saveCase, saveDuties, saveTodo, tickTodo } from '@/app/actions';

const REAL = { deleteTodo, markSigned, saveCase, saveDuties, saveTodo, tickTodo };
export type Saves = typeof REAL;
/** Every screen in the tour saves through this. The tour (components/tour/tour.tsx) puts practice versions in, so nothing there reaches the database. */
export const Actions = createContext<Saves>(REAL);
export const useActions = () => use(Actions);
