import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { preventDoubleTapZoom } from './game/no-zoom'
import { createPeerLink, realPeer, type PeerServer } from './adapters/peerjs/client'
import { linkKey } from './ports/link'

const app = createApp(App)

app.use(createPinia())
app.use(router)

const peerHost: unknown = import.meta.env['VITE_PEER_HOST']
const server: PeerServer | undefined =
  typeof peerHost === 'string' && peerHost !== ''
    ? {
        host: peerHost,
        port: Number(import.meta.env['VITE_PEER_PORT'] ?? 9000),
        path: '/',
        secure: false,
      }
    : undefined
app.provide(linkKey, () => createPeerLink(realPeer(server)))

app.mount('#app')
preventDoubleTapZoom(document)
