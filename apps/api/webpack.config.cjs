// Workspace packages publish TypeScript entry points. Compile them with the
// server while leaving third-party and native dependencies for Node to load.
module.exports = (options) => {
  options.module.rules[0].use = [require.resolve('./compile-typescript.cjs')];
  const [external] = options.externals;
  return {
    ...options,
    externals: [
      (context, callback) =>
        context.request?.startsWith('@almosthack/')
          ? callback()
          : external(context, callback),
    ],
  };
};
