import {Given, When, Then} from '@badeball/cypress-cucumber-preprocessor'
import compareProducts_Objects, { expectedProducts } from '../Page_Objects/compareProducts';


Given(`I navigate to first product page`, () => {
cy.get(compareProducts_Objects.apparelShoes_btn).should('be.visible').and('have.attr', 'href', '/apparel-shoes').first().click();
cy.get(compareProducts_Objects.product1_btn).should('be.visible').and('have.attr', 'href', '/blue-and-green-sneaker').click();
});

When(`I add the first product to the compare list`, () => {
cy.get(compareProducts_Objects.compareList1_btn).should('be.visible').and('have.attr', 'class', 'button-2 add-to-compare-list-button').click();
});

When(`I navigate to the second product page and add it to the compare list`, () => {
cy.get(compareProducts_Objects.apparelShoes_btn).should('be.visible').and('have.attr', 'href', '/apparel-shoes').first().click();
cy.get(compareProducts_Objects.product2_btn).should('be.visible').and('have.attr', 'href', '/green-and-blue-sneaker').click();
cy.get(compareProducts_Objects.compareList2_btn).should('be.visible').and('have.attr', 'class', 'button-2 add-to-compare-list-button').click();
});

Then(`both products should be displayed in the comparison list`, () => {
    
  // Verify product names
    cy.get(compareProducts_Objects.productNameRow).find(compareProducts_Objects.productCells).each((cell, cellIndex) => {
   
        const expectedName = expectedProducts[0][cellIndex]
        cy.wrap(cell).should('contain.text', expectedName)

        });

    // Verify product prices
    cy.get(compareProducts_Objects.productPriceRow).find(compareProducts_Objects.productCells).each((cell, cellIndex) => {
    
    
       const expectedPrice = expectedProducts[1][cellIndex];
        cy.wrap(cell).should('contain.text',expectedPrice)

            
        

});
});