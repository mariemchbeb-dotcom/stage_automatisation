import { Given, Then } from '@badeball/cypress-cucumber-preprocessor'
import Vs_Objects from '../Page_Objects/VsObjects'

Given(`I navigate to the VS Code website`, () => {
    cy.visit(Vs_Objects.footer_url, {
        timeout: 120000,
        waitUntil: 'domcontentloaded'
    })
})

Then(`Footer Navigation elements should be visible`, () => {
    const socialLinks = [
        [Vs_Objects.github_href, 'GitHub'],
        [Vs_Objects.x_href, 'X'],
        [Vs_Objects.linkedin_href, 'LinkedIn'],
        [Vs_Objects.bluesky_href, 'Bluesky'],
        [Vs_Objects.reddit_href, 'Reddit'],
        [Vs_Objects.podcast_href, 'Podcast'],
        [Vs_Objects.instagram_href, 'Instagram'],
        [Vs_Objects.tiktok_href, 'TikTok'],
        [Vs_Objects.youtube_href, 'YouTube']
    ]

    socialLinks.forEach(([selector, text]) => {
        cy.get(selector).filter(':visible').first().should('contain.text', text)
    })

    const footerLinks = [
        [Vs_Objects.support_btn, 'Support'],
        [Vs_Objects.privacy_btn, 'Privacy'],
        [Vs_Objects.terms_use_btn, 'Terms of Use'],
        [Vs_Objects.license_btn, 'License'],
        [Vs_Objects.privacy_choices_btn, 'Your Privacy Choices'],
        [Vs_Objects.consumer_privacy_btn, 'Consumer Health Privacy']
    ]

    footerLinks.forEach(([selector, text]) => {
        cy.get(selector).filter(':visible').first().should('contain.text', text)
    })
})

