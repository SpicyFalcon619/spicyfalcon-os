import { think } from './chess.js';

self.onmessage = ({ data }) => self.postMessage({ id: data.id, move: think(data.state, data.options) });
