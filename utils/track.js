const localStore = require('./localStore.js');
const apiService = require('./api.js');
const apiConfig = require('../config/api.js');

const KEY = 'tool_track_buffer_v1';
const MAX = 100;

let currentToolId = '';

function setCurrentToolId(id) {
  currentToolId = id || '';
}

function getCurrentToolId() {
  return currentToolId;
}

function readBuffer() {
  const list = localStore.get(KEY, []);
  return Array.isArray(list) ? list : [];
}

function writeBuffer(list) {
  localStore.set(KEY, list);
}

function track(event, params) {
  if (!event) return;
  const list = readBuffer();
  list.push({
    event: String(event),
    params: params || {},
    timestamp: Date.now()
  });
  if (list.length > MAX) list.splice(0, list.length - MAX);
  writeBuffer(list);
}

function getBuffer() {
  return readBuffer();
}

function clear() {
  writeBuffer([]);
}

function flush() {
  const snapshot = readBuffer();
  if (!snapshot.length) return Promise.resolve(0);
  if (!apiService.checkLoginStatus()) return Promise.resolve(0);

  const lastTimestamp = snapshot[snapshot.length - 1].timestamp;
  return apiService
    .post(apiConfig.endpoints.track, { events: snapshot })
    .then((res) => {
      if (res && res.code === 200) {
        const remain = readBuffer().filter((item) => item.timestamp > lastTimestamp);
        writeBuffer(remain);
        return snapshot.length;
      }
      return 0;
    })
    .catch(() => 0);
}

module.exports = { track, flush, getBuffer, clear, MAX, setCurrentToolId, getCurrentToolId };
