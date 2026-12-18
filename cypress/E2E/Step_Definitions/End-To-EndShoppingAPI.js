
import { Given, When, Then } from '@badeball/cypress-cucumber-preprocessor'
import endToEnd_Objects from '../Page_Objects/endToEndShoppingAPI'
import login_objects from '../Page_Objects/loginObjects'

beforeEach(() => {
    cy.intercept('GET', '**/completed').as('completedRequestAPI')
})


//LOGIN VIA API
Given('I am logged in via API using authentication cookie', () => {

    cy.session(
        ['api-login', login_objects.login_email],

        () => {

            // 1. GET : accéder à la page Login
          /*  cy.request({
                method: 'GET',
                url: 'https://demowebshop.tricentis.com/login'
            }).then((response) => {

                cy.log('Statut GET : ' + response.status)*/

                // 2. POST : envoyer les identifiants
                cy.request({
                    method: 'POST',
                    url: 'https://demowebshop.tricentis.com/login',
                    form: true,
                    followRedirect: false,

                    body: {
                        Email: login_objects.login_email,
                        Password: login_objects.login_password,
                        RememberMe: false
                    }

                }).then((response) => {

                    // 3. Afficher le statut HTTP
                    cy.log('Statut POST : ' + response.status)

                    // 4. Afficher la redirection
                    cy.log('Redirection : ' + response.headers.location)

                    // 5. Récupérer uniquement les noms des cookies
                    const cookies = response.headers['set-cookie'] || []

                    const cookieNames = (
                        Array.isArray(cookies) ? cookies : [cookies]
                    ).map(cookie => cookie.split('=')[0])

                    cy.log('Cookies reçus : ' + cookieNames.join(', '))
       })

        }
    )
        

    // 6. Ouvrir la page d'accueil après la session
    cy.visit('https://demowebshop.tricentis.com/')

    // 7. Vérifier que la page est chargée
    cy.get('body').should('be.visible')
    cy.clearCart()

})

Given('I am on the products page', () => {

    cy.get(endToEnd_Objects.computerLink)
        .should('be.visible')
        .click()

    cy.get(endToEnd_Objects.desktopLink)
        .contains('Desktops')
        .should('be.visible')
        .click()

    cy.get(endToEnd_Objects.ProductTitle)
        .should('be.visible')
        .and('have.attr', 'href', '/build-your-own-computer')
        .click()

})


// ==================================================
// WHEN : SELECTIONNER LES OPTIONS DU PRODUIT
// ==================================================

When('I select the product options and add it to the carts', () => {

    cy.get(endToEnd_Objects.processordropdown)
        .should('be.visible')
        .and('have.attr', 'name', 'product_attribute_16_5_4')
        .select(endToEnd_Objects.value1)

    cy.get(endToEnd_Objects.processordropdown)
        .should('be.visible')
        .and('have.attr', 'name', 'product_attribute_16_5_4')
        .select(endToEnd_Objects.value2)

    cy.get(endToEnd_Objects.ramdropdown)
        .should('be.visible')
        .and('have.attr', 'name', 'product_attribute_16_6_5')
        .select(endToEnd_Objects.valueRam1)
        .should('have.value', endToEnd_Objects.valueRam1)

    cy.get(endToEnd_Objects.ramdropdown)
        .should('be.visible')
        .and('have.attr', 'name', 'product_attribute_16_6_5')
        .select(endToEnd_Objects.valueRam2)
        .should('have.value', endToEnd_Objects.valueRam2)

    cy.get(endToEnd_Objects.ramdropdown)
        .should('be.visible')
        .and('have.attr', 'name', 'product_attribute_16_6_5')
        .select(endToEnd_Objects.valueRam3)
        .should('have.value', endToEnd_Objects.valueRam3)

    cy.get(endToEnd_Objects.HddButton1)
        .should('be.visible')
        .and('have.attr', 'id', 'product_attribute_16_3_6_18')
        .check()

    cy.get(endToEnd_Objects.HddButton2)
        .should('be.visible')
        .and('have.attr', 'id', 'product_attribute_16_3_6_19')
        .check()

    cy.get(endToEnd_Objects.osButton1)
        .should('be.visible')
        .and('have.attr', 'id', 'product_attribute_16_4_7_44')
        .check()

    cy.get(endToEnd_Objects.osButton2)
        .should('be.visible')
        .and('have.attr', 'id', 'product_attribute_16_4_7_20')
        .check()

    cy.get(endToEnd_Objects.osButton3)
        .should('be.visible')
        .and('have.attr', 'id', 'product_attribute_16_4_7_21')
        .check()

    cy.get(endToEnd_Objects.softwareButton1)
        .should('be.visible')
        .and('have.attr', 'id', 'product_attribute_16_8_8_22')
        .check()

    cy.get(endToEnd_Objects.softwareButton2)
        .should('be.visible')
        .and('have.attr', 'id', 'product_attribute_16_8_8_23')
        .check()

    cy.get(endToEnd_Objects.softwareButton3)
        .should('be.visible')
        .and('have.attr', 'id', 'product_attribute_16_8_8_24')
        .check()

    cy.get(endToEnd_Objects.quantityInput)
        .should('be.visible')
        .and('have.attr', 'id', 'addtocart_16_EnteredQuantity')
        .clear()
        .type('1')

    cy.get(endToEnd_Objects.btnAddToCart)
        .should('be.visible')
        .and('have.attr', 'id', 'add-to-cart-button-16')
        .click()

})


