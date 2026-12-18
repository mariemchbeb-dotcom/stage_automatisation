
Feature: Compare products

  Background:
   Given I am logged in via API using authentication cookie

  Scenario: Add and compare two products

  Given I navigate to first product page
  When I add the first product to the compare list
  And I navigate to the second product page and add it to the compare list
  Then both products should be displayed in the comparison list

