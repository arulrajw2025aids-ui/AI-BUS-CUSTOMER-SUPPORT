const isTest = () => process.env.NODE_ENV === 'test';

const formatLog = (level, message, meta) => {
  const timestamp = new Date().toISOString();
  const base = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
  if (meta !== undefined && meta !== null) {
    return `${base} ${typeof meta === 'string' ? meta : JSON.stringify(meta)}`;
  }
  return base;
};

const logger = {
  info(message, meta) {
    if (!isTest()) {
      console.log(formatLog('info', message, meta));
    }
  },
  warn(message, meta) {
    if (!isTest()) {
      console.warn(formatLog('warn', message, meta));
    }
  },
  error(message, meta) {
    if (!isTest()) {
      console.error(formatLog('error', message, meta));
    }
  },
  debug(message, meta) {
    if (process.env.NODE_ENV === 'development') {
      console.debug(formatLog('debug', message, meta));
    }
  },
};

module.exports = logger;
