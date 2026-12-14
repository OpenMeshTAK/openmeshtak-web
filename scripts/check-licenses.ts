import { readInstalledLicenses } from "./installed-licenses.ts";

const allowedLicenses = new Set([
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "MIT",
  "BlueOak-1.0.0",
  "Unlicense",
]);

/**
 * Packages reviewed on 2026-10-04. None of them is part of the browser bundle: they are
 * build/test tooling or server-side code paths of better-auth and vue-router that Vite never
 * imports. An exception covers every version of the package as long as it keeps the license it
 * is listed under; a license change or a new package with such a license fails this check until
 * it is reviewed.
 *
 * - MIT-0 / CC0-1.0: public-domain-like CSS data used by jsdom and css parsing.
 * - Python-2.0: argparse, used only by the openapi-typescript code generator.
 * - MPL-2.0: lightningcss, an unmodified native CSS tool executed at build time only.
 * - (MIT OR CC0-1.0): type-fest; OpenMeshTak relies on MIT.
 * - 0BSD: tslib, reached through @simplewebauthn/server of @better-auth/passkey (reviewed 2026-10-05).
 * - pako (MIT AND Zlib), xml-utils (CC0-1.0), zstddec (MIT AND BSD-3-Clause): GeoTIFF decoders
 *   pulled in by OpenLayers. The editor never imports the GeoTIFF source, so they are not
 *   bundled (reviewed 2026-10-05).
 * - CC-BY-4.0: caniuse-lite browser data used by workbox-build while generating the service
 *   worker; it is not part of the shipped app (reviewed 2026-10-06).
 */
const reviewedExceptions = new Map<string, Set<string>>([
  // Reviewed 2026-10-10: choose EDL (BSD-3-Clause terms), never EPL. Pinned buffer dependency;
  // the upstream text omitted by npm is retained in licenses/ and release notices.
  ["(EDL-1.0 OR EPL-1.0)", new Set(["@turf/jsts", "jsts"])],
  ["0BSD", new Set(["tslib"])],
  ["MIT-0", new Set(["@csstools/color-helpers", "@csstools/css-syntax-patches-for-csstree"])],
  ["CC0-1.0", new Set(["mdn-data", "xml-utils"])],
  ["(MIT AND Zlib)", new Set(["pako"])],
  ["MIT AND BSD-3-Clause", new Set(["zstddec"])],
  ["Python-2.0", new Set(["argparse"])],
  [
    "MPL-2.0",
    new Set([
      "lightningcss",
      "lightningcss-win32-x64-msvc",
      "lightningcss-linux-x64-gnu",
      "lightningcss-linux-x64-musl",
    ]),
  ],
  ["(MIT OR CC0-1.0)", new Set(["type-fest"])],
  // Browserslist data pulled in by workbox-build (vite-plugin-pwa) at build time only (reviewed 2026-10-06).
  ["CC-BY-4.0", new Set(["caniuse-lite"])],
  // Bundled into the offline HQ view to decode Meshtastic radio frames, the same pinned packages
  // Core already uses. Both protobuf runtime terms are individually allowlisted.
  ["(Apache-2.0 AND BSD-3-Clause)", new Set(["@bufbuild/protobuf"])],
  // Official Meshtastic protobufs (GPL-3.0, compatible with this AGPL-3.0 app). pnpm has no license
  // metadata for JSR packages and misreads the shipped GPL text as "lgpl".
  ["lgpl", new Set(["@jsr/meshtastic__protobufs"])],
]);

const report = readInstalledLicenses();
const blocked: string[] = [];

for (const [license, packages] of Object.entries(report)) {
  if (allowedLicenses.has(license)) {
    continue;
  }

  const exceptions = reviewedExceptions.get(license) ?? new Set<string>();

  for (const dependency of packages) {
    if (exceptions.has(dependency.name)) {
      continue;
    }

    for (const version of dependency.versions) {
      blocked.push(`${dependency.name}@${version} (${license})`);
    }
  }
}

if (blocked.length > 0) {
  process.stderr.write(`Blocked dependency licenses:\n${blocked.sort().join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("Dependency licenses match the allowlist and reviewed exceptions.\n");
}
