import { createHash, randomUUID } from "node:crypto";
import { closeSync, openSync, rmSync } from "node:fs";
import { lstat, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { applyEdits, modify } from "jsonc-parser";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const sourceRoot = join(root, "source_images");
const publicRoot = join(root, "public");
const mediaRoot = join(publicRoot, "media");
const sectionsPath = join(root, "src/data/sections.json");
const maxSize = 1440;
const formats = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".tif", ".tiff", ".gif", ".heic", ".heif", ".svg"]);
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const generatedName = /^[a-z0-9]+(?:-[a-z0-9]+)*-([a-f0-9]{12})\.webp$/;
const fileOrder = new Intl.Collator("en", { numeric: true });
const localOrigin = "https://section-images.invalid";

function fingerprint(contents) {
  return createHash("sha256").update(contents).digest("hex").slice(0, 12);
}

function isBackgroundName(name) {
  return name.toLowerCase().includes("background");
}

async function readIfPresent(path) {
  try {
    return await readFile(path);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function writeAtomically(path, contents, original) {
  const temporary = join(dirname(path), `.${basename(path)}.${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, contents, { flag: "wx" });
    if (original !== undefined && (await readFile(path, "utf8")) !== original) {
      throw new Error("sections.json changed during the import. Run the import again.");
    }
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}

async function optimizeFolder(id) {
  const source = join(sourceRoot, id);
  const output = join(mediaRoot, id);
  const files = await readdir(source, { withFileTypes: true });
  files.sort((a, b) => fileOrder.compare(a.name, b.name) || a.name.localeCompare(b.name, "en"));

  const urls = new Set();
  let background;
  let hasBackgroundInput = false;
  let hasSlideshowInput = false;
  const inputs = files.filter((file) => !file.name.startsWith("."));
  for (const file of inputs) {
    const extension = extname(file.name);
    const sourceName = basename(file.name, extension);
    const isBackground = isBackgroundName(sourceName);
    if (isBackground) hasBackgroundInput = true;
    else hasSlideshowInput = true;

    if (!file.isFile() || !formats.has(extension.toLowerCase())) {
      console.warn(`Skipping unsupported input ${id}/${file.name}`);
      continue;
    }
    if (isBackground && background) {
      console.warn(`Skipping extra background ${id}/${file.name}. Using ${background.source}.`);
      continue;
    }

    let image;
    try {
      image = await sharp(join(source, file.name))
        .autoOrient()
        .resize({ width: maxSize, height: maxSize, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 78 })
        .toBuffer();
    } catch (error) {
      console.warn(`Skipping ${id}/${file.name}: ${error.message}`);
      continue;
    }

    const stem = sourceName.toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "image";
    // Fingerprint the output to distinguish similar names and bust browser caches.
    const name = `${stem}-${fingerprint(image)}.webp`;
    const destination = join(output, name);
    await mkdir(output, { recursive: true });
    const existing = await readIfPresent(destination);
    if (!existing?.equals(image)) await writeAtomically(destination, image);
    const url = `/media/${id}/${name}`;
    if (isBackground) background = { url, source: file.name };
    else urls.add(url);
  }
  return {
    urls: [...urls],
    background,
    slideshowFailed: hasSlideshowInput && urls.size === 0,
    backgroundFailed: hasBackgroundInput && !background,
    failed: inputs.length > 0 && urls.size === 0 && !background,
  };
}

function parseUrl(value) {
  if (typeof value !== "string" || !value) return;
  try {
    return new URL(value, localOrigin);
  } catch {
    return;
  }
}

function publicImagePath(url) {
  if (url?.origin !== localOrigin) return;
  try {
    const path = resolve(publicRoot, `.${decodeURIComponent(url.pathname)}`);
    if (path.startsWith(publicRoot + sep)) return path;
  } catch {
    return;
  }
}

async function isUsableUrl(value) {
  const url = parseUrl(value);
  if (!url) return false;
  if (url.origin !== localOrigin) return ["https:", "http:", "data:"].includes(url.protocol);
  const path = publicImagePath(url);
  if (!path) return false;

  try {
    const file = await lstat(path);
    return file.isFile() && file.size > 0;
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return false;
    throw error;
  }
}

async function findGeneratedImages(folderIds) {
  const generated = new Set();
  let folders;
  try {
    if (!(await lstat(mediaRoot)).isDirectory()) return generated;
    folders = await readdir(mediaRoot, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return generated;
    throw error;
  }
  for (const folder of folders) {
    if (!folder.isDirectory() || !folderIds.has(folder.name)) continue;
    const output = join(mediaRoot, folder.name);
    for (const file of await readdir(output, { withFileTypes: true })) {
      const match = file.isFile() && generatedName.exec(file.name);
      if (!match) continue;
      const path = join(output, file.name);
      const contents = await readIfPresent(path);
      if (contents && fingerprint(contents) === match[1]) generated.add(path);
    }
  }
  return generated;
}

async function syncImages() {
  const original = await readFile(sectionsPath, "utf8");
  const { sections, formats: sectionFormats = [] } = JSON.parse(original);
  if (!Array.isArray(sections)) throw new Error("sections.json must contain a sections array.");

  const sectionIds = new Set();
  for (const section of sections) {
    if (typeof section?.id !== "string" || !slug.test(section.id) || sectionIds.has(section.id)) {
      throw new Error(`Missing, invalid, or duplicate section ID: ${section?.id}`);
    }
    if (section.image_urls !== undefined &&
        (!Array.isArray(section.image_urls) || section.image_urls.some((url) => typeof url !== "string"))) {
      throw new Error(`${section.id}.image_urls must be an array of strings.`);
    }
    sectionIds.add(section.id);
  }

  const folders = await readdir(sourceRoot, { withFileTypes: true });
  const optimized = new Map();
  for (const folder of folders) {
    if (!folder.isDirectory() || folder.name.startsWith(".")) continue;
    if (!slug.test(folder.name)) {
      console.warn(`Skipping source folder ${folder.name}. Use a lowercase section ID with hyphens.`);
      continue;
    }
    const images = await optimizeFolder(folder.name);
    optimized.set(folder.name, images);
    if (images.failed && sectionIds.has(folder.name) && process.env.GITHUB_ACTIONS === "true") {
      throw new Error(`No photos in source_images/${folder.name}/ could be converted.`);
    }
    const message = `${folder.name}: ${images.urls.length} slideshow images`
      + (images.background ? `, background ${images.background.source}` : "");
    if (sectionIds.has(folder.name)) console.log(message);
    else console.warn(`${message}. No matching entry in sections.json.`);
  }

  const generated = await findGeneratedImages(new Set([...sectionIds, ...optimized.keys()]));
  const keep = new Set();
  const keepUrl = (value) => {
    const path = publicImagePath(parseUrl(value));
    if (path) keep.add(path);
  };
  for (const format of sectionFormats) keepUrl(format?.background_image_url);
  for (const images of optimized.values()) {
    images.urls.forEach(keepUrl);
    keepUrl(images.background?.url);
  }

  const formattingOptions = { insertSpaces: true, tabSize: 4 };
  let updated = original;
  for (const [index, section] of sections.entries()) {
    const previous = section.image_urls ?? [];
    const images = optimized.get(section.id);
    const importedBackground = images?.background?.url;
    const output = join(mediaRoot, section.id);
    let urls = images?.urls;
    if (!urls?.length) {
      const fallbacks = images?.slideshowFailed || images?.failed ? previous : previous.filter((value) => {
        const path = publicImagePath(parseUrl(value));
        return !generated.has(path) || dirname(path) !== output;
      });
      const usable = await Promise.all(fallbacks.map(isUsableUrl));
      urls = fallbacks.filter((url, index) => usable[index] && url !== importedBackground);
      console.warn(`${section.id}: no usable source photos. Kept ${urls.length} fallback image URLs.`);
    }
    urls.forEach(keepUrl);
    if (section.image_urls === undefined || JSON.stringify(urls) !== JSON.stringify(previous)) {
      updated = applyEdits(updated, modify(updated, ["sections", index, "image_urls"], urls, { formattingOptions }));
    }

    const previousBackground = section.format?.background_image_url;
    const path = publicImagePath(parseUrl(previousBackground));
    const managedBackground = path && dirname(path) === output
      && generatedName.test(basename(path)) && isBackgroundName(basename(path));
    let background = importedBackground ?? previousBackground;
    if (managedBackground && !importedBackground && !images?.backgroundFailed && !images?.failed) {
      background = undefined;
    }
    if (background !== previousBackground) {
      const formatPath = ["sections", index, "format"];
      const edits = section.format == null
        ? modify(updated, formatPath, { background_image_url: background }, { formattingOptions })
        : modify(updated, [...formatPath, "background_image_url"], background, { formattingOptions });
      updated = applyEdits(updated, edits);
    }
    keepUrl(background);
  }

  if (updated !== original) await writeAtomically(sectionsPath, updated, original);

  // Publish all replacement files and URLs before removing any old output.
  for (const path of generated) {
    const id = basename(dirname(path));
    if (keep.has(path) || optimized.get(id)?.failed) continue;
    await rm(path, { force: true });
    console.log(`Removed old photo ${id}/${basename(path)}`);
  }
}

async function run() {
  const lock = join(root, ".section-images.lock");
  try {
    closeSync(openSync(lock, "wx"));
  } catch (error) {
    if (error.code === "EEXIST") throw new Error("An image import is running. If it was interrupted, remove .section-images.lock and retry.");
    throw error;
  }
  process.once("exit", () => rmSync(lock, { force: true }));
  process.once("SIGINT", () => process.exit(130));
  process.once("SIGTERM", () => process.exit(143));
  await syncImages();
}

run().catch((error) => {
  console.error(`Image import failed: ${error.message}`);
  process.exitCode = 1;
});
