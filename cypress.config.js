
const { defineConfig } = require("cypress");

const createBundler = require("@bahmutov/cypress-esbuild-preprocessor");

const {
  addCucumberPreprocessorPlugin,
} = require("@badeball/cypress-cucumber-preprocessor");

const {
  createEsbuildPlugin,
} = require("@badeball/cypress-cucumber-preprocessor/esbuild");

const ExcelJS = require("exceljs");
const cheerio = require("cheerio");
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

// =====================================================
// HELPERS
// =====================================================

function normalizeName(value = "") {
  return String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getSlugFromUrl(url = "") {
  try {
    const pathname = new URL(
      url,
      "https://dogapi.dog"
    ).pathname;

    const parts = pathname.split("/").filter(Boolean);
    const index = parts.indexOf("breeds");

    return index >= 0 ? parts[index + 1] || "" : "";
  } catch {
    return "";
  }
}

async function runWorkers(items, worker, concurrency = 3) {
  let index = 0;

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    async () => {
      while (index < items.length) {
        const current = index++;
        await worker(items[current], current);
      }
    }
  );

  await Promise.all(workers);
}

// =====================================================
// FIND BREED LINKS INSIDE A SECTION
// =====================================================

function getBreedLinksFromHeading($, heading) {
  const links = [];
  const headingElement = heading[0];

  if (!headingElement) return links;

  const headingLevel = Number(
    headingElement.tagName.replace("h", "")
  );

  let nextSectionHeading = null;

  $("h1, h2, h3, h4, h5, h6").each((_, element) => {
    if (nextSectionHeading) return;

    const level = Number(
      element.tagName.replace("h", "")
    );

    const isAfterCurrent =
      headingElement.compareDocumentPosition(element) & 4;

    if (isAfterCurrent && level <= headingLevel) {
      nextSectionHeading = element;
    }
  });

  $("a[href]").each((_, element) => {
    const href = $(element).attr("href") || "";

    if (!/\/breeds\//i.test(href)) return;

    const isAfterHeading =
      headingElement.compareDocumentPosition(element) & 4;

    if (!isAfterHeading) return;

    if (nextSectionHeading) {
      const isBeforeNextHeading =
        nextSectionHeading.compareDocumentPosition(element) & 2;

      if (!isBeforeNextHeading) return;
    }

    const slug = getSlugFromUrl(href);

    if (!slug) return;

    links.push({
      slug,
      name:
        $(element).text().trim() ||
        $(element).find("img").attr("alt") ||
        slug,
    });
  });

  return [
    ...new Map(
      links.map((item) => [item.slug, item])
    ).values(),
  ];
}

// =====================================================
// GET RELATED BREEDS
// =====================================================

async function getRelatedBreeds(breeds) {
  const bySlug = new Map();
  const byName = new Map();

  breeds.forEach((breed) => {
    if (breed.slug) {
      bySlug.set(normalizeName(breed.slug), breed);
    }

    if (breed.name) {
      byName.set(normalizeName(breed.name), breed);
    }
  });

  let pagesProcessed = 0;
  let groupLinksFound = 0;
  let similarLinksFound = 0;

  await runWorkers(
    breeds,
    async (breed) => {
      breed.relatedGroup = [];
      breed.similarSize = [];

      if (!breed.slug) return;

      const pageUrl =
        `https://dogapi.dog/breeds/${encodeURIComponent(breed.slug)}`;

      try {
        const response = await fetch(pageUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0",
          },
          signal: AbortSignal.timeout(20000),
        });

        if (!response.ok) {
          console.log(
            `Page non disponible : ${breed.name} (${response.status})`
          );
          return;
        }

        const html = await response.text();
        const $ = cheerio.load(html);

        $("h1, h2, h3, h4, h5, h6").each((_, headingElement) => {
          const heading = $(headingElement);
          const title = normalizeName(heading.text());

          let sectionType = null;

          if (
            title.includes("more from") &&
            title.includes("toy group")
          ) {
            sectionType = "group";
          } else if (title.includes("similar in size")) {
            sectionType = "similar";
          }

          if (!sectionType) return;

          const links = getBreedLinksFromHeading($, heading);

          const relatedBreeds = links
            .map((link) => {
              return (
                bySlug.get(normalizeName(link.slug)) ||
                byName.get(normalizeName(link.name)) ||
                null
              );
            })
            .filter(Boolean)
            .filter((item) => item.id !== breed.id)
            .filter(
              (item, index, array) =>
                array.findIndex(
                  (other) => other.id === item.id
                ) === index
            )
            .map((item) => ({
              name: item.name,
              photos: item.photos || [],
            }));

          if (sectionType === "group") {
            breed.relatedGroup = relatedBreeds;
          } else {
            breed.similarSize = relatedBreeds;
          }
        });

        pagesProcessed++;

        groupLinksFound += breed.relatedGroup.length;
        similarLinksFound += breed.similarSize.length;

        if (breed.name.toLowerCase() === "affenpinscher") {
          console.log(
            "Affenpinscher - Toy Group:",
            breed.relatedGroup.map((item) => ({
              name: item.name,
              photos: item.photos.length,
            }))
          );

          console.log(
            "Affenpinscher - Similar in size:",
            breed.similarSize.map((item) => ({
              name: item.name,
              photos: item.photos.length,
            }))
          );
        }
      } catch (error) {
        console.log(
          `Erreur page ${breed.name}: ${error.message}`
        );
      }
    },
    3
  );

  console.log(`Pages traitées : ${pagesProcessed}`);
  console.log(`Races trouvées dans Toy Group : ${groupLinksFound}`);
  console.log(`Races trouvées dans Similar in size : ${similarLinksFound}`);

  return breeds;
}

