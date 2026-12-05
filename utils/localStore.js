const PREFIX = 'tool_';

function fullKey(key) {
  if (!key) return PREFIX;
  return key.indexOf(PREFIX) === 0 ? key : PREFIX + key;
}

function get(key, defaultValue) {
  try {
    const val = wx.getStorageSync(fullKey(key));
    if (val === '' || val === undefined || val === null) return defaultValue;
    return val;
  } catch (e) {
    return defaultValue;
  }
}

function set(key, value) {
  try {
    wx.setStorageSync(fullKey(key), value);
    return true;
  } catch (e) {
    return false;
  }
}

function remove(key) {
  try {
    wx.removeStorageSync(fullKey(key));
    return true;
  } catch (e) {
    return false;
  }
}

module.exports = { get, set, remove };
