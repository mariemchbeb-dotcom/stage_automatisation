import { Given, Then } from '@badeball/cypress-cucumber-preprocessor'
import Vs_Objects from '../Page_Objects/VsObjects'

Given(`I navigate to x`, () => {
    cy.visit(Vs_Objects.footer_url, {
        timeout: 120000,
        waitUntil: 'domcontentloaded'
    })
})

Then(`I should see elements`, () => {
    cy.get(Vs_Objects.primary_nav).should('be.visible')
})

Then(`Header Navigation elements should be visible`, () => {
    cy.get(Vs_Objects.current_features_btn).should('be.visible').and('contain.text', 'Features')
    cy.get(Vs_Objects.current_release_notes_btn).filter(':visible').first().should('contain.text', 'Release notes')
    cy.get(Vs_Objects.current_blog_btn).filter(':visible').first().should('contain.text', 'Blog')
    cy.get(Vs_Objects.current_resources_btn).should('be.visible').and('contain.text', 'Resources')
    cy.get(Vs_Objects.current_search_btn).should('be.visible')
    cy.get(Vs_Objects.current_download_btn).filter(':visible').first().should('contain.text', 'Download')
})

