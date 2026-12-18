// ***********************************************
// This example commands.js shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************
//
//
// -- This is a parent command --
// Cypress.Commands.add('login', (email, password) => { ... })
//
//
// -- This is a child command --
// Cypress.Commands.add('drag', { prevSubject: 'element'}, (subject, options) => { ... })
//
//
// -- This is a dual command --
// Cypress.Commands.add('dismiss', { prevSubject: 'optional'}, (subject, options) => { ... })
//
//
// -- This will overwrite an existing command --
// Cypress.Commands.overwrite('visit', (originalFn, url, options) => { ... })

Cypress.Commands.add('clearCart', () => {
    cy.visit('https://demowebshop.tricentis.com/cart')

    cy.get('body').then(($body) => {
        const removeButtons = $body.find('input[name="removefromcart"]')

        if (removeButtons.length) {
            cy.wrap(removeButtons).check({ force: true })
            cy.get('input[name="updatecart"]').should('be.visible').click()
        }
    })
})