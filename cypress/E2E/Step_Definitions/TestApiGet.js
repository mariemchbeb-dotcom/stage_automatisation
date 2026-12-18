import {Given, When, Then} from '@badeball/cypress-cucumber-preprocessor'

//let allBreeds = [];
let csvNames = [];
let response;
let sortedByName = [];
let SortedByWeight = [];

Given(`I send a GET request to the API endpoint`, () => {
   
cy.log('Sending GET request to the API endpoint');

});

Then(`I should receive a successful response with status code {int}`, (arg0) => {
   
   //code mariem
    /*allBreeds = [];

        const getBreeds = (url, expectedStatus) => {

    return cy.request({
        method: 'GET',
        url: url,
        headers: {
            'Content-type': 'application/json; charset=UTF-8',
        }
    }).then((response)=> {
        expect(response.status).to.eq(arg0)
        expect(response.body).to.not.be.empty
        expect(response.body).to.have.property('data')
        expect(response.body.data).to.be.an('array').and.have.length.greaterThan(0)
        expect(response.body).to.have.property('meta')
        expect(response.body.meta.pagination.current).to.be.greaterThan(0)
        expect(response.body.meta.pagination.records).to.eq(283)
        expect(response.body).to.have.property('links')
        expect(response.body.links.self).to.contain('/breeds')


        // Stocker les races de la page actuelle
            allBreeds = allBreeds.concat(response.body.data);

            // Récupérer la page suivante
            const nextPage = response.body.links.next;

            if (nextPage) {
                return getBreeds(nextPage, expectedStatus);
            }
 });

    };
    return getBreeds('https://dogapi.dog/api/v2/breeds', arg0);

});*/

    cy.request({
        method: 'GET',
        url: 'https://dogapi.dog/api/v2/breeds',
        headers: {
            'Content-type': 'application/json; charset=UTF-8',
        }
    }).then((res)=> {
        response = res;
        expect(response.status).to.eq(arg0)
        expect(response.body).to.not.be.empty
        expect(response.body).to.have.property('data')
        expect(response.body.data).to.be.an('array').and.have.length.greaterThan(0)
        expect(response.body).to.have.property('meta')
        expect(response.body.meta.pagination.current).to.eq(1)
        expect(response.body.meta.pagination.records).to.eq(283)
        expect(response.body).to.have.property('links')
        expect(response.body.links.self).to.contain('/breeds')

    });
    });

    Then(`I extract the dog breed names`, () => {
        //code mariem

    /*const breedNames = allBreeds.map((breed) => breed.attributes.name);

    expect(breedNames).to.not.be.empty;

    cy.log('Number of dog breeds: ' + breedNames.length);

    allBreeds = breedNames;*/

   csvNames = response.body.data.map(b=> b.attributes.name.replace(/"/g, '""'))

           const breeds = response.body.data.map(b => ({
            name: b.attributes.name,
            maxWeight: Math.max(b.attributes.male_weight?.max || 0, b.attributes.female_weight?.max || 0)
        }))
        // DE A - Z
         sortedByName = [...breeds].sort((a, b) => a.name.localeCompare(b.name))
        // Max weight
        SortedByWeight = [...breeds].sort((a, b) => b.maxWeight - a.maxWeight)
        
        cy.log('Breeds by weight :\n' +SortedByWeight.map(b => `- ${b.name}: ${b.maxWeight}kg`).join('\n'))

        




});



Then(`I save the dog breeds in a CSV file`, () => {
//code mariem
    /*const csvContent = ['Name', ...allBreeds].join('\n');

    cy.writeFile('cypress/fixtures/races_chiens.csv', csvContent, 'utf8');

    cy.log('CSV file created successfully');
   */

    cy.writeFile('cypress/fixtures/dognames.csv', csvNames.join('\n'))

    const header = 'Breed,MaxWeight(kg)';
        const BynameSection = ['Sorted By Name', header, ...sortedByName.map(b => `${b.name},${b.maxWeight}`)].join('\n')
        const ByWeightSection = ['Sorted By Max Weight', header, ...SortedByWeight.map(b => `${b.name},${b.maxWeight}`)].join('\n')
        const combined = BynameSection + `\n\n` + ByWeightSection;
    cy.writeFile('cypress/fixtures/combined.csv', combined)


});

  
