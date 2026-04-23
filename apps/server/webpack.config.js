module.exports = function (options) {
  return {
    ...options,
    entry: {
      main: options.entry,
      seed: './src/seed.ts',
    },
    output: {
      ...options.output,
      filename: '[name].js',
    },
    externals: [
      function ({ request }, callback) {
        if (!request) return callback();
        // Bundle workspace packages into the output
        if (/^@reports\//.test(request)) return callback();
        // All other bare specifiers (node_modules, built-ins) stay external
        if (!request.startsWith('.') && !request.startsWith('/')) {
          return callback(null, 'commonjs2 ' + request);
        }
        return callback();
      },
    ],
  };
};
