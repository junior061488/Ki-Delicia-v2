export async function load(url, ctx, next) {
  if (/\.(html|txt|png)$/.test(url)) return { format: 'module', source: 'export default "x";', shortCircuit: true };
  return next(url, ctx);
}
