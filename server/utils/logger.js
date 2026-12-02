const colors = {
  info: '\x1b[36m',
  success: '\x1b[32m',
  warn: '\x1b[33m',
  error: '\x1b[31m',
  reset: '\x1b[0m',
};

function write(level, message, ...rest) {
  const time = new Date().toISOString();
  const color = colors[level] || '';
  console.log(`${color}[${time}] ${level.toUpperCase()}${colors.reset} ${message}`, ...rest);
}

export const logger = {
  info: (message, ...rest) => write('info', message, ...rest),
  success: (message, ...rest) => write('success', message, ...rest),
  warn: (message, ...rest) => write('warn', message, ...rest),
  error: (message, ...rest) => write('error', message, ...rest),
};
