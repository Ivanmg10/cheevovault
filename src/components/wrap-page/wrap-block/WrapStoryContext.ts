'use client'

import { createContext } from 'react'

/**
 * True inside the wrap's story: a block is shown alone and big, straight on the stage, so it draws no card (its surface and
 * padding) of its own. The page leaves it false. It is the one switch between the two, so a block is written once.
 */
export const WrapStoryContext = createContext(false)
