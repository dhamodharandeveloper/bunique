// Static demo clone: all "uploads" are bundled under public/uploads.
// PUBLIC_URL keeps the paths working from a GitHub Pages subfolder.
const base = (process.env.PUBLIC_URL || '').replace(/\/$/, '');

export const uploadUrl = (folder, image) =>
  image ? `${base}/uploads/${folder}/${image}` : '';

export const productImageUrl = (image) => uploadUrl('products', image);

export const DEMO_IMAGE = `${base}/images/demo-jewellery.svg`;
