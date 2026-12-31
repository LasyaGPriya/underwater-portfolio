// Produce one portable HTML file. No localhost, module downloads or remote fonts at runtime.
import { build } from "vite";
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
const base = "offline-build/";
await build({ mode: "offline" });
const read = (name) => readFileSync(base + name, "utf8");
const data = (name, mime) =>
  "data:" + mime + ";base64," + readFileSync(base + name).toString("base64");
let html = read("index.html");
const scenes = {};
for (const name of readdirSync(base + "models"))
  scenes["models/" + name] = data("models/" + name, "model/gltf-binary");
for (const name of readdirSync(base + "textures"))
  scenes["textures/" + name] = data("textures/" + name, "image/webp");
for (const name of readdirSync(base + "audio"))
  scenes["audio/" + name] = data("audio/" + name, "audio/mpeg");
const resume = data("resume/Lasya-G-Priya.pdf", "application/pdf");
const sheet = html.match(/<link rel="stylesheet"[^>]+href="\.\/([^"]+)"[^>]*>/);
const script = html.match(
  /<script type="module"[^>]+src="\.\/([^"]+)"[^>]*><\/script>/,
);
if (!sheet || !script)
  throw Error("Vite did not emit a single entry and stylesheet");
const style = read(sheet[1])
  .replaceAll("../textures/sun.webp", scenes["textures/sun.webp"])
  .replaceAll("../textures/pearl.webp", scenes["textures/pearl.webp"])
  .replaceAll("../textures/turtle.webp", scenes["textures/turtle.webp"]);
const code = read(script[1])
  .replaceAll("./resume/Lasya-G-Priya.pdf", resume)
  .replace(/<\/script/gi, "<\\/script");
html = html
  .replace(script[0], "")
  .replace(sheet[0], () => "<style>" + style + "</style>")
  .replace("./mark.svg", data("mark.svg", "image/svg+xml"))
  .replace("./textures/sun.webp", scenes["textures/sun.webp"])
  .replace("./resume/Lasya-G-Priya.pdf", resume)
  .replace(
    "</body>",
    () =>
      "<script>window.reefAssets=" +
      JSON.stringify(scenes) +
      '</script><script type="module">' +
      code +
      "</script></body>",
  );
if (
  html.includes('src="./assets') ||
  html.includes("url(../") ||
  html.includes('import("./')
)
  throw Error("Offline export has external dependencies");
html = html.replace(
  "</html>",
  () => "</html>\n<!--\n" + read("credits.txt").replaceAll("--", "—") + "\n-->",
);
mkdirSync("portable", { recursive: true });
writeFileSync("portable/Lasya-G-Priya.html", html);
console.log("Offline portfolio ready");
