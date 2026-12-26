import { parentPort } from 'node:worker_threads'
import { listen } from '../src/player/port.js'
import { surveyor } from '../src/player/survey.js'
listen(parentPort, surveyor)