// =====================================================
// DOWNLOAD AND COMPRESS IMAGES
// =====================================================

async function downloadImage(url) {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) return null;

    const buffer = Buffer.from(await response.arrayBuffer());

    return await sharp(buffer)
      .rotate()
      .resize(100, 75, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 48 })
      .toBuffer();
  } catch (error) {
    console.log(`Image ignorée : ${url}`);
    return null;
  }
}

// =====================================================
// CREATE EXCEL
// =====================================================

async function createExcel(breeds) {
  if (!Array.isArray(breeds) || breeds.length === 0) {
    throw new Error("Aucune race à exporter.");
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Dog Breeds Cypress";

  const sheet = workbook.addWorksheet("Dog Breeds", {
    views: [
      {
        state: "frozen",
        xSplit: 2,
        ySplit: 2,
      },
    ],
  });

  const maxGroup = Math.max(
    0,
    ...breeds.map((b) => (b.relatedGroup || []).length)
  );

  const maxSimilar = Math.max(
    0,
    ...breeds.map((b) => (b.similarSize || []).length)
  );

  const columns = [
    { header: "Name", key: "name", width: 25 },
    { header: "Description", key: "description", width: 45 },
    { header: "Height", key: "height", width: 25 },
    { header: "Weight", key: "weight", width: 35 },
    { header: "Life span", key: "lifeSpan", width: 18 },
    { header: "Exercise", key: "exercise", width: 22 },
  ];

  // 10 photos de chaque race principale
  for (let p = 1; p <= 10; p++) {
    columns.push({
      header: `Photo ${p}`,
      key: `photo${p}`,
      width: 16,
    });
  }

  // More from the Toy Group
  const groupStart = columns.length + 1;

  for (let i = 1; i <= maxGroup; i++) {
    columns.push({
      header: `Toy Group - Breed ${i}`,
      key: `groupName${i}`,
      width: 25,
    });

    for (let p = 1; p <= 10; p++) {
      columns.push({
        header: `Toy Group - Breed ${i} - Photo ${p}`,
        key: `groupPhoto${i}_${p}`,
        width: 16,
      });
    }
  }

  // Similar in size
  const similarStart = columns.length + 1;

  for (let i = 1; i <= maxSimilar; i++) {
    columns.push({
      header: `Similar in size - Breed ${i}`,
      key: `similarName${i}`,
      width: 25,
    });

    for (let p = 1; p <= 10; p++) {
      columns.push({
        header: `Similar in size - Breed ${i} - Photo ${p}`,
        key: `similarPhoto${i}_${p}`,
        width: 16,
      });
    }
  }

  sheet.columns = columns;

  // Titres des sections
  sheet.mergeCells(1, 1, 1, 6);
  sheet.getCell(1, 1).value = "DOG BREEDS INFORMATION";

  sheet.mergeCells(1, 7, 1, 16);
  sheet.getCell(1, 7).value = "MAIN BREED PHOTOS";

  if (maxGroup > 0) {
    sheet.mergeCells(1, groupStart, 1, similarStart - 1);
    sheet.getCell(1, groupStart).value =
      "MORE FROM THE TOY GROUP";
  }

  if (maxSimilar > 0) {
    sheet.mergeCells(1, similarStart, 1, columns.length);
    sheet.getCell(1, similarStart).value =
      "SIMILAR IN SIZE";
  }

  // En-têtes
  sheet.getRow(2).values = columns.map((c) => c.header);

  for (let r = 1; r <= 2; r++) {
    const row = sheet.getRow(r);
    row.height = 34;

    row.eachCell((cell) => {
      cell.font = {
        bold: true,
        color: { argb: "FFFFFFFF" },
        size: 10,
      };

      cell.alignment = {
        vertical: "middle",
        horizontal: "center",
        wrapText: true,
      };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: {
          argb: r === 1 ? "FF305496" : "FF4472C4",
        },
      };
    });
  }

  // Préparer les emplacements des images
  const placements = [];

  breeds.forEach((breed, index) => {
    const row = index + 3;

    (breed.photos || []).slice(0, 10).forEach((url, p) => {
      placements.push({
        url,
        row,
        col: 7 + p,
      });
    });

    let col = groupStart;

    for (let i = 0; i < maxGroup; i++) {
      const related = (breed.relatedGroup || [])[i];

      if (related) {
        (related.photos || []).slice(0, 10).forEach((url, p) => {
          placements.push({
            url,
            row,
            col: col + 1 + p,
          });
        });
      }

      col += 11;
    }

    col = similarStart;

    for (let i = 0; i < maxSimilar; i++) {
      const related = (breed.similarSize || [])[i];

      if (related) {
        (related.photos || []).slice(0, 10).forEach((url, p) => {
          placements.push({
            url,
            row,
            col: col + 1 + p,
          });
        });
      }

      col += 11;
    }
  });

  // Télécharger chaque URL une seule fois
  const uniqueUrls = [
    ...new Set(placements.map((item) => item.url)),
  ];

  console.log(`Images uniques : ${uniqueUrls.length}`);

  const imageBuffers = new Map();

  await runWorkers(
    uniqueUrls,
    async (url) => {
      imageBuffers.set(url, await downloadImage(url));
    },
    10
  );

  // Ajouter les images au classeur
  const imageIds = new Map();

  for (const [url, buffer] of imageBuffers.entries()) {
    if (!buffer) continue;

    const id = workbook.addImage({
      buffer,
      extension: "jpeg",
    });

    imageIds.set(url, id);
  }

  let imagePlacements = 0;

  for (const placement of placements) {
    const imageId = imageIds.get(placement.url);

    if (imageId === undefined) continue;

    sheet.addImage(imageId, {
      tl: {
        col: placement.col - 1 + 0.08,
        row: placement.row - 1 + 0.08,
      },
      ext: {
        width: 70,
        height: 54,
      },
      editAs: "oneCell",
    });

    imagePlacements++;
  }

  // Ajouter les données de toutes les races
  breeds.forEach((breed, index) => {
    const row = sheet.getRow(index + 3);
    row.height = 60;

    row.getCell(1).value = breed.name || "";
    row.getCell(2).value = breed.description || "";
    row.getCell(3).value = breed.height || "";
    row.getCell(4).value = breed.weight || "";
    row.getCell(5).value = breed.lifeSpan || "";
    row.getCell(6).value = breed.exercise || "";

    row.getCell(2).alignment = {
      vertical: "middle",
      wrapText: true,
    };

    // Noms des races Toy Group
    let col = groupStart;

    for (let i = 0; i < maxGroup; i++) {
      row.getCell(col).value =
        breed.relatedGroup[i]?.name || "";

      col += 11;
    }

    // Noms des races Similar in size
    col = similarStart;

    for (let i = 0; i < maxSimilar; i++) {
      row.getCell(col).value =
        breed.similarSize[i]?.name || "";

      col += 11;
    }
  });

  sheet.autoFilter = {
    from: { row: 2, column: 1 },
    to: { row: 2, column: columns.length },
  };

  // Sauvegarder le fichier
  const outputFile = path.join(
    __dirname,
    "cypress",
    "fixtures",
    "dog_breeds.xlsx"
  );

  fs.mkdirSync(path.dirname(outputFile), {
    recursive: true,
  });

  const tempFile = `${outputFile}.tmp`;

  await workbook.xlsx.writeFile(tempFile);

  try {
    if (fs.existsSync(outputFile)) {
      fs.unlinkSync(outputFile);
    }

    fs.renameSync(tempFile, outputFile);
  } catch (error) {
    if (fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
    }

    if (["EBUSY", "EPERM", "EACCES"].includes(error.code)) {
      throw new Error(
        "Ferme dog_breeds.xlsx dans Excel puis relance le test."
      );
    }

    throw error;
  }

  return {
    success: true,
    file: outputFile,
    breeds: breeds.length,

    toyRelated: breeds.reduce(
      (sum, b) => sum + (b.relatedGroup || []).length,
      0
    ),

    similarRelated: breeds.reduce(
      (sum, b) => sum + (b.similarSize || []).length,
      0
    ),

    uniqueImages: imageIds.size,
    imagePlacements,

    sizeMB: (
      fs.statSync(outputFile).size / (1024 * 1024)
    ).toFixed(2),
  };
}

