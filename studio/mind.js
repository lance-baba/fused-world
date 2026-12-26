import { parentPort } from 'node:worker_threads'
import { listen } from '../src/player/port.js'
import { newcomer } from '../src/player/instinct.js'
listen(parentPort, newcomer)
