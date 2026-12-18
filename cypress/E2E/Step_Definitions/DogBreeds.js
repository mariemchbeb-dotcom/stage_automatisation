
import {Given, When, Then} from '@badeball/cypress-cucumber-preprocessor'

let breeds = [];
let extractedBreeds = [];

//photos
function extractPhotos(attributes) {
  const photos = [];

  function inspect(value) {
    if (!value) return;

    if (typeof value === "string") {
      if (value.startsWith("http")) photos.push(value);
      return;
    }

    if (Array.isArray(value)) {
      value.forEach(inspect);
      return;
    }

    if (typeof value === "object") {
      [
        value.large,
        value.medium,
        value.url,
        value.thumb
      ].forEach((url) => {
        if (typeof url === "string") photos.push(url);
      });
    }
  }

  inspect(attributes.images);

  return [...new Set(photos)];
}


// FORMAT HEIGHT / WEIGHT / LIFE / EXERCISE


function formatRange(value) {
  if (value === null || value === undefined) return "";

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  if (value.min !== undefined && value.max !== undefined) {
    return `${value.min}–${value.max}`;
  }

  return "";
}

function formatMaleFemale(male, female, unit) {
  const maleValue = formatRange(male);
  const femaleValue = formatRange(female);

  if (maleValue && femaleValue) {
    if (maleValue === femaleValue) {
      return `${maleValue} ${unit}`;
    }

    return `Male: ${maleValue} ${unit} | Female: ${femaleValue} ${unit}`;
  }

  if (maleValue) return `Male: ${maleValue} ${unit}`;
  if (femaleValue) return `Female: ${femaleValue} ${unit}`;

  return "";
}

function formatLife(value) {
  const result = formatRange(value);
  return result ? `${result} years` : "";
}

function formatExercise(traits) {
  if (!traits) return "";

  const minutes = traits.exercise_minutes;

  if (minutes === undefined || minutes === null) {
    return "";
  }

  return `${minutes} minutes/day`;
}


Given("I access the Dog Breeds API", () => {
  cy.log("Accessing Dog Breeds API");
});


// RETRIEVE ALL BREEDS


When("I retrieve all dog breeds", () => {
  cy.request({
    method: "GET",
    url: "https://dogapi.dog/api/v2/breeds?page[size]=1000",
    timeout: 60000,
  }).then((response) => {
    expect(response.status).to.equal(200);

    breeds = response.body.data || [];

    expect(breeds.length).to.be.greaterThan(0);

    cy.log(`Breeds retrieved: ${breeds.length}`);
  });
});


// EXTRACT ALL INFORMATION


When(
  "I extract the name, description, life expectancy, available options and photos of each breed",
  () => {
    extractedBreeds = breeds.map((breed) => {
      const attributes = breed.attributes || {};

      return {
        id: breed.id,

        name: attributes.name || "",

        slug: attributes.slug || "",

        description: attributes.description || "",

        height: formatMaleFemale(
          attributes.male_height,
          attributes.female_height,
          "cm"
        ),

        weight: formatMaleFemale(
          attributes.male_weight,
          attributes.female_weight,
          "kg"
        ),

        lifeSpan: formatLife(attributes.life),

        exercise: formatExercise(attributes.traits),

        photos: extractPhotos(attributes),

        relatedGroup: [],

        similarSize: [],
      };
    });

    cy.log(`Breeds extracted: ${extractedBreeds.length}`);

    // Vérification des champs pour la première race
    if (extractedBreeds.length > 0) {
      cy.log(
        JSON.stringify({
          name: extractedBreeds[0].name,
          height: extractedBreeds[0].height,
          weight: extractedBreeds[0].weight,
          lifeSpan: extractedBreeds[0].lifeSpan,
          exercise: extractedBreeds[0].exercise,
          photos: extractedBreeds[0].photos.length,
        })
      );
    }
  }
);


// VERIFY ALL BREEDS


Then(
  "I should have the information of all dog breeds",
  () => {
    expect(extractedBreeds.length).to.equal(breeds.length);

    extractedBreeds.forEach((breed) => {
      expect(breed).to.have.property("name");
      expect(breed).to.have.property("description");
      expect(breed).to.have.property("height");
      expect(breed).to.have.property("weight");
      expect(breed).to.have.property("lifeSpan");
      expect(breed).to.have.property("exercise");
      expect(breed).to.have.property("photos");
    });

    // Afficher les champs manquants pour diagnostic
    const missing = extractedBreeds.filter(
      (breed) =>
        !breed.height ||
        !breed.weight ||
        !breed.exercise
    );

    cy.log(`Breeds with missing values: ${missing.length}`);

    if (missing.length > 0) {
      console.log(
        "Breeds with missing Height, Weight or Exercise:",
        missing.map((breed) => ({
          name: breed.name,
          height: breed.height,
          weight: breed.weight,
          exercise: breed.exercise,
        }))
      );
    }
  }
);


// GET RELATED BREEDS AND CREATE EXCEL


Then(
  "I save all information and photos in one Excel file",
  () => {
    cy.task(
      "getRelatedBreeds",
      extractedBreeds,
      { timeout: 1800000 }
    ).then((result) => {
      extractedBreeds = result;

      const toyCount = extractedBreeds.reduce(
        (sum, breed) => sum + breed.relatedGroup.length,
        0
      );

      const similarCount = extractedBreeds.reduce(
        (sum, breed) => sum + breed.similarSize.length,
        0
      );

      cy.log(`Toy Group breeds: ${toyCount}`);
      cy.log(`Similar in size breeds: ${similarCount}`);

      return cy.task(
        "createExcel",
        extractedBreeds,
        { timeout: 1800000 }
      );
    }).then((result) => {
      expect(result.success).to.equal(true);

      cy.log(`Excel file: ${result.file}`);
      cy.log(`Total breeds: ${result.breeds}`);
      cy.log(`Toy Group: ${result.toyRelated}`);
      cy.log(`Similar in size: ${result.similarRelated}`);
      cy.log(`Unique images: ${result.uniqueImages}`);
      cy.log(`Images inserted: ${result.imagePlacements}`);
      cy.log(`Excel size: ${result.sizeMB} MB`);
    });
  }
);