// =====================================================
// CYPRESS + CUCUMBER + MOCHawesome CONFIGURATION
// =====================================================

module.exports = defineConfig({

  // Mochawesome Reporter
  reporter: "mochawesome",

  reporterOptions: {
    reportDir: "cypress/reports/mochawesome",
    reportFilename: "[name]",
    overwrite: false,
    html: false,
    json: true,
    timestamp: "mmddyyyy_HHMMss",
  },

  e2e: {

    // Cucumber feature files
    specPattern: "cypress/E2E/**/*.feature",

    async setupNodeEvents(on, config) {

      // Cucumber Preprocessor
      await addCucumberPreprocessorPlugin(on, config);

      // Esbuild Bundler
      on(
        "file:preprocessor",
        createBundler({
          plugins: [
            createEsbuildPlugin(config),
          ],
        })
      );

      // Custom Tasks
      on("task", {

        getRelatedBreeds(breeds) {
          return getRelatedBreeds(breeds);
        },

        createExcel(breeds) {
          return createExcel(breeds);
        },

      });

      return config;
    },

    // Timeouts
    taskTimeout: 1800000,
    defaultCommandTimeout: 30000,
    requestTimeout: 60000,
    responseTimeout: 60000,
    pageLoadTimeout: 120000,

  },

});