// ==================================================
// THEN : VERIFIER L'AJOUT AU PANIER
// ==================================================

Then('the product should be successfully added to the carts', () => {

    cy.get(endToEnd_Objects.shoppingCartLink).click()

    cy.get(endToEnd_Objects.cartItem)
        .should('be.visible')

    cy.get(endToEnd_Objects.quantityCart)
        .should('have.value', '1')

})


// ==================================================
// WHEN : COMPLETER L'ADRESSE
// ==================================================

When('I complete the address steps', () => {

    cy.get(endToEnd_Objects.termsofserviceCheckbox)
        .should('be.visible')
        .check()

    cy.get(endToEnd_Objects.checkoutButton)
        .should('be.visible')
        .click()

    cy.url().should('include', '/onepagecheckout')

    // Attendre le chargement de la section Billing
    cy.get('#checkout-billing-load', { timeout: 10000 })
        .should('exist')

    cy.get('body').then(($body) => {

        // CAS 1 : Adresse déjà enregistrée
        if ($body.find(endToEnd_Objects.billingAddress).length > 0) {

            const selectedAddress = $body
                .find(endToEnd_Objects.billingAddress)
                .val()

            if (selectedAddress === '') {

                cy.log('New Address selected')

                cy.get(endToEnd_Objects.firstName + ':visible')
                    .clear().type('mariem')

                cy.get(endToEnd_Objects.lastName + ':visible')
                    .clear().type('chbeb')

                cy.get(endToEnd_Objects.email + ':visible')
                    .clear().type('mariemchbeb@gmail.com')

                cy.get(endToEnd_Objects.country + ':visible')
                    .select('France')

                cy.get(endToEnd_Objects.city + ':visible')
                    .clear().type('Courbevoie')

                cy.get(endToEnd_Objects.address1 + ':visible')
                    .clear().type('3 allee andree le tac')

                cy.get(endToEnd_Objects.postcode + ':visible')
                    .clear().type('92400')

                cy.get(endToEnd_Objects.telephone + ':visible')
                    .clear().type('0612345678')
            }

        } else {

            // CAS 2 : Premier achat
            cy.log('First purchase - No saved address')

            cy.get(endToEnd_Objects.firstName + ':visible')
                .clear().type('mariem')

            cy.get(endToEnd_Objects.lastName + ':visible')
                .clear().type('chbeb')

            cy.get(endToEnd_Objects.email + ':visible')
                .clear().type('mariemchbeb@gmail.com')

            cy.get(endToEnd_Objects.country + ':visible')
                .select('France')

            cy.get(endToEnd_Objects.city + ':visible')
                .clear().type('Courbevoie')

            cy.get(endToEnd_Objects.address1 + ':visible')
                .clear().type('3 allee andree le tac')

            cy.get(endToEnd_Objects.postcode + ':visible')
                .clear().type('92400')

            cy.get(endToEnd_Objects.telephone + ':visible')
                .clear().type('0612345678')
        }

        // Bouton Continue Billing
        cy.get(endToEnd_Objects.continueButton + ':visible')
            .first()
            .click()

    })

    cy.get(endToEnd_Objects.pickupInStoreOption)
        .first()
        .should('be.visible')
        .check()

    cy.get(endToEnd_Objects.continueButtonShipping)
        .first()
        .should('be.visible')
        .click()

})


// ==================================================
// WHEN : COMPLETER LE PAIEMENT
// ==================================================

When('I complete the payment step and confirm the orders', () => {

    cy.get(endToEnd_Objects.paymentMethodOption)
        .should('be.visible')
        .check()

    cy.get(endToEnd_Objects.paymentContinueButton)
        .should('be.visible')
        .click()

    cy.contains('You will pay by COD')
        .should('be.visible')

    cy.get(endToEnd_Objects.paymentInfoContinueButton)
        .should('be.visible')
        .click()

    cy.get(endToEnd_Objects.confirmOrderButton)
        .should('be.visible')
        .click()

    // Attendre la requête de confirmation
    cy.wait('@completedRequestAPI').then((interception) => {

        expect(interception.response.statusCode).to.eq(200)

    })

})


// ==================================================
// THEN : VERIFIER LA COMMANDE
// ==================================================

Then('the orders should be successfully placed', () => {

    cy.get(endToEnd_Objects.sectionOrderCompleted)
        .should('be.visible')
        .and('contain.text', 'Your order has been successfully processed!')

})
